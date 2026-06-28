// The post-play film as text breakdown: each matchup the Judge ruled on, with
// the winning side tagged. The field SVG carries the visual replay; this is the
// matchup detail panel beneath it.
export default function PostPlayFilm({ film }) {
  if (!film) {
    return <div className="log-empty">Post-play film appears here after the snap.</div>;
  }
  return (
    <div>
      <div className="matchup" style={{ borderBottom: "1px solid var(--line)" }}>
        <div className="vs">
          {film.playName} · {film.outcome.replace("_", " ")} · {film.yardsGained >= 0 ? "+" : ""}
          {film.yardsGained} yds
        </div>
        <div className="ruling">
          {film.offenseFormation} vs {film.defenseFormation} ({film.defenseCoverage})
        </div>
      </div>
      {film.matchups.map((m, i) => (
        <div key={i} className="matchup">
          <div className="vs">
            {m.players[0]} vs {m.players[1]}
            <span className={`tag ${m.winnerSide}`}>
              {m.winnerSide === "offense" ? "OFF" : m.winnerSide === "defense" ? "DEF" : "EVEN"}
            </span>
          </div>
          <div className="ruling">{m.ruling}</div>
        </div>
      ))}
    </div>
  );
}
