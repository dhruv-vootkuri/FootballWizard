// Live play lifecycle. A play is resolved INCREMENTALLY: initLivePlay sets the
// snap frame ("The ball snaps.") with each player's pre-snap mind; stepLivePlay
// resolves the next important event, moves players, evolves their minds, and —
// when the play concludes — applies the result to the game state.
import { offenseKey, defenseKey, tickClock, pushHistory } from "./gameState.js";
import { OFFENSE_ROLES, DEFENSE_ROLES } from "../data/teams.js";
import { initialFormation } from "./formation.js";
import { callResolverAgent } from "../agents/resolver.js";
import { applyTurnover, applyTurnoverOnDowns } from "./turnoverEngine.js";

const MAX_STEPS = 8;
const clampX = (x) => Math.max(0, Math.min(100, x));
const clampLane = (y) => Math.max(0, Math.min(1, y));

// Derive a sensible terminal outcome from where the ball actually is — used
// when the resolver errors or when the step cap forces the play to end.
function terminalFromBall(lp, out) {
  const carrier = (out && out.ballCarrier) || lp.ballCarrier;
  const ballYards = clampX(out && out.ballYards != null ? out.ballYards : lp.ballYards);
  const hasCarrier = carrier && carrier !== "none";
  if (!hasCarrier) {
    return lp.playType === "run"
      ? { outcome: "run_stuffed", yardsGained: ballYards - lp.losYards }
      : { outcome: "incomplete", yardsGained: 0 };
  }
  return {
    outcome: lp.playType === "run" ? "run_gain" : "complete",
    yardsGained: ballYards - lp.losYards,
  };
}

function snapshot(playersMap) {
  const out = {};
  for (const p of Object.values(playersMap)) {
    out[p.role] = {
      role: p.role, name: p.name, number: p.number, position: p.position, side: p.side,
      x: p.x, y: p.y, thought: p.thought,
      stats: p.stats, physical: p.physical, fatigue: p.fatigue,
    };
  }
  return out;
}

function frame(label, narration, ballYards, ballCarrier, playersMap, coachCall = null) {
  return { label, narration, ballYards, ballCarrier, coachCall, players: snapshot(playersMap) };
}

/** Initialize the live play. preSnapDecisions: array of {role, decision, ...}. */
export function initLivePlay(gs, play, defCall, preSnapDecisions, coachMessages = { offense: "", defense: "" }) {
  const offSide = offenseKey(gs);
  const defSide = defenseKey(gs);
  const off = gs.teams[offSide];
  const def = gs.teams[defSide];

  off.formation = play.formation;
  off.personnel = play.personnel;
  off.playCalled = play.name;
  off.playType = play.playType;
  def.formation = defCall.formation;
  def.playCalled = defCall.name;

  const los = gs.fieldPosition;
  const firstDown = Math.min(100, los + gs.yardsToGo);
  const positions = initialFormation(los, play.playType, play.formation);
  const thoughtByRole = Object.fromEntries(preSnapDecisions.map((d) => [d.role, d.decision]));

  const players = {};
  const add = (team, role, side) => {
    const pl = team.players.find((p) => p.role === role);
    const at = positions[role] || { x: los, y: 0.5 };
    players[role] = {
      role, side, name: pl.name, number: pl.number, position: pl.position,
      stats: pl.stats, physical: pl.physical, fatigue: pl.fatigue,
      x: clampX(at.x), y: clampLane(at.y), // keep everyone on the field even in the red zone / backed up
      thought: thoughtByRole[role] || `Ready — ${role}.`,
    };
  };
  OFFENSE_ROLES.forEach((r) => add(off, r, "offense"));
  DEFENSE_ROLES.forEach((r) => add(def, r, "defense"));

  gs.livePlay = {
    active: true,
    over: false,
    offenseKey: offSide,
    defenseKey: defSide,
    offenseAbbr: off.abbr,
    defenseAbbr: def.abbr,
    playName: play.name,
    playType: play.playType,
    defName: defCall.name,
    coverage: defCall.coverage,
    coachMessages: { offense: coachMessages.offense || "", defense: coachMessages.defense || "" },
    lastCommand: null,
    losYards: los,
    firstDownYards: firstDown,
    ballYards: los,
    ballCarrier: "QB",
    players,
    beats: [frame("The Snap", "The ball snaps.", los, "QB", players)],
    stepCount: 0,
    result: null,
  };
  return gs.livePlay;
}

/**
 * Resolve the next important event. An optional `command` is a coach's audible
 * for THIS moment — authoritative, it overrides the scripted play.
 * Returns the updated livePlay.
 */
