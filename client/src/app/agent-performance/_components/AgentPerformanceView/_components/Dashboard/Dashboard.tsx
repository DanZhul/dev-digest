/* Dashboard — a loaded period with runs: four headline tiles, the agent table and
   the cost breakdown. */
"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge, CircularScore, SectionLabel, Sparkline } from "@devdigest/ui";
import type { AgentPerf } from "@devdigest/shared";
import { AcceptRateTile, CostBreakdown, CostNote, MetricTile } from "@/components/agent-metrics";
import { formatRate } from "@/lib/eval-metrics";
import { formatCost, formatCostDelta } from "@/lib/format-cost";
import { agentStatsHref, type PerfPeriodFilter } from "@/lib/perf-period";
import { AgentTable } from "./_components/AgentTable";
import { costChange, isSaving, ringScore } from "./helpers";
import { s } from "./styles";

export function Dashboard({ data, period }: { data: AgentPerf; period: PerfPeriodFilter }) {
  const t = useTranslations("agentPerformance");
  const { summary } = data;
  const short = t(`period.short.${period.kind}`);
  const change = costChange(summary.total_cost_usd, summary.previous_total_cost_usd);
  const active = summary.most_active;
  const ring = ringScore(summary);
  return (
    <div style={s.body}>
      <div style={s.row}>
        <MetricTile
          label={t("summary.totalRuns", { period: short })}
          aside={<Sparkline data={summary.trend.map((p) => p.value)} />}
          note={
            <>
              <div>{t("summary.runMix", summary.runs_by_status)}</div>
              {summary.deleted_agent_runs > 0 && <div>{t("summary.deletedRuns", { count: summary.deleted_agent_runs })}</div>}
            </>
          }
        >
          {summary.runs}
        </MetricTile>
        <MetricTile
          label={t("summary.totalCost", { period: short })}
          aside={<Badge>{t("estimate")}</Badge>}
          note={t("summary.costCoverage", { known: summary.runs_with_cost, runs: summary.runs })}
        >
          {formatCost(summary.total_cost_usd)}
          {change !== null && (
            <span style={s.change(isSaving(change))}>{t("summary.costChange", { change: formatCostDelta(change) })}</span>
          )}
        </MetricTile>
        <AcceptRateTile
          label={t("summary.avgAcceptRate")}
          aside={ring !== null && <CircularScore score={ring} size={38} />}
          note={t("accept.pooled")}
          metrics={summary}
        />
        <MetricTile
          label={t("summary.mostActive")}
          note={
            active && t(`summary.activeNote.${active.accept_sample}`, { count: active.runs, rate: formatRate(active.accept_rate) })
          }
        >
          {active ? (
            <Link href={agentStatsHref(active.agent_id, period)} style={s.active}>
              {active.agent_name}
            </Link>
          ) : (
            <span style={s.none}>{t("summary.noActive")}</span>
          )}
        </MetricTile>
      </div>

      <AgentTable agents={data.agents} period={period} />

      <section aria-label={t("breakdown.title")}>
        <SectionLabel icon="DollarSign">{t("breakdown.title")}</SectionLabel>
        <div style={s.body}>
          <div style={s.row}>
            <CostBreakdown by="agent" segments={data.cost_by_agent} total={summary.total_cost_usd} />
            <CostBreakdown by="model" segments={summary.cost_by_model} total={summary.total_cost_usd} />
          </div>
          <CostNote />
        </div>
      </section>
    </div>
  );
}
