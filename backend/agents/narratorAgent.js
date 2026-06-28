// Narrator agent: turns the whole sequence — both coaches' plans, every
// player's pre-snap decision, the decisive matchups, and the result — into a
// broadcast-style story of the play. This is what the drive log shows.
import { callClaudeJSON } from "../claude.js";
import { offenseKey, defenseKey } from "../engine/gameState.js";

const NARRATOR_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string" }, // ~6-word chyron
    story: { type: "string" }, // 3-5 sentence broadcast call
  },
  required: ["headline", "story"],
  additionalProperties: false,
};

export async function callNarratorAgent({ gs, situation, play, defCall, offenseCoach, defenseCoach, playerDecisions, ruling, log }) {
  const off = gs.teams[offenseKey(gs)];
  const def = gs.teams[defenseKey(gs)];

  const decisions = playerDecisions
    .map((d) => `- ${d.name} (${d.position}, ${d.side}): "${d.decision}" [conf ${d.confidence}]`)
    .join("\n");

  const matchups = ruling.matchups
    .map((m) => `- ${m.players[0]} vs ${m.players[1]}: ${m.ruling} → won by ${m.winner}`)
    .join("\n");

  const pr = ruling.playResult;

  const prompt = `You are an NFL play-by-play broadcaster with a sharp analyst's eye. Turn this single play into a vivid, accurate 3-5 sentence call. Use the COACHES' plans and the PLAYERS' actual pre-snap decisions and physical traits to explain WHY it unfolded the way it did. Name the decisive matchup. Land on the result and yardage. Be specific and dramatic but grounded in the data below — do not invent players or outcomes that contradict the ruling.

SITUATION (pre-snap): ${situation.down} & ${situation.yardsToGo}, ball on the ${situation.fieldPosition}. ${off.name} offense vs ${def.name} defense.

OFFENSE: ${play.name} (${play.formation}, ${play.playType}). Coach in the huddle: "${offenseCoach.address}" (key: ${offenseCoach.focus})
DEFENSE: ${defCall.name} (${defCall.formation}, ${defCall.coverage}). Coordinator: "${defenseCoach.address}" (key: ${defenseCoach.focus})

PLAYER DECISIONS:
${decisions}

MATCHUP RULINGS:
${matchups}

RESULT: ${pr.outcome}, ${pr.yardsGained >= 0 ? "+" : ""}${pr.yardsGained} yards.${pr.turnover?.occurred ? ` TURNOVER (${pr.turnover.type}).` : ""} Engine note: ${log}

Output JSON only: { "headline": "~6 word chyron", "story": "the broadcast call, 3-5 sentences" }`;

  try {
    return await callClaudeJSON(prompt, NARRATOR_SCHEMA, { maxTokens: 700 });
  } catch (err) {
    return {
      headline: `${play.name}: ${pr.outcome.replace("_", " ")}`,
      story: pr.summary,
    };
  }
}
