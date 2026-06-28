import { useEffect, useState } from "react";
import { api } from "./api.js";
import Scoreboard from "./components/Scoreboard.jsx";
import FieldView from "./components/FieldView.jsx";
import PlayLog from "./components/PlayLog.jsx";
import PostPlayFilm from "./components/PostPlayFilm.jsx";
import CoachPanel from "./components/CoachPanel.jsx";
import AgentStatus from "./components/AgentStatus.jsx";
import WinScreen from "./components/WinScreen.jsx";

export default function App() {
  const [catalog, setCatalog] = useState(null);
  const [state, setState] = useState(null);
  const [film, setFilm] = useState(null);
  const [playKey, setPlayKey] = useState(0);
  const [offensePlayId, setOffensePlayId] = useState("");
  const [defenseCallId, setDefenseCallId] = useState("");
  const [resolving, setResolving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);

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

  async function newGame() {
    setError(null);
    setStarting(true);
    try {
      const res = await api.newGame("chiefs", "bills");
      setState(res.state);
      setFilm(null);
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
    try {
      const res = await api.play(
        state.gameId,
        { playId: offensePlayId },
        { callId: defenseCallId }
      );
      setState(res.state);
      setFilm(res.film);
      setPlayKey((k) => k + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setResolving(false);
    }
  }

  if (!state) {
    return (
      <div className="app">
        <Scoreboard state={null} />
        <div className="start-screen">
          <h2>▸ Gridiron Council</h2>
          <p>
            A 1v1 football strategy game where every player on the field is a Claude agent
            making its own pre-snap read, and a Judge agent rules every matchup. Call a play,
            snap it, and watch the agents resolve the down. First touchdown wins.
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
            {resolving && <><span className="dot">·</span><span className="resolving">agents reading the defense…</span></>}
          </div>
          {error && <div className="error-bar">{error}</div>}
          <FieldView key={playKey} state={state} film={film} />
          <AgentStatus team={offTeam} />
        </div>

        <div className="side-pane">
          <div className="section-title">Play Log</div>
          <PlayLog history={state.playHistory} />
          <div className="section-title">Post-Play Film</div>
          <div className="film">
            <PostPlayFilm film={film} />
          </div>
        </div>
      </div>

      <CoachPanel
        catalog={catalog}
        state={state}
        offensePlayId={offensePlayId}
        defenseCallId={defenseCallId}
        setOffensePlayId={setOffensePlayId}
        setDefenseCallId={setDefenseCallId}
        onSnap={snap}
        resolving={resolving}
      />

      <WinScreen state={state} onNewGame={newGame} />
    </div>
  );
}
