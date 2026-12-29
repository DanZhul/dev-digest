/** Sortable columns, in display order; each is also a key under `agentPerformance.table`. */
export const COLUMNS = ["agent", "runs", "avgCost", "avgDuration", "accept", "lastRun"] as const;
export type SortKey = (typeof COLUMNS)[number];
export type SortDirection = "asc" | "desc";

export interface Sort {
  key: SortKey;
  direction: SortDirection;
}

/** Accept rate is the quality signal, so it orders the table first. */
export const DEFAULT_SORT: Sort = { key: "accept", direction: "desc" };
