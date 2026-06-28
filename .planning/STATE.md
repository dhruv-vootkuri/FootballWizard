# STATE: Gridiron Council

## Project Reference

**Core value:** A coach calls a play, every on-field player reasons independently as a Claude agent, and the Judge returns a believable, strategically-meaningful outcome — fast enough to feel live.
**Current focus:** Phase 1 — Backend Foundation (canonical gameState, hardcoded teams + playbooks, Express scaffold).

## Current Position

**Phase:** 1 — Backend Foundation
**Plan:** None yet
**Status:** Not started (roadmap created, awaiting `/gsd-plan-phase 1`)
**Progress:** `[----] 0/4 phases complete`

## Performance Metrics

| Metric | Value |
|--------|-------|
| Phases total | 4 |
| Phases complete | 0 |
| v1 requirements | 25 |
| Requirements mapped | 25/25 |

## Accumulated Context

### Decisions
- Coarse granularity / YOLO mode — fewest phases needed (4). Spec is highly prescriptive; no domain research.
- Hardcode Chiefs vs Bills first, defer You.com live data to Phase 4 — de-risk the agent loop before adding the external data dependency.
- All agents use `claude-sonnet-4-6`; one call per player per play + one Judge call, player calls parallelized via `Promise.all`.
- In-memory authoritative server-side `gameState`; no persistence (single game to first TD, demo-focused).

### Todos
- (none yet)

### Blockers
- (none)

## Session Continuity

**Last session:** 2026-06-28 — Roadmap initialized from PROJECT.md + REQUIREMENTS.md. 4 phases derived, all 25 v1 requirements mapped (100% coverage).
**Next step:** `/gsd-plan-phase 1` to decompose Backend Foundation into executable plans.

---
*Last updated: 2026-06-28 after roadmap creation*
