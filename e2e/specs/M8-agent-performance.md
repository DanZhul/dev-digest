# M8 — Agent Performance (e2e)

Status: built

## Problem

The dashboard and an agent's Stats tab are separate routes over the same saved
runs. Component tests mock the API, so only a browser run shows that the two
screens, the routes and the seeded data work together.

## Goals

- One journey from the dashboard to the Stats tab of one agent.

## Non-goals

- Checking the numbers: the aggregation rules are tested in `server/`.
- Loading, empty and error states, sorting and custom ranges: component tests in `client/`.

## Behaviour

1. Open `/agent-performance`; the seeded agents and the estimate note appear.
2. Follow View of Security Reviewer; its Stats tab opens and counts the seeded run.

## Changes

- Flow file: `10-agent-performance.flow.json` added
- Journey: `--text` for an agent row and "DevDigest estimate", `--url` for
  `tab=stats`, `--text` for "1 of 1 runs have a known cost"
- Seed data: the seeded agents and the finished run of Security Reviewer in
  `server/src/db/seed.ts`; nothing added
- Client text the flow depends on: `table.viewLabel`, `costNote.badge` and
  `details.costCoverage` in `client/messages/en/agentPerformance.json`

## Acceptance criteria

- [x] E-1 The dashboard lists the seeded agents and marks costs as DevDigest estimates.
- [x] E-2 View opens the Stats tab of the chosen agent, which counts its seeded run.
- [x] E-3 The journey needs no LLM or GitHub call.

## Tests

All three by `10-agent-performance.flow.json`, run with `../scripts/e2e.sh`.
See [`TESTING.md`](../../TESTING.md).

## Related specs

- [server/specs/M8-agent-performance.md](../../server/specs/M8-agent-performance.md) (SPEC-07, aggregation rules)
- [client/specs/M8-agent-performance.md](../../client/specs/M8-agent-performance.md) (SPEC-07, screens)

## Open questions

- None.
