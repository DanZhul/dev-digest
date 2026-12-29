# Spec: Agent Performance and the agent Stats tab (client) | Spec ID: SPEC-07 | Status: implemented

Supersedes: none
Milestone: M7 (per-agent stats) and M8 (dashboard) · Related specs: [server/specs/M8-agent-performance.md](../../server/specs/M8-agent-performance.md) (aggregation rules), [e2e/specs/M8-agent-performance.md](../../e2e/specs/M8-agent-performance.md)
Design: "Agent Performance" screenshot given with the request.

## Problem and why

The user cannot see which agents earn their keep. This adds a global dashboard and the Stats tab it is checked against.

## Goals / Non-goals

- Goal: `/agent-performance` in the GLOBAL sidebar group, and `?tab=stats` on the agent page, on one period picker.
- Non-goal: starting reviews, charts beyond the design, auto-refresh.

## Acceptance criteria (EARS)

- AC-1 The GLOBAL sidebar group SHALL list Agent Performance and mark it as current on its page. Verify: component.
- AC-2 The period (1 day, 30 days, custom) SHALL live in the URL; View SHALL open the agent's Stats for the same period.
  Verify: component, unit.
- AC-3 IF a custom range is incomplete, reversed or longer than 366 days, THEN the page SHALL say so and send no request.
  Verify: component.
- AC-4 The page SHALL show Total runs, Total cost, Avg accept rate with its denominator, and Most-active agent, and
  a table with Agent, Runs, Avg cost, Avg duration, Accept rate, Last run and View. Verify: component.
- AC-5 WHEN sorting by accept rate in either direction, agents with fewer than 5 decisions SHALL stay below the
  others and carry a "low sample" mark. Verify: unit, component.
- AC-6 WHILE loading, and on an error, the page SHALL show no metric value. Verify: component.
- AC-7 WHEN the period has no run, the page SHALL show an empty state instead of cards; WHEN only one agent has no
  run, its row SHALL show 0 runs and "—" for the rest. Verify: component.
- AC-8 Loading, sorting, expanding a row and Refresh SHALL send only GET requests to the two read routes.
  Verify: component.
- AC-9 Each cost SHALL be marked as a DevDigest estimate that is not reconciled with billing. Verify: component.

## Module interactions

- Routes: `src/app/agent-performance/`, `src/app/agents/[id]/` (Stats tab)
- Shared UI: `src/components/agent-metrics/`, `src/components/period-picker/`; the period
  rules are in `src/lib/perf-period.ts`
- Data: `src/lib/hooks/agent-performance.ts`

## [NEEDS CLARIFICATION]

- none

## Changelog

- 2026-12-29 — created from the design approved in the session.
