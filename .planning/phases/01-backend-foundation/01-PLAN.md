---
phase: 01-backend-foundation
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - package.json
  - src/data/playerSchema.js
  - src/data/gameState.js
  - src/data/teams/chiefs.js
  - src/data/teams/bills.js
  - src/data/playbooks.js
autonomous: true
requirements: [DATA-01, DATA-02, DATA-03, DATA-04]

must_haves:
  truths:
    - "buildInitialState() returns a fully-modeled canonical gameState with every documented top-level field present"
    - "Both Chiefs and Bills load with full per-player profiles using a position-sparse stat schema"
    - "Only position-relevant stat blocks are populated per player; irrelevant blocks are null"
    - "Each team exposes exactly 12 plays (pass/run/special) with per-position assignments"
    - "gameState already contains the Phase-2 seam fields currentMatchups and postPlayFilm (empty but present)"
  artifacts:
    - path: "src/data/playerSchema.js"
      provides: "createPlayer factory + per-position stat-block definitions (sparse)"
      contains: "createPlayer"
    - path: "src/data/gameState.js"
      provides: "buildInitialState() returning the canonical gameState"
      exports: ["buildInitialState"]
    - path: "src/data/teams/chiefs.js"
      provides: "Kansas City Chiefs roster of player profiles"
      contains: "Chiefs"
    - path: "src/data/teams/bills.js"
      provides: "Buffalo Bills roster of player profiles"
      contains: "Bills"
    - path: "src/data/playbooks.js"
      provides: "12-play playbook per team with per-position assignments"
      contains: "playbook"
  key_links:
    - from: "src/data/gameState.js"
      to: "src/data/teams/chiefs.js"
      via: "import roster into gameState.teams"
      pattern: "chiefs"
    - from: "src/data/gameState.js"
      to: "src/data/playbooks.js"
      via: "attach playbook to each team"
      pattern: "playbook"
    - from: "src/data/teams/chiefs.js"
      to: "src/data/playerSchema.js"
      via: "createPlayer factory"
      pattern: "createPlayer"
---

<objective>
Build the data foundation for Gridiron Council: the position-sparse player schema, the canonical `gameState` model, the two hardcoded team rosters (Chiefs, Bills), and each team's fixed 12-play playbook. This is pure data + a state builder — no Express, no agents.

Purpose: Everything downstream (the Express endpoints in this phase, the agent loop in Phase 2) consumes these contracts. Defining the canonical shape now, exactly as CLAUDE.md and the roadmap specify, prevents a later schema scavenger hunt and keeps Phase 2 forward-compatible.

Output: `src/data/playerSchema.js`, `src/data/gameState.js`, `src/data/teams/chiefs.js`, `src/data/teams/bills.js`, `src/data/playbooks.js`, plus an initialized `package.json`.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/REQUIREMENTS.md
@CLAUDE.md

<contracts>
<!-- These are the canonical shapes copied from CLAUDE.md + ROADMAP. The executor MUST match these field names exactly so Phase 2 (agents) and Plan 02 (Express endpoints) consume them without translation. -->

Canonical gameState (DATA-01) — top-level fields that MUST all exist:
```js
{
  status,          // 'pregame' | 'in_progress' | 'final'  -> start as 'in_progress'
  possession,      // teamId of offense -> 'KC' to start
  down,            // 1-4 -> 1 to start
  yardsToGo,       // yards for first down -> 10 to start
  fieldPosition,   // 0-100, distance from offense's own goal line -> 25 to start
  quarter,         // 1-4 -> 1 to start
  clock,           // seconds remaining in quarter -> 900 (15 min) to start
  score,           // { KC: 0, BUF: 0 }
  teams,           // { KC: <team>, BUF: <team> }
  playHistory,     // [] of resolved plays (filled in Phase 2)
  currentMatchups, // [] PHASE-2 SEAM: per-play matchup rulings, empty for now
  postPlayFilm     // null PHASE-2 SEAM: animated film payload, null for now
}
```

