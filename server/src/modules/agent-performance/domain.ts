/**
 * Aggregation rules of Stats and Agent Performance (pure). Both screens fold
 * the same rows with `aggregateRuns`, so their numbers cannot differ.
 * Rules: server/specs/M8-agent-performance.md.
 */
import { MIN_ACCEPT_DECISIONS } from '@devdigest/shared';
import type {
  AcceptSample,
  AgentMetrics,
  AgentPerf,
  PerfCostSegment,
  PerfPeriodQuery,
  RunMetrics,
} from '@devdigest/shared';
import { DAY_MS, DEFAULT_PERIOD_DAYS, TREND_POINTS } from './constants.js';

/** Statuses of a run that has ended; `running` rows are never aggregated. */
export type FinishedStatus = 'done' | 'failed' | 'cancelled';

/** Half-open: `from` ≤ run < `to`. */
export interface Period {
  from: Date;
  to: Date;
}

/** One finished run with the counts of its stored findings. */
export interface RunFact {
  /** Null when the agent was deleted. */
  agentId: string | null;
  ranAt: Date;
  status: FinishedStatus;
  source: 'local' | 'ci';
  model: string | null;
  durationMs: number | null;
  costUsd: number | null;
  findings: number;
  critical: number;
  warning: number;
  suggestion: number;
  accepted: number;
  dismissed: number;
}

export interface AgentRef {
  id: string;
  name: string;
}

export function resolvePeriod(query: PerfPeriodQuery, now: Date): Period {
  if (query.from !== undefined && query.to !== undefined) {
    return { from: new Date(query.from), to: new Date(query.to) };
  }
  const days = query.days === undefined ? DEFAULT_PERIOD_DAYS : Number(query.days);
  return { from: new Date(now.getTime() - days * DAY_MS), to: now };
}

/** The period of equal length that ends where `period` starts. */
export function previousPeriod(period: Period): Period {
  const length = period.to.getTime() - period.from.getTime();
  return { from: new Date(period.from.getTime() - length), to: period.from };
}

export function acceptSample(decisions: number): AcceptSample {
  if (decisions === 0) return 'none';
  return decisions < MIN_ACCEPT_DECISIONS ? 'low' : 'enough';
}

const total = (values: number[]): number => values.reduce((a, b) => a + b, 0);
/** Drops binary noise such as 0.30000000000000004. */
const usd = (value: number): number => Number(value.toFixed(10));
const knownCosts = (runs: RunFact[]): number[] => runs.flatMap((r) => (r.costUsd === null ? [] : [r.costUsd]));

/** Cost per `key`, dearest first. A key whose runs have no known cost is left out. */
function costSegments(
  runs: RunFact[],
  key: (run: RunFact) => string | null,
  label: (key: string) => string,
): PerfCostSegment[] {
  const groups = new Map<string | null, RunFact[]>();
  for (const run of runs) {
    const k = key(run);
    const group = groups.get(k);
    if (group) group.push(run);
    else groups.set(k, [run]);
  }
  return [...groups]
    .flatMap(([id, group]) => {
      const costs = knownCosts(group);
      if (costs.length === 0) return [];
      return [{ id, label: id === null ? null : label(id), value: usd(total(costs)), runs: group.length }];
    })
    .sort((a, b) => b.value - a.value);
}

function trendOf(runs: RunFact[], period: Period): RunMetrics['trend'] {
  const start = period.from.getTime();
  const slice = (period.to.getTime() - start) / TREND_POINTS;
  const counts = Array.from({ length: TREND_POINTS }, () => 0);
  for (const run of runs) {
    const i = Math.min(TREND_POINTS - 1, Math.max(0, Math.floor((run.ranAt.getTime() - start) / slice)));
    counts[i] = (counts[i] ?? 0) + 1;
  }
  return counts.map((value, i) => ({ label: new Date(start + i * slice).toISOString(), value }));
}

