/* run-metrics.ts — rules about a period's run metrics, for the dashboard, its
   table and the agent Stats tab. */
import type { RunMetrics } from "@devdigest/shared";

/** False when nothing ran in the period: there are no metrics to show. */
export function hasRuns(metrics: Pick<RunMetrics, "runs">): boolean {
  return metrics.runs > 0;
}
