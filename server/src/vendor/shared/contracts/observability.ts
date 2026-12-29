import { z } from 'zod';
import { Severity, Verdict } from './findings.js';
import { FindingRecord, ReviewRunTarget } from './review-api.js';

/**
 * A5 — Observability / Multi-agent contracts (L07).
 *
 * These are NEW contracts (A5 owns this file; the barrel re-exports it). They
 * sit alongside A2's `review-api.ts`:
 *   - MultiAgentRunRequest / MultiAgentRunStarted
 *                          POST /pulls/:id/multi-agent-runs (launch)
 *   - MultiAgentRun        GET /multi-agent-runs/:id and the latest read
 *   - AgentColumn          one agent's column in the multi-agent view
 *   - Conflict / ConflictTake  where agents disagree on the same file:line
 *   - AgentEstimate / AgentEstimatesQuery  GET /agents/estimates
 *   - RunMetrics / AgentMetrics / AgentStats   per-agent aggregates (GET /agents/:id/stats)
 *   - CuratorResult        the cross-session memory curator outcome
 *
 * The single-document run trace itself stays in `contracts/trace.ts` (RunTrace).
 */

// ---------------------------------------------------------------------------
// Multi-Agent Review
// ---------------------------------------------------------------------------

export const AgentColumnStatus = z.enum(['running', 'done', 'failed', 'cancelled', 'deleted']);
export type AgentColumnStatus = z.infer<typeof AgentColumnStatus>;

/** One agent's result column in the multi-agent review. */
export const AgentColumn = z.object({
  run_id: z.string(),
  agent_id: z.string(),
  agent_name: z.string(),
  provider: z.string().nullable(),
  model: z.string().nullable(),
  status: AgentColumnStatus,
  error: z.string().nullable(),
  verdict: Verdict.nullable(),
  score: z.number().int().nullable(),
  summary: z.string().nullable(),
  duration_ms: z.number().int().nullable(),
  cost_usd: z.number().nullable(),
  findings: z.array(FindingRecord),
});
export type AgentColumn = z.infer<typeof AgentColumn>;

/** A finding an agent flagged at a location, as listed inside a take. */
export const TakeFinding = z.object({
  id: z.string(),
  title: z.string(),
  severity: Severity,
  dismissed: z.boolean(),
});
export type TakeFinding = z.infer<typeof TakeFinding>;

/** One agent's stance on a location group. */
export const ConflictTake = z.object({
  agent_id: z.string(),
  agent_name: z.string(),
  kind: z.enum(['flagged', 'not_flagged', 'failed', 'cancelled', 'running', 'deleted']),
  /** Set for `flagged` only. */
  severity: Severity.nullable(),
  /** The take's most severe finding title; null unless flagged. */
  title: z.string().nullable(),
  /** Empty unless flagged. */
  findings: z.array(TakeFinding),
});
export type ConflictTake = z.infer<typeof ConflictTake>;

/**
 * One location group (file + overlapping lines). `conflict` is true when the
 * agents disagree (one flagged it and another that ran did not, or severities
 * diverge). Computed from persisted findings; not stored.
 */
export const Conflict = z.object({
  file: z.string(),
  /** Smallest start line in the group. */
  line: z.number().int(),
  title: z.string(),
  /** Most severe in the group. */
  severity: Severity,
  conflict: z.boolean(),
  takes: z.array(ConflictTake),
});
export type Conflict = z.infer<typeof Conflict>;

/** Response of GET /multi-agent-runs/:id and the latest multi-agent read. */
export const MultiAgentRun = z.object({
  id: z.string(),
  pr_id: z.string(),
  pr_number: z.number().int(),
  pr_title: z.string(),
  ran_at: z.string(),
  agent_count: z.number().int(),
  total_duration_ms: z.number().int().nullable(),
  total_cost_usd: z.number().nullable(),
  columns: z.array(AgentColumn),
  groups: z.array(Conflict),
});
export type MultiAgentRun = z.infer<typeof MultiAgentRun>;

