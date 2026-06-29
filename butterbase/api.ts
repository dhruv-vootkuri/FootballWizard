// Gridiron Council / FootballWizard — single Butterbase serverless function.
//
// This bundles the whole backend engine (game state, formations, agents, the
// incremental resolver) into one Deno function. It is action-dispatched: the
// frontend POSTs { action, ... } and gets JSON back. Game state is persisted as
// JSON in the `games` table (ctx.db). Claude is called directly against the
// Anthropic API using ANTHROPIC_API_KEY from the function env (set via envVars).
//
// Actions: catalog | game | snap | run | timeout
//
// Mirrors the local Node/Express backend in backend/ — kept in sync by hand.

// ───────────────────────────── Claude ─────────────────────────────
const MODEL = "claude-sonnet-4-6";

// JSON-constrained Claude call via a single forced tool (stable across versions,
// no beta headers needed). Returns the parsed object matching `schema`.
async function callClaudeJSON(prompt: string, schema: any, opts: any, env: any) {
  const maxTokens = opts?.maxTokens ?? 1024;
  const key = env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY not configured on the function");
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      tools: [{ name: "emit", description: "Return the structured result.", input_schema: schema }],
      tool_choice: { type: "tool", name: "emit" },
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!resp.ok) throw new Error(`Anthropic ${resp.status}: ${(await resp.text()).slice(0, 200)}`);
  const data = await resp.json();
  const block = (data.content || []).find((b: any) => b.type === "tool_use");
  if (!block) throw new Error("Claude returned no tool_use block");
  return block.input;
}

// ───────────────────────────── Teams ─────────────────────────────
function player(role: string, name: string, number: number, position: string, stats: any, tendencies = "balanced") {
  return { role, name, number, position, stats, fatigue: 100, tendencies };
}

const CHIEFS = {
  id: "chiefs", name: "Kansas City Chiefs", abbr: "KC",
  players: [
    player("QB", "Patrick Mahomes", 15, "QB", { pocket_awareness: 96, decision_speed: 95, release_speed: 96, improvisation: 98, deep_accuracy: 93, short_accuracy: 95 }, "aggressive"),
    player("RB", "Isiah Pacheco", 10, "RB", { vision: 84, break_tackle: 86, elusiveness: 82, pass_blocking: 78 }, "aggressive"),
    player("WR1", "Rashee Rice", 4, "WR", { route_running: 87, separation_speed: 86, press_resistance: 84, catch_rating: 88, contested_catch: 85 }),
    player("WR2", "Xavier Worthy", 1, "WR", { route_running: 80, separation_speed: 97, press_resistance: 74, catch_rating: 80, contested_catch: 72 }, "aggressive"),
    player("WR3", "JuJu Smith-Schuster", 9, "WR", { route_running: 82, separation_speed: 76, press_resistance: 83, catch_rating: 84, contested_catch: 86 }, "conservative"),
    player("TE", "Travis Kelce", 87, "TE", { route_running: 94, separation_speed: 80, press_resistance: 88, catch_rating: 93, contested_catch: 90 }),
    player("LT", "Jawaan Taylor", 74, "OT", { pass_block: 84, run_block: 82, awareness: 80 }),
    player("LG", "Joe Thuney", 62, "OG", { pass_block: 92, run_block: 88, awareness: 90 }),
    player("C", "Creed Humphrey", 52, "C", { pass_block: 93, run_block: 90, awareness: 93 }),
    player("RG", "Trey Smith", 65, "OG", { pass_block: 86, run_block: 91, awareness: 84 }),
    player("RT", "Wanya Morris", 64, "OT", { pass_block: 78, run_block: 80, awareness: 76 }),
    player("LE", "George Karlaftis", 56, "DE", { pass_rush: 86, run_stop: 84, gap_discipline: 83 }, "aggressive"),
    player("DT1", "Chris Jones", 95, "DT", { pass_rush: 96, run_stop: 90, gap_discipline: 88 }, "aggressive"),
    player("DT2", "Tershawn Wharton", 98, "DT", { pass_rush: 80, run_stop: 82, gap_discipline: 81 }),
    player("RE", "Mike Danna", 51, "DE", { pass_rush: 80, run_stop: 83, gap_discipline: 82 }),
    player("WLB", "Leo Chenal", 54, "LB", { pursuit_speed: 82, zone_coverage: 72, blitz_rating: 86, run_fill: 88 }, "aggressive"),
    player("MLB", "Nick Bolton", 32, "LB", { pursuit_speed: 87, zone_coverage: 82, blitz_rating: 80, run_fill: 90 }),
    player("SLB", "Drue Tranquill", 23, "LB", { pursuit_speed: 85, zone_coverage: 84, blitz_rating: 78, run_fill: 83 }),
    player("CB1", "Trent McDuffie", 22, "CB", { man_coverage: 90, zone_awareness: 88, press_technique: 86, contest_catch: 84 }),
    player("CB2", "Jaylen Watson", 35, "CB", { man_coverage: 82, zone_awareness: 80, press_technique: 84, contest_catch: 80 }),
    player("FS", "Justin Reid", 20, "S", { zone_range: 86, deep_coverage: 85, run_support: 84 }),
    player("SS", "Bryan Cook", 6, "S", { zone_range: 82, deep_coverage: 80, run_support: 85 }, "aggressive"),
  ],
};

