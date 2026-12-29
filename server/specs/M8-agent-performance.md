# Spec: Agent Performance and per-agent Stats (server) | Spec ID: SPEC-07 | Status: implemented

Supersedes: none
Milestone: M7 (per-agent stats) and M8 (dashboard) · Related specs: [client/specs/M8-agent-performance.md](../../client/specs/M8-agent-performance.md), [e2e/specs/M8-agent-performance.md](../../e2e/specs/M8-agent-performance.md)
Design: "Agent Performance" screenshot given with the request.

## Problem and why

Runs, their cost and the accept/dismiss decisions are stored, but nothing aggregates them, so the user cannot
tell which agents to keep, change or switch off. The request assumed that the agent's Stats tab existed; it did
not (no tab, no route, only draft contracts), so it is built here, on the same rules as the dashboard.

## Goals / Non-goals

- Goal: one set of aggregation rules, used by the dashboard and by one agent's Stats.
- Goal: totals that reconcile: total cost = sum over agents = sum over models.
- Non-goal: reconciling with provider invoices, or storing where a cost came from (needs a migration and a
  change to every LLM adapter). The UI says that costs are DevDigest's own.
- Non-goal: model calls, writes, new tables.

## Approaches

- **One module, one pure fold over the period's runs (chosen).** Stats and dashboard cannot disagree: both call
  the same function on the same rows.
- SQL aggregates per screen: less data read, but the rules live in several queries and can drift.
- The dashboard calls Stats once per agent: same numbers, but N requests, and runs of deleted agents are lost.

## Aggregation rules

| Metric | Rule |
|---|---|
| Period | `agent_runs.ran_at` in `[from, to)`; 1 or 30 rolling days, or a custom `from`/`to` of at most 366 days |
| Runs | finished runs (`done`, `failed`, `cancelled`), local and CI; `running` is excluded |
| Total cost | sum of every known `cost_usd`, failed runs included; null when no run has a known cost |
| Avg cost | total cost / runs with a known cost; `runs_with_cost` is returned |
| Avg duration | `done` runs with a known duration |
| Findings, decisions | stored findings of the period's runs, whenever the decision was made. CI findings are not stored, so CI runs add none |
| Accept rate | accepted / (accepted + dismissed); null with no decision. The overall rate pools all decisions |
| Accept sample | `none` (0 decisions), `low` (fewer than 5), `enough` |
| Most-active agent | most runs in the period; tie: the later last run, then the name. Never a deleted agent |
| Deleted agents | in the totals and in `cost_by_agent` as one segment with `id: null`; not a table row |
| Model not recorded | one `cost_by_model` segment with `id: null` (CI runs store no model) |
| Previous period | the same length just before `from`; only cost and accept rate are compared |

## Acceptance criteria (EARS)

- AC-1 WHEN `GET /agents/performance` and `GET /agents/:id/stats` are read for the same `from`/`to`, the system
  SHALL return the same metrics for that agent.
  Verify: it — the dashboard row deep-equals the Stats metrics.
- AC-2 The dashboard's `total_cost_usd` SHALL equal the sum of `cost_by_agent` and the sum of `cost_by_model`.
  Verify: unit and it — with a deleted agent, a run without a model, and a failed run with a cost.
- AC-3 The most-active agent SHALL be the one with the most runs in the period. Verify: unit.
- AC-4 WHEN an agent has no run in the period, its row SHALL have `runs: 0` and null cost, duration, accept rate
  and last run. Verify: unit.
- AC-5 WHILE a run is `running`, the system SHALL leave it out. Verify: it.
- AC-6 IF the period is not valid (`from` ≥ `to`, only one bound, longer than 366 days, or `days` other than 1 or
  30), THEN the route SHALL answer 422. Verify: unit (routes).
- AC-7 IF the agent is not in the workspace, THEN Stats SHALL answer 404. Verify: it.
- AC-8 The two routes SHALL make no model call and write nothing. Verify: it — LLM mock call count is 0, no new run.

## Module interactions

- Module: `src/modules/agent-performance/` (new). Runs and agent names come from the reviews and
  agents repositories through ports.
- Routes: `GET /agents/performance` → `AgentPerf`, `GET /agents/:id/stats` → `AgentStats`; query `PerfPeriodQuery`.
- Tables read: `agent_runs`, `reviews`, `findings`. No table is written. The migration adds only the index
  `agent_runs (workspace_id, ran_at desc)`, for the query over all agents.

## Untrusted inputs

None reach a prompt. Titles and bodies of findings are not read.

## [NEEDS CLARIFICATION]

- none

## Changelog

- 2026-12-29 — created from the design approved in the session; Stats added to the scope by the user.
- 2026-12-29 — index on `agent_runs (workspace_id, ran_at desc)`; invalid bounds are named in the 422.
