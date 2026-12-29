/* AgentTable — one row per agent, sortable by every column, each row expandable
   to what its numbers are made of. Sorting and expanding are local state. */
"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Icon } from "@devdigest/ui";
import { MIN_ACCEPT_DECISIONS, type AgentMetrics } from "@devdigest/shared";
import { AcceptRate, RunDetails } from "@/components/agent-metrics";
import { NO_VALUE } from "@/lib/eval-metrics";
import { formatCost } from "@/lib/format-cost";
import { formatSeconds } from "@/lib/format-duration";
import { agentStatsHref, type PerfPeriodFilter } from "@/lib/perf-period";
import { relativeAge } from "@/lib/relative-time";
import { COLUMNS, DEFAULT_SORT } from "./constants";
import { nextSort, sortAgents } from "./helpers";
import { s } from "./styles";

function AgentRow({ agent, period }: { agent: AgentMetrics; period: PerfPeriodFilter }) {
  const t = useTranslations("agentPerformance");
  const [open, setOpen] = React.useState(false);
  const detailsId = React.useId();
  const age = relativeAge(agent.last_run_at);
  const Chevron = open ? Icon.ChevronDown : Icon.ChevronRight;
  return (
    <>
      <tr>
        <td style={s.td}>
          <div style={s.agent}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={open ? detailsId : undefined}
              aria-label={t(open ? "table.collapse" : "table.expand", { name: agent.agent_name })}
              onClick={() => setOpen(!open)}
              style={s.expand}
            >
              <Chevron size={15} />
            </button>
            {agent.agent_name}
          </div>
        </td>
        <td className="tnum" style={s.td}>
          {agent.runs}
        </td>
        <td className="mono tnum" style={s.td}>
          {formatCost(agent.avg_cost_usd)}
        </td>
        <td className="tnum" style={s.td}>
          {agent.avg_latency_ms === null ? NO_VALUE : formatSeconds(agent.avg_latency_ms)}
        </td>
        <td style={s.td}>{agent.runs === 0 ? NO_VALUE : <AcceptRate metrics={agent} previous={agent.previous_accept_rate} />}</td>
        <td style={{ ...s.td, ...s.muted }}>
          {age === null ? NO_VALUE : age.unit === "now" ? t("age.now") : t(`age.${age.unit}`, { value: age.value })}
        </td>
        <td style={s.td}>
          <Link href={agentStatsHref(agent.agent_id, period)} aria-label={t("table.viewLabel", { name: agent.agent_name })} style={s.link}>
            {t("table.view")}
          </Link>
        </td>
      </tr>
      {open && (
        <tr id={detailsId}>
          <td colSpan={COLUMNS.length + 1} style={s.details}>
            {agent.runs === 0 ? <span style={s.muted}>{t("table.noRuns")}</span> : <RunDetails metrics={agent} />}
          </td>
        </tr>
      )}
    </>
  );
}

export function AgentTable({ agents, period }: { agents: AgentMetrics[]; period: PerfPeriodFilter }) {
  const t = useTranslations("agentPerformance");
  const [sort, setSort] = React.useState(DEFAULT_SORT);
  const Arrow = sort.direction === "asc" ? Icon.ArrowUp : Icon.ArrowDown;
  return (
    <div>
      <div style={s.frame}>
        <table aria-label={t("table.caption")} style={s.table}>
          <thead>
            <tr>
              {COLUMNS.map((key) => (
                <th
                  key={key}
                  scope="col"
                  aria-sort={sort.key !== key ? undefined : sort.direction === "asc" ? "ascending" : "descending"}
                  style={s.th}
                >
                  <button type="button" onClick={() => setSort(nextSort(sort, key))} style={s.sort(sort.key === key)}>
                    {t(`table.${key}`, { period: t(`period.short.${period.kind}`) })}
                    {sort.key === key && <Arrow size={12} />}
                  </button>
                </th>
              ))}
              <th scope="col" aria-label={t("table.view")} style={s.th} />
            </tr>
          </thead>
          <tbody>
            {sortAgents(agents, sort).map((a) => (
              <AgentRow key={a.agent_id} agent={a} period={period} />
            ))}
          </tbody>
        </table>
      </div>
      <p style={s.note}>{t("table.sampleNote", { min: MIN_ACCEPT_DECISIONS })}</p>
    </div>
  );
}
