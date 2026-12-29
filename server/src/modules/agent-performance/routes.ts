import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { AgentPerf, AgentStats, PerfPeriodQuery } from '@devdigest/shared';
import { getContext } from '../_shared/context.js';
import { IdParams } from '../_shared/schemas.js';
import { AgentPerformanceRepository } from './repository.js';
import { AgentPerformanceService } from './service.js';

/**
 * agent-performance module. Reads stored runs and findings; no model call, no write.
 *   GET /agents/performance?days=1|30 | from&to  → totals, one row per agent, cost breakdowns
 *   GET /agents/:id/stats?days=1|30 | from&to    → the same metrics for one agent
 */
export default async function agentPerformanceRoutes(appBase: FastifyInstance) {
  const app = appBase.withTypeProvider<ZodTypeProvider>();
  const { container } = app;
  const service = new AgentPerformanceService({
    runs: new AgentPerformanceRepository(container.db),
    agents: container.agentsRepo,
    now: () => new Date(),
  });

  // A static segment: Fastify matches it before the agents module's `/agents/:id`.
  app.get(
    '/agents/performance',
    { schema: { querystring: PerfPeriodQuery, response: { 200: AgentPerf } } },
    async (req) => {
      const { workspaceId } = await getContext(container, req);
      return service.performance(workspaceId, req.query);
    },
  );

  app.get(
    '/agents/:id/stats',
    { schema: { params: IdParams, querystring: PerfPeriodQuery, response: { 200: AgentStats } } },
    async (req) => {
      const { workspaceId } = await getContext(container, req);
      return service.stats(workspaceId, req.params.id, req.query);
    },
  );
}
