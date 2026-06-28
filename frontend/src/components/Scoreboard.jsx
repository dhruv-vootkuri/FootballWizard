export default function Scoreboard({ state }) {
  const home = state?.teams?.home;
  const away = state?.teams?.away;
  return (
    <header className="scoreboard">
      <div className="brand">▸ Gridiron Council</div>
      {state && (
        <div className="score">
          <div className={`team-score ${state.possession === "away" ? "poss" : ""}`}>
            <span className="name">{away.name}{state.possession === "away" ? " ●" : ""}</span>
            <span className="pts">{state.score.away}</span>
            <span className="to">⏱{state.timeouts?.away ?? 3}</span>
          </div>
          <span style={{ color: "var(--line)" }}>—</span>
          <div className={`team-score ${state.possession === "home" ? "poss" : ""}`}>
            <span className="to">⏱{state.timeouts?.home ?? 3}</span>
            <span className="pts">{state.score.home}</span>
            <span className="name">{state.possession === "home" ? "● " : ""}{home.name}</span>
          </div>
          <div className="clock">
            Q<b>{state.quarter}</b> &nbsp; <b>{state.clock}</b>
          </div>
        </div>
      )}
    </header>
  );
}