/** Body of POST /pulls/:id/multi-agent-runs: up to 32 raw entries, 8 distinct agents. */
export const MultiAgentRunRequest = z.object({
  agent_ids: z
    .array(z.string().uuid())
    .min(1)
    .max(32)
    .refine((ids) => new Set(ids).size <= 8, { message: 'At most 8 distinct agents per run' }),
});
export type MultiAgentRunRequest = z.infer<typeof MultiAgentRunRequest>;

/** Response of the launch: one run per distinct agent. */
export const MultiAgentRunStarted = z.object({
  multi_agent_run_id: z.string(),
  runs: z.array(ReviewRunTarget),
});
export type MultiAgentRunStarted = z.infer<typeof MultiAgentRunStarted>;

export const EstimateBasis = z.enum(['this_pr', 'history', 'none']);
export type EstimateBasis = z.infer<typeof EstimateBasis>;

/** Expected duration and cost of one agent on a PR. */
export const AgentEstimate = z.object({
  agent_id: z.string(),
  duration_ms: z.number().int().nullable(),
  cost_usd: z.number().nullable(),
  basis: EstimateBasis,
  sample: z.number().int(),
  last_summary: z.string().nullable(),
});
export type AgentEstimate = z.infer<typeof AgentEstimate>;

/** Query of GET /agents/estimates: `agent_ids` is a comma-separated list. */
export const AgentEstimatesQuery = z.object({
  pr_id: z.string().uuid(),
  agent_ids: z.preprocess(
    (v) =>
      typeof v === 'string'
        ? v
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : v,
    z.array(z.string().uuid()).min(1).max(50),
  ),
});
export type AgentEstimatesQuery = z.infer<typeof AgentEstimatesQuery>;

// ---------------------------------------------------------------------------
// Per-agent Stats (GET /agents/:id/stats)
// ---------------------------------------------------------------------------

/** A single (date, value) point for a sparkline/trend. */
export const StatPoint = z.object({ label: z.string(), value: z.number() });
export type StatPoint = z.infer<typeof StatPoint>;

/** An accept rate over fewer decisions than this is marked as a low sample. */
export const MIN_ACCEPT_DECISIONS = 5;

/** The longest custom period of Stats and Agent Performance, in days. */
export const MAX_PERF_PERIOD_DAYS = 366;

const DAY_MS = 86_400_000;

/**
 * Query of GET /agents/:id/stats and GET /agents/performance: `days` (the last
 * 1 or 30 × 24 h, default 30), or a custom half-open range `from` ≤ run < `to`.
 */
export const PerfPeriodQuery = z
  .object({
    days: z.enum(['1', '30']).optional(),
    from: z.string().datetime({ offset: true }).optional(),
    to: z.string().datetime({ offset: true }).optional(),
  })
  .superRefine((q, ctx) => {
    const issue = (field: 'days' | 'from' | 'to', message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });
    if ((q.from === undefined) !== (q.to === undefined)) {
      return issue(q.from === undefined ? 'from' : 'to', 'from and to go together');
    }
    if (q.from === undefined || q.to === undefined) return;
    if (q.days !== undefined) return issue('days', 'use either days or from/to');
    // The datetime check accepts offsets that do not exist, such as +99:99.
    if (Number.isNaN(Date.parse(q.from))) return issue('from', 'from is not a real instant');
    if (Number.isNaN(Date.parse(q.to))) return issue('to', 'to is not a real instant');
    // Years Postgres cannot take as an ISO string: 0 (the period before this one starts up to a year earlier) and 10000.
    if (Date.parse(q.from) < Date.UTC(100, 0, 1)) return issue('from', 'from is too early');
    if (Date.parse(q.to) >= Date.UTC(10_000, 0, 1)) return issue('to', 'to is too late');
    const length = Date.parse(q.to) - Date.parse(q.from);
    if (length <= 0) return issue('from', 'from must be before to');
    // One extra hour: a local-day range may contain a daylight-saving change.
    if (length > MAX_PERF_PERIOD_DAYS * DAY_MS + 3_600_000) issue('to', `at most ${MAX_PERF_PERIOD_DAYS} days`);
  });
