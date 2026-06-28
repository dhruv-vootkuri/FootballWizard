// The play, told as a clickable timeline of "important moments". Each beat is a
// play card; clicking it (or Prev/Next) scrubs the field, the ball, and every
// player's thoughts to that moment.
export default function PlayBeats({ film, currentBeat, setCurrentBeat }) {
  if (!film) {
    return <div className="log-empty">Snap a play to watch it unfold, beat by beat.</div>;
  }
  const beats = film.beats;
  const at = beats[currentBeat] || beats[0];

  return (
    <div className="play-beats">
      <div className="beat-headline">{film.headline}</div>
      <div className="beat-narration">{at.narration}</div>

      <div className="beat-controls">
        <button className="btn ghost step" disabled={currentBeat === 0}
          onClick={() => setCurrentBeat(currentBeat - 1)}>◀ Prev</button>
        <span className="beat-count">{currentBeat + 1} / {beats.length}</span>
        <button className="btn step" disabled={currentBeat >= beats.length - 1}
          onClick={() => setCurrentBeat(currentBeat + 1)}>Next ▶</button>
      </div>

      <div className="beat-cards">
        {beats.map((b, i) => (
          <button key={i} className={`beat-card ${i === currentBeat ? "active" : ""} ${i < currentBeat ? "seen" : ""}`}
            onClick={() => setCurrentBeat(i)}>
            <span className="bc-idx">{i + 1}</span>
            <span className="bc-label">{b.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
