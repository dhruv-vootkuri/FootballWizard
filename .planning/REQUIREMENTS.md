# Requirements: Gridiron Council

**Defined:** 2026-06-28
**Core Value:** A coach calls a play, every on-field player reasons independently as a Claude agent, and the Judge returns a believable, strategically-meaningful outcome — fast enough to feel live.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Data & State

- [ ] **DATA-01**: Canonical `gameState` object models the full game (status, possession, down, yardsToGo, fieldPosition, quarter, score, both teams, playHistory, currentMatchups, postPlayFilm) and is the single server-side source of truth
- [ ] **DATA-02**: Position-sparse player schema (name, team, position, position-relevant stats, fatigue, tendencies) with only relevant stat blocks populated per position
- [ ] **DATA-03**: Two hardcoded teams (Kansas City Chiefs, Buffalo Bills) with full per-player stat profiles
- [ ] **DATA-04**: Each team has a fixed 12-play playbook (pass / run / special) with per-position assignments per play

### Agents

- [ ] **AGENT-01**: Player Agent makes one Claude (`claude-sonnet-4-6`) call per on-field player per play, given the player's profile, assignment, fatigue, current situation, and the opponent's visible formation (not their play call)
- [ ] **AGENT-02**: Player Agent returns strict JSON: `{ decision, confidence (0-100), reasoning }` — one pre-snap decision
- [ ] **AGENT-03**: Judge Agent makes one Claude call per play receiving all player decisions, all profiles, and the matchup list, ruling on each matchup
- [ ] **AGENT-04**: Judge Agent returns strict JSON: per-matchup rulings (`players`, `context`, `ruling`, `winner`) plus a `playResult` (`outcome`, `yardsGained`, `turnovers`, `summary`)
- [ ] **AGENT-05**: Full `gameState` is passed into every agent and Judge call with no memory carried between calls

### Engine & API

- [ ] **ENG-01**: `POST /api/play` runs the play loop: validate coach input → fire all player agents in parallel (`Promise.all`) → build matchup list → call Judge → apply ruling to state → update fatigue → return updated state + post-play film
- [ ] **ENG-02**: `GET /api/state` returns the current canonical game state
- [ ] **ENG-03**: Fatigue decreases each play for players who were on the field; below 60 effectiveness drops (surfaced to agents)
- [ ] **ENG-04**: Turnover engine detects interceptions and fumbles from the Judge ruling, flips possession, resets down/distance, and updates field position
- [ ] **ENG-05**: Win condition — first touchdown (fieldPosition ≥ 100) ends the game, awards auto-PAT (7), and sets a terminal/win state with drive summary

### Frontend UI

- [ ] **UI-01**: Scoreboard header shows both teams, score, quarter, and clock
- [ ] **UI-02**: Top-down SVG FieldView renders yard lines, hash marks, labeled end zones, and player positions (offense amber, defense white) with position labels
- [ ] **UI-03**: CoachPanel lets a coach pick formation, personnel, and play, call a timeout, and hit Ready Up to submit a play
- [ ] **UI-04**: PlayLog shows the play-by-play text log of recent plays and outcomes
- [ ] **UI-05**: AgentStatus shows per-player fatigue/status indicators for active players
- [ ] **UI-06**: Post-play film animates routes (dotted lines) on the field SVG after resolution, highlights winning/losing matchups (green=offense, red=defense), then freezes on the final frame
- [ ] **UI-07**: Win screen displays the winner, final play log, and drive summary
- [ ] **UI-08**: War-room visual design applied — near-black (#0A0E1A) background, electric amber (#F5A623) accents, white-on-dark-green (#1A3A2A) field, monospace for log/stats, sans-serif for labels, no gradients/glow

### Live Data Integration

- [ ] **INTEG-01**: You.com Search API pulls real NFL player stat profiles at game start and maps results to the player schema
- [ ] **INTEG-02**: Hardcoded fallback values (top-32 starters per position) are used when You.com returns incomplete data

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Multiplayer & Scale

- **MULTI-01**: Real-time synchronized two-browser sessions (live coach-vs-coach over the network)
- **MULTI-02**: Team selection beyond Chiefs/Bills (full league via You.com)
- **MULTI-03**: InsForge cloud deployment of the agent orchestration

### Game Depth

- **DEPTH-01**: Field goals, punts, and full special teams
- **DEPTH-02**: Multi-drive / full-quarter / full-game scoring beyond first-TD

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Physics simulation / real-time animation engine | Outcomes are reasoned by agents, not simulated — core design choice |
| Full season / franchise / standings | Single game to first TD only |
| User accounts, auth, persistence | Ephemeral in-memory game state; demo-focused |
| Kicking game beyond auto-PAT | Win is first TD |
| Mobile-native apps | Web only |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| DATA-01 | Phase 1 | Pending |
| DATA-02 | Phase 1 | Pending |
| DATA-03 | Phase 1 | Pending |
| DATA-04 | Phase 1 | Pending |
| ENG-02 | Phase 1 | Pending |
| AGENT-01 | Phase 2 | Pending |
| AGENT-02 | Phase 2 | Pending |
| AGENT-03 | Phase 2 | Pending |
| AGENT-04 | Phase 2 | Pending |
| AGENT-05 | Phase 2 | Pending |
| ENG-01 | Phase 2 | Pending |
| ENG-03 | Phase 2 | Pending |
| UI-01 | Phase 3 | Pending |
| UI-02 | Phase 3 | Pending |
| UI-03 | Phase 3 | Pending |
| UI-04 | Phase 3 | Pending |
| UI-05 | Phase 3 | Pending |
| UI-06 | Phase 3 | Pending |
| UI-08 | Phase 3 | Pending |
| ENG-04 | Phase 4 | Pending |
| ENG-05 | Phase 4 | Pending |
| UI-07 | Phase 4 | Pending |
| INTEG-01 | Phase 4 | Pending |
| INTEG-02 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 25 total
- Mapped to phases: 25
- Unmapped: 0

---
*Requirements defined: 2026-06-28*
*Last updated: 2026-06-28 after roadmap creation*
