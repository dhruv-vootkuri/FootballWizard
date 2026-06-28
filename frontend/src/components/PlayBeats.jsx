// The play as a clickable timeline. You start at "The ball snaps." and click
// "Resolve Next" to determine the next important event; already-resolved beats
// are scrubbable. Player thoughts on the field update with each beat.
export default function PlayBeats({ livePlay, currentBeat, onSelect, onNext, onPrev, stepping }) {
  if (!livePlay) {
    return <div className="log-empty">Snap a play, then resolve it one event at a time.</div>;
  }
  const beats = livePlay.beats;
  const over = livePlay.over;
  const at = beats[currentBeat] || beats[0];
  const atLatest = currentBeat >= beats.length - 1;

  const nextLabel = stepping ? "Resolving…" : atLatest ? (over ? "Play over" : "Resolve Next ▶") : "Next ▶";
  const nextDisabled = stepping || (atLatest && over);

  return (
    <div className="play-beats">
      <div className="beat-narration">{at.narration}</div>

      <div className="beat-controls">
        <button className="btn ghost step" disabled={currentBeat === 0 || stepping} onClick={onPrev}>◀ Prev</button>
        <span className="beat-count">{currentBeat + 1} / {beats.length}{!over ? "…" : ""}</span>
        <button className={`btn ${atLatest && !over ? "primary" : ""} step`} disabled={nextDisabled} onClick={onNext}>{nextLabel}</button>
      </div>

      <div className="beat-cards">
        {beats.map((b, i) => (
          <button key={i} className={`beat-card ${i === currentBeat ? "active" : ""} ${i < currentBeat ? "seen" : ""}`}
            onClick={() => onSelect(i)}>
            <span className="bc-idx">{i + 1}</span>
            <span className="bc-label">
              {b.label}
              {b.coachCall && <span className="bc-coach">📣 {b.coachCall}</span>}
            </span>
          </button>
        ))}
        {!over && <div className="beat-pending">…the play is still unfolding</div>}
      </div>
    </div>
  );
}
