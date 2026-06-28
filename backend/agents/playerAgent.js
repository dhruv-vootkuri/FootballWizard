// Player agent: one Claude call per on-field player at the snap. Each player
// reads their own profile, their assignment, the opponent's visible FORMATION
// (never their play call), the situation, their fatigue, and — if the human
// head coach typed one — the coach's message to the team. Outputs a single
// pre-snap thought. This is the player's mind at the snap; the resolver evolves
// it as the play unfolds.
import { callClaudeJSON } from "../claude.js";

const PLAYER_SCHEMA = {
  type: "object",
  properties: {
    decision: { type: "string" },
    confidence: { type: "integer" },
  },
  required: ["decision", "confidence"],
  additionalProperties: false,
};

function buildPrompt({ player, teamName, side, assignment, opponentFormation, gs, coachMessage }) {
  const coachLine = coachMessage
    ? `\nYour head coach (the human running your team) gave a DIRECT ORDER that OVERRIDES the called play — obey it even if it changes your assignment: "${coachMessage}"\n`
    : "";
  return `You are ${player.name} (#${player.number}), a ${player.position} on ${side} for the ${teamName}.

Your physical profile (0-100 ratings): ${JSON.stringify(player.stats)}
Your fatigue: ${player.fatigue}/100 (below 60 your effectiveness drops).
${coachLine}
Your assignment on this play: ${assignment}

What you see across the line — the opponent's formation: ${opponentFormation}
(You do NOT know their exact play call or coverage. React to what you see.)

Situation: ${gs.down} & ${gs.yardsToGo}, ball on the ${gs.fieldPosition}.

In ONE sentence, say what you are thinking and how you'll execute — following your coach's order above when it overrides your assignment — given your abilities and what you see. Be specific and in first person.

Output JSON only: { "decision": "one first-person sentence", "confidence": 0-100 integer }`;
}

export async function callPlayerAgent(args) {
  try {
    const out = await callClaudeJSON(buildPrompt(args), PLAYER_SCHEMA, { maxTokens: 300 });
    return {
      role: args.player.role, name: args.player.name, number: args.player.number,
      position: args.player.position, side: args.side,
      decision: out.decision, confidence: out.confidence,
    };
  } catch (err) {
    return {
      role: args.player.role, name: args.player.name, number: args.player.number,
      position: args.player.position, side: args.side,
      decision: `Execute my assignment: ${args.assignment}`, confidence: 50,
    };
  }
}
