/* Route: /agent-performance — saved runs of every agent over a period. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { AppShell } from "@/components/app-shell";
import { AgentPerformanceView } from "./_components/AgentPerformanceView";

export default function AgentPerformancePage() {
  const t = useTranslations("agentPerformance");
  return (
    <AppShell crumb={[{ label: t("crumbGlobal") }, { label: t("title") }]}>
      <AgentPerformanceView />
    </AppShell>
  );
}
