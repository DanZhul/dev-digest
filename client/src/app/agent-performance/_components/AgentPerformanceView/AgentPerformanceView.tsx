/* AgentPerformanceView — the /agent-performance page body: period in the URL,
   four headline tiles, the agent table and the cost breakdown. It only reads
   saved runs; nothing on the page starts a review. */
"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge, Button, CircularScore, EmptyState, ErrorState, SectionLabel, Skeleton, Sparkline } from "@devdigest/ui";
import type { AgentPerf } from "@devdigest/shared";
import { AcceptRate, CostBreakdown, CostNote, MetricTile } from "@/components/agent-metrics";
import { PageContainer } from "@/components/page-shell";
import { PeriodPicker } from "@/components/period-picker";
import { formatCost, formatCostDelta } from "@/lib/format-cost";
import { formatRate } from "@/lib/eval-metrics";
import { useAgentPerformance } from "@/lib/hooks";
import { agentStatsHref, parsePeriod, toPerfQuery, withPeriod, type PerfPeriodFilter } from "@/lib/perf-period";
import { AgentTable } from "./_components/AgentTable";
import { PAGE_PATH, SKELETON_HEIGHTS } from "./constants";
import { costChange, isSaving, ringScore } from "./helpers";
import { s } from "./styles";

function Dashboard({ data, period }: { data: AgentPerf; period: PerfPeriodFilter }) {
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
        <MetricTile
          label={t("summary.avgAcceptRate")}
          aside={
            ring !== null && <CircularScore score={ring} size={38} />
          }
          note={t("accept.pooled")}
        >
          <span style={s.accept}>
            <AcceptRate metrics={summary} />
          </span>
        </MetricTile>
        <MetricTile
          label={t("summary.mostActive")}
          note={
            active && (
              <>
                {t("summary.runs", { count: active.runs })}
                {active.accept_rate !== null && ` · ${t("table.accept")} ${formatRate(active.accept_rate)}`}
                {active.accept_sample === "low" && ` (${t("accept.lowSample")})`}
              </>
            )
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

export function AgentPerformanceView() {
  const t = useTranslations("agentPerformance");
  const router = useRouter();
  const pathname = usePathname() ?? PAGE_PATH;
  const search = useSearchParams();
  const period = parsePeriod(search ?? new URLSearchParams());
  const query = toPerfQuery(period);
  const perf = useAgentPerformance(query);

  const setPeriod = (next: PerfPeriodFilter) => {
    const qs = withPeriod(next);
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };

  let body: React.ReactNode;
  if (query === null) {
    body = <EmptyState icon="Calendar" title={t("invalidRange.title")} body={t("invalidRange.body")} />;
  } else if (perf.isError) {
    body = <ErrorState title={t("loadError")} body={perf.error.message} onRetry={() => perf.refetch()} />;
  } else if (!perf.data) {
    body = (
      <div role="status" aria-label={t("loading")} style={s.body}>
        {SKELETON_HEIGHTS.map((h) => (
          <Skeleton key={h} height={h} />
        ))}
      </div>
    );
  } else if (perf.data.summary.runs === 0) {
    body = <EmptyState icon="Activity" title={t("empty.title")} body={t("empty.body")} />;
  } else {
    body = <Dashboard data={perf.data} period={period} />;
  }

  return (
    <PageContainer
      title={t("title")}
      subtitle={t("subtitle")}
      actions={
        <>
          <PeriodPicker value={period} onChange={setPeriod} />
          <Button icon="RefreshCw" loading={perf.isFetching} disabled={query === null} onClick={() => perf.refetch()}>
            {t("refresh")}
          </Button>
        </>
      }
    >
      {body}
    </PageContainer>
  );
}
