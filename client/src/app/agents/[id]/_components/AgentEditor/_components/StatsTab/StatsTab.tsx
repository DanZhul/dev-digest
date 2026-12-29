/* StatsTab — one agent's saved runs over a period: the same metrics, from the
   same server rules, as its row on /agent-performance. Reads only. */
"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge, EmptyState, ErrorState, SectionLabel, Skeleton, Sparkline } from "@devdigest/ui";
import type { AgentStats } from "@devdigest/shared";
import { AcceptRate, CostBreakdown, CostNote, MetricTile, RunDetails } from "@/components/agent-metrics";
import { PeriodPicker } from "@/components/period-picker";
import { NO_VALUE } from "@/lib/eval-metrics";
import { formatCost } from "@/lib/format-cost";
import { formatSeconds } from "@/lib/format-duration";
import { useAgentStats } from "@/lib/hooks";
import { parsePeriod, toPerfQuery, withPeriod, type PeriodKind } from "@/lib/perf-period";
import { relativeAge } from "@/lib/relative-time";
import { s } from "./styles";

function StatsBody({ stats, kind }: { stats: AgentStats; kind: PeriodKind }) {
  const t = useTranslations("agentPerformance");
  const short = t(`period.short.${kind}`);
  const age = relativeAge(stats.last_run_at);
  const when = age && (age.unit === "now" ? t("age.now") : t(`age.${age.unit}`, { value: age.value }));
  return (
    <>
      <div style={s.row}>
        <MetricTile
          label={t("summary.totalRuns", { period: short })}
          aside={<Sparkline data={stats.trend.map((p) => p.value)} />}
          note={when && t("summary.lastRun", { when })}
        >
          {stats.runs}
        </MetricTile>
        <MetricTile label={t("summary.totalCost", { period: short })} aside={<Badge>{t("estimate")}</Badge>}>
          {formatCost(stats.total_cost_usd)}
        </MetricTile>
        <MetricTile
          label={t("summary.avgCost")}
          aside={<Badge>{t("estimate")}</Badge>}
          note={t("summary.costCoverage", { known: stats.runs_with_cost, runs: stats.runs })}
        >
          {formatCost(stats.avg_cost_usd)}
        </MetricTile>
        <MetricTile label={t("summary.avgDuration")} note={t("summary.doneRuns", { count: stats.runs_by_status.done })}>
          {stats.avg_latency_ms === null ? NO_VALUE : formatSeconds(stats.avg_latency_ms)}
        </MetricTile>
        <MetricTile label={t("summary.acceptRate")}>
          <span style={s.accept}>
            <AcceptRate metrics={stats} previous={stats.previous_accept_rate} />
          </span>
        </MetricTile>
      </div>
      <section aria-label={t("stats.details")}>
        <SectionLabel>{t("stats.details")}</SectionLabel>
        <RunDetails metrics={stats} />
      </section>
      <div style={s.row}>
        <CostBreakdown by="model" segments={stats.cost_by_model} total={stats.total_cost_usd} />
      </div>
      <CostNote />
    </>
  );
}

export function StatsTab({ agentId }: { agentId: string }) {
  const t = useTranslations("agentPerformance");
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const period = parsePeriod(search);
  const query = toPerfQuery(period);
  const stats = useAgentStats(agentId, query);

  let body: React.ReactNode;
  if (query === null) {
    body = <EmptyState icon="Calendar" title={t("invalidRange.title")} body={t("invalidRange.body")} />;
  } else if (stats.isError) {
    body = <ErrorState title={t("stats.loadError")} body={stats.error.message} onRetry={() => stats.refetch()} />;
  } else if (!stats.data) {
    body = (
      <div role="status" aria-label={t("loading")}>
        <Skeleton height={130} />
      </div>
    );
  } else if (stats.data.runs === 0) {
    body = <EmptyState icon="BarChart" title={t("stats.emptyTitle")} body={t("stats.emptyBody")} />;
  } else {
    body = <StatsBody stats={stats.data} kind={period.kind} />;
  }

  return (
    <div style={s.wrap}>
      <div style={s.head}>
        <div>
          <h2 style={s.h2}>{t("stats.title")}</h2>
          <p style={s.subtitle}>{t("stats.subtitle")}</p>
        </div>
        <div style={s.picker}>
          <PeriodPicker
            value={period}
            onChange={(next) => router.replace(`${pathname}?${withPeriod(next, search.toString())}`)}
          />
        </div>
      </div>
      {body}
    </div>
  );
}