/** The one definition of every metric, for any set of finished runs. */
export function aggregateRuns(runs: RunFact[], period: Period): RunMetrics {
  const costs = knownCosts(runs);
  const durations = runs.flatMap((r) => (r.status === 'done' && r.durationMs !== null ? [r.durationMs] : []));
  const count = (status: FinishedStatus) => runs.filter((r) => r.status === status).length;
  const accepted = total(runs.map((r) => r.accepted));
  const dismissed = total(runs.map((r) => r.dismissed));
  const decisions = accepted + dismissed;
  const findings = total(runs.map((r) => r.findings));
  const last = runs.reduce<Date | null>((max, r) => (max === null || r.ranAt > max ? r.ranAt : max), null);
  return {
    runs: runs.length,
    runs_by_status: { done: count('done'), failed: count('failed'), cancelled: count('cancelled') },
    ci_runs: runs.filter((r) => r.source === 'ci').length,
    runs_with_cost: costs.length,
    total_cost_usd: costs.length > 0 ? usd(total(costs)) : null,
    avg_cost_usd: costs.length > 0 ? usd(total(costs) / costs.length) : null,
    avg_latency_ms: durations.length > 0 ? total(durations) / durations.length : null,
    findings_total: findings,
    findings_by_severity: {
      CRITICAL: total(runs.map((r) => r.critical)),
      WARNING: total(runs.map((r) => r.warning)),
      SUGGESTION: total(runs.map((r) => r.suggestion)),
    },
    accepted,
    dismissed,
    pending: findings - decisions,
    accept_rate: decisions > 0 ? accepted / decisions : null,
    accept_sample: acceptSample(decisions),
    last_run_at: last?.toISOString() ?? null,
    cost_by_model: costSegments(runs, (r) => r.model, (model) => model),
    trend: trendOf(runs, period),
  };
}

/** One agent's metrics from its runs of the period and of the previous one. */
export function agentMetrics(agent: AgentRef, runs: RunFact[], previous: RunFact[], period: Period): AgentMetrics {
  const metrics = aggregateRuns(runs, period);
  const before = aggregateRuns(previous, previousPeriod(period));
  const comparable = metrics.accept_sample === 'enough' && before.accept_sample === 'enough';
  return {
    ...metrics,
    agent_id: agent.id,
    agent_name: agent.name,
    previous_accept_rate: comparable ? before.accept_rate : null,
  };
}

/** Most runs; tie: the later last run, then the name. */
export function mostActive(agents: AgentMetrics[]): AgentMetrics | null {
  const ranked = agents
    .filter((a) => a.runs > 0)
    .sort(
      (a, b) =>
        b.runs - a.runs ||
        Date.parse(b.last_run_at ?? '') - Date.parse(a.last_run_at ?? '') ||
        a.agent_name.localeCompare(b.agent_name),
    );
  return ranked[0] ?? null;
}

/** The dashboard: totals over every run, one row per agent, and the cost split. */
export function buildPerformance(
  agents: AgentRef[],
  runs: RunFact[],
  previous: RunFact[],
  period: Period,
): AgentPerf {
  const names = new Map(agents.map((a) => [a.id, a.name]));
  // A run whose agent is not in the list (deleted meanwhile) counts as a deleted agent's.
  const owner = (r: RunFact) => (r.agentId !== null && names.has(r.agentId) ? r.agentId : null);
  const of = (list: RunFact[], id: string) => list.filter((r) => r.agentId === id);
  const rows = agents.map((a) => agentMetrics(a, of(runs, a.id), of(previous, a.id), period));
  const top = mostActive(rows);
  return {
    period: { from: period.from.toISOString(), to: period.to.toISOString() },
    summary: {
      ...aggregateRuns(runs, period),
      deleted_agent_runs: runs.filter((r) => owner(r) === null).length,
      previous_total_cost_usd: aggregateRuns(previous, previousPeriod(period)).total_cost_usd,
      most_active: top && {
        agent_id: top.agent_id,
        agent_name: top.agent_name,
        runs: top.runs,
        accept_rate: top.accept_rate,
        accept_sample: top.accept_sample,
      },
    },
    agents: rows,
    cost_by_agent: costSegments(runs, owner, (id) => names.get(id) ?? id),
  };
}
