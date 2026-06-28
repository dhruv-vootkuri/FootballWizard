// Canonical game state factory + small accessors.
// One gameState object is the single source of truth and is passed in full
// to every agent and Judge call. No memory is kept between calls.
import { randomUUID } from "node:crypto";
import { getTeam } from "../data/teams.js";

const QUARTER_SECONDS = 15 * 60;

function formatClock(secondsRemaining) {
  const m = Math.floor(secondsRemaining / 60);
  const s = secondsRemaining % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Create a fresh game. `home` and `away` are team ids ("chiefs" | "bills").
 * Home receives the ball first.
 */
export function createGameState(homeId = "chiefs", awayId = "bills") {
  const home = getTeam(homeId);
  const away = getTeam(awayId);

  return {
    gameId: randomUUID(),
    status: "pre_snap", // pre_snap | resolving | post_play | touchdown | turnover | final
    possession: "home", // which side is on offense
    down: 1,
    yardsToGo: 10,
    fieldPosition: 25, // yards from the offense's own end zone (100 = TD)
    quarter: 1,
    clockSeconds: QUARTER_SECONDS,
    clock: formatClock(QUARTER_SECONDS),
    score: { home: 0, away: 0 },
    timeouts: { home: 3, away: 3 },
    _freezeClock: false,
    livePlay: null, // the in-progress play (incremental resolution)
    teams: {
      home: {
        id: home.id,
        name: home.name,
        abbr: home.abbr,
        formation: null,
        personnel: null,
        playCalled: null,
        playType: null,
        players: home.players,
      },
      away: {
        id: away.id,
        name: away.name,
        abbr: away.abbr,
        formation: null,
        personnel: null,
        playCalled: null,
        playType: null,
        players: away.players,
      },
    },
    playHistory: [], // last plays with outcomes (most recent last)
    currentMatchups: [], // filled during resolution
    postPlayFilm: null, // filled after resolution
    winner: null,
  };
}

export const offenseKey = (gs) => gs.possession;
export const defenseKey = (gs) => (gs.possession === "home" ? "away" : "home");

export function tickClock(gs, seconds = 28) {
  gs.clockSeconds = Math.max(0, gs.clockSeconds - seconds);
  if (gs.clockSeconds === 0 && gs.quarter < 4) {
    gs.quarter += 1;
    gs.clockSeconds = QUARTER_SECONDS;
  }
  gs.clock = formatClock(gs.clockSeconds);
}

// Keep playHistory bounded to the last 10 plays (per the spec).
export function pushHistory(gs, entry) {
  gs.playHistory.push(entry);
  if (gs.playHistory.length > 10) gs.playHistory.shift();
}
