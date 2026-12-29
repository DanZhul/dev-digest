/* AcceptRate — the rate with its denominator, the change against the previous
   period, and a "low sample" mark when there are too few decisions. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Badge, Icon } from "@devdigest/ui";
import { MIN_ACCEPT_DECISIONS, type RunMetrics } from "@devdigest/shared";
import { formatRate, NO_VALUE } from "@/lib/eval-metrics";
import { acceptColor, acceptTrend } from "./helpers";
import { s } from "./styles";

export function AcceptRate({
  metrics,
  previous = null,
}: {
  metrics: Pick<RunMetrics, "accept_rate" | "accept_sample" | "accepted" | "dismissed">;
  previous?: number | null;
}) {
  const t = useTranslations("agentPerformance.accept");
  const { accept_rate: rate, accept_sample: sample } = metrics;
  if (rate === null) {
    return (
      <span style={s.accept}>
        {NO_VALUE} <span style={s.muted}>{t("none")}</span>
      </span>
    );
  }
  const trend = acceptTrend(rate, previous);
  return (
    <span style={s.accept}>
      <span className="tnum" style={s.acceptRate(acceptColor(rate, sample))}>
        {formatRate(rate)}
      </span>
      {trend && (
        <span role="img" aria-label={t(trend, { value: formatRate(previous) })} title={t(trend, { value: formatRate(previous) })} style={s[trend]}>
          {trend === "up" ? <Icon.ArrowUp size={13} /> : <Icon.ArrowDown size={13} />}
        </span>
      )}
      <span style={s.muted}>{t("ratio", { accepted: metrics.accepted, decisions: metrics.accepted + metrics.dismissed })}</span>
      {sample === "low" && (
        <span title={t("lowSampleHint", { min: MIN_ACCEPT_DECISIONS })}>
          <Badge color="var(--warn)" bg="var(--warn-bg)">
            {t("lowSample")}
          </Badge>
        </span>
      )}
    </span>
  );
}
