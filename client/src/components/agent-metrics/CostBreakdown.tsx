/* CostBreakdown — a donut of cost by agent or by model, with the total the
   segments add up to. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Donut } from "@devdigest/ui";
import type { PerfCostSegment } from "@devdigest/shared";
import { formatCost } from "@/lib/format-cost";
import { donutSegments } from "./helpers";
import { s } from "./styles";

export function CostBreakdown({
  by,
  segments,
  total,
}: {
  by: "agent" | "model";
  segments: PerfCostSegment[];
  total: number | null;
}) {
  const t = useTranslations("agentPerformance.breakdown");
  return (
    <section aria-label={t(`by.${by}`)} style={s.card}>
      <h3 style={s.h3}>{t(`by.${by}`)}</h3>
      {total === null ? (
        <p style={s.note}>{t("noCost")}</p>
      ) : (
        <>
          <Donut segments={donutSegments(segments, t(`unknown.${by}`))} formatValue={formatCost} />
          <div style={s.total}>
            <span>{t("total")}</span>
            <span className="mono tnum">{formatCost(total)}</span>
          </div>
        </>
      )}
    </section>
  );
}
