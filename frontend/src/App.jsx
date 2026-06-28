import { useEffect, useState } from "react";
import { api } from "./api.js";
import Scoreboard from "./components/Scoreboard.jsx";
import FieldView from "./components/FieldView.jsx";
import PlayLog from "./components/PlayLog.jsx";
import LiveFeed from "./components/LiveFeed.jsx";
import PlayBeats from "./components/PlayBeats.jsx";
import CoachPanel from "./components/CoachPanel.jsx";
import AgentStatus from "./components/AgentStatus.jsx";
import WinScreen from "./components/WinScreen.jsx";

const EXPECTED_READS = 22;

export default function App() {
  const [catalog, setCatalog] = useState(null);
  const [state, setState] = useState(null);
  const [livePlay, setLivePlay] = useState(null);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [playKey, setPlayKey] = useState(0);

  const [offensePlayId, setOffensePlayId] = useState("");
  const [defenseCallId, setDefenseCallId] = useState("");
  const [coachOff, setCoachOff] = useState("");
  const [coachDef, setCoachDef] = useState("");
  const [command, setCommand] = useState(""); // mid-play coach audible

  const [reads, setReads] = useState([]);
  const [snapping, setSnapping] = useState(false);
  const [stepping, setStepping] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.catalog().then((c) => {
      setCatalog(c);
      setOffensePlayId(c.offensePlaybook.pass[0].id);
      setDefenseCallId(c.defensePlaybook[0].id);
    }).catch((e) => setError(e.message));
  }, []);

  const playActive = Boolean(livePlay && livePlay.active && !livePlay.over);

  async function newGame() {
    setError(null); setStarting(true);
    setLivePlay(null); setReads([]); setCurrentBeat(0);
    try {
      const res = await api.newGame("chiefs", "bills");
      setState(res.state);
      setPlayKey((k) => k + 1);
    } catch (e) { setError(e.message); } finally { setStarting(false); }
  }

  async function snap() {
    if (!state) return;
    setError(null); setSnapping(true);
    setReads([]); setLivePlay(null); setCurrentBeat(0);
    try {
      await api.snap(state.gameId, { playId: offensePlayId }, { callId: defenseCallId },
        { offense: coachOff, defense: coachDef }, (ev) => {
          if (ev.type === "decision") setReads((r) => [...r, ev]);
          else if (ev.type === "snap_ready") { setLivePlay(ev.livePlay); setState(ev.state); setCurrentBeat(0); setPlayKey((k) => k + 1); }
          else if (ev.type === "error") setError(ev.error);
        });
    } catch (e) { setError(e.message); } finally { setSnapping(false); }
  }

  async function resolveStep() {
    if (!state || !playActive || stepping) return;
    setError(null); setStepping(true);
    const cmd = command;
    try {
      const res = await api.step(state.gameId, cmd);
      setLivePlay(res.livePlay);
      setState(res.state);
      setCurrentBeat(res.livePlay.beats.length - 1);
      setCommand(""); // consume the audible
    } catch (e) { setError(e.message); } finally { setStepping(false); }
  }

  function next() {
    if (!livePlay) return;
    if (currentBeat < livePlay.beats.length - 1) setCurrentBeat((b) => b + 1);
    else if (!livePlay.over) resolveStep();
  }
  function prev() { setCurrentBeat((b) => Math.max(0, b - 1)); }

  async function timeout(side) {
    if (!state) return;
    setError(null);
    try { const res = await api.timeout(state.gameId, side); setState(res.state); }
    catch (e) { setError(e.message); }
  }

  // Re-load a finished play from the drive log for read-only scrubbing.
  function selectPlay(entry) {
    if (!entry.frames || playActive) return;
    setLivePlay({
      beats: entry.frames, over: true, active: false,
      losYards: entry.losYards, firstDownYards: entry.firstDownYards,
      offenseAbbr: entry.offenseAbbr, defenseAbbr: entry.defenseAbbr,
    });
    setCurrentBeat(0);
    setPlayKey((k) => k + 1);
  }

  if (!state) {
    return (
      <div className="app">
        <Scoreboard state={null} />
        <div className="start-screen">
          <h2>▸ Gridiron Council</h2>
          <p>
            You are the head coach. Call the play, snap it, then resolve the down ONE event at a time —
            a block won, a throw, a broken tackle — and watch all 22 players (each a Claude agent) react.
            Hover any player to read their mind. First touchdown wins.
          </p>
          {error && <div className="error-bar">{error}</div>}
          <button className="btn primary" onClick={newGame} disabled={starting || !catalog}>
            {starting ? "Pulling rosters…" : "New Game — Chiefs vs Bills"}
          </button>
        </div>
      </div>
    );
  }

  const offTeam = state.teams[state.possession];

  return (
    <div className="app">
      <Scoreboard state={state} />

      <div className="main">
        <div className="field-pane">
          <div className="situation">
            <span><b>{state.down}</b> &amp; <b>{state.yardsToGo}</b></span>
            <span className="dot">·</span>
            <span>ball on the {state.fieldPosition}</span>
            <span className="dot">·</span>
            <span>{offTeam.name} ball</span>
            {snapping && <><span className="dot">·</span><span className="resolving">players reading the defense…</span></>}
            {stepping && <><span className="dot">·</span><span className="resolving">resolving the next moment…</span></>}
          </div>
          {error && <div className="error-bar">{error}</div>}

          <FieldView key={playKey} livePlay={livePlay} currentBeat={currentBeat} state={state} />

          {playActive && (
            <div className="command-bar">
              <span className="cmd-label">📣 Coach</span>
              <input className="coach-cmd" value={command} onChange={(e) => setCommand(e.target.value)}
                placeholder="Call an audible — overrides the play (optional), then hit Resolve"
                disabled={stepping}
                onKeyDown={(e) => { if (e.key === "Enter" && !stepping) next(); }} />
            </div>
          )}

          {livePlay && (
            <div className="field-controls">
              <button className="btn ghost step" disabled={currentBeat === 0 || stepping} onClick={prev}>◀</button>
              <div className="story-caption">{livePlay.beats[currentBeat]?.narration}</div>
              <button className="btn step primary" disabled={stepping || (currentBeat >= livePlay.beats.length - 1 && livePlay.over)} onClick={next}>
                {stepping ? "…" : currentBeat < livePlay.beats.length - 1 ? "▶" : livePlay.over ? "✓" : "Resolve ▶"}
              </button>
            </div>
          )}

          <AgentStatus team={offTeam} />
        </div>

        <div className="side-pane">
          <div className="scroll-pane">
            <div className="section-title">The Play</div>
            <PlayBeats livePlay={livePlay} currentBeat={currentBeat} onSelect={setCurrentBeat} onNext={next} onPrev={prev} stepping={stepping} />
            <div className="section-title">Pre-Snap Reads</div>
            <LiveFeed reads={reads} snapping={snapping} expected={EXPECTED_READS} />
            <div className="section-title">Drive Log</div>
            <PlayLog history={state.playHistory} onSelect={selectPlay} activeFrames={livePlay?.beats} />
          </div>
        </div>
      </div>

      <CoachPanel
        catalog={catalog} state={state}
        offensePlayId={offensePlayId} defenseCallId={defenseCallId}
        setOffensePlayId={setOffensePlayId} setDefenseCallId={setDefenseCallId}
        coachOff={coachOff} coachDef={coachDef} setCoachOff={setCoachOff} setCoachDef={setCoachDef}
        onSnap={snap} onTimeout={timeout} snapping={snapping} playActive={playActive}
      />

      <WinScreen state={state} onNewGame={newGame} />
    </div>
  );
}
