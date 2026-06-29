// The play as a timeline. The down runs to completion on its own in real time;
// each resolved event appears here as it happens. Once the play is over you can
// click any beat to scrub the field back to that moment.
export default function PlayBeats({ livePlay, currentBeat, onSelect, running }) {
  if (!livePlay) {
    return <div className="log-empty">Snap a play and watch it unfold.</div>;
  }
  const beats = livePlay.beats;
  const over = livePlay.over;
  const at = beats[currentBeat] || beats[0];
  const scrubable = over && !running && typeof onSelect === "function";

  return (
    <div className="play-beats">
      <div className="beat-narration">{at.narration}</div>

      <div className="beat-controls">
        <span className="beat-count">
          {currentBeat + 1} / {beats.length}
          {running ? " · live…" : over ? "" : "…"}
        </span>
      </div>

      <div className="beat-cards">
        {beats.map((b, i) => (
          <button key={i} className={`beat-card ${i === currentBeat ? "active" : ""} ${i < currentBeat ? "seen" : ""}`}
            disabled={!scrubable} onClick={() => scrubable && onSelect(i)}>
            <span className="bc-idx">{i + 1}</span>
            <span className="bc-label">
              {b.label}
              {b.coachCall && <span className="bc-coach">📣 {b.coachCall}</span>}
            </span>
          </button>
        ))}
        {running && <div className="beat-pending">…the play is still unfolding</div>}
      </div>
    </div>
  );
}
