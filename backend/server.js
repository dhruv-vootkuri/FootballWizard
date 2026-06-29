// Express server: game state + incremental play resolution.
// The human is the head coach. A play is started with /api/snap (pre-snap reads
// + the snap frame) and advanced one event at a time with /api/step.
import "dotenv/config";
import express from "express";
import cors from "cors";
import { createGameState } from "./engine/gameState.js";
import { initLivePlay, stepLivePlay, callTimeout } from "./engine/play.js";
import { callPlayerAgent } from "./agents/playerAgent.js";
import { enrichGameTeams } from "./data/youcom.js";
import { OFFENSE_PLAYBOOK, DEFENSE_PLAYBOOK, getOffensePlay, getDefenseCall, deriveAssignment } from "./data/playbooks.js";
import { TEAM_IDS, getTeam, OFFENSE_ROLES, DEFENSE_ROLES } from "./data/teams.js";

const app = express();
app.use(cors());
app.use(express.json());

/** @type {Map<string, object>} */
const games = new Map();

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(process.env.ANTHROPIC_API_KEY) });
});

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
    res.json({ state: gs, dataSource: enrich.source || (enrich.enriched ? "you.com" : "hardcoded") });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/state/:gameId", (req, res) => {
  const gs = games.get(req.params.gameId);
  if (!gs) return res.status(404).json({ error: "Game not found" });
  res.json({ state: gs });
});

// NDJSON streaming helper.
function streamSetup(res) {
  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("X-Accel-Buffering", "no");
  return (type, payload) => res.write(JSON.stringify({ type, ...payload }) + "\n");
}

// Snap a play: fire all 22 player agents (pre-snap reads) in parallel, streaming
// each as it lands, then build the snap frame. Does NOT resolve the play.
app.post("/api/snap", async (req, res) => {
  const { gameId, offense, defense, coachMessages } = req.body || {};
  const gs = games.get(gameId);
  if (!gs) return res.status(404).json({ error: "Game not found" });
  if (gs.winner) return res.status(409).json({ error: "Game is over", state: gs });
  if (gs.livePlay && !gs.livePlay.over) {
    return res.status(409).json({ error: "Finish the current play first" });
  }

  const play = getOffensePlay(offense?.playId);
  const defCall = getDefenseCall(defense?.callId);
  if (!play) return res.status(400).json({ error: `Unknown offensive play: ${offense?.playId}` });
  if (!defCall) return res.status(400).json({ error: `Unknown defensive call: ${defense?.callId}` });

  const offMsg = (coachMessages?.offense || "").trim();
  const defMsg = (coachMessages?.defense || "").trim();

  const emit = streamSetup(res);
  try {
    const offKey = gs.possession;
    const defKey = offKey === "home" ? "away" : "home";
    const off = gs.teams[offKey];
    const def = gs.teams[defKey];

    const task = (player, side, opponentFormation, coachMessage) =>
      callPlayerAgent({
        player, teamName: (side === "offense" ? off : def).name, side,
        assignment: deriveAssignment(player.role, side, play, defCall),
        opponentFormation, gs, coachMessage,
      }).then((d) => { emit("decision", d); return d; });

    const offenseTasks = OFFENSE_ROLES.map((r) => task(off.players.find((p) => p.role === r), "offense", defCall.formation, offMsg));
    const defenseTasks = DEFENSE_ROLES.map((r) => task(def.players.find((p) => p.role === r), "defense", play.formation, defMsg));
    const decisions = await Promise.all([...offenseTasks, ...defenseTasks]);

    initLivePlay(gs, play, defCall, decisions, { offense: offMsg, defense: defMsg });
    emit("snap_ready", { livePlay: gs.livePlay, state: gs });
    res.end();
  } catch (err) {
    console.error("Snap failed:", err);
    emit("error", { error: err.message });
    res.end();
  }
});

// Resolve the next important event of the current play. An optional `command`
// is a coach's audible for this moment (authoritative — overrides the play).
app.post("/api/step", async (req, res) => {
  const { gameId, command } = req.body || {};
  const gs = games.get(gameId);
  if (!gs) return res.status(404).json({ error: "Game not found" });
  if (!gs.livePlay || !gs.livePlay.active) return res.status(409).json({ error: "No active play" });

  try {
    const lp = await stepLivePlay(gs, command);
    res.json({ livePlay: lp, state: gs });
  } catch (err) {
    console.error("Step failed:", err);
    res.status(500).json({ error: err.message });
  }
});

// Run the play to completion in real time. Loops the resolver event-by-event,
// streaming each beat as it lands so the field animates live. Outcomes fall out
// of each player's physical limitations + fatigue. The coach's pre-snap standing
// orders (set on /snap) steer it; there are no mid-play pauses.
app.post("/api/run", async (req, res) => {
  const { gameId } = req.body || {};
  const gs = games.get(gameId);
  if (!gs) return res.status(404).json({ error: "Game not found" });
  if (!gs.livePlay || !gs.livePlay.active) return res.status(409).json({ error: "No active play" });

  const emit = streamSetup(res);
  try {
    let guard = 0;
    while (gs.livePlay.active && !gs.livePlay.over && guard < 20) {
      guard += 1;
      const lp = await stepLivePlay(gs);
      emit("beat", { beat: lp.beats[lp.beats.length - 1], over: lp.over });
    }
    emit("done", { livePlay: gs.livePlay, state: gs });
    res.end();
  } catch (err) {
    console.error("Run failed:", err);
    emit("error", { error: err.message });
    res.end();
  }
});

// Timeout — the human coach stops the clock (no AI dialogue).
app.post("/api/timeout", (req, res) => {
  const { gameId, side } = req.body || {};
  const gs = games.get(gameId);
  if (!gs) return res.status(404).json({ error: "Game not found" });
  if (gs.winner) return res.status(409).json({ error: "Game is over", state: gs });
  if (side !== "offense" && side !== "defense") {
    return res.status(400).json({ error: "side must be 'offense' or 'defense'" });
  }
  try {
    callTimeout(gs, side);
    res.json({ state: gs });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Gridiron Council backend on http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("⚠  ANTHROPIC_API_KEY not set — plays will fail until you add it to backend/.env");
  }
});
