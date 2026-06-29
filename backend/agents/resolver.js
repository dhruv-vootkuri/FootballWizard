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

function physicalBlock(ph) {
  if (!ph) return "";
  const ft = Math.floor(ph.height_in / 12);
  const inch = ph.height_in % 12;
  return `${ft}'${inch}", ${ph.weight_lb}lb, age ${ph.age}, ${ph.forty}s 40, ${ph.vertical_in}" vert`;
}

function stateBlock(lp) {
  const rows = Object.values(lp.players).map(
    (p) =>
      `${p.role} ${p.name}#${p.number} (${p.side}) @x${Math.round(p.x)} lane${p.y.toFixed(2)} | ${physicalBlock(p.physical)} | fatigue ${p.fatigue} | ${keyStats(p)} | thinking: "${p.thought}"`
  );
  return rows.join("\n");
}

function historyBlock(lp) {
  return lp.beats.map((b, i) => `${i}. [${b.label}] ${b.narration}`).join("\n");
}

export async function callResolverAgent(lp, gs, forceEnd, command = "") {
  const cm = lp.coachMessages || { offense: "", defense: "" };
  const coachBlock = `COACH'S CALLS — THESE ARE AUTHORITATIVE AND OVERRIDE THE SCRIPTED PLAY. The human head coaches command their teams; resolve the play so it OBEYS these calls, even when they deviate from "${lp.playName}". If a coach's call conflicts with the called play, FOLLOW THE COACH.
- Offense head coach's standing order: ${cm.offense ? `"${cm.offense}"` : "(none — run the called play as designed)"}
- Defense head coach's standing order: ${cm.defense ? `"${cm.defense}"` : "(none — run the called defense as designed)"}${command ? `\n- COACH'S AUDIBLE FOR THIS EXACT MOMENT (highest priority — resolve THIS event to carry it out): "${command}"` : ""}`;

  const prompt = `You are the referee/director of a single football play, resolving it ONE EVENT AT A TIME. You do not simulate physics; you reason about what realistically happens next given these specific players — their REAL physical measurables (height, weight, age, 40-yard speed, vertical), their skill ratings, fatigue, current field positions, and what has happened so far. Matchups are won and lost on these limitations: a slower defender (higher 40 time) cannot stay with a burner; a lighter lineman loses the anchor to a heavier bull-rush; a shorter corner loses the jump ball to a tall receiver with a big vertical. Let each player's body decide whether he wins or loses his rep.

PLAY: ${lp.playName} (${lp.playType}) by the offense.
DEFENSE: ${lp.defName} — coverage: ${lp.coverage}.

${coachBlock}
DOWN & DISTANCE: ${gs.down} & ${gs.yardsToGo}. Line of scrimmage at x=${lp.losYards}; first down at x=${lp.firstDownYards}. The offense attacks toward x=100.
Ball is at x=${lp.ballYards}, carried by: ${lp.ballCarrier}.

CURRENT STATE OF ALL 22 PLAYERS:
${stateBlock(lp)}

WHAT HAS HAPPENED SO FAR (most recent last):
${historyBlock(lp)}

Determine the SINGLE NEXT important event — the next thing that meaningfully changes the play. Examples: the QB completes the handoff; a specific lineman wins or loses his block; a defender sheds a block and pressures; the QB throws to a target; a receiver wins/loses at the catch point; a ball carrier breaks a tackle or is tackled; a fumble or interception; crossing the goal line. Resolve exactly ONE such event, grounded in the players' ratings and fatigue — AND in the coach's calls above, which take precedence over the scripted play.

Then:
- The whole field is alive on every event. Provide a movement for EVERY player who would realistically be in motion at this moment (give new x in 0-100 and lane 0..1) — not just the one or two at the center of the action. During a live snap that is most of the 22: the ball carrier advancing toward x=100, his pursuers closing, linemen driving/anchoring their blocks, receivers continuing routes, defensive backs mirroring their men, linebackers flowing to the ball. Only players who are genuinely stationary (e.g. already on the ground, or a backside player with nothing to do) may be omitted. Keep each move realistic and incremental from where the player currently is.
- Update the minds (thoughtUpdates) of every player whose situation meaningfully changed this event — at minimum everyone directly involved, plus those reacting to it (the pursuit, the coverage adjusting, blockers feeling the rush). One first-person present-tense sentence each. These are shown only when a user hovers a player; keep them out of the narration.
- "narration" must be FACTUAL play-by-play of what just happened (no inner monologue). IMPORTANT: weave the coach's call into the story — make it clear in the narration how the head coach's order/audible is driving what unfolds (e.g. "Heeding the coach's call to attack the edge, ..."). The coach's decisions must be visible in the play-by-play, not just the player execution.
- Set ballYards to the ball's new x; ballCarrier to the role with the ball (or "none" if the ball is in the air or loose).
- If the play concludes on THIS event (tackle, incompletion, score, turnover, or out of bounds), set playOver=true, set yardsGained = net yards from the line of scrimmage (x=${lp.losYards}), fill turnover, and set the outcome to the one that matches what happened: "complete" (caught pass), "incomplete" (uncaught pass), "sack" (QB tackled behind the line), "run_gain"/"run_stuffed" (runs), "interception"/"fumble" (turnovers), "touchdown" (ball crosses the goal line). Otherwise playOver=false, outcome="in_progress", turnover.occurred=false.
${forceEnd ? "\nThis play has gone on long enough — CONCLUDE it on this event (playOver=true with a final outcome)." : ""}

Output JSON only matching the required schema.`;

  return callClaudeJSON(prompt, RESOLVER_SCHEMA, { maxTokens: 2600 });
}
