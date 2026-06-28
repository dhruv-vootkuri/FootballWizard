// Director agent: turns a resolved play into a STORY TIMELINE the user can
// click through. One call returns ordered beats — each a story moment with a
// narration line, the ball's spot, and per-player thought updates for the
// players involved at that moment. The first beat opens with "The ball snaps."
import { callClaudeJSON } from "../claude.js";
import { offenseKey, defenseKey } from "../engine/gameState.js";

const DIRECTOR_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string" }, // ~6-word chyron for the play
    beats: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" }, // short play-card title, e.g. "Rice breaks inside"
          narration: { type: "string" }, // 1-2 sentence story line for this moment
          ballYards: { type: "integer" }, // ball spot (offense's own-goal frame, 0-100)
          thoughts: {
            type: "array",
            items: {
              type: "object",
              properties: {
                role: { type: "string" }, // one of the role codes provided
                thought: { type: "string" }, // ~1 sentence of what this player is thinking NOW
              },
              required: ["role", "thought"],
              additionalProperties: false,
            },
          },
        },
        required: ["label", "narration", "ballYards", "thoughts"],
        additionalProperties: false,
      },
    },
  },
  required: ["headline", "beats"],
  additionalProperties: false,
};

export async function callDirectorAgent({
  gs, situation, play, defCall, offenseCoach, defenseCoach, playerDecisions, ruling, log, resultFieldPosition,
}) {
  const off = gs.teams[offenseKey(gs)];
  const def = gs.teams[defenseKey(gs)];

  const roster = playerDecisions
    .map((d) => `${d.role} = ${d.name} (${d.position}, ${d.side})`)
    .join("\n");
  const decisions = playerDecisions
    .map((d) => `- ${d.role} ${d.name}: "${d.decision}"`)
    .join("\n");
  const matchups = ruling.matchups
    .map((m) => `- ${m.players[0]} vs ${m.players[1]}: ${m.ruling} → won by ${m.winner}`)
    .join("\n");
  const pr = ruling.playResult;

  const prompt = `You are the storytelling director of a football play. Turn this ONE play into a vivid, chronological STORY broken into 5-7 BEATS the viewer will click through one at a time. Each beat is a single moment in time.

For each beat provide:
- "label": a short play-card title (3-6 words).
- "narration": 1-2 sentences of present-tense story for that exact moment. THE FIRST BEAT'S NARRATION MUST BEGIN WITH "The ball snaps."
- "ballYards": where the ball is, as a yard line in the offense's own-goal frame (0 = own goal, 100 = the end zone they're attacking). It should progress believably from ${situation.fieldPosition} toward ${resultFieldPosition}.
- "thoughts": 2-4 entries, each a player's in-the-moment thought (~1 sentence, first person), ONLY for the players actually involved in that beat. Reference their physical traits and reads. Use the role codes exactly.

Make the beats flow as a single dramatic arc: the snap, the developing reads, the decisive matchup, and the result. Ground everything in the data below — do not contradict the ruling.

SITUATION (pre-snap): ${situation.down} & ${situation.yardsToGo}, ball on the ${situation.fieldPosition}. ${off.name} offense vs ${def.name} defense.
OFFENSE: ${play.name} (${play.formation}, ${play.playType}). Coach: "${offenseCoach.address}"
DEFENSE: ${defCall.name} (${defCall.formation}, ${defCall.coverage}). Coordinator: "${defenseCoach.address}"

ROLE → PLAYER:
${roster}

PRE-SNAP DECISIONS:
${decisions}

MATCHUP RULINGS:
${matchups}

RESULT: ${pr.outcome}, ${pr.yardsGained >= 0 ? "+" : ""}${pr.yardsGained} yards.${pr.turnover?.occurred ? ` TURNOVER (${pr.turnover.type}).` : ""} Engine note: ${log}

Output JSON only matching the required shape.`;

  try {
    const out = await callClaudeJSON(prompt, DIRECTOR_SCHEMA, { maxTokens: 3000 });
    if (!out.beats || out.beats.length === 0) throw new Error("no beats");
    return out;
  } catch (err) {
    // Minimal two-beat fallback so the UI always has a timeline.
    return {
      headline: `${play.name}: ${pr.outcome.replace("_", " ")}`,
      beats: [
        { label: "The Snap", narration: "The ball snaps.", ballYards: situation.fieldPosition, thoughts: [] },
        { label: "Result", narration: pr.summary, ballYards: resultFieldPosition, thoughts: [] },
      ],
    };
  }
}
