import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import Scoreboard from "./components/Scoreboard.jsx";
import FieldView from "./components/FieldView.jsx";
import PlayLog from "./components/PlayLog.jsx";
import LiveFeed from "./components/LiveFeed.jsx";
import PlayBeats from "./components/PlayBeats.jsx";
import CoachPanel from "./components/CoachPanel.jsx";
import AgentStatus from "./components/AgentStatus.jsx";
import WinScreen from "./components/WinScreen.jsx";
import PlayerCard from "./components/PlayerCard.jsx";

const EXPECTED_READS = 22;
const BEAT_PACE_MS = 1100; // minimum time each new beat stays on screen as it streams in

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

  const [reads, setReads] = useState([]);
  const [snapping, setSnapping] = useState(false);
  const [running, setRunning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null); // clicked player {role, side}

  // Real-time beat pacing: beats stream in faster than they should be watched,
  // so we buffer them and reveal one every BEAT_PACE_MS.
  const queue = useRef([]);
  const drainTimer = useRef(null);
  const streamDone = useRef(false);
  const finalState = useRef(null); // final game state, applied only after the last beat is shown

  useEffect(() => {
    api.catalog().then((c) => {
      setCatalog(c);
      setOffensePlayId(c.offensePlaybook.pass[0].id);
      setDefenseCallId(c.defensePlaybook[0].id);
    }).catch((e) => setError(e.message));
  }, []);

  const playActive = Boolean(livePlay && livePlay.active && !livePlay.over);

  function resetPlayState() {
    if (drainTimer.current) { clearTimeout(drainTimer.current); drainTimer.current = null; }
    queue.current = [];
    streamDone.current = false;
    finalState.current = null;
  }

  // Last beat shown — settle the play: mark over, apply the final game state.
  function finishRun() {
    setRunning(false);
    setLivePlay((lp) => (lp ? { ...lp, over: true } : lp));
    if (finalState.current) { setState(finalState.current); finalState.current = null; }
  }

  async function newGame() {
    setError(null); setStarting(true);
    resetPlayState();
    setLivePlay(null); setReads([]); setCurrentBeat(0); setSelected(null);
    try {
      const res = await api.newGame("chiefs", "bills");
      setState(res.state);
      setPlayKey((k) => k + 1);
    } catch (e) { setError(e.message); } finally { setStarting(false); }
  }

  // Drain the buffered beats one at a time so the field animates in real time.
  function scheduleDrain() {
    if (drainTimer.current) return;
    const tick = () => {
      drainTimer.current = null;
      if (queue.current.length === 0) {
        if (streamDone.current) finishRun();
        return;
      }
      const beat = queue.current.shift();
      setLivePlay((lp) => (lp ? { ...lp, beats: [...lp.beats, beat.beat] } : lp));
      setCurrentBeat((b) => b + 1);
      drainTimer.current = setTimeout(tick, BEAT_PACE_MS);
    };
    drainTimer.current = setTimeout(tick, BEAT_PACE_MS);
  }

  async function snap() {
    if (!state) return;
    setError(null); setSnapping(true);
    resetPlayState();
    setReads([]); setLivePlay(null); setCurrentBeat(0); setSelected(null);
    try {
      await api.snap(state.gameId, { playId: offensePlayId }, { callId: defenseCallId },
        { offense: coachOff, defense: coachDef }, (ev) => {
          if (ev.type === "decision") setReads((r) => [...r, ev]);
          else if (ev.type === "snap_ready") { setLivePlay(ev.livePlay); setState(ev.state); setCurrentBeat(0); setPlayKey((k) => k + 1); }
          else if (ev.type === "error") setError(ev.error);
        });
    } catch (e) { setError(e.message); setSnapping(false); return; }
    setSnapping(false);
    runPlay();
  }

  // Stream the play to completion; beats are buffered and revealed in real time.
  async function runPlay() {
    if (!state) return;
    setRunning(true);
    streamDone.current = false;
    try {
      await api.run(state.gameId, (ev) => {
        if (ev.type === "beat") { queue.current.push(ev); scheduleDrain(); }
        else if (ev.type === "done") { finalState.current = ev.state; }
        else if (ev.type === "error") setError(ev.error);
      });
    } catch (e) { setError(e.message); }
    streamDone.current = true;
    // If every beat has already been revealed, settle now; otherwise the drain will.
    if (queue.current.length === 0 && !drainTimer.current) finishRun();
  }

  // After the play is over you can scrub through it.
  function next() {
    if (!livePlay || running) return;
    if (currentBeat < livePlay.beats.length - 1) setCurrentBeat((b) => b + 1);
  }
  function prev() { if (!running) setCurrentBeat((b) => Math.max(0, b - 1)); }

  async function timeout(side) {
    if (!state) return;
    setError(null);
    try { const res = await api.timeout(state.gameId, side); setState(res.state); }
    catch (e) { setError(e.message); }
  }

  // Re-load a finished play from the drive log for read-only scrubbing.
  function selectPlay(entry) {
    if (!entry.frames || playActive || running) return;
    resetPlayState();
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
            You are the head coach. Set your standing orders, call the play, and snap it — then watch
            the down play out in real time. Every one of the 22 players is a Claude agent reasoning over
            real physical measurables; matchups are won and lost on each player's limits. Click any player
            to see their face, body, and what's on their mind. First touchdown wins.
          </p>
          {error && <div className="error-bar">{error}</div>}
          <button className="btn primary" onClick={newGame} disabled={starting || !catalog}>
            {starting ? "Pulling rosters & measurables…" : "New Game — Chiefs vs Bills"}
          </button>
        </div>
      </div>
    );
  }

  const offTeam = state.teams[state.possession];
  const overScrubable = livePlay && livePlay.over && !running;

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
            {running && <><span className="dot">·</span><span className="resolving">the play is unfolding…</span></>}
          </div>
          {error && <div className="error-bar">{error}</div>}

          <FieldView key={playKey} livePlay={livePlay} currentBeat={currentBeat} state={state}
            onSelectPlayer={setSelected} selectedRole={selected?.role} />

          {livePlay && (
            <div className="field-controls">
              <button className="btn ghost step" disabled={!overScrubable || currentBeat === 0} onClick={prev}>◀</button>
              <div className="story-caption">
                {running ? (livePlay.beats[currentBeat]?.narration || "The ball is snapped…")
                  : livePlay.beats[currentBeat]?.narration}
              </div>
              <button className="btn step primary" disabled={!overScrubable || currentBeat >= livePlay.beats.length - 1} onClick={next}>▶</button>
            </div>
          )}

          <AgentStatus team={offTeam} />
        </div>

        <div className="side-pane">
          <div className="scroll-pane">
            <div className="section-title">The Play</div>
            <PlayBeats livePlay={livePlay} currentBeat={currentBeat} onSelect={overScrubable ? setCurrentBeat : undefined} running={running} />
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
        onSnap={snap} onTimeout={timeout} snapping={snapping} playActive={playActive || running}
      />

      {selected && (
        <PlayerCard
          player={livePlay?.beats?.[currentBeat]?.players?.[selected.role]}
          state={state} onClose={() => setSelected(null)}
        />
      )}

      <WinScreen state={state} onNewGame={newGame} />
    </div>
  );
}
