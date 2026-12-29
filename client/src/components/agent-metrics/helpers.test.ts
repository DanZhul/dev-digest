import { describe, it, expect } from "vitest";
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
});
