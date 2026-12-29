/* perf-period.ts — the period of Agent Performance and the agent Stats tab: its
   URL form (`?period=1d|30d|custom&from=&to=`, local calendar days, both ends
   included) and its API form (exact instants, end excluded). */
import { MAX_PERF_PERIOD_DAYS, type PerfPeriodQuery } from "@devdigest/shared";

export const PERIOD_KINDS = ["1d", "30d", "custom"] as const;
export type PeriodKind = (typeof PERIOD_KINDS)[number];
const DEFAULT_KIND: PeriodKind = "30d";
/** Days a new custom range starts with. */
const DEFAULT_CUSTOM_DAYS = 7;
const DAY_MS = 86_400_000;

export interface PerfPeriodFilter {
  kind: PeriodKind;
  /** `YYYY-MM-DD`; empty unless `kind` is `custom`. */
  from: string;
  to: string;
}

export type RangeError = "incomplete" | "reversed" | "tooLong";

type ParamReader = { get(name: string): string | null };

/** Local midnight of a `YYYY-MM-DD` day, moved by `plusDays`; null when it is not a real day. */
function localDay(day: string, plusDays = 0): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (y < 1000 || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  date.setDate(d + plusDays);
  return date;
}

function dayString(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Why a custom range cannot be used, or null when it can. */
export function rangeError(from: string, to: string): RangeError | null {
  const start = localDay(from);
  const end = localDay(to, 1);
  if (!start || !end) return "incomplete";
  if (start >= end) return "reversed";
  return Math.round((end.getTime() - start.getTime()) / DAY_MS) > MAX_PERF_PERIOD_DAYS ? "tooLong" : null;
}

/** The last seven days, today included. */
export function defaultCustomRange(now = new Date()): PerfPeriodFilter {
  const start = new Date(now);
  start.setDate(start.getDate() - (DEFAULT_CUSTOM_DAYS - 1));
  return { kind: "custom", from: dayString(start), to: dayString(now) };
}

/** The period after picking `value` in the select; an unknown value keeps the current kind. */
export function periodForKind(value: string, current: PeriodKind, now = new Date()): PerfPeriodFilter {
  const kind = PERIOD_KINDS.find((k) => k === value) ?? current;
  return kind === "custom" ? defaultCustomRange(now) : { kind, from: "", to: "" };
}

/** Read the period from the URL; an unknown one is the last 30 days. */
export function parsePeriod(params: ParamReader): PerfPeriodFilter {
  const kind = PERIOD_KINDS.find((k) => k === params.get("period")) ?? DEFAULT_KIND;
  if (kind !== "custom") return { kind, from: "", to: "" };
  return { kind, from: params.get("from") ?? "", to: params.get("to") ?? "" };
}

/** `current` with the period written into it; other parameters stay. No leading `?`. */
export function withPeriod(period: PerfPeriodFilter, current = ""): string {
  const sp = new URLSearchParams(current);
  for (const key of ["period", "from", "to"]) sp.delete(key);
  if (period.kind !== DEFAULT_KIND) sp.set("period", period.kind);
  if (period.kind === "custom") {
    sp.set("from", period.from);
    sp.set("to", period.to);
  }
  return sp.toString();
}

/** The API query of a period; null when a custom range is not valid. */
export function toPerfQuery(period: PerfPeriodFilter): PerfPeriodQuery | null {
  if (period.kind === "1d") return { days: "1" };
  if (period.kind === "30d") return { days: "30" };
  const start = localDay(period.from);
  const end = localDay(period.to, 1);
  if (!start || !end || rangeError(period.from, period.to)) return null;
  return { from: start.toISOString(), to: end.toISOString() };
}

/** An agent's Stats tab over the same period. */
export function agentStatsHref(agentId: string, period: PerfPeriodFilter): string {
  return `/agents/${agentId}?${withPeriod(period, "tab=stats")}`;
}
