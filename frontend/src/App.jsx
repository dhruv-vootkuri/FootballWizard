import { useEffect, useState } from "react";
import { api } from "./api.js";
import Scoreboard from "./components/Scoreboard.jsx";
import FieldView from "./components/FieldView.jsx";
import PlayLog from "./components/PlayLog.jsx";
import LiveFeed from "./components/LiveFeed.jsx";
import CoachPanel from "./components/CoachPanel.jsx";
import AgentStatus from "./components/AgentStatus.jsx";
import WinScreen from "./components/WinScreen.jsx";

const EXPECTED_DECISIONS = 14; // 7 offense + 7 defense fielded each play

const PHASE_LABELS = {
  huddle: "Coaches deliberating with the team…",
  snap: "Players reading the defense…",
  judging: "The Judge is ruling every matchup…",
  narrating: "Writing the call…",
  timeout: "Timeout — coach gathers the team…",
};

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

  // Live resolution feed.
  const [huddles, setHuddles] = useState({ offense: null, defense: null });
  const [liveDecisions, setLiveDecisions] = useState([]);
  const [broadcast, setBroadcast] = useState(null);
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

  function resetFeed() {
    setHuddles({ offense: null, defense: null });
    setLiveDecisions([]);
    setBroadcast(null);
  }

  async function newGame() {
    setError(null);
    setStarting(true);
    resetFeed();
    setFilm(null);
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
    setPhase(PHASE_LABELS.huddle);
    try {
      await api.playStream(state.gameId, { playId: offensePlayId }, { callId: defenseCallId }, (ev) => {
        switch (ev.type) {
          case "phase":
            setPhase(PHASE_LABELS[ev.phase] || ev.phase);
            break;
          case "huddle":
            setHuddles((h) => ({ ...h, [ev.side]: { address: ev.address, focus: ev.focus } }));
            break;
          case "decision":
            setLiveDecisions((d) => [...d, ev]);
            break;
          case "story":
            setBroadcast({ headline: ev.headline, story: ev.story });
            break;
          case "done":
            setState(ev.state);
            if (ev.film) setFilm(ev.film);
            setPlayKey((k) => k + 1);
            break;
          case "error":
            setError(ev.error);
            break;
          default:
            break;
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
    setFilm(null);
    setPhase(PHASE_LABELS.timeout);
    try {
      await api.timeoutStream(state.gameId, side, (ev) => {
        switch (ev.type) {
          case "timeout_huddle":
            setHuddles((h) => ({ ...h, [ev.side]: { address: ev.address, focus: ev.focus } }));
            setBroadcast({ headline: `Timeout — ${ev.team}`, story: ev.address });
            break;
          case "done":
            setState(ev.state);
            break;
          case "error":
            setError(ev.error);
            break;
          default:
            break;
        }
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setResolving(false);
      setPhase(null);
    }
  }

  if (!state) {
    return (
      <div className="app">
        <Scoreboard state={null} />
        <div className="start-screen">
          <h2>▸ Gridiron Council</h2>
          <p>
            A 1v1 football strategy game where every player on the field is a Claude agent. Each coach
            huddles and deliberates with the team, every player makes their own pre-snap read off the
            coach's plan and their own physical traits, and a Judge agent rules each matchup. Watch the
            story spin out in real time. First touchdown wins.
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
          </div>
          {error && <div className="error-bar">{error}</div>}
          <FieldView key={playKey} state={state} film={film} liveDecisions={liveDecisions} />
          <AgentStatus team={offTeam} />
        </div>

        <div className="side-pane">
          <div className="scroll-pane">
            <LiveFeed
              huddles={huddles}
              liveDecisions={liveDecisions}
              broadcast={broadcast}
              phase={phase}
              resolving={resolving}
              expectedDecisions={EXPECTED_DECISIONS}
            />
            <div className="section-title">Drive Log</div>
            <PlayLog history={state.playHistory} />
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
        onTimeout={timeout}
        resolving={resolving}
      />

      <WinScreen state={state} onNewGame={newGame} />
    </div>
  );
}
