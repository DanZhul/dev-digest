/* RunAge — how long ago the last run was ("9d ago"); "—" when there is none. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { NO_VALUE } from "@/lib/eval-metrics";
import { relativeAge } from "@/lib/relative-time";

export function RunAge({ at }: { at: string | null }) {
  const t = useTranslations("agentPerformance.age");
  const age = relativeAge(at);
  if (age === null) return <>{NO_VALUE}</>;
  if (age.unit === "now") return <>{t("now")}</>;
  return <>{t(age.unit, { value: age.value })}</>;
}
