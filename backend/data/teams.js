// Hardcoded NFL rosters with position-sparse stat profiles.
// Two teams ship by default: Kansas City Chiefs vs Buffalo Bills.
// Ratings are 0-100 and only the stats relevant to a position are populated.
// You.com enrichment (data/youcom.js) merges live values over these baselines.
//
// Offense roles fielded each play: QB, RB, WR1, WR2, WR3, TE, OL (unit)
// Defense roles fielded each play: DL (unit), LB1, LB2, CB1, CB2, S1, S2

function player(role, name, position, stats, tendencies = "balanced") {
  return { role, name, position, stats, fatigue: 100, tendencies };
}

const CHIEFS = {
  id: "chiefs",
  name: "Kansas City Chiefs",
  abbr: "KC",
  players: [
    // Offense
    player("QB", "Patrick Mahomes", "QB", {
      pocket_awareness: 96, decision_speed: 95, release_speed: 96,
      improvisation: 98, deep_accuracy: 93, short_accuracy: 95,
    }, "aggressive"),
    player("RB", "Isiah Pacheco", "RB", {
      vision: 84, break_tackle: 86, elusiveness: 82, pass_blocking: 78,
    }, "aggressive"),
    player("WR1", "Rashee Rice", "WR", {
      route_running: 87, separation_speed: 86, press_resistance: 84,
      catch_rating: 88, contested_catch: 85,
    }, "balanced"),
    player("WR2", "Xavier Worthy", "WR", {
      route_running: 80, separation_speed: 97, press_resistance: 74,
      catch_rating: 80, contested_catch: 72,
    }, "aggressive"),
    player("WR3", "JuJu Smith-Schuster", "WR", {
      route_running: 82, separation_speed: 76, press_resistance: 83,
      catch_rating: 84, contested_catch: 86,
    }, "conservative"),
    player("TE", "Travis Kelce", "TE", {
      route_running: 94, separation_speed: 80, press_resistance: 88,
      catch_rating: 93, contested_catch: 90,
    }, "balanced"),
    player("OL", "Chiefs Offensive Line", "OL", {
      run_block: 84, pass_block: 88, unit_cohesion: 86,
    }, "balanced"),
    // Defense
    player("DL", "Chiefs Defensive Line", "DL", {
      pass_rush: 90, run_stop: 85, gap_discipline: 84,
    }, "aggressive"),
    player("LB1", "Nick Bolton", "LB", {
      pursuit_speed: 87, zone_coverage: 82, blitz_rating: 80, run_fill: 90,
    }, "balanced"),
    player("LB2", "Leo Chenal", "LB", {
      pursuit_speed: 82, zone_coverage: 72, blitz_rating: 86, run_fill: 88,
    }, "aggressive"),
    player("CB1", "Trent McDuffie", "CB", {
      man_coverage: 90, zone_awareness: 88, press_technique: 86, contest_catch: 84,
    }, "balanced"),
    player("CB2", "Jaylen Watson", "CB", {
      man_coverage: 82, zone_awareness: 80, press_technique: 84, contest_catch: 80,
    }, "balanced"),
    player("S1", "Justin Reid", "S", {
      zone_range: 86, deep_coverage: 85, run_support: 84,
    }, "balanced"),
    player("S2", "Bryan Cook", "S", {
      zone_range: 82, deep_coverage: 80, run_support: 85,
    }, "aggressive"),
  ],
};

const BILLS = {
  id: "bills",
  name: "Buffalo Bills",
  abbr: "BUF",
  players: [
    // Offense
    player("QB", "Josh Allen", "QB", {
      pocket_awareness: 90, decision_speed: 89, release_speed: 92,
      improvisation: 97, deep_accuracy: 91, short_accuracy: 88,
    }, "aggressive"),
    player("RB", "James Cook", "RB", {
      vision: 86, break_tackle: 82, elusiveness: 88, pass_blocking: 76,
    }, "balanced"),
    player("WR1", "Khalil Shakir", "WR", {
      route_running: 86, separation_speed: 85, press_resistance: 82,
      catch_rating: 89, contested_catch: 80,
    }, "balanced"),
    player("WR2", "Keon Coleman", "WR", {
      route_running: 78, separation_speed: 82, press_resistance: 80,
      catch_rating: 82, contested_catch: 88,
    }, "balanced"),
    player("WR3", "Curtis Samuel", "WR", {
      route_running: 80, separation_speed: 88, press_resistance: 74,
      catch_rating: 80, contested_catch: 72,
    }, "aggressive"),
    player("TE", "Dalton Kincaid", "TE", {
      route_running: 85, separation_speed: 82, press_resistance: 78,
      catch_rating: 86, contested_catch: 80,
    }, "balanced"),
    player("OL", "Bills Offensive Line", "OL", {
      run_block: 86, pass_block: 85, unit_cohesion: 85,
    }, "balanced"),
    // Defense
    player("DL", "Bills Defensive Line", "DL", {
      pass_rush: 87, run_stop: 86, gap_discipline: 85,
    }, "aggressive"),
    player("LB1", "Terrel Bernard", "LB", {
      pursuit_speed: 88, zone_coverage: 84, blitz_rating: 82, run_fill: 86,
    }, "balanced"),
    player("LB2", "Matt Milano", "LB", {
      pursuit_speed: 89, zone_coverage: 87, blitz_rating: 80, run_fill: 85,
    }, "balanced"),
    player("CB1", "Christian Benford", "CB", {
      man_coverage: 87, zone_awareness: 86, press_technique: 85, contest_catch: 83,
    }, "balanced"),
    player("CB2", "Rasul Douglas", "CB", {
      man_coverage: 82, zone_awareness: 85, press_technique: 80, contest_catch: 84,
    }, "conservative"),
    player("S1", "Taylor Rapp", "S", {
      zone_range: 83, deep_coverage: 82, run_support: 86,
    }, "balanced"),
    player("S2", "Damar Hamlin", "S", {
      zone_range: 82, deep_coverage: 81, run_support: 84,
    }, "balanced"),
  ],
};

// Deep clone so each game gets fresh, mutable fatigue values.
function clone(team) {
  return JSON.parse(JSON.stringify(team));
}

export const TEAM_IDS = ["chiefs", "bills"];

export function getTeam(id) {
  if (id === "chiefs") return clone(CHIEFS);
  if (id === "bills") return clone(BILLS);
  throw new Error(`Unknown team id: ${id}`);
}

export const OFFENSE_ROLES = ["QB", "RB", "WR1", "WR2", "WR3", "TE", "OL"];
export const DEFENSE_ROLES = ["DL", "LB1", "LB2", "CB1", "CB2", "S1", "S2"];
