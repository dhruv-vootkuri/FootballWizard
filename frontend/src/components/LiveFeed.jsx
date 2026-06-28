// Real-time resolution feed: both coaches' huddles, each player's pre-snap
// decision as it streams in, and the narrated broadcast call when it lands.
export default function LiveFeed({ huddles, liveDecisions, broadcast, phase, resolving, expectedDecisions }) {
  const off = huddles.offense;
  const def = huddles.defense;
  const decided = liveDecisions.length;

  return (
    <div className="live-feed">
      {phase && resolving && <div className="phase-bar">▸ {phase}</div>}

      <div className="section-title">Huddle</div>
      <div className="huddle-cards">
        <HuddleCard side="offense" data={off} resolving={resolving} />
        <HuddleCard side="defense" data={def} resolving={resolving} />
      </div>

      <div className="section-title">
        On the Field {resolving || decided ? <span className="count">{decided}/{expectedDecisions} reads in</span> : null}
      </div>
      <div className="decision-list">
        {decided === 0 && !resolving && (
          <div className="log-empty">Player reads stream here as the play unfolds.</div>
        )}
        {liveDecisions.map((d, i) => (
          <div key={i} className={`decision-row ${d.side}`}>
            <div className="who">
              <span className="role">{d.role}</span> {d.name}
              <span className="conf">{d.confidence}</span>
            </div>
            <div className="what">{d.decision}</div>
          </div>
        ))}
      </div>

      {(broadcast || (resolving && decided > 0)) && (
        <>
          <div className="section-title">Broadcast</div>
          {broadcast ? (
            <div className="broadcast">
              <div className="headline">{broadcast.headline}</div>
              <div className="story">{broadcast.story}</div>
            </div>
          ) : (
            <div className="log-empty">The call is being written…</div>
          )}
        </>
      )}
    </div>
  );
}

function HuddleCard({ side, data, resolving }) {
  const label = side === "offense" ? "Offense" : "Defense";
  return (
    <div className={`huddle-card ${side}`}>
      <div className="hc-title">{label} HC</div>
      {data ? (
        <>
          <div className="hc-address">“{data.address}”</div>
          <div className="hc-focus">KEY · {data.focus}</div>
        </>
      ) : (
        <div className="hc-pending">{resolving ? "deliberating…" : "—"}</div>
      )}
    </div>
  );
}
