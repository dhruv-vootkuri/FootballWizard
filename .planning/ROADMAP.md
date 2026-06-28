# Roadmap: Gridiron Council

**Created:** 2026-06-28
**Granularity:** coarse (minimize phases — target 3-5)
**Core Value:** A coach calls a play, every on-field player reasons independently as a Claude agent, and the Judge returns a believable, strategically-meaningful outcome — fast enough to feel live.

## Phases

- [ ] **Phase 1: Backend Foundation** - Canonical gameState, sparse player schema, hardcoded Chiefs/Bills + 12-play playbooks, Express server with /api/state and /api/play scaffold
- [ ] **Phase 2: Agent Engine & Play Resolution** - Player Agents + Judge Agent, parallel matchup loop, apply-ruling, fatigue, one play resolves end-to-end (console-verified)
- [ ] **Phase 3: Frontend & Post-Play Film** - React war-room UI (scoreboard, SVG field, coach panel, play log, agent status), wired to backend, animated post-play film with matchup highlights
- [ ] **Phase 4: Turnovers, Win Condition & Live Data** - Turnover/possession engine, first-TD win screen, then swap hardcoded stats for You.com pull with fallback

## Phase Details

### Phase 1: Backend Foundation
**Goal**: A running Express backend holds an authoritative, fully-modeled game between the hardcoded Chiefs and Bills and can report its state.
**Depends on**: Nothing (first phase)
**Requirements**: DATA-01, DATA-02, DATA-03, DATA-04, ENG-02
**Success Criteria** (what must be TRUE):
  1. `GET /api/state` returns a complete canonical `gameState` (status, possession, down, yardsToGo, fieldPosition, quarter, score, both teams, playHistory, currentMatchups, postPlayFilm) as the single server-side source of truth.
  2. Both teams (Chiefs, Bills) load with full per-player profiles using a position-sparse schema where only position-relevant stat blocks are populated.
  3. Each team exposes a fixed 12-play playbook (pass / run / special) with per-position assignments per play.
  4. `POST /api/play` exists as a validated scaffold endpoint (accepts a coach play call, validates it against state, returns the current state) ready for the agent loop in Phase 2.
**Plans**: TBD

### Phase 2: Agent Engine & Play Resolution
**Goal**: One play resolves fully through Claude agents — every on-field player reasons, the Judge rules, and state updates — fast enough to feel live.
**Depends on**: Phase 1
**Requirements**: AGENT-01, AGENT-02, AGENT-03, AGENT-04, AGENT-05, ENG-01, ENG-03
**Success Criteria** (what must be TRUE):
  1. Each on-field player fires one `claude-sonnet-4-6` call per play (in parallel via `Promise.all`) and returns strict JSON `{ decision, confidence (0-100), reasoning }` given its profile, assignment, fatigue, situation, and the opponent's visible formation (never their play call).
  2. One Judge call per play receives all player decisions, all profiles, and the matchup list and returns strict JSON with per-matchup rulings (`players`, `context`, `ruling`, `winner`) plus a `playResult` (`outcome`, `yardsGained`, `turnovers`, `summary`).
  3. `POST /api/play` runs the full loop (validate → parallel player agents → build matchups → Judge → apply ruling → update fatigue → return updated state + post-play film) and a console/curl call advances a real play end-to-end.
  4. Full `gameState` is passed into every agent and Judge call with no memory carried between calls; fatigue decreases each play for on-field players and below 60 effectiveness drop is surfaced to agents.
**Plans**: TBD

### Phase 3: Frontend & Post-Play Film
**Goal**: A coach can sit at a war-room screen, call a play, and watch the agent-resolved outcome play back as animated film.
**Depends on**: Phase 2
**Requirements**: UI-01, UI-02, UI-03, UI-04, UI-05, UI-06, UI-08
**Success Criteria** (what must be TRUE):
  1. The React UI renders a scoreboard (teams, score, quarter, clock), a top-down SVG FieldView (yard lines, hash marks, labeled end zones, players — offense amber / defense white with labels), a CoachPanel (formation / personnel / play / timeout / Ready Up), a PlayLog, and AgentStatus fatigue indicators, all wired to the backend.
  2. Submitting a play via Ready Up calls `POST /api/play` and the UI updates score, field, log, and fatigue from the returned state.
  3. After resolution, post-play film animates routes (dotted lines) on the field SVG, highlights winning/losing matchups (green=offense, red=defense), then freezes on the final frame.
  4. The war-room visual design is applied: near-black (#0A0E1A) background, electric amber (#F5A623) accents, white-on-dark-green (#1A3A2A) field, monospace for log/stats, sans-serif for labels, no gradients/glow.
**Plans**: TBD
**UI hint**: yes

### Phase 4: Turnovers, Win Condition & Live Data
**Goal**: A full game plays to its conclusion (turnovers flip possession, first touchdown wins) using real NFL stat profiles pulled from You.com with a safe fallback.
**Depends on**: Phase 3
**Requirements**: ENG-04, ENG-05, UI-07, INTEG-01, INTEG-02
**Success Criteria** (what must be TRUE):
  1. The turnover engine detects interceptions and fumbles from the Judge ruling, flips possession, resets down/distance, and updates field position.
  2. The first touchdown (fieldPosition ≥ 100) ends the game, awards auto-PAT (7), and sets a terminal win state with a drive summary.
  3. A win screen displays the winner, the final play log, and the drive summary.
  4. At game start, the You.com Search API pulls real NFL player stat profiles mapped to the player schema, and hardcoded fallback values (top-32 starters per position) are used when You.com returns incomplete data.
**Plans**: TBD

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Backend Foundation | 0/0 | Not started | - |
| 2. Agent Engine & Play Resolution | 0/0 | Not started | - |
| 3. Frontend & Post-Play Film | 0/0 | Not started | - |
| 4. Turnovers, Win Condition & Live Data | 0/0 | Not started | - |

---
*Last updated: 2026-06-28 after roadmap creation*
