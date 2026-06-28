// Pre-snap reads: each player's mind at the snap, as their agent reports in.
// (No AI coach — the human is the coach. These are the players' own reads.)
export default function LiveFeed({ reads, snapping, expected }) {
  const got = reads.length;
  return (
    <div className="live-feed">
      {snapping && <div className="phase-bar">▸ Players reading the defense… {got}/{expected}</div>}
      {got === 0 && !snapping && (
        <div className="log-empty">Snap a play to hear what every player is thinking.</div>
      )}
      <div className="decision-list">
        {reads.map((d, i) => (
          <div key={i} className={`decision-row ${d.side}`}>
            <div className="who">
              <span className="role">{d.role}</span> #{d.number} {d.name}
              <span className="conf">{d.confidence}</span>
            </div>
            <div className="what">{d.decision}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