A `team` object:
```js
{
  id,        // 'KC' | 'BUF'
  name,      // 'Kansas City Chiefs' | 'Buffalo Bills'
  abbr,      // 'KC' | 'BUF'
  roster,    // [ <player>, ... ]
  playbook   // [ <play>, ... ]  (12 plays, attached from playbooks.js)
}
```

Player schema (DATA-02) — position-sparse. createPlayer(base) returns:
```js
{
  name,        // 'Patrick Mahomes'
  team,        // 'KC'
  position,    // 'QB' | 'WR' | 'RB' | 'OL' | 'DL' | 'LB' | 'CB' | 'S'
  number,      // jersey number
  fatigue,     // 0-100 effectiveness, starts at 100 (below 60 = drop, surfaced to agents in Phase 2)
  tendencies,  // short string describing play style, e.g. 'aggressive deep-ball thrower'
  stats        // ONLY the block for this position is populated; all others null
}
```

stats blocks — populate ONLY the one matching the player's position, set the rest to null:
```js
stats: {
  qb:  { arm_strength, accuracy, mobility, decision_making, deep_ball } | null,
  wr:  { speed, route_running, hands, separation, deep_threat } | null,
  rb:  { speed, break_tackle, vision, hands, pass_block } | null,
  ol:  { pass_block, run_block, strength, awareness } | null,
  dl:  { pass_rush, run_stop, strength, motor } | null,
  lb:  { coverage, run_stop, blitz, tackling, awareness } | null,
  cb:  { speed, coverage, ball_skills, press, zone_range } | null,
  s:   { coverage, range, tackling, ball_skills, awareness } | null
}
```
All numeric stat values are 0-100 ratings (Madden-style).

Play schema (DATA-04) — each playbook has exactly 12 plays:
```js
{
  id,           // 'pa-deep-cross'
  name,         // 'PA Deep Cross'
  type,         // 'pass' | 'run' | 'special'
  formation,    // 'Shotgun Trips' etc — what the OPPONENT can see (fog of war)
  personnel,    // '11' | '12' | '21' etc
  assignments   // { POS_or_role: 'assignment text', ... } per-position assignment
}
```
</contracts>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Initialize package.json and the player schema</name>
  <read_first>
    - CLAUDE.md (stack: Node.js + Express, model claude-sonnet-4-6, core design rules — schema must be fully serializable / self-contained)
    - .planning/REQUIREMENTS.md (DATA-02 sparse player schema)
    - The <contracts> block in this plan's <context> (canonical player + stats shapes)
  </read_first>
  <files>package.json, src/data/playerSchema.js</files>
  <action>
    Run `npm init -y`, then edit package.json: set `"name": "gridiron-council"`, `"type": "module"` (use ESM `import`/`export` throughout the project), `"version": "0.1.0"`, and add a `"scripts"` block with `"start": "node src/server.js"` and `"dev": "node --watch src/server.js"` (server.js is created in Plan 02 — the script can reference it now). Do NOT install any dependencies in this task (Express is added in Plan 02).

    Create `src/data/playerSchema.js` exporting:
    1. `POSITIONS` — array: `['QB','WR','RB','OL','DL','LB','CB','S']`.
    2. `emptyStats()` — returns an object with all eight blocks (`qb, wr, rb, ol, dl, lb, cb, s`) set to `null`. This is the position-sparse default.
    3. `createPlayer(base)` — factory taking `{ name, team, position, number, tendencies, stats }`. It MUST:
       - Validate `position` is in POSITIONS (throw `Error('invalid position: ' + position)` if not).
       - Build the player object with fields exactly: `name, team, position, number, fatigue, tendencies, stats`.
       - Set `fatigue` to `100` by default (full effectiveness; Phase 2 decrements it; below 60 is a drop surfaced to agents).
       - Start from `emptyStats()` and populate ONLY the block whose key matches the lowercased position (e.g. position `'QB'` populates `stats.qb`), copying the caller-provided stat values into it. All other blocks stay `null`. This enforces the sparse rule structurally.
    The stat-block keys per position MUST match the <contracts> block exactly:
      qb: arm_strength, accuracy, mobility, decision_making, deep_ball
      wr: speed, route_running, hands, separation, deep_threat
      rb: speed, break_tackle, vision, hands, pass_block
      ol: pass_block, run_block, strength, awareness
      dl: pass_rush, run_stop, strength, motor
      lb: coverage, run_stop, blitz, tackling, awareness
      cb: speed, coverage, ball_skills, press, zone_range
      s:  coverage, range, tackling, ball_skills, awareness
    All stat values are 0-100 integers.
  </action>
  <verify>
    <automated>node -e "import('./src/data/playerSchema.js').then(m=>{const p=m.createPlayer({name:'Test QB',team:'KC',position:'QB',number:15,tendencies:'aggressive',stats:{arm_strength:99,accuracy:92,mobility:88,decision_making:90,deep_ball:95}});if(p.fatigue!==100)throw new Error('fatigue default');if(p.stats.qb.arm_strength!==99)throw new Error('qb block');if(p.stats.wr!==null||p.stats.cb!==null)throw new Error('non-QB blocks must be null');console.log('OK')})"</automated>
  </verify>
  <acceptance_criteria>
    - `grep -q '"type": "module"' package.json` (ESM enabled)
    - `grep -q '"start": "node src/server.js"' package.json`
    - `grep -q 'export function createPlayer' src/data/playerSchema.js` (or `export const createPlayer`)
    - `grep -q 'export function emptyStats' src/data/playerSchema.js`
    - `grep -q "POSITIONS" src/data/playerSchema.js`
    - The verify node command prints `OK` (fatigue defaults to 100, only the position-matching stat block is populated, others null)
  </acceptance_criteria>
  <done>package.json is ESM with start/dev scripts; createPlayer produces a sparse player where exactly one stat block is populated and fatigue defaults to 100.</done>
