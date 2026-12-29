/* PeriodPicker — 1 day / 30 days / custom range, shared by Agent Performance and
   the agent Stats tab. A custom range is applied by its button, so half-typed
   dates never reach the URL or the API. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Button, SelectInput, TextInput } from "@devdigest/ui";
import { defaultCustomRange, PERIOD_KINDS, rangeError, type PerfPeriodFilter } from "@/lib/perf-period";
import { s } from "./styles";

type Props = { value: PerfPeriodFilter; onChange: (period: PerfPeriodFilter) => void };

function CustomRange({ value, onChange }: Props) {
  const t = useTranslations("agentPerformance.period");
  const [from, setFrom] = React.useState(value.from);
  const [to, setTo] = React.useState(value.to);
  const error = rangeError(from, to);
  const errorId = React.useId();
  const invalid = { "aria-invalid": error !== null, "aria-describedby": error ? errorId : undefined };
  return (
    <form
      style={s.range}
      onSubmit={(e) => {
        e.preventDefault();
        if (!error) onChange({ kind: "custom", from, to });
      }}
    >
      <TextInput type="date" aria-label={t("from")} value={from} onChange={setFrom} {...invalid} />
      <TextInput type="date" aria-label={t("to")} value={to} onChange={setTo} {...invalid} />
      <Button type="submit" disabled={error !== null}>
        {t("apply")}
      </Button>
      {error && (
        <span id={errorId} role="alert" style={s.error}>
          {t(`error.${error}`)}
        </span>
      )}
    </form>
  );
}

export function PeriodPicker({ value, onChange }: Props) {
  const t = useTranslations("agentPerformance.period");
  return (
    <div style={s.wrap}>
      <SelectInput
        mono={false}
        aria-label={t("label")}
        value={value.kind}
        onChange={(v) => {
          const kind = PERIOD_KINDS.find((k) => k === v) ?? value.kind;
          onChange(kind === "custom" ? defaultCustomRange() : { kind, from: "", to: "" });
        }}
        options={PERIOD_KINDS.map((k) => ({ value: k, label: t(`option.${k}`) }))}
      />
      {value.kind === "custom" && (
        <CustomRange key={`${value.from}/${value.to}`} value={value} onChange={onChange} />
      )}
    </div>
  );
}
