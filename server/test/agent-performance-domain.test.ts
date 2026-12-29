import { describe, it, expect } from 'vitest';
import { aggregateRuns, buildPerformance, mostActive, resolvePeriod, type RunFact } from '../src/modules/agent-performance/domain.js';

const PERIOD = { from: new Date('2026-12-01T00:00:00Z'), to: new Date('2026-12-11T00:00:00Z') };
const A = { id: 'a', name: 'Alpha' };
const B = { id: 'b', name: 'Beta' };
const C = { id: 'c', name: 'Gamma' };

const run = (over: Partial<RunFact> = {}): RunFact => ({
  agentId: 'a',
  ranAt: new Date('2026-12-05T12:00:00Z'),
  status: 'done',
  source: 'local',
  model: 'm1',
  durationMs: 1000,
  costUsd: 0.1,
  findings: 0,
  critical: 0,
  warning: 0,
  suggestion: 0,
  accepted: 0,
  dismissed: 0,
  ...over,
});
const sum = (segments: { value: number }[]) => segments.reduce((n, s) => n + s.value, 0);

describe('aggregateRuns', () => {
  it('counts a failed run and its cost, but takes the duration from done runs only', () => {
    const m = aggregateRuns(
      [run({ durationMs: 2000 }), run({ status: 'failed', costUsd: 0.2, durationMs: 90_000 }), run({ status: 'cancelled', costUsd: null })],
      PERIOD,
    );
    expect(m.runs).toBe(3);
    expect(m.runs_by_status).toEqual({ done: 1, failed: 1, cancelled: 1 });
    expect(m.total_cost_usd).toBe(0.3);
    expect(m.runs_with_cost).toBe(2);
    expect(m.avg_cost_usd).toBe(0.15);
    expect(m.avg_latency_ms).toBe(2000);
  });

  it('divides accepted by decisions, not by findings, and marks fewer than 5 decisions as low', () => {
    const low = aggregateRuns([run({ findings: 10, accepted: 3, dismissed: 1 })], PERIOD);
    expect(low).toMatchObject({ accept_rate: 0.75, accept_sample: 'low', pending: 6 });
    expect(aggregateRuns([run({ findings: 5, accepted: 3, dismissed: 2 })], PERIOD).accept_sample).toBe('enough');
  });

  it('returns nulls, not zeros, when nothing is known', () => {
    expect(aggregateRuns([], PERIOD)).toMatchObject({
      runs: 0,
      total_cost_usd: null,
      avg_cost_usd: null,
      avg_latency_ms: null,
      accept_rate: null,
      accept_sample: 'none',
      last_run_at: null,
    });
  });

  it('puts each run in one slice of the trend', () => {
    const m = aggregateRuns([run({ ranAt: PERIOD.from }), run({ ranAt: new Date(PERIOD.to.getTime() - 1) })], PERIOD);
    expect(m.trend.map((p) => p.value)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  });
});

describe('buildPerformance', () => {
  const runs = [
    run({ costUsd: 0.1, findings: 8, accepted: 8 }),
    run({ costUsd: 0.2, status: 'failed' }),
    run({ agentId: 'b', model: 'm2', costUsd: 0.7, findings: 2, dismissed: 2 }),
    run({ agentId: 'b', model: null, source: 'ci', costUsd: 0.05 }),
    run({ agentId: 'b', costUsd: null }),
    run({ agentId: null, costUsd: 0.4 }),
  ];
  const perf = buildPerformance([A, B, C], runs, [run({ costUsd: 2 })], PERIOD);

  it('keeps total cost equal to the sum by agent and by model, deleted agents and unknown models included', () => {
    expect(perf.summary.total_cost_usd).toBe(1.45);
    expect(sum(perf.cost_by_agent)).toBeCloseTo(1.45, 9);
    expect(sum(perf.summary.cost_by_model)).toBeCloseTo(1.45, 9);
    expect(perf.cost_by_agent.map((s) => s.id)).toEqual(['b', null, 'a']);
    expect(perf.summary.cost_by_model.find((s) => s.id === null)).toMatchObject({ value: 0.05, label: null });
    expect(perf.summary.deleted_agent_runs).toBe(1);
    expect(perf.summary.previous_total_cost_usd).toBe(2);
  });

  it('pools decisions for the overall accept rate instead of averaging the agents', () => {
    expect(perf.summary.accept_rate).toBe(0.8); // 8 of 10; the mean of 100% and 0% would be 50%
  });

  it('names the agent with the most runs, and keeps an agent with none as an empty row', () => {
    expect(perf.summary.most_active).toMatchObject({ agent_id: 'b', runs: 3 });
    expect(perf.agents.find((a) => a.agent_id === 'c')).toMatchObject({ runs: 0, total_cost_usd: null, last_run_at: null });
  });
});

describe('mostActive', () => {
  it('breaks a tie by the later run and is null when no agent ran', () => {
    const later = run({ agentId: 'b', ranAt: new Date('2026-12-06T00:00:00Z') });
    expect(buildPerformance([A, B], [run(), later], [], PERIOD).summary.most_active?.agent_id).toBe('b');
    expect(mostActive([])).toBeNull();
  });
});

describe('previous accept rate', () => {
  it('is given only when both periods have enough decisions', () => {
    const enough = run({ findings: 5, accepted: 4, dismissed: 1 });
    const few = run({ findings: 2, accepted: 2 });
    expect(buildPerformance([A], [enough], [enough], PERIOD).agents[0]?.previous_accept_rate).toBe(0.8);
    expect(buildPerformance([A], [enough], [few], PERIOD).agents[0]?.previous_accept_rate).toBeNull();
    expect(buildPerformance([A], [few], [enough], PERIOD).agents[0]?.previous_accept_rate).toBeNull();
  });
});

describe('resolvePeriod', () => {
  const now = new Date('2026-12-29T10:00:00Z');
  it('defaults to 30 rolling days and keeps a custom range', () => {
    expect(resolvePeriod({}, now).from.toISOString()).toBe('2026-11-29T10:00:00.000Z');
    expect(resolvePeriod({ days: '1' }, now).from.toISOString()).toBe('2026-12-28T10:00:00.000Z');
    const custom = { from: '2026-12-01T00:00:00+02:00', to: '2026-12-02T00:00:00+02:00' };
    expect(resolvePeriod(custom, now).from.toISOString()).toBe('2026-11-30T22:00:00.000Z');
  });
});