</task>

<task type="auto">
  <name>Task 2: Build Chiefs + Bills rosters and the 12-play playbooks</name>
  <read_first>
    - src/data/playerSchema.js (the createPlayer factory and stat-block keys you must conform to)
    - CLAUDE.md (DATA-03 Chiefs/Bills, DATA-04 12-play playbook, fog-of-war rule — formation is visible, play call is not)
    - The <contracts> block in this plan's <context> (team and play shapes)
  </read_first>
  <files>src/data/teams/chiefs.js, src/data/teams/bills.js, src/data/playbooks.js</files>
  <action>
    Create `src/data/teams/chiefs.js` and `src/data/teams/bills.js`, each importing `createPlayer` from `../playerSchema.js` and exporting a roster array of at least the starting 11 offense + key defenders. Use real, plausible NFL profiles. Required starters per team (use realistic 0-100 ratings; values are illustrative, executor sets sensible numbers):

    CHIEFS (team 'KC'): Patrick Mahomes (QB #15, aggressive deep-ball thrower), Travis Kelce (WR/TE #87 — model as WR block, possession route runner), Rashee Rice (WR #4, separation), Isiah Pacheco (RB #10, break_tackle runner), Creed Humphrey (OL #52, pass_block anchor). Defense: Chris Jones (DL #95, elite pass_rush), Nick Bolton (LB #32, coverage+run_stop), Trent McDuffie (CB #22, press/zone), Justin Reid (S #20, range).

    BILLS (team 'BUF'): Josh Allen (QB #17, mobile gunslinger), Stefon Diggs (WR #14, route_running), Khalil Shakir (WR #10, separation), James Cook (RB #4, vision/speed), Dion Dawkins (OL #73, pass_block). Defense: Ed Oliver (DL #91, pass_rush/motor), Matt Milano (LB #58, coverage), Rasul Douglas (CB #31, ball_skills), Damar Hamlin (S #3, tackling/awareness).

    Each player MUST be built via `createPlayer(...)` so the sparse rule is enforced and only the position-matching stat block is populated. Set realistic `tendencies` strings and jersey `number`s.

    Create `src/data/playbooks.js` exporting `chiefsPlaybook` and `billsPlaybook`, each an array of EXACTLY 12 plays matching the play schema in <contracts>. Distribution per team: ~6 pass, ~4 run, ~2 special (one of which can be a kneel/victory formation; this is the demo, no full special teams per Out of Scope). Each play has `id, name, type, formation, personnel, assignments`. `assignments` is an object keyed by position/role (e.g. `{ QB: 'read deep cross, check down to RB', WR1: 'deep cross', WR2: 'go route', RB: 'pass block then flat', OL: 'slide protect right' }`) describing what each on-field role does — these feed Player Agents in Phase 2. `formation` is the visible pre-snap look (fog of war: opponent sees formation, not the play call). Give the two teams distinct play names/identities (Chiefs = motion-heavy spread; Bills = Allen-led RPO/power) but identical schema. Export a convenience map too: `export const playbooks = { KC: chiefsPlaybook, BUF: billsPlaybook }`.
  </action>
  <verify>
    <automated>node -e "Promise.all([import('./src/data/teams/chiefs.js'),import('./src/data/teams/bills.js'),import('./src/data/playbooks.js')]).then(([c,b,p])=>{const kc=c.Chiefs||c.chiefs||c.default;const buf=b.Bills||b.bills||b.default;if(!Array.isArray(kc)||kc.length<9)throw new Error('chiefs roster');const mh=kc.find(x=>x.position==='QB');if(!mh.stats.qb||mh.stats.wr!==null)throw new Error('QB sparse');if(p.playbooks.KC.length!==12||p.playbooks.BUF.length!==12)throw new Error('must be 12 plays');const types=new Set(p.playbooks.KC.map(x=>x.type));if(!types.has('pass')||!types.has('run'))throw new Error('play types');if(!p.playbooks.KC[0].assignments)throw new Error('assignments');console.log('OK')})"</automated>
  </verify>
  <acceptance_criteria>
    - `grep -q "Mahomes" src/data/teams/chiefs.js` and `grep -q "Allen" src/data/teams/bills.js`
    - `grep -q "createPlayer" src/data/teams/chiefs.js` and `grep -q "createPlayer" src/data/teams/bills.js`
    - Each playbook has exactly 12 entries (verify node command checks `.length !== 12`)
    - Every play object has `id`, `name`, `type`, `formation`, `personnel`, `assignments` (verify command checks `assignments` presence)
    - `playbooks.KC` and `playbooks.BUF` both resolve and contain `type` values including `'pass'` and `'run'`
    - The verify node command prints `OK`
  </acceptance_criteria>
  <done>Both rosters export ≥9 sparse-schema players built via createPlayer; both playbooks contain exactly 12 schema-conformant plays with per-position assignments; a `playbooks` map keys them by team id.</done>
</task>

<task type="auto">
  <name>Task 3: Assemble the canonical gameState builder</name>
  <read_first>
    - src/data/teams/chiefs.js, src/data/teams/bills.js, src/data/playbooks.js (the data you assemble)
    - CLAUDE.md (DATA-01 canonical gameState, server-authoritative rule, no-memory rule — state must be fully self-contained & serializable)
    - The <contracts> block in this plan's <context> (canonical gameState + team shapes, including the Phase-2 seam fields)
  </read_first>
  <files>src/data/gameState.js</files>
  <action>
    Create `src/data/gameState.js` exporting `buildInitialState()` which returns a fresh canonical gameState object every call (no shared mutable references — deep-clone the rosters/playbooks via `structuredClone` so a game can be reset and so state stays self-contained/serializable per the no-memory rule). The returned object MUST have every top-level field from the <contracts> block:
      status: 'in_progress'
      possession: 'KC'
      down: 1
      yardsToGo: 10
      fieldPosition: 25
      quarter: 1
      clock: 900
      score: { KC: 0, BUF: 0 }
      teams: { KC: {...}, BUF: {...} }
      playHistory: []
      currentMatchups: []   // PHASE-2 SEAM — leave empty; Phase 2 fills per-play matchup rulings
      postPlayFilm: null     // PHASE-2 SEAM — leave null; Phase 2 sets the animated film payload
    Build each team object as `{ id, name, abbr, roster, playbook }`:
      KC: id 'KC', name 'Kansas City Chiefs', abbr 'KC', roster = Chiefs roster, playbook = playbooks.KC
      BUF: id 'BUF', name 'Buffalo Bills', abbr 'BUF', roster = Bills roster, playbook = playbooks.BUF
    Import rosters from `./teams/chiefs.js` and `./teams/bills.js`, and the playbooks map from `./playbooks.js`. Add a short JSDoc comment block above buildInitialState listing the canonical fields so the contract is documented at the source of truth. Also export a `TEAM_IDS = ['KC','BUF']` constant for reuse by the validation layer in Plan 02.
  </action>
  <verify>
    <automated>node -e "import('./src/data/gameState.js').then(m=>{const s=m.buildInitialState();const req=['status','possession','down','yardsToGo','fieldPosition','quarter','score','teams','playHistory','currentMatchups','postPlayFilm'];for(const f of req)if(!(f in s))throw new Error('missing field: '+f);if(s.status!=='in_progress'||s.possession!=='KC')throw new Error('initial values');if(!s.teams.KC.playbook||s.teams.KC.playbook.length!==12)throw new Error('KC playbook');if(s.postPlayFilm!==null)throw new Error('film seam');if(!Array.isArray(s.currentMatchups)||s.currentMatchups.length!==0)throw new Error('matchups seam');const s2=m.buildInitialState();s.score.KC=7;if(s2.score.KC!==0)throw new Error('not isolated');const j=JSON.parse(JSON.stringify(s));console.log('OK')})"</automated>
  </verify>
  <acceptance_criteria>
    - `grep -q 'export function buildInitialState' src/data/gameState.js`
    - `grep -q 'currentMatchups' src/data/gameState.js` and `grep -q 'postPlayFilm' src/data/gameState.js` (Phase-2 seams present)
    - `grep -q 'structuredClone' src/data/gameState.js` (fresh isolated state per call)
    - `grep -q "TEAM_IDS" src/data/gameState.js`
    - The verify node command prints `OK` — all 11 canonical fields present, initial values correct, both playbooks have 12 plays, seams empty/null, two builds are isolated, state is JSON-serializable
  </acceptance_criteria>
  <done>buildInitialState() returns a complete, JSON-serializable canonical gameState with both teams (roster + 12-play playbook), correct initial values, the Phase-2 seam fields present, and no shared mutable state between calls.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| (none in this plan) | This plan produces pure in-process data + a state builder. No external input crosses any boundary here — no HTTP, no network, no user data. All inputs are hardcoded developer-authored constants. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-01-01 | Tampering | shared mutable gameState across games | mitigate | buildInitialState deep-clones via structuredClone so one game's mutations cannot corrupt another's initial state; verified by the isolation check in Task 3 |
| T-01-02 | Information Disclosure | serialization of state | accept | gameState contains only public NFL stat profiles; no secrets, PII, or credentials are ever placed in state (model API key lives in env at Phase 2, never in gameState) |
| (deferred) | All HTTP-surface threats | /api/state, /api/play | (covered in Plan 02) | Input validation, oversized-body, prototype-pollution, and error-leak threats live at the HTTP boundary, which this plan does not create — see Plan 02 threat model |
</threat_model>

<verification>
- `node -e "import('./src/data/gameState.js').then(m=>console.log(JSON.stringify(m.buildInitialState()).length))"` prints a number > 1000 (full state serializes).
- `node --check src/data/playerSchema.js && node --check src/data/gameState.js && node --check src/data/playbooks.js` all pass (valid ESM syntax).
- Both playbooks contain exactly 12 plays; every player has exactly one populated stat block.
</verification>

<success_criteria>
- DATA-02: createPlayer enforces a position-sparse schema (one populated block, rest null).
- DATA-03: Chiefs and Bills rosters load with full per-player profiles via createPlayer.
- DATA-04: Each team has exactly 12 plays (pass/run/special) with per-position assignments.
- DATA-01: buildInitialState() returns the complete canonical gameState including the Phase-2 seam fields (currentMatchups, postPlayFilm), JSON-serializable and isolated per call.
</success_criteria>

<output>
After completion, create `.planning/phases/01-backend-foundation/01-01-SUMMARY.md`
</output>
