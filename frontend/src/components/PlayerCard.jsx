// Click-a-player detail card: pixel portrait, real physical measurables, the
// gameplay ratings the agents reason over, and what the player is thinking at
// the current moment of the play.
import PixelFace from "./PixelFace.jsx";

function formatHeight(inches) {
  if (!inches) return "—";
  return `${Math.floor(inches / 12)}'${inches % 12}"`;
}

const STAT_LABELS = {
  pocket_awareness: "Pocket Awareness", decision_speed: "Decision Speed", release_speed: "Release",
  improvisation: "Improvisation", deep_accuracy: "Deep Accuracy", short_accuracy: "Short Accuracy",
  vision: "Vision", break_tackle: "Break Tackle", elusiveness: "Elusiveness", pass_blocking: "Pass Block",
  route_running: "Route Running", separation_speed: "Separation", press_resistance: "Press Resistance",
  catch_rating: "Hands", contested_catch: "Contested Catch",
  pass_block: "Pass Block", run_block: "Run Block", awareness: "Awareness",
  pass_rush: "Pass Rush", run_stop: "Run Stop", gap_discipline: "Gap Discipline",
  pursuit_speed: "Pursuit", zone_coverage: "Zone Cover", blitz_rating: "Blitz", run_fill: "Run Fill",
  man_coverage: "Man Cover", zone_awareness: "Zone IQ", press_technique: "Press", contest_catch: "Contest",
  zone_range: "Range", deep_coverage: "Deep Cover", run_support: "Run Support",
};

function barColor(v) {
  if (v >= 90) return "var(--win-green)";
  if (v >= 80) return "var(--amber)";
  if (v >= 70) return "#d6a93a";
  return "var(--muted)";
}

export default function PlayerCard({ player, state, onClose }) {
  if (!player) {
    return (
      <div className="player-card-overlay" onClick={onClose}>
        <div className="player-card" onClick={(e) => e.stopPropagation()}>
          <button className="pc-close" onClick={onClose}>✕</button>
          <div className="pc-empty">No data for this player yet — snap a play first.</div>
        </div>
      </div>
    );
  }

  const team = state?.teams?.[player.side === "offense" ? state.possession : (state.possession === "home" ? "away" : "home")];
  const teamAbbr = team?.abbr || "";
  const ph = player.physical || {};
  const stats = player.stats || {};

  return (
    <div className="player-card-overlay" onClick={onClose}>
      <div className={`player-card ${player.side}`} onClick={(e) => e.stopPropagation()}>
        <button className="pc-close" onClick={onClose}>✕</button>

        <div className="pc-head">
          <PixelFace name={player.name} side={player.side} team={teamAbbr} size={128} />
          <div className="pc-id">
            <div className="pc-num">#{player.number}</div>
            <div className="pc-name">{player.name}</div>
            <div className="pc-pos">{player.position} · {player.role} · {teamAbbr}</div>
            <div className="pc-fatigue">
              <span className="pc-fat-label">FATIGUE</span>
              <span className="pc-fat-bar"><span style={{ width: `${player.fatigue ?? 100}%` }} /></span>
            </div>
          </div>
        </div>

        <div className="pc-section-title">Physical</div>
        <div className="pc-physical">
          <div className="pc-phys"><span className="pv">{formatHeight(ph.height_in)}</span><span className="pl">Height</span></div>
          <div className="pc-phys"><span className="pv">{ph.weight_lb ?? "—"}</span><span className="pl">Weight (lb)</span></div>
          <div className="pc-phys"><span className="pv">{ph.age ?? "—"}</span><span className="pl">Age</span></div>
          <div className="pc-phys"><span className="pv">{ph.forty ?? "—"}</span><span className="pl">40-yd (s)</span></div>
          <div className="pc-phys"><span className="pv">{ph.vertical_in ?? "—"}"</span><span className="pl">Vertical</span></div>
        </div>

        <div className="pc-section-title">Skill Ratings</div>
        <div className="pc-stats">
          {Object.entries(stats).map(([k, v]) => (
            <div className="pc-stat" key={k}>
              <span className="ps-label">{STAT_LABELS[k] || k}</span>
              <span className="ps-bar"><span style={{ width: `${v}%`, background: barColor(v) }} /></span>
              <span className="ps-val">{v}</span>
            </div>
          ))}
        </div>

        <div className="pc-section-title">On His Mind</div>
        <div className="pc-thought">“{player.thought || "Locked in."}”</div>
      </div>
    </div>
  );
}
