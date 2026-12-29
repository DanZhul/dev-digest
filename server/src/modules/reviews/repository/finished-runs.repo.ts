import { and, eq, gte, inArray, lt, sql, type SQL } from 'drizzle-orm';
import type { Db } from '../../../db/client.js';
import * as t from '../../../db/schema.js';

const FINISHED = ['done', 'failed', 'cancelled'] as const;

/** One finished run with the counts of its stored findings and decisions. */
export interface FinishedRunRow {
  agentId: string | null;
  ranAt: Date;
  status: (typeof FINISHED)[number];
  source: 'local' | 'ci';
  model: string | null;
  durationMs: number | null;
  costUsd: number | null;
  findings: number;
  critical: number;
  warning: number;
  suggestion: number;
  accepted: number;
  dismissed: number;
}

const countWhere = (condition: SQL) => sql<number>`count(${t.findings.id}) filter (where ${condition})`.mapWith(Number);

/** Finished runs, local and CI, with `from` ≤ ran_at < `to`; only `agentId`'s when it is given. */
export async function finishedRuns(
  db: Db,
  workspaceId: string,
  { from, to }: { from: Date; to: Date },
  agentId?: string,
): Promise<FinishedRunRow[]> {
  const rows = await db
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
        inArray(t.agentRuns.status, [...FINISHED]),
        gte(t.agentRuns.ranAt, from),
        lt(t.agentRuns.ranAt, to),
        agentId === undefined ? undefined : eq(t.agentRuns.agentId, agentId),
      ),
    )
    .groupBy(t.agentRuns.id);
  // The query filters on FINISHED; the column itself is free text.
  return rows.map((r) => ({ ...r, status: r.status as FinishedRunRow['status'] }));
}
