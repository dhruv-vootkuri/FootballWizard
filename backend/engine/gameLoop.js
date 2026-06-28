// Core play loop. Streams progress through an `emit` callback so the UI can
// show, in real time: both coaches' huddles → each player's pre-snap decision
// as it lands → the Judge's ruling → the narrated story. The full gameState is
// passed into every agent call.
import { offenseKey, defenseKey, tickClock, pushHistory } from "./gameState.js";
import { getOffensePlay, getDefenseCall } from "../data/playbooks.js";
import { OFFENSE_ROLES, DEFENSE_ROLES } from "../data/teams.js";
import { buildMatchupList } from "./matchupResolver.js";
import { callPlayerAgent } from "../agents/playerAgent.js";
import { callJudgeAgent } from "../agents/judgeAgent.js";
import { callCoachAgent } from "../agents/coachAgent.js";
import { callDirectorAgent } from "../agents/directorAgent.js";
import { applyTurnover, applyTurnoverOnDowns } from "./turnoverEngine.js";

const byRole = (players, role) => players.find((p) => p.role === role);
const noop = () => {};

/**
 * Resolve one play, streaming progress via `emit(type, payload)`.
 * @returns {Promise<object>} updated gameState
 */
export async function resolvePlay(gs, call, emit = noop) {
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
  const preFieldPosition = gs.fieldPosition;

  // 2. Coaches deliberate (in parallel). Each huddle streams as it completes.
  emit("phase", { phase: "huddle" });
  const offenseCoachP = callCoachAgent({ side: "offense", gs, play }).then((r) => {
    emit("huddle", { side: "offense", team: off.name, ...r });
    return r;
  });
  const defenseCoachP = callCoachAgent({ side: "defense", gs, defCall }).then((r) => {
    emit("huddle", { side: "defense", team: def.name, ...r });
    return r;
  });
  const [offenseCoach, defenseCoach] = await Promise.all([offenseCoachP, defenseCoachP]);

  // 3. Snap — fire all player agents in parallel; stream each decision.
  emit("phase", { phase: "snap" });

  const makeTask = (role, team, assignmentMap, side, opponentFormation, coachMessage) => {
    const player = byRole(team.players, role);
    if (!player) return null;
    const assignment =
      assignmentMap[role] || `play your ${role} responsibility on ${play.name}`;
    return callPlayerAgent({ player, assignment, opponentFormation, gs, side, coachMessage }).then(
      (d) => {
        emit("decision", d);
        return d;
      }
    );
  };

  const offenseTasks = OFFENSE_ROLES.map((role) =>
    makeTask(role, off, play.assignments, "offense", def.formation, offenseCoach.address)
  ).filter(Boolean);
  const defenseTasks = DEFENSE_ROLES.map((role) =>
    makeTask(role, def, defCall.assignments, "defense", off.formation, defenseCoach.address)
  ).filter(Boolean);

  const playerDecisions = await Promise.all([...offenseTasks, ...defenseTasks]);

  // 4. Build matchups + call the Judge.
  const matchups = buildMatchupList(gs);
  emit("phase", { phase: "judging" });
  const ruling = await callJudgeAgent(gs, matchups, playerDecisions);
  emit("ruling", { matchups: ruling.matchups, playResult: ruling.playResult });

  // 5. Apply the ruling.
  const log = applyRuling(gs, ruling);
  const resultFieldPosition = clampField(preFieldPosition + (ruling.playResult.yardsGained || 0));

  // 6. Direct the play into a clickable story timeline.
  emit("phase", { phase: "narrating" });
  const narration = await callDirectorAgent({
    gs,
    situation: {
      down: gs._pre?.down ?? gs.down,
      yardsToGo: gs._pre?.yardsToGo ?? gs.yardsToGo,
      fieldPosition: preFieldPosition,
    },
    play, defCall, offenseCoach, defenseCoach, playerDecisions, ruling, log, resultFieldPosition,
  });
  emit("story", { headline: narration.headline, beats: narration.beats });

  // 7. Fatigue + clock (timeout freezes the clock for one snap).
  decayFatigue([
    ...off.players.filter((p) => OFFENSE_ROLES.includes(p.role)),
    ...def.players.filter((p) => DEFENSE_ROLES.includes(p.role)),
  ]);
  if (gs._freezeClock) gs._freezeClock = false;
  else tickClock(gs);

  // 8. Film + history.
  gs.postPlayFilm = buildFilm(gs, play, defCall, offenseCoach, defenseCoach, playerDecisions, ruling, offSide, {
    preFieldPosition,
    resultFieldPosition,
    beats: narration.beats,
    headline: narration.headline,
  });

  pushHistory(gs, {
    down: gs._pre?.down ?? gs.down,
    yardsToGo: gs._pre?.yardsToGo ?? gs.yardsToGo,
    offense: off.abbr,
    play: play.name,
    defense: defCall.name,
    outcome: ruling.playResult.outcome,
    yardsGained: ruling.playResult.yardsGained,
    headline: narration.headline,
    story: narration.beats.map((b) => b.narration).join(" "),
    log,
    turnover: ruling.playResult.turnover?.occurred || false,
    film: gs.postPlayFilm,
  });

  emit("done", { state: gs, film: gs.postPlayFilm });
  return gs;
}

