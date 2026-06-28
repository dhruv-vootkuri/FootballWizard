// Drive log — factual play-by-play only (no player minds). Click a play to
// re-load its timeline onto the field and scrub it again.
export default function PlayLog({ history, onSelect, activeFrames }) {
  const rows = [...(history || [])].map((p, i) => ({ p, i })).reverse();
  return (
    <div className="play-log">
      {rows.length === 0 && <div className="log-empty">No plays yet. Call a play and snap it.</div>}
      {rows.map(({ p, i }) => {
        const clickable = Boolean(p.frames);
        const active = clickable && activeFrames && p.frames === activeFrames;
        return (
          <div key={i}
            className={`log-row ${p.turnover ? "turnover" : ""} ${clickable ? "clickable" : ""} ${active ? "active" : ""}`}
            onClick={() => clickable && onSelect(p)}>
            <div className="head">{p.down} & {p.yardsToGo} · {p.offense} {p.play} vs {p.defense}</div>
            <div className="sub">
              <span className="result">{p.outcome.replace("_", " ")} {p.yardsGained >= 0 ? "+" : ""}{p.yardsGained}</span>
              {clickable && <span className="replay">▶ replay</span>}
            </div>
            <div className="body">{p.story}</div>
          </div>
        );
      })}
    </div>
  );
}
