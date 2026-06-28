// Optional live-data enrichment via the You.com Search API.
// At game start (when USE_YOUCOM=true and YOUCOM_API_KEY is set) we pull real
// NFL stat context for the fielded players, ask Claude to map the snippets onto
// our 0-100 schema, and merge the values over the hardcoded baseline. ANY
// failure falls back silently to the hardcoded ratings — the game always runs.
import { callClaudeJSON } from "../claude.js";

const EXTRACT_SCHEMA = {
  type: "object",
  properties: {
    players: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          overrides: {
            type: "array",
            items: {
              type: "object",
              properties: {
                stat: { type: "string" },
                value: { type: "integer" },
              },
              required: ["stat", "value"],
              additionalProperties: false,
            },
          },
        },
        required: ["name", "overrides"],
        additionalProperties: false,
      },
    },
  },
  required: ["players"],
  additionalProperties: false,
};

async function searchYouCom(query) {
  const res = await fetch(
    `https://api.ydc-index.io/search?query=${encodeURIComponent(query)}`,
    { headers: { "X-API-Key": process.env.YOUCOM_API_KEY } }
  );
  if (!res.ok) throw new Error(`You.com search ${res.status}`);
  const data = await res.json();
  const hits = data.hits || [];
  return hits
    .slice(0, 8)
    .map((h) => `${h.title || ""}: ${(h.snippets || []).join(" ")}`)
    .join("\n");
}

async function enrichTeam(team) {
  const skill = team.players.filter((p) =>
    ["QB", "RB", "WR", "TE"].includes(p.position)
  );
  const names = skill.map((p) => p.name).join(", ");
  const query = `${team.name} NFL player ratings 2024 ${names} awareness speed accuracy route running coverage`;
  const context = await searchYouCom(query);

  const schemaHint = skill
    .map((p) => `${p.name} (${p.position}): stats ${Object.keys(p.stats).join(", ")}`)
    .join("\n");

  const prompt = `You are mapping web search results to a fixed football rating schema (0-100).
Players and the exact stat keys you may set for each:
${schemaHint}

Search results:
${context}

For each player, return integer overrides (0-100) ONLY for the stat keys listed for that player, reflecting how the search describes their real ability. Omit a stat if the search gives no signal. Output JSON only.`;

  const out = await callClaudeJSON(prompt, EXTRACT_SCHEMA, { maxTokens: 1500 });

  for (const entry of out.players) {
    const player = team.players.find((p) => p.name === entry.name);
    if (!player) continue;
    for (const o of entry.overrides) {
      if (o.stat in player.stats) {
        player.stats[o.stat] = Math.max(0, Math.min(100, o.value));
      }
    }
  }
}

/**
 * Best-effort enrichment of both teams in a game state. Never throws.
 * @returns {Promise<{enriched:boolean, error?:string}>}
 */
export async function enrichGameTeams(gs) {
  if (process.env.USE_YOUCOM !== "true" || !process.env.YOUCOM_API_KEY) {
    return { enriched: false };
  }
  try {
    await Promise.all([enrichTeam(gs.teams.home), enrichTeam(gs.teams.away)]);
    return { enriched: true };
  } catch (err) {
    return { enriched: false, error: err.message };
  }
}
