# CLAUDE.md — Gridiron Council

Guidance for Claude Code when working in this repository.

## What this is

A 1v1 web football strategy game where two human coaches face off and **every on-field player is a Claude agent**. Plays are resolved by agent reasoning over real NFL player stat profiles — not physics. A Judge Agent rules every matchup. First touchdown wins. See `.planning/PROJECT.md` for full vision and `.planning/REQUIREMENTS.md` for scoped requirements.

## Stack

- **Frontend**: React (war-room UI — SVG field, play log, coach panel)
- **Backend**: Node.js + Express (`/api/play`, `/api/state`)
- **Agents**: Anthropic Claude API, model `claude-sonnet-4-6` — one call per player per play + one Judge call per play
- **Live data**: You.com Search API for NFL stat profiles (with hardcoded top-32 fallback)
- **Deploy target**: InsForge agent-native cloud (local dev first)

## Core design rules (don't violate)

1. **No memory between agent calls.** Pass the full canonical `gameState` into every Player and Judge call, every play.
2. **Server-authoritative state.** The `gameState` object is the single source of truth; the engine owns transitions.
3. **Fog of war.** Player Agents see the opponent's *formation*, never their *play call*. The Judge accounts for man-vs-zone uncertainty.
4. **Judge reasons, doesn't simulate.** Outcomes (incl. turnovers) emerge from realistic reasoning over two players' profiles, decisions, and fatigue.
5. **Strict JSON.** Both agents must return parseable JSON in the documented shapes (Player: `{decision, confidence, reasoning}`; Judge: `{matchups[], playResult}`).
6. **Parallelize player calls** with `Promise.all`; keep play resolution feeling live.

## Visual design

Near-black `#0A0E1A` background, electric amber `#F5A623` accents, white-on-dark-green `#1A3A2A` field. Monospace for play log/stats, sans-serif for UI labels. No gradients, no glow — tactical, not video-game.

## GSD workflow

This project is managed with GSD (Get Shit Done). Planning lives in `.planning/`:
- `PROJECT.md` — vision & requirements
- `REQUIREMENTS.md` — v1 requirements with REQ-IDs + traceability
- `ROADMAP.md` — 4 phases (coarse granularity)
- `STATE.md` — project memory
- `config.json` — YOLO mode, coarse granularity, balanced models

**Workflow:** `/gsd-plan-phase N` → `/gsd-execute-phase N` per phase. Check `/gsd-progress` to see where things stand. Follow the roadmap phase order (each phase depends on the previous).

## Roadmap (4 phases)

1. **Backend Foundation** — gameState, sparse player schema, hardcoded Chiefs/Bills + 12-play playbooks, Express scaffold
2. **Agent Engine & Play Resolution** — Player + Judge agents, parallel matchup loop, fatigue, one play end-to-end
3. **Frontend & Post-Play Film** — React war-room UI wired to backend, animated route/matchup film
4. **Turnovers, Win Condition & Live Data** — turnover/possession engine, first-TD win screen, You.com integration + fallback
