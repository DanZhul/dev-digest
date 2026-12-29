import { describe, it, expect } from "vitest";
import { agentMetrics } from "@/test/agent-metrics";
import { ariaSort, hasRuns, nextSort, sortAgents } from "./helpers";

const rate = (agent_name: string, accept_rate: number | null, accept_sample: "none" | "low" | "enough", runs = 1) =>
  agentMetrics({ agent_id: agent_name, agent_name, accept_rate, accept_sample, runs });
const AGENTS = [
  rate("Lucky", 1, "low"),
  rate("Idle", null, "none", 0),
  rate("Fair", 0.5, "enough"),
  rate("Good", 0.8, "enough"),
  rate("Unlucky", 0, "low"),
];
const names = (list: typeof AGENTS) => list.map((a) => a.agent_name);

describe("sortAgents", () => {
  it("keeps small samples below the others, and no decisions last, in both directions", () => {
    expect(names(sortAgents(AGENTS, { key: "accept", direction: "desc" }))).toEqual(["Good", "Fair", "Lucky", "Unlucky", "Idle"]);
    expect(names(sortAgents(AGENTS, { key: "accept", direction: "asc" }))).toEqual(["Fair", "Good", "Unlucky", "Lucky", "Idle"]);
  });

  it("keeps an unknown cost last in both directions", () => {
    const list = [
      agentMetrics({ agent_name: "None", avg_cost_usd: null }),
      agentMetrics({ agent_name: "Cheap", avg_cost_usd: 0.01 }),
      agentMetrics({ agent_name: "Dear", avg_cost_usd: 0.5 }),
    ];
    expect(names(sortAgents(list, { key: "avgCost", direction: "asc" }))).toEqual(["Cheap", "Dear", "None"]);
    expect(names(sortAgents(list, { key: "avgCost", direction: "desc" }))).toEqual(["Dear", "Cheap", "None"]);
  });
});

describe("nextSort", () => {
  it("flips the same column and starts names ascending, numbers descending", () => {
    expect(nextSort({ key: "accept", direction: "desc" }, "accept").direction).toBe("asc");
    expect(nextSort({ key: "accept", direction: "desc" }, "agent").direction).toBe("asc");
    expect(nextSort({ key: "agent", direction: "asc" }, "runs").direction).toBe("desc");
  });
});

describe("ariaSort", () => {
  it("names the direction of the sorted column only", () => {
    expect(ariaSort({ key: "runs", direction: "asc" }, "runs")).toBe("ascending");
    expect(ariaSort({ key: "runs", direction: "desc" }, "runs")).toBe("descending");
    expect(ariaSort({ key: "runs", direction: "desc" }, "agent")).toBeUndefined();
  });
});

describe("hasRuns", () => {
  it("is false only for zero runs", () => {
    expect([hasRuns({ runs: 0 }), hasRuns({ runs: 1 })]).toEqual([false, true]);
  });
});
