import { describe, it, expect } from "vitest";
import { costChange, isSaving, ringScore } from "./helpers";

describe("AgentPerformanceView helpers", () => {
  it("compares costs only when both are known", () => {
    expect(costChange(1, 3)).toBe(-2);
    expect(costChange(null, 3)).toBeNull();
    expect(costChange(1, null)).toBeNull();
  });

  it("treats an equal or lower cost as a saving", () => {
    expect([isSaving(-1), isSaving(0), isSaving(1)]).toEqual([true, true, false]);
  });

  it("gives a ring score only for a large enough sample", () => {
    expect(ringScore({ accept_rate: 0.614, accept_sample: "enough" })).toBe(61);
    expect(ringScore({ accept_rate: 1, accept_sample: "low" })).toBeNull();
    expect(ringScore({ accept_rate: null, accept_sample: "none" })).toBeNull();
  });
});
