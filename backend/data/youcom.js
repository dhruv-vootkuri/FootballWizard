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

const PHYSICAL_SCHEMA = {
  type: "object",
  properties: {
    players: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          height_in: { type: "integer" }, // total inches (e.g. 6'2" = 74)
          weight_lb: { type: "integer" },
          age: { type: "integer" },
          forty: { type: "number" }, // 40-yard dash seconds
          vertical_in: { type: "integer" },
        },
        required: ["name", "height_in", "weight_lb", "age", "forty", "vertical_in"],
        additionalProperties: false,
      },
    },
  },
  required: ["players"],
  additionalProperties: false,
};

// Pull each player's REAL physical measurables. Covers all 22 (not just skill).
async function enrichPhysical(team) {
  const names = team.players.map((p) => `${p.name} (${p.position})`).join(", ");
  const query = `${team.name} NFL 2024 roster height weight age 40-yard dash vertical jump combine measurables: ${names}`;
  const context = await searchYouCom(query);

  const roster = team.players.map((p) => `${p.name} (${p.position})`).join("\n");
  const prompt = `You are extracting REAL physical measurables for these NFL players from web search results.
Players:
${roster}

Search results:
${context}

For EVERY player above, return their physical measurables: height_in (total inches, e.g. 6'2" = 74), weight_lb, age (in 2024), forty (40-yard dash in seconds, e.g. 4.45), vertical_in. Use the real values where the search reveals them. If a specific value is not in the results, give an accurate best estimate from the player's known profile and position — never omit a player. Output JSON only.`;

  const out = await callClaudeJSON(prompt, PHYSICAL_SCHEMA, { maxTokens: 2200 });
  applyPhysical(team, out.players);
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || lo)));

function applyPhysical(team, players) {
  for (const entry of players) {
    const player = team.players.find((p) => p.name === entry.name);
    if (!player) continue;
    player.physical = {
      height_in: clamp(entry.height_in, 60, 84),
      weight_lb: clamp(entry.weight_lb, 150, 400),
      age: clamp(entry.age, 20, 45),
      forty: Math.max(4.2, Math.min(6.0, Number(entry.forty) || player.physical.forty)),
      vertical_in: clamp(entry.vertical_in, 18, 48),
    };
  }
}

// Fallback when the You.com Search API is unavailable: ask Claude to supply each
// player's REAL measurables from its own knowledge — far more accurate than the
// generic position baselines, and it needs no external service.
export async function enrichPhysicalFromKnowledge(team) {
  const roster = team.players.map((p) => `${p.name} (${p.position}, #${p.number})`).join("\n");
  const prompt = `Provide the REAL physical measurables for each of these ${team.name} NFL players, from your knowledge of the league.
Players:
${roster}

For EVERY player return: height_in (total inches, e.g. 6'2" = 74), weight_lb, age (as of the 2024 season), forty (40-yard dash in seconds, e.g. 4.45), vertical_in. Use the player's actual listed measurements; where a combine number isn't known, give an accurate estimate consistent with how he plays. Never omit a player. Output JSON only.`;
  const out = await callClaudeJSON(prompt, PHYSICAL_SCHEMA, { maxTokens: 2200 });
  applyPhysical(team, out.players);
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
  // 1) Preferred: You.com Search → gameplay ratings + physical measurables.
  if (process.env.USE_YOUCOM === "true" && process.env.YOUCOM_API_KEY) {
    try {
      await Promise.all([
        enrichTeam(gs.teams.home),
        enrichTeam(gs.teams.away),
        enrichPhysical(gs.teams.home),
        enrichPhysical(gs.teams.away),
      ]);
      return { enriched: true, source: "you.com" };
    } catch (err) {
      console.warn("You.com enrichment failed, falling back to Claude knowledge:", err.message);
    }
  }
  // 2) Fallback: Claude fills REAL measurables from its own knowledge.
  try {
    await Promise.all([
      enrichPhysicalFromKnowledge(gs.teams.home),
      enrichPhysicalFromKnowledge(gs.teams.away),
    ]);
    return { enriched: true, source: "claude" };
  } catch (err) {
    // 3) Last resort: the position baselines already on each player.
    return { enriched: false, source: "hardcoded", error: err.message };
  }
}
