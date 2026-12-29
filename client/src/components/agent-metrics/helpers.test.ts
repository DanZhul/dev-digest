import { describe, it, expect } from "vitest";
import { SEGMENT_COLORS } from "./constants";
import { acceptColor, acceptTrend, donutSegments } from "./helpers";

describe("agent-metrics helpers", () => {
  it("colours a rate only when the sample is large enough", () => {
    expect(acceptColor(1, "low")).toBe("var(--text-secondary)");
    expect(acceptColor(0.6, "enough")).toBe("var(--ok)");
    expect(acceptColor(0.41, "enough")).toBe("var(--warn)");
    expect(acceptColor(0.1, "enough")).toBe("var(--crit)");
  });

  it("gives a trend only for a visible change with a known previous rate", () => {
    expect(acceptTrend(0.8, 0.7)).toBe("up");
    expect(acceptTrend(0.6, 0.7)).toBe("down");
    expect(acceptTrend(0.701, 0.7)).toBeNull();
    expect(acceptTrend(0.8, null)).toBeNull();
  });

  it("names the segment without an id", () => {
    const [seg] = donutSegments([{ id: null, label: null, value: 1, runs: 2 }], "Deleted agents");
    expect(seg).toEqual({ label: "Deleted agents", value: 1, color: "var(--stale)" });
  });

  it("colours named segments by position and repeats after the last colour", () => {
    const named = Array.from({ length: SEGMENT_COLORS.length + 1 }, (_, i) => ({ id: `a${i}`, label: `Agent ${i}`, value: 1, runs: 1 }));
    const segments = donutSegments(named, "Deleted agents");
    expect(segments.map((seg) => seg.label)).toEqual(named.map((seg) => seg.label));
    expect(segments.map((seg) => seg.color)).toEqual([...SEGMENT_COLORS, SEGMENT_COLORS[0]]);
  });
});