const BILLS = {
  id: "bills", name: "Buffalo Bills", abbr: "BUF",
  players: [
    player("QB", "Josh Allen", 17, "QB", { pocket_awareness: 90, decision_speed: 89, release_speed: 92, improvisation: 97, deep_accuracy: 91, short_accuracy: 88 }, "aggressive"),
    player("RB", "James Cook", 4, "RB", { vision: 86, break_tackle: 82, elusiveness: 88, pass_blocking: 76 }),
    player("WR1", "Khalil Shakir", 10, "WR", { route_running: 86, separation_speed: 85, press_resistance: 82, catch_rating: 89, contested_catch: 80 }),
    player("WR2", "Keon Coleman", 0, "WR", { route_running: 78, separation_speed: 82, press_resistance: 80, catch_rating: 82, contested_catch: 88 }),
    player("WR3", "Curtis Samuel", 1, "WR", { route_running: 80, separation_speed: 88, press_resistance: 74, catch_rating: 80, contested_catch: 72 }, "aggressive"),
    player("TE", "Dalton Kincaid", 86, "TE", { route_running: 85, separation_speed: 82, press_resistance: 78, catch_rating: 86, contested_catch: 80 }),
    player("LT", "Dion Dawkins", 73, "OT", { pass_block: 87, run_block: 85, awareness: 86 }),
    player("LG", "David Edwards", 76, "OG", { pass_block: 82, run_block: 83, awareness: 81 }),
    player("C", "Connor McGovern", 66, "C", { pass_block: 84, run_block: 85, awareness: 86 }),
    player("RG", "O'Cyrus Torrence", 64, "OG", { pass_block: 85, run_block: 89, awareness: 82 }),
    player("RT", "Spencer Brown", 79, "OT", { pass_block: 83, run_block: 86, awareness: 80 }),
    player("LE", "Greg Rousseau", 50, "DE", { pass_rush: 85, run_stop: 84, gap_discipline: 83 }),
    player("DT1", "Ed Oliver", 91, "DT", { pass_rush: 88, run_stop: 84, gap_discipline: 82 }, "aggressive"),
    player("DT2", "DaQuan Jones", 92, "DT", { pass_rush: 76, run_stop: 88, gap_discipline: 86 }),
    player("RE", "A.J. Epenesa", 57, "DE", { pass_rush: 80, run_stop: 85, gap_discipline: 83 }),
    player("WLB", "Matt Milano", 58, "LB", { pursuit_speed: 89, zone_coverage: 87, blitz_rating: 80, run_fill: 85 }),
    player("MLB", "Terrel Bernard", 43, "LB", { pursuit_speed: 88, zone_coverage: 84, blitz_rating: 82, run_fill: 86 }),
    player("SLB", "Dorian Williams", 42, "LB", { pursuit_speed: 86, zone_coverage: 78, blitz_rating: 80, run_fill: 82 }),
    player("CB1", "Christian Benford", 47, "CB", { man_coverage: 87, zone_awareness: 86, press_technique: 85, contest_catch: 83 }),
    player("CB2", "Rasul Douglas", 31, "CB", { man_coverage: 82, zone_awareness: 85, press_technique: 80, contest_catch: 84 }, "conservative"),
    player("FS", "Taylor Rapp", 20, "S", { zone_range: 83, deep_coverage: 82, run_support: 86 }),
    player("SS", "Damar Hamlin", 3, "S", { zone_range: 82, deep_coverage: 81, run_support: 84 }),
  ],
};

