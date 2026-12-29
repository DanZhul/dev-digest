import type { AgentPerf, AgentStats, PerfPeriodQuery } from '@devdigest/shared';
import { NotFoundError } from '../../platform/errors.js';
import { agentMetrics, buildPerformance, previousPeriod, resolvePeriod } from './domain.js';
import type { AgentDirectory, RunFactReader } from './ports.js';

/** Read-only aggregates of stored runs and findings. It has no LLM and no writer. */
export class AgentPerformanceService {
  constructor(private deps: { runs: RunFactReader; agents: AgentDirectory; now: () => Date }) {}

  async stats(workspaceId: string, agentId: string, query: PerfPeriodQuery): Promise<AgentStats> {
    const agent = await this.deps.agents.getById(workspaceId, agentId);
    if (!agent) throw new NotFoundError('Agent not found');
    const period = resolvePeriod(query, this.deps.now());
    const [runs, previous] = await Promise.all([
      this.deps.runs.finishedRuns(workspaceId, period, agentId),
      this.deps.runs.finishedRuns(workspaceId, previousPeriod(period), agentId),
    ]);
    return {
      ...agentMetrics(agent, runs, previous, period),
      period: { from: period.from.toISOString(), to: period.to.toISOString() },
    };
  }

  async performance(workspaceId: string, query: PerfPeriodQuery): Promise<AgentPerf> {
    const period = resolvePeriod(query, this.deps.now());
    const [agents, runs, previous] = await Promise.all([
      this.deps.agents.list(workspaceId),
      this.deps.runs.finishedRuns(workspaceId, period),
      this.deps.runs.finishedRuns(workspaceId, previousPeriod(period)),
    ]);
    return buildPerformance(agents, runs, previous, period);
  }
}
