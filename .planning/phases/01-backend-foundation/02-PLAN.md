---
phase: 01-backend-foundation
plan: 02
type: execute
wave: 2
depends_on: [01]
files_modified:
  - package.json
  - src/state/store.js
  - src/api/validatePlay.js
  - src/api/routes.js
  - src/server.js
autonomous: true
requirements: [ENG-02, DATA-01]

must_haves:
  truths:
    - "An Express server boots on a configurable port and stays up"
    - "GET /api/state returns 200 with the complete canonical gameState as JSON"
    - "POST /api/play validates a coach play call against current state and returns the current state"
    - "Malformed, oversized, illegal, or prototype-polluting POST bodies are rejected with 4xx and no internal leak"
    - "The play loop has a clearly marked seam where Phase 2's agent resolution will plug in"
  artifacts:
    - path: "src/state/store.js"
      provides: "in-memory authoritative gameState holder (getState/resetState)"
      exports: ["getState", "resetState"]
    - path: "src/api/validatePlay.js"
      provides: "play-call validation against current state"
      exports: ["validatePlayCall"]
    - path: "src/api/routes.js"
      provides: "GET /api/state and POST /api/play handlers"
      contains: "/api/play"
    - path: "src/server.js"
      provides: "Express app boot with json body limit + error handler"
      contains: "express"
  key_links:
    - from: "src/api/routes.js"
      to: "src/state/store.js"
      via: "getState() to read authoritative state"
      pattern: "getState"
    - from: "src/api/routes.js"
      to: "src/api/validatePlay.js"
      via: "validatePlayCall on POST /api/play"
      pattern: "validatePlayCall"
    - from: "src/state/store.js"
      to: "src/data/gameState.js"
      via: "buildInitialState() seeds the store"
      pattern: "buildInitialState"
    - from: "src/server.js"
      to: "src/api/routes.js"
      via: "app.use mounts the router"
      pattern: "routes"
---

<objective>
Stand up the Express backend that serves the canonical gameState and accepts validated play calls. `GET /api/state` reports the single source of truth; `POST /api/play` is a validated scaffold (validate → return state) with a clearly marked seam where Phase 2's agent loop will slot in. Input validation and safe error handling satisfy the ASVS L1 threat model for the two HTTP endpoints.

Purpose: This makes the data foundation (Plan 01) reachable over HTTP and locks the server-authoritative, server-owns-transitions contract before agents arrive.

Output: `src/state/store.js`, `src/api/validatePlay.js`, `src/api/routes.js`, `src/server.js`, plus Express added to package.json.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/ROADMAP.md
@.planning/REQUIREMENTS.md
@CLAUDE.md
@.planning/phases/01-backend-foundation/01-PLAN.md

<interfaces>
<!-- Contracts produced by Plan 01 (Wave 1). The executor consumes these directly — no exploration needed. -->

From src/data/gameState.js:
```js
export function buildInitialState(): GameState  // complete canonical state, fresh per call
export const TEAM_IDS = ['KC', 'BUF']
```
GameState top-level fields (read these for validation):
  status ('in_progress'|'final'), possession ('KC'|'BUF'), down (1-4),
  yardsToGo, fieldPosition (0-100), quarter, clock, score {KC,BUF},
  teams { KC: {id,name,abbr,roster,playbook}, BUF: {...} },
  playHistory [], currentMatchups [], postPlayFilm null

Each team's playbook is an array of 12 plays:
```js
{ id, name, type: 'pass'|'run'|'special', formation, personnel, assignments }
```

