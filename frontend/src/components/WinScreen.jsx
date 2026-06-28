export default function WinScreen({ state, onNewGame }) {
  if (!state?.winner) return null;
  const last = state.playHistory[state.playHistory.length - 1];
  return (
    <div className="overlay">
      <div className="card">
        <h1>Touchdown — Game Over</h1>
        <div className="winner">{state.winner} win</div>
        <p>
          {state.teams.away.name} {state.score.away} — {state.score.home} {state.teams.home.name}
        </p>
        {last && <p style={{ marginTop: 14 }}>{last.summary}</p>}
        <button className="btn primary" style={{ marginTop: 22 }} onClick={onNewGame}>
          New Game
        </button>
      </div>
    </div>
  );
}
