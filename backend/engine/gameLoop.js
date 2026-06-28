// Core play loop: validate → fire all player agents in parallel → build
// matchups → call the Judge → apply the ruling → update fatigue → assemble the
// post-play film. The full gameState is passed into every agent call.
import { offenseKey, defenseKey, tickClock, pushHistory } from "./gameState.js";
import { getOffensePlay, getDefenseCall } from "../data/playbooks.js";
import { OFFENSE_ROLES, DEFENSE_ROLES } from "../data/teams.js";
import { buildMatchupList } from "./matchupResolver.js";
import { callPlayerAgent } from "../agents/playerAgent.js";
import { callJudgeAgent } from "../agents/judgeAgent.js";
import { applyTurnover, applyTurnoverOnDowns } from "./turnoverEngine.js";

const byRole = (players, role) => players.find((p) => p.role === role);

/**
 * Resolve one play.
 * @param {object} gs - canonical game state (mutated)
 * @param {object} call - { offense: {playId}, defense: {callId} }
 * @returns {Promise<object>} updated gameState
 */
export async function resolvePlay(gs, call) {
  if (gs.winner) throw new Error("Game is over.");

  // 1. Validate the play calls.
  const play = getOffensePlay(call?.offense?.playId);
  const defCall = getDefenseCall(call?.defense?.callId);
  if (!play) throw new Error(`Unknown offensive play: ${call?.offense?.playId}`);
  if (!defCall) throw new Error(`Unknown defensive call: ${call?.defense?.callId}`);

  const offSide = offenseKey(gs);
  const defSide = defenseKey(gs);
  const off = gs.teams[offSide];
  const def = gs.teams[defSide];

  // Record the called plays on the state.
  off.formation = play.formation;
  off.personnel = play.personnel;
  off.playCalled = play.name;
  off.playType = play.playType;
  def.formation = defCall.formation;
  def.playCalled = defCall.name; // coverage stays hidden from the offense agents
  gs.status = "resolving";

  // 2. Fire all player agents in parallel.
  const offenseTasks = OFFENSE_ROLES.map((role) => {
    const player = byRole(off.players, role);
    if (!player) return null;
    const assignment =
      play.assignments[role] || `play your ${role} responsibility on ${play.name}`;
    return callPlayerAgent({
      player,
      assignment,
      opponentFormation: def.formation, // offense sees defense formation only
      gs,
      side: "offense",
    });
  }).filter(Boolean);

  const defenseTasks = DEFENSE_ROLES.map((role) => {
    const player = byRole(def.players, role);
    if (!player) return null;
    const assignment =
      defCall.assignments[role] || `play your ${role} responsibility in ${defCall.name}`;
    return callPlayerAgent({
      player,
      assignment,
      opponentFormation: off.formation, // defense sees offense formation only
      gs,
      side: "defense",
    });
  }).filter(Boolean);

  const playerDecisions = await Promise.all([...offenseTasks, ...defenseTasks]);

  // 3. Build the matchup list.
  const matchups = buildMatchupList(gs);

  // 4. Call the Judge with full context.
  const ruling = await callJudgeAgent(gs, matchups, playerDecisions);

  // 5. Apply the ruling to game state.
  const log = applyRuling(gs, ruling);

  // 6/7. Fatigue + clock for everyone who was on the field.
  decayFatigue([...off.players.filter((p) => OFFENSE_ROLES.includes(p.role)),
    ...def.players.filter((p) => DEFENSE_ROLES.includes(p.role))]);
  tickClock(gs);

  // 8. Assemble post-play film + history, return.
  gs.postPlayFilm = buildFilm(gs, play, defCall, playerDecisions, ruling, offSide, defSide);

  pushHistory(gs, {
    down: gs.postPlayFilm.preDown,
    yardsToGo: gs.postPlayFilm.preYardsToGo,
    offense: off.abbr,
    play: play.name,
    defense: defCall.name,
    outcome: ruling.playResult.outcome,
    yardsGained: ruling.playResult.yardsGained,
    summary: log || ruling.playResult.summary,
    turnover: ruling.playResult.turnover?.occurred || false,
  });

  return gs;
}

function applyRuling(gs, ruling) {
  const pr = ruling.playResult;
  const fieldBefore = gs.fieldPosition;
  const downBefore = gs.down;
  const distBefore = gs.yardsToGo;
  let yards = Number.isFinite(pr.yardsGained) ? pr.yardsGained : 0;
  yards = Math.max(-20, Math.min(99, yards));

  // stash pre-play down/distance for the film/history
  gs._pre = { down: downBefore, yardsToGo: distBefore };

  // Turnover (INT / fumble) ruled by the Judge.
  if (pr.turnover?.occurred && pr.turnover.type !== "none") {
    return applyTurnover(gs, pr.turnover, fieldBefore + Math.max(0, yards));
  }

  let newField = fieldBefore + yards;

  // Touchdown — first TD ends the game.
  if (newField >= 100) {
    gs.fieldPosition = 100;
    gs.score[gs.possession] += 7; // auto-PAT
    gs.status = "touchdown";
    gs.winner = gs.teams[gs.possession].name;
    return `TOUCHDOWN — ${gs.teams[gs.possession].name}! ${pr.summary}`;
  }

  if (newField < 1) newField = 1; // pinned deep; no safety modeling in v1
  gs.fieldPosition = newField;

  // Down & distance.
  if (yards >= gs.yardsToGo) {
    gs.down = 1;
    gs.yardsToGo = 10;
    gs.status = "post_play";
    return `${pr.summary} (first down)`;
  }

  gs.down = downBefore + 1;
  gs.yardsToGo = Math.max(1, distBefore - yards);

  if (gs.down > 4) {
    return applyTurnoverOnDowns(gs) + ` (${pr.summary})`;
  }

  gs.status = "post_play";
  return pr.summary;
}

function decayFatigue(players) {
  for (const p of players) {
    const drop = 3 + Math.floor(Math.random() * 4); // 3-6 per play
    p.fatigue = Math.max(0, p.fatigue - drop);
  }
}

function buildFilm(gs, play, defCall, playerDecisions, ruling, offSide, defSide) {
  const offNames = new Set(gs.teams[offSide].players.map((p) => p.name));

  // Map each Judge matchup ruling to a winning side for the field highlight.
  const matchupResults = ruling.matchups.map((m) => {
    let winnerSide = "neutral";
    if (m.winner && m.winner !== "neutral") {
      winnerSide = offNames.has(m.winner) ? "offense" : "defense";
    }
    return {
      players: m.players,
      context: m.context,
      ruling: m.ruling,
      winner: m.winner,
      winnerSide,
    };
  });

  const decisionsBySide = (side) =>
    playerDecisions
      .filter((d) => d.side === side)
      .map((d) => ({ role: d.role, name: d.name, decision: d.decision, confidence: d.confidence }));

  return {
    playId: play.id,
    playName: play.name,
    playType: play.playType,
    offenseFormation: play.formation,
    defenseFormation: defCall.formation,
    defenseCoverage: defCall.coverage,
    offense: decisionsBySide("offense"),
    defense: decisionsBySide("defense"),
    matchups: matchupResults,
    outcome: ruling.playResult.outcome,
    yardsGained: ruling.playResult.yardsGained,
    summary: ruling.playResult.summary,
    preDown: gs._pre?.down ?? gs.down,
    preYardsToGo: gs._pre?.yardsToGo ?? gs.yardsToGo,
  };
}