Phase-2 forward-compat note: POST /api/play's real loop (ENG-01) is Phase 2.
This plan only validates + returns state, leaving the documented seam.
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: In-memory authoritative store + play-call validation</name>
  <read_first>
    - src/data/gameState.js (buildInitialState, TEAM_IDS — the state you wrap and validate against)
    - CLAUDE.md (server-authoritative state rule; in-memory, no persistence per Decisions; strict input validation)
    - .planning/REQUIREMENTS.md (ENG-02; ENG-01 noted as Phase 2 so validation must NOT resolve the play)
  </read_first>
  <files>src/state/store.js, src/api/validatePlay.js</files>
  <action>
    Create `src/state/store.js`: import `buildInitialState` from `../data/gameState.js`. Hold a module-level `let state = buildInitialState();`. Export `getState()` (returns the current state object — the single in-memory source of truth) and `resetState()` (reassigns `state = buildInitialState()` and returns it). No persistence (ephemeral demo per project Decisions). This is the only module allowed to own the mutable state reference.

    Create `src/api/validatePlay.js` exporting `validatePlayCall(state, body)` returning `{ ok: boolean, error?: string, play?: object }`. It MUST enforce, in order:
    1. Game is live: if `state.status !== 'in_progress'` → `{ ok:false, error:'game is not in progress' }`.
    2. Body is a plain object: if `body` is null, not an object, or an array → `{ ok:false, error:'invalid request body' }`.
    3. Prototype-pollution guard: reject if body contains own keys `__proto__`, `constructor`, or `prototype` → `{ ok:false, error:'invalid request body' }`. (Use `Object.prototype.hasOwnProperty` checks; never merge body into state.)
    4. Required fields: `body.teamId` (string) and `body.playId` (string) must be present and be strings → else `{ ok:false, error:'teamId and playId are required' }`.
    5. teamId is a known team: `TEAM_IDS.includes(body.teamId)` (import TEAM_IDS) → else `{ ok:false, error:'unknown teamId' }`.
    6. teamId must be the team on offense: `body.teamId === state.possession` → else `{ ok:false, error:'team does not have possession' }`.
    7. playId exists in THAT team's playbook: `state.teams[body.teamId].playbook.find(p => p.id === body.playId)` → if not found `{ ok:false, error:'play not in playbook' }`.
    On success return `{ ok:true, play }` (the resolved play object). Do NOT mutate state and do NOT resolve the play — resolution is Phase 2. Keep this pure (state in, verdict out).
  </action>
  <verify>
    <automated>node -e "Promise.all([import('./src/state/store.js'),import('./src/api/validatePlay.js'),import('./src/data/gameState.js')]).then(([st,v,gs])=>{const s=gs.buildInitialState();const good=s.teams.KC.playbook[0].id;if(!v.validatePlayCall(s,{teamId:'KC',playId:good}).ok)throw new Error('legal play rejected');if(v.validatePlayCall(s,{teamId:'BUF',playId:good}).ok)throw new Error('possession not enforced');if(v.validatePlayCall(s,{teamId:'KC',playId:'nope'}).ok)throw new Error('illegal play accepted');if(v.validatePlayCall(s,null).ok)throw new Error('null body accepted');if(v.validatePlayCall(s,JSON.parse('{\"__proto__\":{\"x\":1},\"teamId\":\"KC\",\"playId\":\"'+good+'\"}')).ok)throw new Error('proto pollution accepted');if(typeof st.getState().status!=='string')throw new Error('store');console.log('OK')})"</automated>
  </verify>
  <acceptance_criteria>
    - `grep -q 'export function getState' src/state/store.js` and `grep -q 'export function resetState' src/state/store.js`
    - `grep -q 'buildInitialState' src/state/store.js`
    - `grep -q 'export function validatePlayCall' src/api/validatePlay.js`
    - `grep -q '__proto__' src/api/validatePlay.js` and `grep -q 'hasOwnProperty' src/api/validatePlay.js` (prototype-pollution guard present)
    - `grep -q 'possession' src/api/validatePlay.js` (possession check present)
    - The verify node command prints `OK` (legal play passes; wrong-possession, illegal play, null body, and proto-pollution body all rejected)
  </acceptance_criteria>
  <done>store.js owns the single in-memory gameState; validatePlayCall rejects non-live games, malformed/array/null bodies, prototype-pollution keys, missing fields, unknown teams, out-of-possession teams, and plays not in the team's playbook — without mutating or resolving.</done>
