// Builds the matchup list for a play from the offense play type + fielded
// roles, then exposes the list the Judge rules on. Matchups pair an offensive
// role against the defender most responsible for it.
import { offenseKey, defenseKey } from "./gameState.js";

function findByRole(players, role) {
  return players.find((p) => p.role === role);
}

/**
 * Build matchups for the current play.
 * @returns {Array<{id, offenseRole, defenseRole, players:[offName,defName], context}>}
 */
export function buildMatchupList(gs) {
  const off = gs.teams[offenseKey(gs)];
  const def = gs.teams[defenseKey(gs)];
  const o = (role) => findByRole(off.players, role);
  const d = (role) => findByRole(def.players, role);

  const pair = (offenseRole, defenseRole, context) => {
    const op = o(offenseRole);
    const dp = d(defenseRole);
    if (!op || !dp) return null;
    return {
      id: `${offenseRole}_vs_${defenseRole}`,
      offenseRole,
      defenseRole,
      players: [op.name, dp.name],
      context,
    };
  };

  const isRun = off.playType === "run";
  let matchups;

  if (isRun) {
    matchups = [
      pair("OL", "DL", "interior run blocking — does the line open a lane?"),
      pair("RB", "LB1", "the ball carrier hitting the second level"),
      pair("TE", "LB2", "edge seal / kick-out at the point of attack"),
      pair("WR1", "CB1", "perimeter run block springing the outside"),
      pair("RB", "S2", "the run fit at the alley if the back breaks through"),
    ];
  } else {
    matchups = [
      pair("OL", "DL", "pass protection vs the rush — does the QB get time?"),
      pair("QB", "DL", "the QB's pocket management under pressure"),
      pair("WR1", "CB1", "the primary read on the outside"),
      pair("WR2", "CB2", "the secondary read on the outside"),
      pair("WR3", "S1", "the slot/deep-middle matchup"),
      pair("TE", "LB2", "the TE working the middle of the field"),
      pair("RB", "LB1", "check-down / coverage on the back"),
    ];
  }

  const list = matchups.filter(Boolean);
  gs.currentMatchups = list;
  return list;
}
