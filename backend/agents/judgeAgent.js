// Judge agent: one Claude call per play. Receives every player's pre-snap
// decision, all profiles, and the matchup list, then rules on each matchup and
// issues a final play result. It reasons about realistic outcomes — it does not
// simulate physics.
import { callClaudeJSON } from "../claude.js";
import { offenseKey, defenseKey } from "../engine/gameState.js";

const JUDGE_SCHEMA = {
  type: "object",
  properties: {
    matchups: {
      type: "array",
      items: {
        type: "object",
        properties: {
          players: { type: "array", items: { type: "string" } },
          context: { type: "string" },
          ruling: { type: "string" },
          winner: { type: "string" }, // a player name, or "neutral"
        },
        required: ["players", "context", "ruling", "winner"],
        additionalProperties: false,
      },
    },
    playResult: {
      type: "object",
      properties: {
        outcome: {
          type: "string",
          enum: [
            "complete",
            "incomplete",
            "run_gain",
            "run_stuffed",
            "sack",
            "interception",
            "fumble",
          ],
        },
        yardsGained: { type: "integer" },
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
        summary: { type: "string" },
      },
      required: ["outcome", "yardsGained", "turnover", "summary"],
      additionalProperties: false,
    },
  },
  required: ["matchups", "playResult"],
  additionalProperties: false,
};

function profileLine(p) {
  return `${p.name} (${p.position}, fatigue ${p.fatigue}): ${JSON.stringify(p.stats)}`;
}

function buildPrompt(gs, matchups, playerDecisions) {
  const off = gs.teams[offenseKey(gs)];
  const def = gs.teams[defenseKey(gs)];

  const decisionsText = playerDecisions
    .map((d) => `- ${d.name} (${d.position}, ${d.side}): "${d.decision}" [confidence ${d.confidence}]`)
    .join("\n");

  const matchupText = matchups
    .map((m, i) => `${i + 1}. ${m.players[0]} vs ${m.players[1]} — ${m.context}`)
    .join("\n");

  const profilesText = [...off.players, ...def.players]
    .map(profileLine)
    .join("\n");

  return `You are the Judge of a football play. Evaluate every individual matchup and determine realistic outcomes based on the physical profiles, the pre-snap decisions, and fatigue of the players involved. You do NOT simulate physics — you reason about what would realistically happen given these specific players in this specific situation.

PLAY CONTEXT:
- Offense: ${off.name} | Formation: ${off.formation} | Personnel: ${off.personnel} | Play: ${off.playCalled} (${off.playType})
- Defense: ${def.name} | Formation: ${def.formation}
- Down & Distance: ${gs.down} & ${gs.yardsToGo}
- Field Position: ball on the offense's ${gs.fieldPosition} yard line (100 = touchdown)

PLAYER DECISIONS (pre-snap):
${decisionsText}

PLAYER PROFILES:
${profilesText}

MATCHUPS TO EVALUATE:
${matchupText}

For each matchup, rule on the outcome. The offense does not know whether the defense is in man or zone — account for that. Consider fatigue. Consider whether each player's decision was correct given what actually happened.

Then issue a final play result that is consistent with the matchup rulings.

For turnovers: if a pass is poorly contested and a defender has high awareness and zone range, an interception is possible. If a ball carrier is hit by a defender with high break-tackle ability and the carrier's fatigue is below 50, a fumble is possible. Rule on these naturally — most plays are NOT turnovers.

Guidance on yardsGained: negative for sacks/run stuffs, ~0 for incompletions, single digits for routine gains, larger for explosive plays. Be realistic and consistent with the matchup rulings.

Output JSON only matching this shape:
{
  "matchups": [
    { "players": ["A","B"], "context": "...", "ruling": "what happened", "winner": "A" | "B" | "neutral" }
  ],
  "playResult": {
    "outcome": "complete" | "incomplete" | "run_gain" | "run_stuffed" | "sack" | "interception" | "fumble",
    "yardsGained": integer,
    "turnover": { "occurred": boolean, "type": "none" | "interception" | "fumble", "recoveredBy": "team or player name, or empty" },
    "summary": "one sentence plain-English description of what happened"
  }
}`;
}

export async function callJudgeAgent(gs, matchups, playerDecisions) {
  const prompt = buildPrompt(gs, matchups, playerDecisions);
  return callClaudeJSON(prompt, JUDGE_SCHEMA, { maxTokens: 2000 });
}
