/* AgentPerformanceView — the /agent-performance page body: the period in
   the URL, the query and its loading, empty and error states. It only reads saved
   runs; nothing on the page starts a review. */
"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, EmptyState, ErrorState, Skeleton } from "@devdigest/ui";
import { MAX_PERF_PERIOD_DAYS } from "@devdigest/shared";
import { PageContainer } from "@/components/page-shell";
import { PeriodPicker } from "@/components/period-picker";
import { useAgentPerformance } from "@/lib/hooks";
import { parsePeriod, toPerfQuery, withPeriod, type PerfPeriodFilter } from "@/lib/perf-period";
import { hasRuns } from "@/lib/run-metrics";
import { Dashboard } from "./_components/Dashboard";
import { PAGE_PATH, SKELETON_HEIGHTS } from "./constants";
import { s } from "./styles";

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
    body = <EmptyState icon="Calendar" title={t("invalidRange.title")} body={t("invalidRange.body", { max: MAX_PERF_PERIOD_DAYS })} />;
  } else if (perf.isError) {
    body = <ErrorState title={t("loadError")} body={perf.error.message} onRetry={() => perf.refetch()} />;
  } else if (!perf.data) {
    body = (
      <div role="status" aria-label={t("loading")} style={s.loading}>
        {SKELETON_HEIGHTS.map((h) => (
          <Skeleton key={h} height={h} />
        ))}
      </div>
    );
  } else if (!hasRuns(perf.data.summary)) {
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
