/* hooks/agent-performance.ts — saved-run aggregates: the Agent Performance
   dashboard and one agent's Stats. Reads only; nothing here starts a review.
   A null query (an invalid custom range) sends no request. */
"use client";

import { useQuery } from "@tanstack/react-query";
import type { AgentPerf, AgentStats, PerfPeriodQuery } from "@devdigest/shared";
import { api } from "../api";
import { queryKeys } from "./query-keys";

function search(query: PerfPeriodQuery): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) sp.set(key, value);
  }
  return sp.toString();
}

export function useAgentPerformance(query: PerfPeriodQuery | null) {
  return useQuery({
    queryKey: queryKeys.agentPerformance(query),
    queryFn: () => api.get<AgentPerf>(`/agents/performance?${search(query ?? {})}`),
    enabled: query !== null,
  });
}

export function useAgentStats(agentId: string, query: PerfPeriodQuery | null) {
  return useQuery({
    queryKey: queryKeys.agentStats(agentId, query),
    queryFn: () => api.get<AgentStats>(`/agents/${agentId}/stats?${search(query ?? {})}`),
    enabled: query !== null,
  });
}
