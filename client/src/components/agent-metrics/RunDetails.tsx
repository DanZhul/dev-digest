/* RunDetails — what the headline numbers are made of: run outcomes, findings by
   severity, decisions, and how many runs have a known cost. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import type { RunMetrics } from "@devdigest/shared";
import { SEVERITY_ORDER } from "@/lib/severity";
import { RUN_STATUSES } from "./constants";
import { s } from "./styles";

export function RunDetails({ metrics: m }: { metrics: RunMetrics }) {
  const t = useTranslations("agentPerformance.details");
  return (
    <dl style={s.details}>
      <div>
        <dt style={s.dt}>{t("runs")}</dt>
        <dd style={s.dd}>{RUN_STATUSES.map((st) => t(`status.${st}`, { count: m.runs_by_status[st] })).join(" · ")}</dd>
        <dd style={s.dd}>{t("source", { local: m.runs - m.ci_runs, ci: m.ci_runs })}</dd>
      </div>
      <div>
        <dt style={s.dt}>{t("findings", { count: m.findings_total })}</dt>
        <dd style={s.dd}>{SEVERITY_ORDER.map((sev) => t(`severity.${sev}`, { count: m.findings_by_severity[sev] })).join(" · ")}</dd>
        {m.ci_runs > 0 && <dd style={s.dd}>{t("ciFindings")}</dd>}
      </div>
      <div>
        <dt style={s.dt}>{t("decisions")}</dt>
        <dd style={s.dd}>{t("decisionCounts", { accepted: m.accepted, dismissed: m.dismissed, pending: m.pending })}</dd>
      </div>
      <div>
        <dt style={s.dt}>{t("cost")}</dt>
        <dd style={s.dd}>{t("costCoverage", { known: m.runs_with_cost, runs: m.runs })}</dd>
      </div>
    </dl>
  );
}