/**
 * A timeout: the coach gathers the team for a strategic reset. Streams the
 * huddle, decrements the timeout count, and freezes the clock for the next snap.
 */
export async function callTimeout(gs, side, emit = noop) {
  const key = side === "offense" ? offenseKey(gs) : defenseKey(gs);
  if (gs.timeouts[key] <= 0) throw new Error(`No timeouts remaining for ${key}.`);
  gs.timeouts[key] -= 1;
  gs._freezeClock = true;

  emit("phase", { phase: "timeout" });
  const coach = await callCoachAgent({ side, gs, isTimeout: true });
  const team = gs.teams[key];
  emit("timeout_huddle", { side, key, team: team.name, ...coach });

  pushHistory(gs, {
    down: gs.down,
    yardsToGo: gs.yardsToGo,
    offense: team.abbr,
    play: "Timeout",
    defense: "—",
    outcome: "timeout",
    yardsGained: 0,
    headline: `Timeout — ${team.name}`,
    story: coach.address,
    log: `${team.name} calls timeout (${gs.timeouts[key]} left).`,
    turnover: false,
    isTimeout: true,
  });

  emit("done", { state: gs });
  return gs;
}

const clampField = (x) => Math.max(1, Math.min(100, x));

function applyRuling(gs, ruling) {
  const pr = ruling.playResult;
  const fieldBefore = gs.fieldPosition;
  const downBefore = gs.down;
  const distBefore = gs.yardsToGo;
  let yards = Number.isFinite(pr.yardsGained) ? pr.yardsGained : 0;
  yards = Math.max(-20, Math.min(99, yards));

  gs._pre = { down: downBefore, yardsToGo: distBefore };

  if (pr.turnover?.occurred && pr.turnover.type !== "none") {
    return applyTurnover(gs, pr.turnover, fieldBefore + Math.max(0, yards));
  }

  let newField = fieldBefore + yards;

  if (newField >= 100) {
    gs.fieldPosition = 100;
    gs.score[gs.possession] += 7; // auto-PAT
    gs.status = "touchdown";
    gs.winner = gs.teams[gs.possession].name;
    return `TOUCHDOWN — ${gs.teams[gs.possession].name}! ${pr.summary}`;
  }

  if (newField < 1) newField = 1;
  gs.fieldPosition = newField;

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
    const drop = 3 + Math.floor(Math.random() * 4);
    p.fatigue = Math.max(0, p.fatigue - drop);
  }
}

function buildFilm(gs, play, defCall, offenseCoach, defenseCoach, playerDecisions, ruling, offSide, extra) {
  const offNames = new Set(gs.teams[offSide].players.map((p) => p.name));

  const matchupResults = ruling.matchups.map((m) => {
    let winnerSide = "neutral";
    if (m.winner && m.winner !== "neutral") {
      winnerSide = offNames.has(m.winner) ? "offense" : "defense";
    }
    return { players: m.players, context: m.context, ruling: m.ruling, winner: m.winner, winnerSide };
  });

  const teamOf = (side) => (side === "offense" ? gs.teams[offSide] : gs.teams[offSide === "home" ? "away" : "home"]);

  // Fielded players with jersey number + their pre-snap thought (the base
  // thought; the director's beats update these moment-to-moment).
  const players = playerDecisions.map((d) => {
    const team = teamOf(d.side);
    const pl = team.players.find((p) => p.role === d.role);
    return {
      role: d.role,
      name: d.name,
      number: pl?.number ?? "",
      position: d.position,
      side: d.side,
      thought: d.decision,
      confidence: d.confidence,
    };
  });

  return {
    playId: play.id,
    playName: play.name,
    playType: play.playType,
    offenseAbbr: gs.teams[offSide].abbr,
    defenseAbbr: gs.teams[offSide === "home" ? "away" : "home"].abbr,
    offenseFormation: play.formation,
    defenseFormation: defCall.formation,
    defenseCoverage: defCall.coverage,
    offenseCoach,
    defenseCoach,
    players,
    matchups: matchupResults,
    outcome: ruling.playResult.outcome,
    yardsGained: ruling.playResult.yardsGained,
    summary: ruling.playResult.summary,
    preDown: gs._pre?.down ?? gs.down,
    preYardsToGo: gs._pre?.yardsToGo ?? gs.yardsToGo,
    preFieldPosition: extra.preFieldPosition,
    resultFieldPosition: extra.resultFieldPosition,
    beats: extra.beats,
    headline: extra.headline,
  };
}