export async function stepLivePlay(gs, command = "") {
  const lp = gs.livePlay;
  if (!lp || !lp.active) throw new Error("No active play to resolve.");
  if (lp.over) throw new Error("This play is already over.");

  const cmd = (command || "").trim();
  lp.lastCommand = cmd || null;
  lp.stepCount += 1;
  const forceEnd = lp.stepCount >= MAX_STEPS;

  let out;
  try {
    out = await callResolverAgent(lp, gs, forceEnd, cmd);
  } catch (err) {
    // Resolver error → fail safe: dead ball where it sits, no fabricated gain.
    out = {
      label: "Play Over", narration: "The whistle blows; the play is dead.",
      ballYards: lp.ballYards, ballCarrier: lp.ballCarrier, movements: [], thoughtUpdates: [],
      playOver: true, outcome: "in_progress", yardsGained: 0,
      turnover: { occurred: false, type: "none", recoveredBy: "" },
    };
    const t = terminalFromBall(lp, out);
    out.outcome = t.outcome; out.yardsGained = t.yardsGained;
  }

  // Apply ball + movements + minds.
  lp.ballYards = clampX(out.ballYards);
  lp.ballCarrier = out.ballCarrier;
  for (const m of out.movements || []) {
    const pl = lp.players[m.role];
    if (pl) { pl.x = clampX(m.toYards); pl.y = clampLane(m.toLane); }
  }
  for (const t of out.thoughtUpdates || []) {
    if (lp.players[t.role]) lp.players[t.role].thought = t.thought;
  }

  // Hard termination guarantee: the step cap ENDS the play, regardless of what
  // the resolver returns (the advisory prompt isn't enough on its own).
  if (forceEnd && !out.playOver) {
    out.playOver = true;
    const t = terminalFromBall(lp, out);
    out.outcome = t.outcome;
    out.yardsGained = t.yardsGained;
    if (!out.turnover) out.turnover = { occurred: false, type: "none", recoveredBy: "" };
  }

  lp.beats.push(frame(out.label, out.narration, lp.ballYards, lp.ballCarrier, lp.players, cmd || null));

  if (out.playOver) finalizePlay(gs, lp, out);
  return lp;
}

function finalizePlay(gs, lp, out) {
  lp.active = false;
  lp.over = true;

  const preDown = gs.down;
  const preDist = gs.yardsToGo;
  const fieldBefore = lp.losYards;
  const yards = Math.max(-20, Math.min(99, Number.isFinite(out.yardsGained) ? out.yardsGained : 0));
  const isTurnover = out.turnover?.occurred && out.turnover.type !== "none";
  let netYards = yards; // realized yards, kept in lockstep with field position

  let log;
  if (isTurnover) {
    // Spot the takeaway at the actual ball location (negative yards included).
    log = applyTurnover(gs, out.turnover, clampX(fieldBefore + yards));
  } else {
    let newField = fieldBefore + yards;
    if (newField >= 100 || out.outcome === "touchdown") {
      gs.fieldPosition = 100;
      gs.score[gs.possession] += 7;
      gs.status = "touchdown";
      gs.winner = gs.teams[gs.possession].name;
      netYards = 100 - fieldBefore;
      log = `TOUCHDOWN — ${gs.teams[gs.possession].name}!`;
    } else {
      if (newField < 1) newField = 1;
      gs.fieldPosition = newField;
      netYards = newField - fieldBefore; // realized after flooring
      if (netYards >= preDist) {
        gs.down = 1; gs.yardsToGo = 10; gs.status = "post_play";
        log = "First down.";
      } else {
        gs.down = preDown + 1;
        gs.yardsToGo = Math.max(1, preDist - netYards);
        if (gs.down > 4) { log = applyTurnoverOnDowns(gs); }
        else { gs.status = "post_play"; log = ""; }
      }
    }
  }

  // Fatigue (all fielded) + clock.
  decayFatigue(gs);
  if (gs._freezeClock) gs._freezeClock = false;
  else tickClock(gs);

  lp.result = { outcome: out.outcome, yardsGained: netYards, turnover: out.turnover, log };

  // Drive-log entry — FACTUAL play-by-play only (no player minds in the log).
  const story = lp.beats.map((b) => b.narration).join(" ");
  pushHistory(gs, {
    down: preDown,
    yardsToGo: preDist,
    offense: gs.teams[lp.offenseKey].abbr,
    play: lp.playName,
    defense: lp.defName,
    outcome: out.outcome,
    yardsGained: netYards,
    headline: `${lp.playName} — ${out.outcome.replace("_", " ")} ${netYards >= 0 ? "+" : ""}${netYards}`,
    story,
    turnover: out.turnover?.occurred || false,
    // for re-scrubbing the play on the field (positions + thoughts live here, not in the log text):
    frames: lp.beats,
    losYards: lp.losYards,
    firstDownYards: lp.firstDownYards,
    offenseAbbr: lp.offenseAbbr,
    defenseAbbr: lp.defenseAbbr,
  });
}

function decayFatigue(gs) {
  for (const side of [gs.teams.home, gs.teams.away]) {
    for (const p of side.players) {
      p.fatigue = Math.max(0, p.fatigue - (3 + Math.floor(Math.random() * 4)));
    }
  }
}

/** Timeout: the human coach stops the clock. No AI dialogue — the user coaches. */
export function callTimeout(gs, side) {
  const key = side === "offense" ? offenseKey(gs) : defenseKey(gs);
  if (gs.timeouts[key] <= 0) throw new Error(`No timeouts remaining for ${key}.`);
  gs.timeouts[key] -= 1;
  gs._freezeClock = true;
  return gs;
}
