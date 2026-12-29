import { describe, it, expect } from "vitest";
import { hasRuns } from "./run-metrics";

describe("hasRuns", () => {
  it("is false only for zero runs", () => {
    expect([hasRuns({ runs: 0 }), hasRuns({ runs: 1 })]).toEqual([false, true]);
  });
});
