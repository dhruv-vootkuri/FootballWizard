// Express server: game state, agent orchestration, API routes.
// Games are held in memory (single-game-to-first-TD product; no persistence).
import "dotenv/config";
import express from "express";
import cors from "cors";
import { createGameState } from "./engine/gameState.js";
import { resolvePlay, callTimeout } from "./engine/gameLoop.js";
import { enrichGameTeams } from "./data/youcom.js";
import { OFFENSE_PLAYBOOK, DEFENSE_PLAYBOOK } from "./data/playbooks.js";
import { TEAM_IDS, getTeam } from "./data/teams.js";

const app = express();
app.use(cors());
app.use(express.json());

/** @type {Map<string, object>} */
const games = new Map();

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(process.env.ANTHROPIC_API_KEY) });
});

// Static catalog the UI needs to render coach panels.
app.get("/api/catalog", (_req, res) => {
  res.json({
    teams: TEAM_IDS.map((id) => {
      const t = getTeam(id);
      return { id: t.id, name: t.name, abbr: t.abbr };
    }),
    offensePlaybook: OFFENSE_PLAYBOOK,
    defensePlaybook: DEFENSE_PLAYBOOK,
  });
});

// Create a new game (defaults: Chiefs home vs Bills away).
app.post("/api/game", async (req, res) => {
  try {
    const home = req.body?.home || "chiefs";
    const away = req.body?.away || "bills";
    if (!TEAM_IDS.includes(home) || !TEAM_IDS.includes(away)) {
      return res.status(400).json({ error: "Unknown team id" });
    }
    const gs = createGameState(home, away);
    const enrich = await enrichGameTeams(gs);
    games.set(gs.gameId, gs);
    res.json({ state: gs, dataSource: enrich.enriched ? "you.com" : "hardcoded" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/state/:gameId", (req, res) => {
  const gs = games.get(req.params.gameId);
  if (!gs) return res.status(404).json({ error: "Game not found" });
  res.json({ state: gs });
});

// NDJSON streaming helper: write one JSON object per line so the client can
// react to each agent event in real time.
function streamSetup(res) {
  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("X-Accel-Buffering", "no");
  return (type, payload) => {
    res.write(JSON.stringify({ type, ...payload }) + "\n");
  };
}

// Resolve one play — streams huddles, decisions, ruling, and the narrated story.
app.post("/api/play", async (req, res) => {
  const { gameId, offense, defense } = req.body || {};
  const gs = games.get(gameId);
  if (!gs) return res.status(404).json({ error: "Game not found" });
  if (gs.winner) return res.status(409).json({ error: "Game is over", state: gs });

  const emit = streamSetup(res);
  try {
    await resolvePlay(gs, { offense, defense }, emit);
    res.end();
  } catch (err) {
    console.error("Play resolution failed:", err);
    emit("error", { error: err.message });
    res.end();
  }
});

// Call a timeout — streams the coach's strategic huddle.
app.post("/api/timeout", async (req, res) => {
  const { gameId, side } = req.body || {};
  const gs = games.get(gameId);
  if (!gs) return res.status(404).json({ error: "Game not found" });
  if (gs.winner) return res.status(409).json({ error: "Game is over", state: gs });
  if (side !== "offense" && side !== "defense") {
    return res.status(400).json({ error: "side must be 'offense' or 'defense'" });
  }

  const emit = streamSetup(res);
  try {
    await callTimeout(gs, side, emit);
    res.end();
  } catch (err) {
    emit("error", { error: err.message });
    res.end();
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Gridiron Council backend on http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("⚠  ANTHROPIC_API_KEY not set — plays will fail until you add it to backend/.env");
  }
});
