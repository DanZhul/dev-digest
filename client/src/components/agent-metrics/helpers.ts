import type { DonutSegment } from "@devdigest/ui";
import type { AcceptSample, PerfCostSegment } from "@devdigest/shared";
import { FAIR_ACCEPT_RATE, GOOD_ACCEPT_RATE, SEGMENT_COLORS, UNKNOWN_SEGMENT_COLOR } from "./constants";

/** Colour of an accept rate; a small sample stays neutral, so it does not read as a verdict. */
export function acceptColor(rate: number, sample: AcceptSample): string {
  if (sample !== "enough") return "var(--text-secondary)";
  if (rate >= GOOD_ACCEPT_RATE) return "var(--ok)";
  return rate >= FAIR_ACCEPT_RATE ? "var(--warn)" : "var(--crit)";
}

/** Direction against the previous period; null when unknown or the same whole percent. */
export function acceptTrend(rate: number | null, previous: number | null): "up" | "down" | null {
  if (rate === null || previous === null) return null;
  const change = Math.round(rate * 100) - Math.round(previous * 100);
  if (change === 0) return null;
  return change > 0 ? "up" : "down";
}

/** Donut segments; `unknown` names the segment that has no id. */
export function donutSegments(segments: PerfCostSegment[], unknown: string): DonutSegment[] {
  return segments.map((seg, i) => ({
    label: seg.label ?? unknown,
    value: seg.value,
    color: seg.id === null ? UNKNOWN_SEGMENT_COLOR : (SEGMENT_COLORS[i % SEGMENT_COLORS.length] ?? UNKNOWN_SEGMENT_COLOR),
  }));
}
