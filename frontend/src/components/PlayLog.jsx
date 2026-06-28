export default function PlayLog({ history }) {
  const rows = [...(history || [])].reverse();
  return (
    <div className="play-log">
      {rows.length === 0 && <div className="log-empty">No plays yet. Call a play and snap it.</div>}
      {rows.map((p, i) => (
        <div key={i} className={`log-row ${p.turnover ? "turnover" : ""}`}>
          <div className="head">
            {p.down} &amp; {p.yardsToGo} · {p.offense} {p.play}
            <span className="def"> vs {p.defense}</span>
          </div>
          <div className="body">{p.summary}</div>
        </div>
      ))}
    </div>
  );
}
