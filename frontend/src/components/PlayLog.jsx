// Drive log — the narrated story of each play, most recent first.
export default function PlayLog({ history }) {
  const rows = [...(history || [])].reverse();
  return (
    <div className="play-log">
      {rows.length === 0 && <div className="log-empty">No plays yet. Call a play and snap it.</div>}
      {rows.map((p, i) => (
        <div key={i} className={`log-row ${p.turnover ? "turnover" : ""} ${p.isTimeout ? "timeout-row" : ""}`}>
          <div className="head">
            {p.isTimeout ? "⏱" : `${p.down} & ${p.yardsToGo}`} · {p.headline || `${p.offense} ${p.play}`}
          </div>
          <div className="sub">
            {p.isTimeout ? p.offense : `${p.offense} ${p.play} vs ${p.defense}`}
            {!p.isTimeout && (
              <span className="result">{p.outcome.replace("_", " ")} {p.yardsGained >= 0 ? "+" : ""}{p.yardsGained}</span>
            )}
          </div>
          <div className="body">{p.story}</div>
        </div>
      ))}
    </div>
  );
}
