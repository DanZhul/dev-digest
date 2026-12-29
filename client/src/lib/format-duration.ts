/** A duration in seconds with one decimal: `8.2s`; an unknown one is "—". */
export function formatSeconds(ms: number | null): string {
  if (ms === null) return "—";
  return `${(ms / 1000).toFixed(1)}s`;
}
