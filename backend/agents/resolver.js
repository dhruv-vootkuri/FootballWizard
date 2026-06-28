// Resolver agent: the incremental referee. Given the LIVE state of a play, it
// determines the SINGLE next important thing that happens (a block won/lost, a
// handoff, a pass, a break, a tackle, a turnover, a score — anything that
// changes the play), moves the players involved, updates their minds, and says
// whether the play is now over. It is called once per "Resolve Next" step.
//
// Coordinates: x = yard line (0-100, offense's own-goal frame; 100 = the end
// zone the offense attacks). lane = 0 (top sideline) .. 1 (bottom sideline).
import { callClaudeJSON } from "../claude.js";

const RESOLVER_SCHEMA = {
  type: "object",
  properties: {
    label: { type: "string" }, // short play-card title (3-6 words)
    narration: { type: "string" }, // 1-2 sentences, FACTUAL play-by-play (no inner monologue)
    ballYards: { type: "integer" }, // where the ball is now (0-100)
    ballCarrier: { type: "string" }, // role holding the ball, or "none" (in the air / loose)
    movements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          role: { type: "string" },
          toYards: { type: "integer" }, // 0-100
          toLane: { type: "number" }, // 0..1
        },
        required: ["role", "toYards", "toLane"],
        additionalProperties: false,
      },
    },
    thoughtUpdates: {
      type: "array",
      items: {
        type: "object",
        properties: {
          role: { type: "string" },
          thought: { type: "string" }, // ~1 first-person sentence; shown ONLY on field hover
        },
        required: ["role", "thought"],
        additionalProperties: false,
      },
    },
    playOver: { type: "boolean" },
    outcome: {
      type: "string",
      enum: ["in_progress", "complete", "incomplete", "run_gain", "run_stuffed", "sack", "interception", "fumble", "touchdown"],
    },
    yardsGained: { type: "integer" }, // net yards for the play; meaningful when playOver
    turnover: {
      type: "object",
      properties: {
        occurred: { type: "boolean" },
        type: { type: "string", enum: ["none", "interception", "fumble"] },
        recoveredBy: { type: "string" },
      },
      required: ["occurred", "type", "recoveredBy"],
      additionalProperties: false,
    },
  },
  required: ["label", "narration", "ballYards", "ballCarrier", "movements", "thoughtUpdates", "playOver", "outcome", "yardsGained", "turnover"],
  additionalProperties: false,
};

function keyStats(p) {
  const entries = Object.entries(p.stats || {});
  return entries.map(([k, v]) => `${k} ${v}`).join(", ");
}

function stateBlock(lp) {
  const rows = Object.values(lp.players).map(
    (p) =>
      `${p.role} ${p.name}#${p.number} (${p.side}) @x${Math.round(p.x)} lane${p.y.toFixed(2)} | fatigue ${p.fatigue} | ${keyStats(p)} | thinking: "${p.thought}"`
  );
  return rows.join("\n");
}

function historyBlock(lp) {
  return lp.beats.map((b, i) => `${i}. [${b.label}] ${b.narration}`).join("\n");
}

export async function callResolverAgent(lp, gs, forceEnd) {
  const prompt = `You are the referee/director of a single football play, resolving it ONE EVENT AT A TIME. You do not simulate physics; you reason about what realistically happens next given these specific players, their physical ratings, fatigue, current field positions, and what has happened so far.

PLAY: ${lp.playName} (${lp.playType}) by the offense.
DEFENSE: ${lp.defName} — coverage: ${lp.coverage}.
DOWN & DISTANCE: ${gs.down} & ${gs.yardsToGo}. Line of scrimmage at x=${lp.losYards}; first down at x=${lp.firstDownYards}. The offense attacks toward x=100.
Ball is at x=${lp.ballYards}, carried by: ${lp.ballCarrier}.

CURRENT STATE OF ALL 22 PLAYERS:
${stateBlock(lp)}

WHAT HAS HAPPENED SO FAR (most recent last):
${historyBlock(lp)}

Determine the SINGLE NEXT important event — the next thing that meaningfully changes the play. Examples: the QB completes the handoff; a specific lineman wins or loses his block; a defender sheds a block and pressures; the QB throws to a target; a receiver wins/loses at the catch point; a ball carrier breaks a tackle or is tackled; a fumble or interception; crossing the goal line. Resolve exactly ONE such event, grounded in the players' ratings and fatigue.

Then:
- Move ONLY the players whose position changes for this event (give new x in 0-100 and lane 0..1). Ball carriers advance toward x=100; blockers/defenders shift to where the action is. Keep movements realistic and incremental.
- Update the minds (thoughtUpdates) of the players directly involved in THIS event — one first-person sentence each. These are shown only when a user hovers a player; keep them out of the narration.
- "narration" must be FACTUAL play-by-play of what just happened (no inner monologue).
- Set ballYards to the ball's new x; ballCarrier to the role with the ball (or "none" if the ball is in the air or loose).
- If the play concludes on THIS event (tackle, incompletion, score, turnover, or out of bounds), set playOver=true, set yardsGained = net yards from the line of scrimmage (x=${lp.losYards}), fill turnover, and set the outcome to the one that matches what happened: "complete" (caught pass), "incomplete" (uncaught pass), "sack" (QB tackled behind the line), "run_gain"/"run_stuffed" (runs), "interception"/"fumble" (turnovers), "touchdown" (ball crosses the goal line). Otherwise playOver=false, outcome="in_progress", turnover.occurred=false.
${forceEnd ? "\nThis play has gone on long enough — CONCLUDE it on this event (playOver=true with a final outcome)." : ""}

Output JSON only matching the required schema.`;

  return callClaudeJSON(prompt, RESOLVER_SCHEMA, { maxTokens: 1400 });
}
