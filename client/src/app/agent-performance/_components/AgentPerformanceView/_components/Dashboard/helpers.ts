import type { RunMetrics } from "@devdigest/shared";

/** Change of total cost against the previous period; null when either is unknown. */
export function costChange(total: number | null, previous: number | null): number | null {
  return total === null || previous === null ? null : total - previous;
}

/** True when the cost did not grow. */
export function isSaving(change: number): boolean {
  return change <= 0;
}

/** The accept rate as the 0–100 score of the ring; null while the sample is too small to rate. */
export function ringScore({ accept_rate, accept_sample }: Pick<RunMetrics, "accept_rate" | "accept_sample">): number | null {
  return accept_rate === null || accept_sample !== "enough" ? null : Math.round(accept_rate * 100);
}
