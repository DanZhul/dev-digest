import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { AgentPerf } from "@devdigest/shared";
import { ApiErrorReply, mockApi, renderWithProviders } from "@/test/render";
import { agentMetrics, idleMetrics } from "@/test/agent-metrics";
import { AgentPerformanceView } from "./AgentPerformanceView";

const nav = vi.hoisted(() => ({ query: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/agent-performance",
  useRouter: () => ({ replace: nav.replace }),
  useSearchParams: () => new URLSearchParams(nav.query),
}));

const LOW = agentMetrics({ agent_id: "ag2", agent_name: "Lucky Reviewer", accepted: 2, dismissed: 0, accept_rate: 1, accept_sample: "low" });
const IDLE = idleMetrics({ agent_id: "ag3", agent_name: "Idle Reviewer" });

function perf(over: Partial<AgentPerf["summary"]> = {}): AgentPerf {
  return {
    period: { from: "2026-11-29T00:00:00.000Z", to: "2026-12-29T00:00:00.000Z" },
    summary: {
      ...agentMetrics({ runs: 9, total_cost_usd: 1.1, runs_with_cost: 8, accepted: 10, dismissed: 2, accept_rate: 10 / 12 }),
      deleted_agent_runs: 1,
      previous_total_cost_usd: 2.3,
      most_active: { agent_id: "ag1", agent_name: "Security Reviewer", runs: 4, accept_rate: 0.8, accept_sample: "enough" },
      ...over,
    },
    agents: [LOW, IDLE, agentMetrics()],
    cost_by_agent: [
      { id: "ag1", label: "Security Reviewer", value: 0.7, runs: 4 },
      { id: null, label: null, value: 0.4, runs: 1 },
    ],
  };
}

const rowNames = () =>
  within(screen.getByRole("table", { name: "Performance by agent" }))
    .getAllByRole("link")
    .map((l) => l.getAttribute("aria-label")?.replace("View stats of ", ""));

beforeEach(() => {
  nav.query = "";
  nav.replace.mockClear();
});

describe("AgentPerformanceView", () => {
  it("shows the totals with their denominators, the estimate mark and the breakdown", async () => {
    mockApi(() => perf());
    renderWithProviders(<AgentPerformanceView />);
    const runs = await screen.findByRole("region", { name: "Total runs (30d)" });
    expect(runs).toHaveTextContent("9");
    expect(runs).toHaveTextContent("Includes 1 run of a deleted agent");
    const cost = screen.getByRole("region", { name: "Total cost (30d)" });
    expect(cost).toHaveTextContent("$1.100");
    expect(cost).toHaveTextContent("estimate");
    expect(cost).toHaveTextContent("Known for 8 of 9 runs");
    expect(cost).toHaveTextContent("−$1.200 vs previous period");
    expect(screen.getByRole("region", { name: "Avg accept rate" })).toHaveTextContent("83%10 of 12");
    expect(screen.getByRole("region", { name: "Most-active agent" })).toHaveTextContent("Security Reviewer4 runs");
    expect(screen.getByRole("region", { name: "By agent" })).toHaveTextContent("Deleted agents$0.400");
    expect(screen.getByText(/not reconciled with a provider invoice/)).toBeInTheDocument();
  });

  it("sorts, expands and refreshes with GET requests to the read route only", async () => {
    const calls = mockApi(() => perf());
    renderWithProviders(<AgentPerformanceView />);
    await screen.findByRole("table", { name: "Performance by agent" });
    // 100% of 2 decisions does not outrank 80% of 10.
    expect(rowNames()).toEqual(["Security Reviewer", "Lucky Reviewer", "Idle Reviewer"]);
    expect(screen.getByText("low sample")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Agent" }));
    expect(rowNames()).toEqual(["Idle Reviewer", "Lucky Reviewer", "Security Reviewer"]);
    fireEvent.click(screen.getByRole("button", { name: "Show details of Security Reviewer" }));
    expect(screen.getByText("2 critical · 7 warning · 3 suggestion")).toBeInTheDocument();
    expect(calls).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls.every((c) => c.method === "GET" && c.path === "/agents/performance")).toBe(true);
  });

  it("shows an agent without runs as 0 runs and dashes", async () => {
    mockApi(() => perf());
    renderWithProviders(<AgentPerformanceView />);
    await screen.findByRole("table", { name: "Performance by agent" });
    const row = screen.getByRole("link", { name: "View stats of Idle Reviewer" }).closest("tr")!;
    expect(within(row).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Idle Reviewer", "0", "—", "—", "—", "—", "View"]);
  });

  it("keeps the period in the URL, sends it and passes it to View", async () => {
    nav.query = "period=custom&from=2026-12-01&to=2026-12-07";
    mockApi(() => perf());
    renderWithProviders(<AgentPerformanceView />);
    expect(await screen.findByRole("link", { name: "View stats of Security Reviewer" })).toHaveAttribute(
      "href",
      "/agents/ag1?tab=stats&period=custom&from=2026-12-01&to=2026-12-07",
    );
    const url = new URL(String(vi.mocked(fetch).mock.calls[0]![0]));
    expect(url.searchParams.get("from")).toBe(new Date(2026, 11, 1).toISOString());
    expect(url.searchParams.get("to")).toBe(new Date(2026, 11, 8).toISOString());

    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-11-01" } });
    expect(screen.getByRole("alert")).toHaveTextContent("The start date is after the end date");
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-12-05" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(nav.replace).toHaveBeenCalledWith("/agent-performance?period=custom&from=2026-12-01&to=2026-12-05");
  });

  it("sends no request for an invalid range in the URL", () => {
    nav.query = "period=custom&from=2026-12-07&to=2026-12-01";
    const calls = mockApi(() => perf());
    renderWithProviders(<AgentPerformanceView />);
    expect(screen.getByText("This date range cannot be used")).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("shows no metric while loading, on an error, or for an empty period", async () => {
    mockApi(() => new ApiErrorReply(500, { error: { code: "internal", message: "database is down" } }));
    const failed = renderWithProviders(<AgentPerformanceView />);
    expect(screen.getByRole("status", { name: "Loading saved runs…" })).toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("database is down");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    failed.unmount();

    mockApi(() => perf({ runs: 0 }));
    renderWithProviders(<AgentPerformanceView />);
    expect(await screen.findByText("No agent runs in this period")).toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