</task>

<task type="auto">
  <name>Task 2: Express routes, server boot, and safe error handling</name>
  <read_first>
    - src/state/store.js, src/api/validatePlay.js (the functions the routes call)
    - CLAUDE.md (endpoints /api/state and /api/play; strict JSON; safe errors that do not leak internals)
    - <interfaces> block in this plan (GameState shape + Phase-2 seam expectation)
  </read_first>
  <files>package.json, src/api/routes.js, src/server.js</files>
  <action>
    Add Express: run `npm install express` (this updates package.json dependencies). Use the installed major version's standard API.

    Create `src/api/routes.js` exporting an Express `Router` (default export or named `router`):
    - `GET /api/state` → `res.json(getState())` (200 with the full canonical gameState). Import `getState` from `../state/store.js`.
    - `POST /api/play` → read `req.body`; call `validatePlayCall(getState(), req.body)`. If `!result.ok` → `res.status(400).json({ error: result.ok === false ? result.error : 'invalid play' })` (return the validation error string, which is a safe, non-internal message). If `ok` → THIS IS THE PHASE-2 SEAM: add a comment block `// PHASE 2 SEAM: run player agents (Promise.all) -> build matchups -> Judge -> apply ruling -> update fatigue -> set postPlayFilm here. For now, validated scaffold returns current state.` then `res.json(getState())` (returns the current, unchanged authoritative state). Do not mutate state in Phase 1.

    Create `src/server.js`:
    - `import express from 'express'` and the router from `./api/routes.js`.
    - `const app = express();`
    - `app.use(express.json({ limit: '32kb' }))` — caps body size so oversized payloads are rejected (DoS guard).
    - Mount the router: `app.use(router)` (routes already include the `/api` prefix).
    - Add a global error-handling middleware `(err, req, res, next) => { ... }` LAST that: handles JSON parse errors / body-too-large (`err.type === 'entity.parse.failed'` or `err.type === 'entity.too.large'`) with `res.status(400).json({ error: 'invalid request body' })`, and for anything else logs `err` server-side (`console.error`) but responds `res.status(500).json({ error: 'internal error' })` — NEVER send `err.message`/stack to the client (no internal leak).
    - `const PORT = process.env.PORT || 3001;` and `app.listen(PORT, () => console.log('Gridiron Council backend on :' + PORT))`.
    - Export `app` (named export) so it can be imported for tests without binding the port (guard the listen with `if (process.env.NODE_ENV !== 'test')` OR simply export app and also listen — choose export app + listen guarded by a check so the verify step can import without a port clash).
  </action>
  <verify>
    <automated>cd "$(git rev-parse --show-toplevel)" && PORT=3199 NODE_ENV=run node src/server.js & SRV=$!; sleep 1; ST=$(curl -s -o /dev/null -w "%{http_code}" localhost:3199/api/state); BODY=$(curl -s localhost:3199/api/state); PID=$(curl -s -X POST localhost:3199/api/play -H 'Content-Type: application/json' -d "{\"teamId\":\"KC\",\"playId\":\"$(echo "$BODY" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{const s=JSON.parse(d);console.log(s.teams.KC.playbook[0].id)})')\"}" -o /dev/null -w "%{http_code}"); BAD=$(curl -s -X POST localhost:3199/api/play -H 'Content-Type: application/json' -d '{"teamId":"KC","playId":"bogus"}' -o /dev/null -w "%{http_code}"); MAL=$(curl -s -X POST localhost:3199/api/play -H 'Content-Type: application/json' -d '{bad json' -o /dev/null -w "%{http_code}"); kill $SRV 2>/dev/null; echo "state=$ST play=$PID bad=$BAD malformed=$MAL"; [ "$ST" = "200" ] && echo "$BODY" | grep -q possession && [ "$PID" = "200" ] && [ "$BAD" = "400" ] && [ "$MAL" = "400" ] && echo PASS || (echo FAIL && exit 1)