const PHYSICAL_BY_POSITION: any = {
  QB: { height_in: 75, weight_lb: 225, age: 27, forty: 4.8, vertical_in: 30 },
  RB: { height_in: 70, weight_lb: 215, age: 25, forty: 4.5, vertical_in: 36 },
  WR: { height_in: 73, weight_lb: 200, age: 26, forty: 4.45, vertical_in: 36 },
  TE: { height_in: 77, weight_lb: 250, age: 27, forty: 4.7, vertical_in: 33 },
  OT: { height_in: 78, weight_lb: 315, age: 27, forty: 5.2, vertical_in: 28 },
  OG: { height_in: 76, weight_lb: 315, age: 27, forty: 5.3, vertical_in: 27 },
  C: { height_in: 75, weight_lb: 305, age: 28, forty: 5.3, vertical_in: 27 },
  DE: { height_in: 76, weight_lb: 265, age: 26, forty: 4.8, vertical_in: 33 },
  DT: { height_in: 75, weight_lb: 305, age: 27, forty: 5.1, vertical_in: 29 },
  LB: { height_in: 74, weight_lb: 240, age: 26, forty: 4.65, vertical_in: 34 },
  CB: { height_in: 71, weight_lb: 195, age: 26, forty: 4.45, vertical_in: 37 },
  S: { height_in: 72, weight_lb: 205, age: 26, forty: 4.5, vertical_in: 36 },
};
function defaultPhysical(position: string) {
  return { ...(PHYSICAL_BY_POSITION[position] || PHYSICAL_BY_POSITION.WR) };
}
function getTeam(id: string): any {
  const src = id === "chiefs" ? CHIEFS : id === "bills" ? BILLS : null;
  if (!src) throw new Error(`Unknown team id: ${id}`);
  const team = JSON.parse(JSON.stringify(src));
  for (const p of team.players) p.physical = defaultPhysical(p.position);
  return team;
}
const TEAM_IDS = ["chiefs", "bills"];
const OFFENSE_ROLES = ["QB", "RB", "WR1", "WR2", "WR3", "TE", "LT", "LG", "C", "RG", "RT"];
const DEFENSE_ROLES = ["LE", "DT1", "DT2", "RE", "WLB", "MLB", "SLB", "CB1", "CB2", "FS", "SS"];

// ───────────────────────── Physical enrichment ─────────────────────────
const clampInt = (v: any, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number(v) || lo)));
const PHYSICAL_SCHEMA = {
  type: "object",
  properties: {
    players: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" }, height_in: { type: "integer" }, weight_lb: { type: "integer" },
          age: { type: "integer" }, forty: { type: "number" }, vertical_in: { type: "integer" },
        },
        required: ["name", "height_in", "weight_lb", "age", "forty", "vertical_in"],
        additionalProperties: false,
      },
    },
  },
  required: ["players"],
  additionalProperties: false,
};
function applyPhysical(team: any, players: any[]) {
  for (const entry of players) {
    const p = team.players.find((x: any) => x.name === entry.name);
    if (!p) continue;
    p.physical = {
      height_in: clampInt(entry.height_in, 60, 84),
      weight_lb: clampInt(entry.weight_lb, 150, 400),
      age: clampInt(entry.age, 20, 45),
      forty: Math.max(4.2, Math.min(6.0, Number(entry.forty) || p.physical.forty)),
      vertical_in: clampInt(entry.vertical_in, 18, 48),
    };
  }
}
// Claude fills real measurables from its own knowledge (no external search).
async function enrichPhysicalFromKnowledge(team: any, env: any) {
  const roster = team.players.map((p: any) => `${p.name} (${p.position}, #${p.number})`).join("\n");
  const prompt = `Provide the REAL physical measurables for each of these ${team.name} NFL players, from your knowledge of the league.
Players:
${roster}

For EVERY player return: height_in (total inches, e.g. 6'2" = 74), weight_lb, age (as of the 2024 season), forty (40-yard dash in seconds, e.g. 4.45), vertical_in. Use the player's actual listed measurements; where a combine number isn't known, give an accurate estimate consistent with how he plays. Never omit a player. Output JSON only.`;
  const out = await callClaudeJSON(prompt, PHYSICAL_SCHEMA, { maxTokens: 2200 }, env);
  applyPhysical(team, out.players);
}
async function enrichGameTeams(gs: any, env: any) {
  try {
    await Promise.all([
      enrichPhysicalFromKnowledge(gs.teams.home, env),
      enrichPhysicalFromKnowledge(gs.teams.away, env),
    ]);
    return { enriched: true, source: "claude" };
  } catch (err: any) {
    return { enriched: false, source: "hardcoded", error: err.message };
  }
}

