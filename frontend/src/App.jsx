import { useEffect, useMemo, useState } from "react";
import { api } from "./api.js";
import Scoreboard from "./components/Scoreboard.jsx";
import FieldView from "./components/FieldView.jsx";
import PlayLog from "./components/PlayLog.jsx";
import LiveFeed from "./components/LiveFeed.jsx";
import PlayBeats from "./components/PlayBeats.jsx";
import CoachPanel from "./components/CoachPanel.jsx";
import AgentStatus from "./components/AgentStatus.jsx";
import WinScreen from "./components/WinScreen.jsx";

const EXPECTED_DECISIONS = 14;

const PHASE_LABELS = {
  huddle: "Coaches deliberating with the team…",
  snap: "Players reading the defense…",
  judging: "The Judge is ruling every matchup…",
  narrating: "Spinning the play into a story…",
  timeout: "Timeout — coach gathers the team…",
};

export default function App() {
  const [catalog, setCatalog] = useState(null);
  const [state, setState] = useState(null);
  const [film, setFilm] = useState(null);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [playKey, setPlayKey] = useState(0);

  const [offensePlayId, setOffensePlayId] = useState("");
  const [defenseCallId, setDefenseCallId] = useState("");

  const [resolving, setResolving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);

  const [huddles, setHuddles] = useState({ offense: null, defense: null });
  const [liveDecisions, setLiveDecisions] = useState([]);
  const [phase, setPhase] = useState(null);

  useEffect(() => {
    api
      .catalog()
      .then((c) => {
        setCatalog(c);
        setOffensePlayId(c.offensePlaybook.pass[0].id);
        setDefenseCallId(c.defensePlaybook[0].id);
      })
      .catch((e) => setError(e.message));
  }, []);

  // Each player's CURRENT thought, accumulated through the beats up to currentBeat.
  const thoughts = useMemo(() => {
    const map = {};
    if (film) {
      for (const pl of film.players) map[pl.role] = pl.thought;
      for (let i = 0; i <= currentBeat && i < film.beats.length; i++) {
        for (const t of film.beats[i].thoughts || []) map[t.role] = t.thought;
      }
    } else {
      for (const d of liveDecisions) map[d.role] = d.decision;
    }
    return map;
  }, [film, currentBeat, liveDecisions]);

  function resetFeed() {
    setHuddles({ offense: null, defense: null });
    setLiveDecisions([]);
  }

  async function newGame() {
    setError(null);
    setStarting(true);
    resetFeed();
    setFilm(null);
    setCurrentBeat(0);
    try {
      const res = await api.newGame("chiefs", "bills");
      setState(res.state);
      setPlayKey((k) => k + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setStarting(false);
    }
  }

  async function snap() {
    if (!state) return;
    setError(null);
    setResolving(true);
    resetFeed();
    setFilm(null);
    setCurrentBeat(0);
    setPhase(PHASE_LABELS.huddle);
    try {
      await api.playStream(state.gameId, { playId: offensePlayId }, { callId: defenseCallId }, (ev) => {
        switch (ev.type) {
          case "phase": setPhase(PHASE_LABELS[ev.phase] || ev.phase); break;
          case "huddle": setHuddles((h) => ({ ...h, [ev.side]: { address: ev.address, focus: ev.focus } })); break;
          case "decision": setLiveDecisions((d) => [...d, ev]); break;
          case "done":
            setState(ev.state);
            if (ev.film) { setFilm(ev.film); setCurrentBeat(0); }
            setPlayKey((k) => k + 1);
            break;
          case "error": setError(ev.error); break;
          default: break;
        }
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setResolving(false);
      setPhase(null);
    }
  }

  async function timeout(side) {
    if (!state) return;
    setError(null);
    setResolving(true);
    resetFeed();
    setPhase(PHASE_LABELS.timeout);
    try {
      await api.timeoutStream(state.gameId, side, (ev) => {
        switch (ev.type) {
          case "timeout_huddle":
            setHuddles((h) => ({ ...h, [ev.side]: { address: ev.address, focus: ev.focus } }));
            break;
          case "done": setState(ev.state); break;
          case "error": setError(ev.error); break;
          default: break;
        }
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setResolving(false);
      setPhase(null);
    }
  }

  function selectPlay(f) {
    if (!f) return;
    setFilm(f);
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
            A 1v1 football game where every player is a Claude agent. Coaches huddle, players make
            their own reads, a Judge rules each matchup — then the play replays as a story you click
            through, beat by beat. Hover any player to read their mind. First touchdown wins.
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
  const beatLine = film ? (film.beats[currentBeat]?.narration || "") : null;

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
            {resolving && phase && <><span className="dot">·</span><span className="resolving">{phase}</span></>}
          </div>
          {error && <div className="error-bar">{error}</div>}

          <FieldView key={playKey} state={state} film={film} currentBeat={currentBeat} thoughts={thoughts} />

          {film && (
            <div className="field-controls">
              <button className="btn ghost step" disabled={currentBeat === 0} onClick={() => setCurrentBeat((b) => b - 1)}>◀</button>
              <div className="story-caption">{beatLine}</div>
              <button className="btn step" disabled={currentBeat >= film.beats.length - 1} onClick={() => setCurrentBeat((b) => b + 1)}>▶</button>
            </div>
          )}

          <AgentStatus team={offTeam} />
        </div>

        <div className="side-pane">
          <div className="scroll-pane">
            <LiveFeed huddles={huddles} liveDecisions={liveDecisions} phase={phase}
              resolving={resolving} expectedDecisions={EXPECTED_DECISIONS} />
            <div className="section-title">The Play</div>
            <PlayBeats film={film} currentBeat={currentBeat} setCurrentBeat={setCurrentBeat} />
            <div className="section-title">Drive Log</div>
            <PlayLog history={state.playHistory} onSelect={selectPlay} activeFilm={film} />
          </div>
        </div>
      </div>

      <CoachPanel catalog={catalog} state={state} offensePlayId={offensePlayId} defenseCallId={defenseCallId}
        setOffensePlayId={setOffensePlayId} setDefenseCallId={setDefenseCallId}
        onSnap={snap} onTimeout={timeout} resolving={resolving} />

      <WinScreen state={state} onNewGame={newGame} />
    </div>
  );
}
