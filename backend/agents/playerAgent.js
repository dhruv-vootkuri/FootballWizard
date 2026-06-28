// Player agent: one Claude call per on-field player per play.
// The player sees their own profile, their assignment, the opponent's visible
// FORMATION (never their play call), the situation, and their fatigue — and
// outputs a single pre-snap decision.
import { callClaudeJSON } from "../claude.js";

const PLAYER_SCHEMA = {
  type: "object",
  properties: {
    decision: { type: "string" },
    confidence: { type: "integer" },
    reasoning: { type: "string" },
  },
  required: ["decision", "confidence", "reasoning"],
  additionalProperties: false,
};

function buildPrompt(player, assignment, opponentFormation, gs, side, coachMessage) {
  const sideLabel = side === "offense" ? "offense" : "defense";
  return `You are ${player.name}, a ${player.position} on ${sideLabel} for the ${gs.teams[gs.possession === "home" ? (side === "offense" ? "home" : "away") : (side === "offense" ? "away" : "home")].name}.

Your physical profile (0-100 ratings):
${JSON.stringify(player.stats)}

Your fatigue level: ${player.fatigue}/100. Below 60 your effectiveness drops noticeably.

In the huddle, your coach told the team: "${coachMessage}"

Your assignment on this play: ${assignment}

What you see across the line — the opponent's formation: ${opponentFormation}
(You do NOT know their exact play call or coverage. React to what you can see.)

Current situation: ${gs.down} & ${gs.yardsToGo}, ball on the ${gs.fieldPosition} yard line.

Based on your physical abilities and what you see in front of you, make ONE pre-snap decision about how you will execute your assignment. Consider:
- What alignment or look are you facing?
- Does your assignment play to your strengths against what you see?
- Will you execute the assignment as called, or adjust within your role?

Output JSON only:
{
  "decision": "one sentence describing exactly what you will do on this play",
  "confidence": 0-100 integer,
  "reasoning": "one sentence explaining why, given what you see"
}`;
}

/**
 * Run one player agent.
 * @returns {Promise<{role,name,position,side,decision,confidence,reasoning}>}
 */
export async function callPlayerAgent({ player, assignment, opponentFormation, gs, side, coachMessage = "" }) {
  const prompt = buildPrompt(player, assignment, opponentFormation, gs, side, coachMessage);
  try {
    const out = await callClaudeJSON(prompt, PLAYER_SCHEMA, { maxTokens: 512 });
    return {
      role: player.role,
      name: player.name,
      position: player.position,
      side,
      decision: out.decision,
      confidence: out.confidence,
      reasoning: out.reasoning,
    };
  } catch (err) {
    // Degrade gracefully — a single failed agent shouldn't kill the play.
    return {
      role: player.role,
      name: player.name,
      position: player.position,
      side,
      decision: `Execute the assignment as called: ${assignment}`,
      confidence: 50,
      reasoning: `(fallback) agent call failed: ${err.message}`,
    };
  }
}
