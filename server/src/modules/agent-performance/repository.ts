import { and, eq, gte, inArray, lt, sql, type SQL } from 'drizzle-orm';
import type { Db } from '../../db/client.js';
import * as t from '../../db/schema.js';
import { FINISHED_STATUSES, type FinishedStatus } from './constants.js';
import type { Period, RunFact } from './domain.js';
import type { RunFactReader } from './ports.js';

const countWhere = (condition: SQL) => sql<number>`count(${t.findings.id}) filter (where ${condition})`.mapWith(Number);

/** Read-only: this module owns no table. */
export class AgentPerformanceRepository implements RunFactReader {
  constructor(private db: Db) {}

  async finishedRuns(workspaceId: string, period: Period, agentId?: string): Promise<RunFact[]> {
    const rows = await this.db
      .select({
        agentId: t.agentRuns.agentId,
        ranAt: t.agentRuns.ranAt,
        status: t.agentRuns.status,
        source: t.agentRuns.source,
        model: t.agentRuns.model,
        durationMs: t.agentRuns.durationMs,
        costUsd: t.agentRuns.costUsd,
        findings: sql<number>`count(${t.findings.id})`.mapWith(Number),
        critical: countWhere(sql`${t.findings.severity} = 'CRITICAL'`),
        warning: countWhere(sql`${t.findings.severity} = 'WARNING'`),
        suggestion: countWhere(sql`${t.findings.severity} = 'SUGGESTION'`),
        accepted: countWhere(sql`${t.findings.acceptedAt} is not null`),
        // A finding holds one decision; accepted wins should a row ever hold both.
        dismissed: countWhere(sql`${t.findings.dismissedAt} is not null and ${t.findings.acceptedAt} is null`),
      })
      .from(t.agentRuns)
      .leftJoin(t.reviews, eq(t.reviews.runId, t.agentRuns.id))
      .leftJoin(t.findings, eq(t.findings.reviewId, t.reviews.id))
      .where(
        and(
          eq(t.agentRuns.workspaceId, workspaceId),
          inArray(t.agentRuns.status, [...FINISHED_STATUSES]),
          gte(t.agentRuns.ranAt, period.from),
          lt(t.agentRuns.ranAt, period.to),
          agentId === undefined ? undefined : eq(t.agentRuns.agentId, agentId),
        ),
      )
      .groupBy(t.agentRuns.id);
    // The query filters on FINISHED_STATUSES; the column itself is free text.
    return rows.map((r) => ({ ...r, status: r.status as FinishedStatus }));
  }
}
