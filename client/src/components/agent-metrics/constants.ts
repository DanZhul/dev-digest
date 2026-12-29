/** Accept rates at or above these read as good and as fair. */
export const GOOD_ACCEPT_RATE = 0.6;
export const FAIR_ACCEPT_RATE = 0.4;

/** Donut colours in segment order; they repeat after the last one. */
export const SEGMENT_COLORS = [
  "var(--accent)",
  "var(--ok)",
  "var(--warn)",
  "var(--crit)",
  "var(--accent-text)",
  "color-mix(in srgb, var(--ok) 45%, var(--text-primary))",
  "color-mix(in srgb, var(--warn) 45%, var(--text-primary))",
  "color-mix(in srgb, var(--crit) 45%, var(--text-primary))",
];
/** Deleted agents, and runs with no recorded model. */
export const UNKNOWN_SEGMENT_COLOR = "var(--stale)";

export const SEVERITIES = ["CRITICAL", "WARNING", "SUGGESTION"] as const;
export const RUN_STATUSES = ["done", "failed", "cancelled"] as const;
