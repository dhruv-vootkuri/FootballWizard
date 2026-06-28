// Top-down SVG field with pixel-art players (jersey numbers), driven by the
// current story beat. As the user clicks through beats, players slide along
// their routes, the ball travels, and hovering a player shows what that player
// is thinking AT this beat.
import { useState } from "react";

const VB_W = 1000, VB_H = 520;
const EZ = 70, X0 = EZ, X1 = VB_W - EZ, PLAY_W = X1 - X0;
const TOP = 48, BOT = 488;

const yardToX = (yards) => X0 + (Math.max(0, Math.min(100, yards)) / 100) * PLAY_W;
const pctToY = (p) => TOP + p * (BOT - TOP);

const OFFENSE_LAYOUT = {
  OL: [0, 0.5], QB: [-7, 0.5], RB: [-7, 0.63], TE: [1.5, 0.6],
  WR1: [0, 0.16], WR2: [0, 0.84], WR3: [0, 0.31],
};
const DEFENSE_LAYOUT = {
  DL: [2.5, 0.5], LB1: [7, 0.4], LB2: [7, 0.6], CB1: [1.5, 0.16],
  CB2: [1.5, 0.84], S1: [15, 0.34], S2: [15, 0.66],
};
const PASS_ROUTES = {
  WR1: [[6, 0.16], [9, 0.4]], WR2: [[16, 0.86]], WR3: [[8, 0.31], [11, 0.46]],
  TE: [[6, 0.55]], RB: [[2, 0.72]], QB: [[-4, 0.5]],
};
const RUN_ROUTES = {
  RB: [[2, 0.5], [9, 0.52]], QB: [[-2, 0.5]], TE: [[3, 0.62]],
  WR1: [[3, 0.16]], WR2: [[3, 0.84]],
};

const lerp = (a, b, t) => a + (b - a) * t;
function lerpPath(points, p) {
  if (points.length === 1) return points[0];
  const segs = points.length - 1;
  const t = Math.max(0, Math.min(segs, p * segs));
  const i = Math.min(segs - 1, Math.floor(t));
  const f = t - i;
  return [lerp(points[i][0], points[i + 1][0], f), lerp(points[i][1], points[i + 1][1], f)];
}

function buildWinnerByName(film) {
  const map = {};
  if (!film) return map;
  for (const m of film.matchups || []) for (const n of m.players || []) map[n] = m.winnerSide;
  return map;
}
const winColor = (s) => (s === "offense" ? "var(--win-green)" : s === "defense" ? "var(--loss-red)" : null);

