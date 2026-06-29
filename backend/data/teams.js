// Hardcoded NFL rosters — full 11-on-11 with REAL offensive and defensive
// linemen (no "unit" tokens). Ratings are 0-100, position-sparse. Jersey
// numbers included. You.com enrichment merges live values over these baselines.
//
// Offense (11): QB RB WR1 WR2 WR3 TE LT LG C RG RT
// Defense (11, base 4-3): LE DT1 DT2 RE WLB MLB SLB CB1 CB2 FS SS

function player(role, name, number, position, stats, tendencies = "balanced") {
  return { role, name, number, position, stats, fatigue: 100, tendencies };
}

const CHIEFS = {
  id: "chiefs",
  name: "Kansas City Chiefs",
  abbr: "KC",
  players: [
    // --- Offense ---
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
    // --- Defense ---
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
  id: "bills",
  name: "Buffalo Bills",
  abbr: "BUF",
  players: [
    // --- Offense ---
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
    // --- Defense ---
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

function clone(team) {
  return JSON.parse(JSON.stringify(team));
}

// Position-based physical baselines (real-world averages). You.com enrichment
// overrides these with each player's ACTUAL measurables; this is the fallback so
// the game always has plausible bodies to reason over. Units: in, lb, sec, in.
const PHYSICAL_BY_POSITION = {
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

export function defaultPhysical(position) {
  return { ...(PHYSICAL_BY_POSITION[position] || PHYSICAL_BY_POSITION.WR) };
}

export const TEAM_IDS = ["chiefs", "bills"];

export function getTeam(id) {
  let team;
  if (id === "chiefs") team = clone(CHIEFS);
  else if (id === "bills") team = clone(BILLS);
  else throw new Error(`Unknown team id: ${id}`);
  // Attach baseline physicals; You.com merges real measurables over these.
  for (const p of team.players) p.physical = defaultPhysical(p.position);
  return team;
}

export const OFFENSE_ROLES = ["QB", "RB", "WR1", "WR2", "WR3", "TE", "LT", "LG", "C", "RG", "RT"];
export const DEFENSE_ROLES = ["LE", "DT1", "DT2", "RE", "WLB", "MLB", "SLB", "CB1", "CB2", "FS", "SS"];
export const OL_ROLES = ["LT", "LG", "C", "RG", "RT"];
export const DL_ROLES = ["LE", "DT1", "DT2", "RE"];
export const LB_ROLES = ["WLB", "MLB", "SLB"];
