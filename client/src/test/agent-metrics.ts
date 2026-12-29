import type { AgentMetrics } from "@devdigest/shared";

/** One agent's metrics for tests: 4 done runs, 8 of 10 decisions accepted. */
export function agentMetrics(over: Partial<AgentMetrics> = {}): AgentMetrics {
  return {
    agent_id: "ag1",
    agent_name: "Security Reviewer",
    previous_accept_rate: null,
    runs: 4,
    runs_by_status: { done: 4, failed: 0, cancelled: 0 },
    ci_runs: 0,
    runs_with_cost: 4,
    total_cost_usd: 0.4,
    avg_cost_usd: 0.1,
    avg_latency_ms: 6200,
    findings_total: 12,
    findings_by_severity: { CRITICAL: 2, WARNING: 7, SUGGESTION: 3 },
    accepted: 8,
    dismissed: 2,
    pending: 2,
    accept_rate: 0.8,
    accept_sample: "enough",
    last_run_at: "2026-12-29T08:00:00.000Z",
    cost_by_model: [{ id: "gpt-4.1", label: "gpt-4.1", value: 0.4, runs: 4 }],
    trend: [1, 3].map((value, i) => ({ label: `2026-12-0${i + 1}T00:00:00.000Z`, value })),
    ...over,
  };
}

/** The metrics of an agent with no run in the period. */
export function idleMetrics(over: Partial<AgentMetrics> = {}): AgentMetrics {
  return agentMetrics({
    runs: 0,
    runs_by_status: { done: 0, failed: 0, cancelled: 0 },
    runs_with_cost: 0,
    total_cost_usd: null,
    avg_cost_usd: null,
    avg_latency_ms: null,
    findings_total: 0,
    findings_by_severity: { CRITICAL: 0, WARNING: 0, SUGGESTION: 0 },
    accepted: 0,
    dismissed: 0,
    pending: 0,
    accept_rate: null,
    accept_sample: "none",
    last_run_at: null,
    cost_by_model: [],
    trend: [],
    ...over,
  });
}
