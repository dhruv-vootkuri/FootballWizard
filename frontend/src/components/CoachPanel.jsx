// Both coaches' controls on one screen. Each side calls its play and can burn a
// timeout (which triggers a strategic coach huddle and freezes the clock).
export default function CoachPanel({
  catalog, state, offensePlayId, defenseCallId,
  setOffensePlayId, setDefenseCallId, onSnap, onTimeout, resolving,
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
  const selectedDef = catalog.defensePlaybook.find((d) => d.id === defenseCallId) || {};

  const optGroup = (label, plays) => (
    <optgroup label={label} key={label}>
      {plays.map((p) => (
        <option key={p.id} value={p.id}>{p.name}</option>
      ))}
    </optgroup>
  );

  const gameOver = Boolean(state.winner);

  return (
    <div className="coach-panel">
      <div className="coach-col offense">
        <div className="title">
          Offense — {offTeam.name}
          <button className="to-btn" disabled={resolving || gameOver || state.timeouts[offKey] <= 0}
            onClick={() => onTimeout("offense")} title="Call timeout">
            ⏱ {state.timeouts[offKey]}
          </button>
        </div>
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
        <div className="title">
          Defense — {defTeam.name}
          <button className="to-btn" disabled={resolving || gameOver || state.timeouts[defKey] <= 0}
            onClick={() => onTimeout("defense")} title="Call timeout">
            ⏱ {state.timeouts[defKey]}
          </button>
        </div>
        <div className="field-group">
          <label>Defensive Call</label>
          <select value={defenseCallId} onChange={(e) => setDefenseCallId(e.target.value)} disabled={resolving}>
            {catalog.defensePlaybook.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div className="field-group">
          <label>Front shown to offense</label>
          <div className="static">{selectedDef.formation} (coverage hidden pre-snap)</div>
        </div>
      </div>

      <div className="actions">
        <button className="btn primary" onClick={onSnap} disabled={resolving || gameOver}>
          {resolving ? "Resolving…" : "Snap ▶"}
        </button>
      </div>
    </div>
  );
}
