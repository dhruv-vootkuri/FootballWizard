// You are the head coach. Call the play (offense) and the defense, optionally
// say something to your team, then snap. Burn a timeout to stop the clock.
export default function CoachPanel({
  catalog, state, offensePlayId, defenseCallId, setOffensePlayId, setDefenseCallId,
  coachOff, coachDef, setCoachOff, setCoachDef,
  onSnap, onTimeout, snapping, playActive,
}) {
  if (!catalog || !state) return null;
  const offKey = state.possession;
  const defKey = offKey === "home" ? "away" : "home";
  const offTeam = state.teams[offKey];
  const defTeam = state.teams[defKey];

  const allPlays = [...catalog.offensePlaybook.pass, ...catalog.offensePlaybook.run, ...catalog.offensePlaybook.special];
  const selectedPlay = allPlays.find((p) => p.id === offensePlayId) || allPlays[0];
  const selectedDef = catalog.defensePlaybook.find((d) => d.id === defenseCallId) || {};
  const gameOver = Boolean(state.winner);
  const lock = snapping || playActive;

  const optGroup = (label, plays) => (
    <optgroup label={label} key={label}>
      {plays.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </optgroup>
  );

  return (
    <div className="coach-panel">
      <div className="coach-col offense">
        <div className="title">
          You — Offense ({offTeam.name})
          <button className="to-btn" disabled={lock || gameOver || state.timeouts[offKey] <= 0} onClick={() => onTimeout("offense")}>⏱ {state.timeouts[offKey]}</button>
        </div>
        <div className="field-group">
          <label>Play</label>
          <select value={offensePlayId} onChange={(e) => setOffensePlayId(e.target.value)} disabled={lock}>
            {optGroup("Pass", catalog.offensePlaybook.pass)}
            {optGroup("Run", catalog.offensePlaybook.run)}
            {optGroup("Special", catalog.offensePlaybook.special)}
          </select>
        </div>
        <div className="field-group">
          <label>{selectedPlay.formation} · {selectedPlay.personnel} · {selectedPlay.playType}</label>
          <input className="coach-msg" value={coachOff} onChange={(e) => setCoachOff(e.target.value)}
            placeholder="Coach's command — overrides the play (optional)" disabled={lock} />
        </div>
      </div>

      <div className="coach-col defense">
        <div className="title">
          You — Defense ({defTeam.name})
          <button className="to-btn" disabled={lock || gameOver || state.timeouts[defKey] <= 0} onClick={() => onTimeout("defense")}>⏱ {state.timeouts[defKey]}</button>
        </div>
        <div className="field-group">
          <label>Defensive Call</label>
          <select value={defenseCallId} onChange={(e) => setDefenseCallId(e.target.value)} disabled={lock}>
            {catalog.defensePlaybook.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label>{selectedDef.formation} (coverage hidden from offense)</label>
          <input className="coach-msg" value={coachDef} onChange={(e) => setCoachDef(e.target.value)}
            placeholder="Coach's command — overrides the play (optional)" disabled={lock} />
        </div>
      </div>

      <div className="actions">
        <button className="btn primary" onClick={onSnap} disabled={lock || gameOver}>
          {snapping ? "Snapping…" : playActive ? "Play in progress" : "Snap ▶"}
        </button>
      </div>
    </div>
  );
}