export type PerfPeriodQuery = z.infer<typeof PerfPeriodQuery>;

/** The resolved half-open period, as ISO instants. */
export const PerfPeriod = z.object({ from: z.string(), to: z.string() });
export type PerfPeriod = z.infer<typeof PerfPeriod>;

/** `none`: no decision · `low`: fewer than MIN_ACCEPT_DECISIONS · `enough`. */
export const AcceptSample = z.enum(['none', 'low', 'enough']);
export type AcceptSample = z.infer<typeof AcceptSample>;

/** One part of a cost breakdown. `id` null: deleted agents, or runs with no recorded model. */
export const PerfCostSegment = z.object({
  id: z.string().nullable(),
  label: z.string().nullable(),
  value: z.number(),
  runs: z.number().int(),
});
export type PerfCostSegment = z.infer<typeof PerfCostSegment>;

/**
 * What a set of finished runs adds up to. The same shape and rules serve one
 * agent (Stats), a dashboard row and the dashboard totals.
 */
export const RunMetrics = z.object({
  /** Finished runs (done, failed, cancelled), local and CI. */
  runs: z.number().int(),
  runs_by_status: z.object({
    done: z.number().int(),
    failed: z.number().int(),
    cancelled: z.number().int(),
  }),
  ci_runs: z.number().int(),
  /** Runs whose cost is known: the denominator of `avg_cost_usd`. */
  runs_with_cost: z.number().int(),
  /** Sum of the known costs as DevDigest recorded them, not billing data; null when none is known. */
  total_cost_usd: z.number().nullable(),
  avg_cost_usd: z.number().nullable(),
  /** Over `done` runs only. */
  avg_latency_ms: z.number().nullable(),
  findings_total: z.number().int(),
  findings_by_severity: z.object({
    CRITICAL: z.number().int(),
    WARNING: z.number().int(),
    SUGGESTION: z.number().int(),
  }),
  accepted: z.number().int(),
  dismissed: z.number().int(),
  pending: z.number().int(),
  /** accepted / (accepted + dismissed), 0..1; null with no decision. */
  accept_rate: z.number().nullable(),
  accept_sample: AcceptSample,
  last_run_at: z.string().nullable(),
  cost_by_model: z.array(PerfCostSegment),
  /** Runs per equal slice of the period (oldest→newest); `label` is the slice start. */
  trend: z.array(StatPoint),
});
export type RunMetrics = z.infer<typeof RunMetrics>;

/** One agent's metrics; also a row of the dashboard, so the two cannot drift. */
export const AgentMetrics = RunMetrics.extend({
  agent_id: z.string(),
  agent_name: z.string(),
  /** Accept rate of the previous period of equal length; null unless both samples are `enough`. */
  previous_accept_rate: z.number().nullable(),
});
export type AgentMetrics = z.infer<typeof AgentMetrics>;

/** Response of GET /agents/:id/stats. */
export const AgentStats = AgentMetrics.extend({ period: PerfPeriod });
export type AgentStats = z.infer<typeof AgentStats>;

// ---------------------------------------------------------------------------
// Cross-session memory curator
// ---------------------------------------------------------------------------

/** A merge the curator performed (or would perform in dry-run). */
export const CuratorMerge = z.object({
  kept_id: z.string(),
  merged_ids: z.array(z.string()),
  content: z.string(),
  similarity: z.number(),
});
export type CuratorMerge = z.infer<typeof CuratorMerge>;

export const CuratorResult = z.object({
  scanned: z.number().int(),
  merges: z.array(CuratorMerge),
  removed: z.number().int(),
  dry_run: z.boolean(),
});
export type CuratorResult = z.infer<typeof CuratorResult>;
