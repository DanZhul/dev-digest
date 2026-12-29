import type { AgentMetrics } from "@devdigest/shared";
import type { Sort, SortKey } from "./constants";

function sortValue(a: AgentMetrics, key: Exclude<SortKey, "agent">): number | null {
  switch (key) {
    case "runs":
      return a.runs;
    case "avgCost":
      return a.avg_cost_usd;
    case "avgDuration":
      return a.avg_latency_ms;
    case "accept":
      return a.accept_rate;
    case "lastRun":
      return a.last_run_at === null ? null : Date.parse(a.last_run_at);
  }
}

/** Rows that stay below the others whichever way the column is sorted. */
function rank(a: AgentMetrics, key: Exclude<SortKey, "agent">): number {
  if (sortValue(a, key) === null) return 2;
  return key === "accept" && a.accept_sample !== "enough" ? 1 : 0;
}

/**
 * Sorted copy. Unknown values are always last; by accept rate, agents with too
 * few decisions come after every agent with enough. Tie: more runs, then name.
 */
export function sortAgents(agents: AgentMetrics[], { key, direction }: Sort): AgentMetrics[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...agents].sort((a, b) => {
    const byName = a.agent_name.localeCompare(b.agent_name);
    if (key === "agent") return sign * byName;
    return (
      rank(a, key) - rank(b, key) ||
      sign * ((sortValue(a, key) ?? 0) - (sortValue(b, key) ?? 0)) ||
      b.runs - a.runs ||
      byName
    );
  });
}

/** The sort after a click on `key`: flip the current column, else start a new one. */
export function nextSort(current: Sort, key: SortKey): Sort {
  if (current.key === key) return { key, direction: current.direction === "asc" ? "desc" : "asc" };
  return { key, direction: key === "agent" ? "asc" : "desc" };
}

/** The `aria-sort` of a column header; undefined for a column that is not sorted. */
export function ariaSort(sort: Sort, key: SortKey): "ascending" | "descending" | undefined {
  if (sort.key !== key) return undefined;
  return sort.direction === "asc" ? "ascending" : "descending";
}

/** False for an agent that did not run in the period: it has no metrics to show. */
export function hasRuns(agent: Pick<AgentMetrics, "runs">): boolean {
  return agent.runs > 0;
}
