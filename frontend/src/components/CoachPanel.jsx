// Both coaches' controls on one screen: the offense calls formation/personnel/
// play, the defense calls a front+coverage, then SNAP fires the play.
export default function CoachPanel({
  catalog, state, offensePlayId, defenseCallId,
  setOffensePlayId, setDefenseCallId, onSnap, resolving,
}) {
  if (!catalog || !state) return null;
  const offKey = state.possession;
  const defKey = offKey === "home" ? "away" : "home";
  const offTeam = state.teams[offKey];
  const defTeam = state.teams[defKey];

  const allPlays = [
    ...catalog.offensePlaybook.pass,
    ...catalog.offensePlaybook.run,
    ...catalog.offensePlaybook.special,
  ];
  const selectedPlay = allPlays.find((p) => p.id === offensePlayId) || allPlays[0];

  const optGroup = (label, plays) => (
    <optgroup label={label} key={label}>
      {plays.map((p) => (
        <option key={p.id} value={p.id}>{p.name}</option>
      ))}
    </optgroup>
  );

  return (
    <div className="coach-panel">
      <div className="coach-col offense">
        <div className="title">Offense — {offTeam.name}</div>
        <div className="field-group">
          <label>Play</label>
          <select value={offensePlayId} onChange={(e) => setOffensePlayId(e.target.value)} disabled={resolving}>
            {optGroup("Pass", catalog.offensePlaybook.pass)}
            {optGroup("Run", catalog.offensePlaybook.run)}
            {optGroup("Special", catalog.offensePlaybook.special)}
          </select>
        </div>
        <div className="field-group">
          <label>Formation / Personnel</label>
          <div className="static">{selectedPlay.formation} · {selectedPlay.personnel} personnel · {selectedPlay.playType}</div>
        </div>
      </div>

      <div className="coach-col defense">
        <div className="title">Defense — {defTeam.name}</div>
        <div className="field-group">
          <label>Defensive Call</label>
          <select value={defenseCallId} onChange={(e) => setDefenseCallId(e.target.value)} disabled={resolving}>
            {catalog.defensePlaybook.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div className="field-group">
          <label>Coverage shown to offense</label>
          <div className="static">
            {(catalog.defensePlaybook.find((d) => d.id === defenseCallId) || {}).formation} (coverage hidden pre-snap)
          </div>
        </div>
      </div>

      <div className="actions">
        <button className="btn ghost" disabled>Timeout</button>
        <button className="btn primary" onClick={onSnap} disabled={resolving || Boolean(state.winner)}>
          {resolving ? "Resolving…" : "Snap ▶"}
        </button>
      </div>
    </div>
  );
}
