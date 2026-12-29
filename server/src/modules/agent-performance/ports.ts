import type { AgentRef, Period, RunFact } from './domain.js';

/** Reads finished runs with their finding counts. */
export interface RunFactReader {
  /** Runs of the period in the workspace; only `agentId`'s when it is given. */
  finishedRuns(workspaceId: string, period: Period, agentId?: string): Promise<RunFact[]>;
}

/** Agent names, owned by the agents module. */
export interface AgentDirectory {
  list(workspaceId: string): Promise<AgentRef[]>;
  getById(workspaceId: string, id: string): Promise<AgentRef | undefined>;
}
