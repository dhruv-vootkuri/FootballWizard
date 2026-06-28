// Turnover resolution from the Judge ruling: interceptions, fumbles, and
// turnover-on-downs. Flips possession, mirrors field position, resets the
// series. Field position is always expressed from the offense's own goal line,
// so a turnover mirrors it (100 - x) for the new offense.

import { offenseKey, defenseKey } from "./gameState.js";

/**
 * Apply a turnover (INT or fumble) ruled by the Judge.
 * Mutates gs. Returns a short log string.
 */
export function applyTurnover(gs, turnover, fieldAtPlay) {
  const defenseGets = defenseKey(gs); // the side that just took it away
  const takeawayTeam = gs.teams[defenseGets];

  // Mirror the takeaway spot into the recovering team's frame of reference
  // (a ball taken away at the offense's x becomes 100 - x for the new offense).
  const newField = Math.max(1, Math.min(99, 100 - fieldAtPlay));

  gs.possession = defenseGets;
  gs.fieldPosition = newField;
  gs.down = 1;
  gs.yardsToGo = 10;
  gs.status = "turnover";

  const type = turnover.type === "fumble" ? "FUMBLE" : "INTERCEPTION";
  const recoveredBy = turnover.recoveredBy || takeawayTeam.name;
  return `${type} — ${recoveredBy} takes over at the ${takeawayTeam.abbr} ${newField}.`;
}

/**
 * Turnover on downs: failed to convert on 4th down.
 */
export function applyTurnoverOnDowns(gs) {
  const newOffense = defenseKey(gs);
  const team = gs.teams[newOffense];
  const newField = Math.max(1, Math.min(99, 100 - gs.fieldPosition));
  gs.possession = newOffense;
  gs.fieldPosition = newField;
  gs.down = 1;
  gs.yardsToGo = 10;
  gs.status = "turnover";
  return `TURNOVER ON DOWNS — ${team.name} takes over at their ${newField}.`;
}