export default function FieldView({ state, film, currentBeat = 0, thoughts = {} }) {
  const [hover, setHover] = useState(null);
  if (!state) return null;

  const offKey = state.possession;
  const defKey = offKey === "home" ? "away" : "home";
  const off = state.teams[offKey];
  const def = state.teams[defKey];

  const lastBeat = film ? Math.max(1, film.beats.length - 1) : 1;
  const p = film ? currentBeat / lastBeat : 0;
  const losYards = film ? film.preFieldPosition : state.fieldPosition;
  const fdYards = Math.min(100, losYards + (film ? film.preYardsToGo : state.yardsToGo));
  const routes = film ? (film.playType === "run" ? RUN_ROUTES : PASS_ROUTES) : null;
  const winnerByName = buildWinnerByName(film);

  const offAbbr = film ? film.offenseAbbr : off.abbr;
  const defAbbr = film ? film.defenseAbbr : def.abbr;

  const getPlayer = (role, side) => {
    if (film) return film.players.find((pl) => pl.role === role && pl.side === side);
    const team = side === "offense" ? off : def;
    return team.players.find((pl) => pl.role === role);
  };

  const offPos = (role) => {
    const start = OFFENSE_LAYOUT[role];
    const pts = [start, ...((routes && routes[role]) || [])];
    const [yd, yp] = lerpPath(pts, p);
    return { x: yardToX(losYards + yd), y: pctToY(yp) };
  };
  const defPos = (role) => {
    const [sdx, syp] = DEFENSE_LAYOUT[role];
    if (!film) return { x: yardToX(losYards + sdx), y: pctToY(syp) };
    const targetDx = Math.max(-4, Math.min(32, film.resultFieldPosition - losYards));
    const dx = lerp(sdx, targetDx, p * 0.6);
    const yp = lerp(syp, 0.5, p * 0.35);
    return { x: yardToX(losYards + dx), y: pctToY(yp) };
  };

  const ballYards = film ? film.beats[currentBeat]?.ballYards ?? losYards : state.fieldPosition;
  const ballPos = { x: yardToX(ballYards), y: pctToY(0.5) };

  const yardLines = [];
  for (let y = 0; y <= 100; y += 10) yardLines.push(yardToX(y));
  const hashRows = [pctToY(0.34), pctToY(0.66)];
  const numberFor = (y) => (y <= 50 ? y : 100 - y);

  const PixelPlayer = ({ role, side, pos }) => {
    const pl = getPlayer(role, side);
    const num = pl?.number ?? "";
    const thought = thoughts[role];
    const active = !film && Boolean(thought);
    const ring = film ? winColor(winnerByName[pl?.name]) : null;
    const jersey = side === "offense" ? "#ffcf33" : "#aeb9c4";
    const helmet = side === "offense" ? "#c9a01e" : "#7d8893";
    const numColor = side === "offense" ? "#2a1d00" : "#11161f";
    return (
      <g className="pixel-player" transform={`translate(${pos.x} ${pos.y})`}
        onMouseEnter={() => setHover({ role, name: pl?.name, number: num, side, thought, x: pos.x, y: pos.y })}
        onMouseLeave={() => setHover((h) => (h && h.role === role && h.side === side ? null : h))}>
        {active && <rect x="-12" y="-17" width="24" height="32" fill="none" stroke="var(--amber)" strokeWidth="1.5" className="tok-pulse-rect" />}
        {ring && <rect x="-11" y="-16" width="22" height="30" fill="none" stroke={ring} strokeWidth="2.5" />}
        <rect x="-7" y="-14" width="14" height="8" rx="1" fill={helmet} stroke="#0a0e15" strokeWidth="1.5" />
        <rect x="-9" y="-6" width="18" height="16" rx="1" fill={jersey} stroke="#0a0e15" strokeWidth="1.5" />
        <text x="0" y="6" textAnchor="middle" fontSize="12" fill={numColor}>{num}</text>
        <rect x="-12" y="-17" width="24" height="33" fill="transparent" style={{ cursor: "pointer" }} />
      </g>
    );
  };

  return (
    <div className="field-wrap">
      <svg className="field-svg" viewBox={`0 0 ${VB_W} ${VB_H}`} role="img" aria-label="Field">
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={yardToX(i * 10)} y={TOP - 8} width={yardToX((i + 1) * 10) - yardToX(i * 10)}
            height={BOT - TOP + 16} fill={i % 2 ? "var(--field-stripe)" : "var(--field-green)"} />
        ))}
        <rect x="0" y={TOP - 8} width={EZ} height={BOT - TOP + 16} fill="#2f6b2a" />
        <rect x={X1} y={TOP - 8} width={EZ} height={BOT - TOP + 16} fill="#2f6b2a" />
        <text x={EZ / 2} y={(TOP + BOT) / 2} fill="var(--field-line)" fontSize="22" textAnchor="middle"
          transform={`rotate(-90 ${EZ / 2} ${(TOP + BOT) / 2})`} opacity="0.85">{defAbbr}</text>
        <text x={X1 + EZ / 2} y={(TOP + BOT) / 2} fill="var(--field-line)" fontSize="22" textAnchor="middle"
          transform={`rotate(90 ${X1 + EZ / 2} ${(TOP + BOT) / 2})`} opacity="0.85">{offAbbr}</text>

        {yardLines.map((x, i) => (
          <line key={i} x1={x} y1={TOP} x2={x} y2={BOT} stroke="var(--field-line)"
            strokeWidth={i === 0 || i === 10 ? 3 : 2} opacity={i === 0 || i === 10 ? 1 : 0.7} />
        ))}
        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((y) => (
          <g key={y}>
            <text x={yardToX(y)} y={pctToY(0.95)} fill="var(--field-line)" fontSize="13" textAnchor="middle" opacity="0.7">{numberFor(y)}</text>
            <text x={yardToX(y)} y={pctToY(0.07)} fill="var(--field-line)" fontSize="13" textAnchor="middle" opacity="0.7">{numberFor(y)}</text>
          </g>
        ))}
        {hashRows.map((hy, r) =>
          yardLines.map((x, i) => (
            <line key={`${r}-${i}`} x1={x} y1={hy - 5} x2={x} y2={hy + 5} stroke="var(--field-line)" strokeWidth="1.2" opacity="0.5" />
          ))
        )}

        <line x1={yardToX(losYards)} y1={TOP - 8} x2={yardToX(losYards)} y2={BOT + 8} stroke="var(--amber)" strokeWidth="2" />
        <line x1={yardToX(fdYards)} y1={TOP - 8} x2={yardToX(fdYards)} y2={BOT + 8} stroke="#d6e000" strokeWidth="1.6" strokeDasharray="6 5" opacity="0.85" />

        {/* faint route guides */}
        {routes && Object.entries(routes).map(([role, waypoints]) => {
          const start = OFFENSE_LAYOUT[role];
          if (!start) return null;
          const pts = [start, ...waypoints];
          const d = pts.map((pt, i) => `${i === 0 ? "M" : "L"} ${yardToX(losYards + pt[0])} ${pctToY(pt[1])}`).join(" ");
          const c = winColor(winnerByName[getPlayer(role, "offense")?.name]) || "var(--amber)";
          return <path key={role} d={d} fill="none" stroke={c} strokeWidth="2" strokeDasharray="1.5 6" strokeLinecap="round" opacity="0.45" />;
        })}

        {Object.keys(DEFENSE_LAYOUT).map((role) => (
          <PixelPlayer key={`d-${role}`} role={role} side="defense" pos={defPos(role)} />
        ))}
        {Object.keys(OFFENSE_LAYOUT).map((role) => (
          <PixelPlayer key={`o-${role}`} role={role} side="offense" pos={offPos(role)} />
        ))}

        <g className="ball-g" transform={`translate(${ballPos.x} ${ballPos.y})`}>
          <ellipse rx="7" ry="4.5" fill="#7a3b14" stroke="#e8ecf4" strokeWidth="1" />
        </g>
      </svg>

      {hover && hover.thought && (
        <div className="player-tip" style={{ left: `${(hover.x / VB_W) * 100}%`, top: `${(hover.y / VB_H) * 100}%` }}>
          <div className="pt-name">#{hover.number} {hover.name}</div>
          <div className="pt-thought">“{hover.thought}”</div>
        </div>
      )}

      <div className="legend">
        <span><span className="swatch" style={{ background: "#ffcf33" }} />Offense ({offAbbr})</span>
        <span><span className="swatch" style={{ background: "#aeb9c4" }} />Defense ({defAbbr})</span>
        <span style={{ color: "var(--muted)" }}>hover a player to read their mind</span>
        {film && <span><span className="swatch" style={{ background: "var(--win-green)" }} />won matchup</span>}
      </div>
    </div>
  );
}
