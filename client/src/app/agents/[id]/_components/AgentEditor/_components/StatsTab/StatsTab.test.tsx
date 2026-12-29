import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { ApiErrorReply, mockApi, renderWithProviders } from "@/test/render";
import { agentMetrics, idleMetrics } from "@/test/agent-metrics";
import { StatsTab } from "./StatsTab";

const nav = vi.hoisted(() => ({ query: "tab=stats", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/agents/ag1",
  useRouter: () => ({ replace: nav.replace }),
  useSearchParams: () => new URLSearchParams(nav.query),
}));
const period = { from: "2026-11-29T00:00:00.000Z", to: "2026-12-29T00:00:00.000Z" };

beforeEach(() => nav.replace.mockClear());

describe("StatsTab", () => {
  it("shows the agent's metrics and changes the period without leaving the tab", async () => {
    mockApi(() => ({ ...agentMetrics(), period }));
    renderWithProviders(<StatsTab agentId="ag1" />);
    expect(within(await screen.findByRole("region", { name: "Total runs (30d)" })).getByText("4")).toBeInTheDocument();
    expect(screen.getByText(/^Last run/)).toHaveTextContent(/ago|just now/);
    expect(within(screen.getByRole("region", { name: "Avg duration" })).getByText("6.2s")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Accept rate" })).getByText("8 of 10")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Period"), { target: { value: "1d" } });
    expect(nav.replace).toHaveBeenCalledWith("/agents/ag1?tab=stats&period=1d");
  });

  it("has its own empty and error states, without metric tiles", async () => {
    mockApi(() => ({ ...idleMetrics(), period }));
    const view = renderWithProviders(<StatsTab agentId="ag1" />);
    expect(await screen.findByText("This agent has no runs in this period")).toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    view.unmount();

    mockApi(() => new ApiErrorReply(500, { error: { code: "internal", message: "boom" } }));
    renderWithProviders(<StatsTab agentId="ag1" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load this agent’s stats");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});
