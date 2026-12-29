import { describe, it, expect } from "vitest";
import { PerfPeriodQuery } from "@devdigest/shared";
import { agentStatsHref, defaultCustomRange, parsePeriod, periodForKind, rangeError, toPerfQuery, withPeriod } from "./perf-period";

const custom = (from: string, to: string) => ({ kind: "custom" as const, from, to });

describe("perf-period", () => {
  it("round-trips through the URL and keeps other parameters", () => {
    const period = custom("2026-12-01", "2026-12-07");
    const qs = withPeriod(period, "tab=stats&period=1d");
    expect(qs).toBe("tab=stats&period=custom&from=2026-12-01&to=2026-12-07");
    expect(parsePeriod(new URLSearchParams(qs))).toEqual(period);
    expect(withPeriod({ kind: "30d", from: "", to: "" }, qs)).toBe("tab=stats");
  });

  it("links to the Stats tab over the same period", () => {
    expect(agentStatsHref("ag1", { kind: "30d", from: "", to: "" })).toBe("/agents/ag1?tab=stats");
    expect(agentStatsHref("ag1", custom("2026-12-01", "2026-12-07"))).toBe(
      "/agents/ag1?tab=stats&period=custom&from=2026-12-01&to=2026-12-07",
    );
  });

  it("falls back to 30 days for an unknown period", () => {
    expect(parsePeriod(new URLSearchParams("period=year")).kind).toBe("30d");
  });

  it("includes the whole last day of a custom range, in local time", () => {
    const query = toPerfQuery(custom("2026-12-01", "2026-12-01"));
    expect(query).toEqual({ from: new Date(2026, 11, 1).toISOString(), to: new Date(2026, 11, 2).toISOString() });
    expect(PerfPeriodQuery.safeParse(query).success).toBe(true);
  });

  it.each([
    ["", "2026-12-01", "incomplete"],
    ["2026-02-31", "2026-12-01", "incomplete"],
    ["2026-12-02", "2026-12-01", "reversed"],
    ["2025-01-01", "2026-12-01", "tooLong"],
    ["2026-01-01", "2026-12-31", null],
  ])("range %s – %s → %s", (from, to, error) => {
    expect(rangeError(from, to)).toBe(error);
    expect(toPerfQuery(custom(from, to)) === null).toBe(error !== null);
  });

  it("starts a custom range as the last seven days", () => {
    expect(defaultCustomRange(new Date(2026, 11, 29, 15))).toEqual(custom("2026-12-23", "2026-12-29"));
  });

  it("gives dates only to a picked custom range and ignores an unknown kind", () => {
    const now = new Date(2026, 11, 29, 15);
    expect(periodForKind("custom", "30d", now)).toEqual(custom("2026-12-23", "2026-12-29"));
    expect(periodForKind("1d", "custom", now)).toEqual({ kind: "1d", from: "", to: "" });
    expect(periodForKind("year", "30d", now)).toEqual({ kind: "30d", from: "", to: "" });
  });
});
