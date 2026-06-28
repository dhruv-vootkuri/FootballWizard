// Drive log — every play (and timeout) as a card. Clicking a play with a stored
// timeline re-loads it into the field so you can scrub it again.
export default function PlayLog({ history, onSelect, activeFilm }) {
  const rows = [...(history || [])]
    .map((p, i) => ({ p, i }))
    .reverse();
  return (
    <div className="play-log">
      {rows.length === 0 && <div className="log-empty">No plays yet. Call a play and snap it.</div>}
      {rows.map(({ p, i }) => {
        const clickable = Boolean(p.film);
        const active = clickable && activeFilm && p.film === activeFilm;
        return (
          <div key={i}
            className={`log-row ${p.turnover ? "turnover" : ""} ${p.isTimeout ? "timeout-row" : ""} ${clickable ? "clickable" : ""} ${active ? "active" : ""}`}
            onClick={() => clickable && onSelect(p.film)}>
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
        );
      })}
    </div>
  );
}
