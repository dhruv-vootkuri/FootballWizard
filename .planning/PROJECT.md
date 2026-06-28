# Gridiron Council

## What This Is

Gridiron Council is a 1v1 web-based football strategy game where two human players act as head coaches and **every player on the field is an autonomous AI agent powered by Claude**. It is not a physics simulation — each play is a strategic battle resolved entirely through agent reasoning over real NFL player stat profiles. Coaches call formations and plays; player-agents make pre-snap decisions based on what they see; a Judge Agent rules on every matchup and the play outcome. First team to score a touchdown wins.

## Core Value

A coach calls a play, every on-field player reasons independently as a Claude agent, and the Judge returns a believable, strategically-meaningful outcome — fast enough to feel live. If the agent-driven play resolution doesn't feel real and responsive, nothing else matters.

## Requirements

### Validated

(None yet — ship to validate)

### Active

<!-- Current scope. Building toward these. -->

- [ ] Two human coaches play a 1v1 game (Chiefs vs Bills hardcoded to start), each controlling a real NFL team
- [ ] Canonical `gameState` object holds all game state and is passed in full to every agent and Judge call (no memory between calls)
- [ ] Each team has a fixed 12-play playbook (pass / run / special) with per-position assignments
- [ ] Each on-field player runs one Player Agent (Claude) call per play, outputting a single pre-snap decision (decision + confidence + reasoning) given their profile, assignment, fatigue, and the opponent's visible formation
- [ ] One Judge Agent (Claude) call per play evaluates every matchup and issues a final play result (outcome, yards, turnovers, summary)
- [ ] Backend game loop (`POST /api/play`): validate → fire all player agents in parallel → build matchups → call Judge → apply ruling → update fatigue → return updated state + post-play film
- [ ] React frontend: scoreboard, top-down SVG FieldView, play-by-play PlayLog, CoachPanel (formation/personnel/play/timeout/ready-up), AgentStatus fatigue indicators
- [ ] Post-play film: animate routes on the field SVG after resolution, highlight winning/losing matchups (green=offense, red=defense), freeze on final frame
- [ ] Turnover engine: interception + fumble detection from Judge ruling, possession flip, down/distance reset, field-position update
- [ ] Win condition: first touchdown (fieldPosition ≥ 100) ends the game with auto-PAT, win screen, final play log + drive summary
- [ ] You.com Search API pulls real NFL player stat profiles at game start, mapped to the player schema; hardcoded fallback for top-32 starters per position when data is incomplete
- [ ] War-room visual design: near-black (#0A0E1A) background, electric amber (#F5A623) accents, white-on-dark-green field, monospace for log/stats, no gradients/glow

### Out of Scope

<!-- Explicit boundaries. Includes reasoning to prevent re-adding. -->

- Physics simulation / real-time animation engine — outcomes are reasoned by agents, not simulated
- Full NFL season, multiple games, standings, or franchise modes — single game to first TD only
- More than 2 teams at launch — Chiefs vs Bills hardcoded; You.com expands data later
- Field goals, punts, special teams beyond auto-PAT — win is first TD; no kicking game
- User accounts, auth, persistence across sessions — ephemeral in-memory game state
- Mobile-native apps — web only

## Context

- This is a fast, demo-driven build (the source spec is structured as an ~12-hour hour-by-hour build plan with a 5-minute live demo script). Optimize for a working end-to-end vertical slice early.
- Agent design principle: **no memory between calls.** Full `gameState` context is passed into every Player and Judge call, every play.
- Player Agent sees the opponent's *formation* but never their *play call* — strategic fog of war is intentional (e.g. man vs zone is unknown to the offense; the Judge accounts for it).
- The Judge does not simulate physics; it reasons about realistic outcomes given two specific players' profiles, decisions, and fatigue. Turnovers emerge naturally from the ruling (high awareness/zone_range → possible INT; high break_tackle vs fatigue<50 → possible fumble).
- Player schema is position-sparse: populate only the stats relevant to each position (QB/WR/RB/OL/DL/LB/CB/S blocks), leave the rest null.
- All agent calls use `claude-sonnet-4-6`. One call per player per play + one Judge call per play (parallelize player calls with `Promise.all`).

## Constraints

- **Tech stack**: Frontend React; Backend Node.js + Express; Agent engine Anthropic Claude API (`claude-sonnet-4-6`) — fixed by spec.
- **External data**: You.com Search API for live NFL stat profiles, with hardcoded fallback dataset.
- **Infra**: InsForge agent-native cloud intended for hosting agent orchestration (deploy target; local dev first).
- **Latency**: A full play fires N player-agent calls + 1 Judge call. Parallelize player calls; keep the play resolution feeling "live" (target a few seconds per play).
- **Determinism**: State machine must be authoritative server-side; the canonical `gameState` is the single source of truth passed to every call.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Separate greenfield repo (`~/gridiron-council`), not inside contributorApp | Completely unrelated to the HumanArchive monorepo we were invoked from | ✓ Good |
| YOLO mode, coarse granularity (minimal phases) | User wants the fewest phases needed; spec is already highly prescriptive | — Pending |
| Skip domain research | Spec dictates exact stack, schemas, prompts, and structure | — Pending |
| Claude `claude-sonnet-4-6` for all agents | Per spec; one call per player + one Judge per play | — Pending |
| Hardcode Chiefs vs Bills first, You.com later | De-risk the agent loop before adding live data dependency | — Pending |
| In-memory game state, no persistence | Single game to first TD; demo-focused | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-06-28 after initialization*
