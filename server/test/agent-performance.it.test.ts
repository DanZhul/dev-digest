import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { AgentPerf, AgentStats } from '@devdigest/shared';
import { startPg, dockerAvailable, type PgFixture } from './helpers/pg.js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/platform/config.js';
import { seed } from '../src/db/seed.js';
import { MockLLMProvider } from '../src/adapters/mocks.js';
import * as t from '../src/db/schema.js';

const d = (await dockerAvailable()) ? describe : describe.skip;
const FROM = '2020-05-01T00:00:00.000Z';
const TO = '2020-06-01T00:00:00.000Z';
const RANGE = `from=${FROM}&to=${TO}`;

d('agent performance and stats', () => {
  let pg: PgFixture;
  let app: FastifyInstance;
  let agentId: string;
  const llm = new MockLLMProvider();
  const get = (url: string) => app.inject({ method: 'GET', url });

  beforeAll(async () => {
    pg = await startPg();
    await seed(pg.handle.db);
    app = await buildApp({
      config: loadConfig({ ...process.env, NODE_ENV: 'test' } as NodeJS.ProcessEnv),
      db: pg.handle.db,
      overrides: { llm: { openrouter: llm } },
    });
    const db = pg.handle.db;
    const agents = await db.select().from(t.agents);
    const agent = agents.find((a) => a.name === 'Security Reviewer')!;
    const [pr] = await db.select().from(t.pullRequests);
    agentId = agent.id;
    const base = { workspaceId: agent.workspaceId, agentId, prId: pr!.id, model: 'm1', status: 'done', durationMs: 4000, costUsd: 0.1 };
    const [done] = await db
      .insert(t.agentRuns)
      .values([
        { ...base, ranAt: new Date(FROM) }, // the start is inside the period
        { ...base, status: 'failed', costUsd: 0.05, durationMs: 99_000, ranAt: new Date('2020-05-02T00:00:00Z') },
        { ...base, status: 'running', costUsd: null, ranAt: new Date('2020-05-03T00:00:00Z') },
        { ...base, source: 'ci' as const, prId: null, model: null, costUsd: 0.02, ranAt: new Date('2020-05-04T00:00:00Z') },
        { ...base, agentId: null, costUsd: 0.3, ranAt: new Date('2020-05-05T00:00:00Z') },
        { ...base, costUsd: 9, ranAt: new Date(TO) }, // the end is outside
      ])
      .returning();
    const [review] = await db
      .insert(t.reviews)
      .values({ workspaceId: agent.workspaceId, prId: pr!.id, agentId, runId: done!.id, kind: 'review' })
      .returning();
    const finding = {
      reviewId: review!.id, file: 'a.ts', startLine: 1, endLine: 1, severity: 'WARNING',
      category: 'bug', title: 'T', rationale: 'R', confidence: 0.9,
    };
    await db.insert(t.findings).values([
      { ...finding, acceptedAt: new Date() },
      { ...finding, severity: 'CRITICAL', dismissedAt: new Date() },
      finding,
    ]);
  });

  afterAll(async () => {
    await app?.close();
    await pg?.stop();
  });

  it('the dashboard row equals Stats of the same agent and period; totals and breakdowns reconcile', async () => {
    const runsBefore = await pg.handle.db.select({ id: t.agentRuns.id }).from(t.agentRuns);
    const statsRes = await get(`/agents/${agentId}/stats?${RANGE}`);
    const perfRes = await get(`/agents/performance?${RANGE}`);
    expect([statsRes.statusCode, perfRes.statusCode]).toEqual([200, 200]);
    const { period, ...stats } = statsRes.json<AgentStats>();
    const perf = perfRes.json<AgentPerf>();

    expect(perf.period).toEqual(period);
    expect(perf.agents.find((a) => a.agent_id === agentId)).toEqual(stats);
    // Several findings on one run must not multiply that run or its cost.
    expect(stats).toMatchObject({
      runs: 3,
      ci_runs: 1,
      total_cost_usd: 0.17,
      avg_latency_ms: 4000,
      findings_total: 3,
      findings_by_severity: { CRITICAL: 1, WARNING: 2, SUGGESTION: 0 },
      accepted: 1,
      dismissed: 1,
      pending: 1,
      accept_rate: 0.5,
      accept_sample: 'low',
      last_run_at: '2020-05-04T00:00:00.000Z',
    });

    expect(perf.summary).toMatchObject({ runs: 4, total_cost_usd: 0.47, deleted_agent_runs: 1 });
    expect(perf.summary.most_active?.agent_id).toBe(agentId);
    const sum = (s: { value: number }[]) => s.reduce((n, x) => n + x.value, 0);
    expect(sum(perf.cost_by_agent)).toBeCloseTo(0.47, 9);
    expect(sum(perf.summary.cost_by_model)).toBeCloseTo(0.47, 9);

    expect(llm.calls).toHaveLength(0);
    expect(await pg.handle.db.select({ id: t.agentRuns.id }).from(t.agentRuns)).toHaveLength(runsBefore.length);
  });

  it('answers 404 for an unknown agent and 422 for a bad period', async () => {
    expect((await get('/agents/11111111-1111-4111-8111-111111111111/stats')).statusCode).toBe(404);
    expect((await get('/agents/performance?days=7')).statusCode).toBe(422);
    expect((await get(`/agents/performance?from=${TO}&to=${FROM}`)).statusCode).toBe(422);
  });
});
