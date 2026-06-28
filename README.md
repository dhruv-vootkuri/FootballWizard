# Gridiron Council

A 1v1 football strategy game where two human coaches face off and **every player on the field is a Claude agent**. Plays are not simulated with physics — each player agent makes a pre-snap read, and a **Judge agent** rules every matchup and the play outcome over real NFL player stat profiles. First touchdown wins.

- **Backend** — Node + Express, the agent engine, and the canonical game state machine (`backend/`)
- **Frontend** — React + Vite war-room UI: top-down SVG field, play log, post-play film, coach panel (`frontend/`)
- **Model** — every player call and the Judge call use Anthropic `claude-sonnet-4-6`
- **Live data** — optional You.com Search enrichment at game start, with a hardcoded fallback

## Quick start

```bash
# 1. install (root convenience script installs both workspaces)
npm install            # installs concurrently for the dev script
npm run install:all    # installs backend + frontend deps

# 2. configure the API key (required — plays are Claude calls)
cp backend/.env.example backend/.env
#   then edit backend/.env and set ANTHROPIC_API_KEY=sk-ant-...

# 3. run both servers
npm run dev            # backend :3001  +  frontend :5173
```

Open <http://localhost:5173>, click **New Game — Chiefs vs Bills**, call a play on offense and a defensive call, and hit **Snap**.

Run the pieces independently if you prefer:

```bash
npm run dev:backend    # Express on :3001
npm run dev:frontend   # Vite on :5173 (proxies /api → :3001)
```

## How a play resolves

1. The offense coach calls a formation/personnel/play; the defense coach calls a front + coverage (hidden from the offense agents).
2. `POST /api/play` fires **one Claude call per fielded player in parallel** — each sees only their profile, assignment, fatigue, the situation, and the opponent's *formation* (never their play call).
3. The engine builds the matchup list and makes **one Judge call** with every decision, every profile, and the matchups.
4. The Judge returns per-matchup rulings + a final play result (outcome, yards, turnover, summary).
5. The engine applies the ruling: field position, down & distance, turnovers, fatigue, and the touchdown/win check. The post-play film animates the routes and highlights which matchups broke down.

## API

| Method | Route | Purpose |
|--------|-------|---------|
| `GET`  | `/api/health` | Liveness + whether an API key is configured |
| `GET`  | `/api/catalog` | Teams + offensive/defensive playbooks (drives the UI) |
| `POST` | `/api/game` | Create a game (`{home, away}`) |
| `GET`  | `/api/state/:gameId` | Current canonical game state |
| `POST` | `/api/play` | Resolve a play (`{gameId, offense:{playId}, defense:{callId}}`) |

## Live NFL data (optional)

Hardcoded ratings ship by default so the game always runs. To pull real stats at game start, set in `backend/.env`:

```bash
USE_YOUCOM=true
YOUCOM_API_KEY=your-you.com-key
```

When enabled, the backend searches You.com for each fielded skill player, asks Claude to map the snippets onto the rating schema, and merges the values over the baseline. Any failure falls back to the hardcoded ratings.

## Notes & scope

- One game, single screen, both coach panels — fully playable end-to-end to first touchdown.
- Real-time two-browser play (one coach per window), full team selection, and InsForge deployment are intentionally deferred (see `.planning/REQUIREMENTS.md` v2).
- Game state is in memory; there is no persistence (single game to first TD by design).
