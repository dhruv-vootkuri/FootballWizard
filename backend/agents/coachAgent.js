// Coach agent: the pre-snap huddle. Before players go out, each coach
// deliberates and addresses the team — the plan, the primary read, and one
// adjustment to what the defense (or offense) is showing. The address is fed
// into every player agent on that side, so players react to their coach.
import { callClaudeJSON } from "../claude.js";
import { offenseKey, defenseKey } from "../engine/gameState.js";

const COACH_SCHEMA = {
  type: "object",
  properties: {
    address: { type: "string" }, // the in-character huddle speech (2-4 sentences)
    focus: { type: "string" }, // a short phrase: the one key for this play
  },
  required: ["address", "focus"],
  additionalProperties: false,
};

function recentDriveText(gs) {
  const last = gs.playHistory.slice(-3);
  if (!last.length) return "Opening possession — no plays run yet.";
  return last
    .map((p) => `${p.down}&${p.yardsToGo} ${p.play}: ${p.outcome} (${p.yardsGained >= 0 ? "+" : ""}${p.yardsGained})`)
    .join("; ");
}

function rosterText(team, roles) {
  return team.players
    .filter((p) => roles.includes(p.role))
    .map((p) => `${p.role} ${p.name} (fatigue ${p.fatigue})`)
    .join(", ");
}

/**
 * Run a coach deliberation.
 * @param {object} args
 * @param {"offense"|"defense"} args.side
 * @param {object} args.gs
 * @param {object} [args.play]      - the called offensive play (offense side)
 * @param {object} [args.defCall]   - the called defensive call (defense side)
 * @param {boolean} [args.isTimeout]
 * @returns {Promise<{address, focus}>}
 */
export async function callCoachAgent({ side, gs, play, defCall, isTimeout = false }) {
  const offSide = offenseKey(gs);
  const defSide = defenseKey(gs);
  const myKey = side === "offense" ? offSide : defSide;
  const oppKey = side === "offense" ? defSide : offSide;
  const team = gs.teams[myKey];
  const opp = gs.teams[oppKey];

  let prompt;

  if (isTimeout) {
    prompt = `You are the head coach of the ${team.name}. You just called a TIMEOUT to settle the team down and reset.

Situation: ${gs.down} & ${gs.yardsToGo}, ball on the ${gs.fieldPosition}, ${gs.quarter}Q ${gs.clock}. Score: ${gs.teams.away.name} ${gs.score.away} — ${gs.score.home} ${gs.teams.home.name}.
Recent plays: ${recentDriveText(gs)}.

Gather the team during the break. In 2-4 sentences, in character as an NFL coach: assess what is and isn't working, steady the team, and set the plan coming out of the timeout. Be specific, not generic.

Output JSON only: { "address": "the huddle speech", "focus": "the one key, a short phrase" }`;
  } else if (side === "offense") {
    const roles = play ? Object.keys(play.assignments) : [];
    prompt = `You are the head coach of the ${team.name} on offense.

Situation: ${gs.down} & ${gs.yardsToGo}, ball on the ${gs.fieldPosition}. Score: ${gs.teams.away.name} ${gs.score.away} — ${gs.score.home} ${gs.teams.home.name}.
Play called: ${play.name} — ${play.formation}, ${play.personnel} personnel (${play.playType}).
The defense is showing a ${opp.formation} front (you do NOT know their coverage).
Your skill players: ${rosterText(team, ["QB", "RB", "WR1", "WR2", "WR3", "TE"])}.
Recent plays: ${recentDriveText(gs)}.

Break the huddle. In 2-4 sentences, in character as an NFL head coach: state the primary read, who you're counting on, and one adjustment to what the defense is showing. Be specific to THIS play and these players.

Output JSON only: { "address": "the huddle speech to your team", "focus": "the one key, a short phrase" }`;
  } else {
    prompt = `You are the defensive coordinator of the ${team.name}.

Situation: ${gs.down} & ${gs.yardsToGo}, ball on the ${gs.fieldPosition}. Score: ${gs.teams.away.name} ${gs.score.away} — ${gs.score.home} ${gs.teams.home.name}.
Defensive call: ${defCall.name} — ${defCall.formation}, ${defCall.coverage}.
The offense is in ${opp.formation}, ${opp.personnel} personnel.
Your front and secondary: ${rosterText(team, ["DL", "LB1", "LB2", "CB1", "CB2", "S1", "S2"])}.
Recent plays: ${recentDriveText(gs)}.

Set the defense. In 2-4 sentences, in character as a coordinator: the call, who has what responsibility, and the key to stopping this offense given what they're in.

Output JSON only: { "address": "the call to your defense", "focus": "the one key, a short phrase" }`;
  }

  try {
    return await callClaudeJSON(prompt, COACH_SCHEMA, { maxTokens: 600 });
  } catch (err) {
    return {
      address:
        side === "offense"
          ? `Execute ${play?.name || "the call"}. Trust your reads and play fast.`
          : `Stay disciplined in ${defCall?.name || "the call"}. Everyone do your job.`,
      focus: "(coach agent unavailable)",
    };
  }
}