// ───────────────────────────── Game state ─────────────────────────────
const QUARTER_SECONDS = 15 * 60;
const formatClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
function createGameState(homeId = "chiefs", awayId = "bills") {
  const home = getTeam(homeId), away = getTeam(awayId);
  const teamShell = (t: any) => ({ id: t.id, name: t.name, abbr: t.abbr, formation: null, personnel: null, playCalled: null, playType: null, players: t.players });
  return {
    gameId: crypto.randomUUID(), status: "pre_snap", possession: "home",
    down: 1, yardsToGo: 10, fieldPosition: 25, quarter: 1,
    clockSeconds: QUARTER_SECONDS, clock: formatClock(QUARTER_SECONDS),
    score: { home: 0, away: 0 }, timeouts: { home: 3, away: 3 }, _freezeClock: false,
    livePlay: null, teams: { home: teamShell(home), away: teamShell(away) },
    playHistory: [], currentMatchups: [], postPlayFilm: null, winner: null,
  };
}
const offenseKey = (gs: any) => gs.possession;
const defenseKey = (gs: any) => (gs.possession === "home" ? "away" : "home");
function tickClock(gs: any, seconds = 28) {
  gs.clockSeconds = Math.max(0, gs.clockSeconds - seconds);
  if (gs.clockSeconds === 0 && gs.quarter < 4) { gs.quarter += 1; gs.clockSeconds = QUARTER_SECONDS; }
  gs.clock = formatClock(gs.clockSeconds);
}
function pushHistory(gs: any, entry: any) { gs.playHistory.push(entry); if (gs.playHistory.length > 10) gs.playHistory.shift(); }

// ───────────────────────────── Formation ─────────────────────────────
function initialFormation(losYards: number, _playType: string, formationName = ""): any {
  const f = (formationName || "").toLowerCase();
  const underCenter = f.includes("i-form") || f.includes("pro set") || f.includes("singleback");
  const deepBack = f.includes("i-form") || f.includes("pro set");
  const qb = underCenter ? { x: losYards - 2, y: 0.5 } : { x: losYards - 6.5, y: 0.5 };
  const rb = deepBack ? { x: losYards - 9, y: 0.5 } : underCenter ? { x: losYards - 6, y: 0.46 } : { x: losYards - 6.5, y: 0.42 };
  return {
    LT: { x: losYards, y: 0.38 }, LG: { x: losYards, y: 0.44 }, C: { x: losYards, y: 0.5 },
    RG: { x: losYards, y: 0.56 }, RT: { x: losYards, y: 0.62 }, TE: { x: losYards + 0.4, y: 0.68 },
    WR1: { x: losYards, y: 0.1 }, WR3: { x: losYards, y: 0.24 }, WR2: { x: losYards, y: 0.9 }, QB: qb, RB: rb,
    LE: { x: losYards + 1.5, y: 0.34 }, DT1: { x: losYards + 1.5, y: 0.45 }, DT2: { x: losYards + 1.5, y: 0.55 }, RE: { x: losYards + 1.5, y: 0.66 },
    WLB: { x: losYards + 5.5, y: 0.34 }, MLB: { x: losYards + 5.5, y: 0.5 }, SLB: { x: losYards + 5.5, y: 0.66 },
    CB1: { x: losYards + 1, y: 0.1 }, CB2: { x: losYards + 1, y: 0.9 }, SS: { x: losYards + 5, y: 0.25 }, FS: { x: losYards + 15, y: 0.5 },
  };
}

// ───────────────────────────── Turnovers ─────────────────────────────
function applyTurnover(gs: any, turnover: any, fieldAtPlay: number) {
  const defenseGets = defenseKey(gs);
  const takeawayTeam = gs.teams[defenseGets];
  const newField = Math.max(1, Math.min(99, 100 - fieldAtPlay));
  gs.possession = defenseGets; gs.fieldPosition = newField; gs.down = 1; gs.yardsToGo = 10; gs.status = "turnover";
  const type = turnover.type === "fumble" ? "FUMBLE" : "INTERCEPTION";
  const recoveredBy = turnover.recoveredBy || takeawayTeam.name;
  return `${type} — ${recoveredBy} takes over at the ${takeawayTeam.abbr} ${newField}.`;
}
function applyTurnoverOnDowns(gs: any) {
  const newOffense = defenseKey(gs);
  const team = gs.teams[newOffense];
  const newField = Math.max(1, Math.min(99, 100 - gs.fieldPosition));
  gs.possession = newOffense; gs.fieldPosition = newField; gs.down = 1; gs.yardsToGo = 10; gs.status = "turnover";
  return `TURNOVER ON DOWNS — ${team.name} takes over at their ${newField}.`;
}
