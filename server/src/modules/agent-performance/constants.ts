/** Period used when the query names none, in days. */
export const DEFAULT_PERIOD_DAYS = 30;

export const DAY_MS = 86_400_000;

/** Points of the runs trend: the period is cut into this many equal slices. */
export const TREND_POINTS = 10;

/** Statuses of a run that has ended; `running` rows are never aggregated. */
export const FINISHED_STATUSES = ['done', 'failed', 'cancelled'] as const;
export type FinishedStatus = (typeof FINISHED_STATUSES)[number];
