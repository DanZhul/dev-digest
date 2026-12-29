/* CostNote — where the cost numbers come from: DevDigest's own record of each
   run, never a provider's invoice. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@devdigest/ui";
import { s } from "./styles";

export function CostNote() {
  const t = useTranslations("agentPerformance.costNote");
  return (
    <p style={s.note}>
      <Badge>{t("badge")}</Badge> {t("body")}
    </p>
  );
}
