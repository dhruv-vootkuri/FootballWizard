// Express server: game state, agent orchestration, API routes.
// Games are held in memory (single-game-to-first-TD product; no persistence).
import "dotenv/config";
import express from "express";
import cors from "cors";
import { createGameState } from "./engine/gameState.js";
import { resolvePlay } from "./engine/gameLoop.js";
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

// Resolve one play.
app.post("/api/play", async (req, res) => {
  const { gameId, offense, defense } = req.body || {};
  const gs = games.get(gameId);
  if (!gs) return res.status(404).json({ error: "Game not found" });
  if (gs.winner) return res.status(409).json({ error: "Game is over", state: gs });

  try {
    await resolvePlay(gs, { offense, defense });
    res.json({ state: gs, film: gs.postPlayFilm });
  } catch (err) {
    console.error("Play resolution failed:", err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Gridiron Council backend on http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("⚠  ANTHROPIC_API_KEY not set — plays will fail until you add it to backend/.env");
  }
});
