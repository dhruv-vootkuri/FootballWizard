// Top-down SVG field. Renders yard lines, hash marks, labeled end zones, and
// player tokens (offense amber, defense white). While a play resolves, tokens
// pulse as each agent "reports in" with a decision. After the Judge rules, the
// routes animate in (colored by matchup outcome) and the ball travels to the
// result spot, then freezes — the post-play film.
import { useEffect, useState } from "react";

const VB_W = 1000;
const VB_H = 520;
const EZ = 70;
const X0 = EZ;
const X1 = VB_W - EZ;
const PLAY_W = X1 - X0;
const TOP = 48;
const BOT = 488;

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

function buildWinnerByName(film) {
  const map = {};
  if (!film) return map;
  for (const m of film.matchups || []) {
    for (const name of m.players || []) map[name] = m.winnerSide;
  }
  return map;
}
function routeColor(side) {
  if (side === "offense") return "var(--win-green)";
  if (side === "defense") return "var(--loss-red)";
  return "var(--amber)";
}

export default function FieldView({ state, film, liveDecisions = [] }) {
  // Ball travel after the play resolves.
  const [ballX, setBallX] = useState(null);
  useEffect(() => {
    if (film) {
      setBallX(yardToX(film.preFieldPosition));
      const t = setTimeout(() => setBallX(yardToX(film.resultFieldPosition)), 450);
      return () => clearTimeout(t);
    }
    setBallX(null);
  }, [film]);

  if (!state) return null;
  const offKey = state.possession;
  const defKey = offKey === "home" ? "away" : "home";
  const off = state.teams[offKey];
  const def = state.teams[defKey];

  const losYards = film ? film.preFieldPosition : state.fieldPosition;
  const firstDownYards = Math.min(100, (film ? film.preFieldPosition : state.fieldPosition) +
    (film ? film.preYardsToGo : state.yardsToGo));
  const losX = yardToX(losYards);
  const fdX = yardToX(firstDownYards);

  const roleName = (team, role) => team.players.find((p) => p.role === role)?.name || role;
  const winnerByName = buildWinnerByName(film);
  const decidedNames = new Set(film ? [] : liveDecisions.map((d) => d.name));

  const yardLines = [];
  for (let y = 0; y <= 100; y += 10) yardLines.push(yardToX(y));
  const hashRows = [pctToY(0.34), pctToY(0.66)];

  const Token = ({ x, y, label, side, ring, pulse }) => (
    <g className={pulse ? "tok-pulse" : ""}>
      {pulse && <circle cx={x} cy={y} r={20} fill="none" stroke="var(--amber)" strokeWidth="2" opacity="0.6" />}
      <circle
        cx={x} cy={y} r={14}
        fill={side === "offense" ? "var(--amber)" : "#1f2d3f"}
        stroke={ring || "#0a0e15"}
        strokeWidth={ring ? 4 : 3}
      />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="11"
        fill={side === "offense" ? "#1a1205" : "var(--field-line)"}>{label}</text>
    </g>
  );

  const routes = film ? (film.playType === "run" ? RUN_ROUTES : PASS_ROUTES) : null;
  const FY = TOP - 8;
  const FH = BOT - TOP + 16;

  // Mowing stripes (10-yard bands) + yard numbers.
  const bands = Array.from({ length: 10 }, (_, i) => i);
  const numberFor = (y) => (y <= 50 ? y : 100 - y);

  return (
    <div className="field-wrap">
      <svg className="field-svg" viewBox={`0 0 ${VB_W} ${VB_H}`} role="img" aria-label="Field">
        {/* striped turf */}
        {bands.map((i) => (
          <rect key={i} x={yardToX(i * 10)} y={FY} width={yardToX((i + 1) * 10) - yardToX(i * 10)}
            height={FH} fill={i % 2 ? "var(--field-stripe)" : "var(--field-green)"} />
        ))}
        {/* end zones */}
        <rect x="0" y={FY} width={EZ} height={FH} fill="#2f6b2a" />
        <rect x={X1} y={FY} width={EZ} height={FH} fill="#2f6b2a" />
        <text x={EZ / 2} y={(TOP + BOT) / 2} fill="var(--field-line)" fontSize="22"
          textAnchor="middle" transform={`rotate(-90 ${EZ / 2} ${(TOP + BOT) / 2})`} opacity="0.85">{def.abbr}</text>
        <text x={X1 + EZ / 2} y={(TOP + BOT) / 2} fill="var(--field-line)" fontSize="22"
          textAnchor="middle" transform={`rotate(90 ${X1 + EZ / 2} ${(TOP + BOT) / 2})`} opacity="0.85">{off.abbr}</text>

        {/* yard lines */}
        {yardLines.map((x, i) => (
          <line key={i} x1={x} y1={TOP} x2={x} y2={BOT} stroke="var(--field-line)"
            strokeWidth={i === 0 || i === 10 ? 3 : 2} opacity={i === 0 || i === 10 ? 1 : 0.7} />
        ))}
        {/* yard numbers */}
        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((y) => (
          <g key={y}>
            <text x={yardToX(y)} y={pctToY(0.95)} fill="var(--field-line)" fontSize="13"
              textAnchor="middle" opacity="0.75">{numberFor(y)}</text>
            <text x={yardToX(y)} y={pctToY(0.07)} fill="var(--field-line)" fontSize="13"
              textAnchor="middle" opacity="0.75">{numberFor(y)}</text>
          </g>
        ))}
        {/* hash marks */}
        {hashRows.map((hy, r) =>
          yardLines.map((x, i) => (
            <line key={`${r}-${i}`} x1={x} y1={hy - 5} x2={x} y2={hy + 5}
              stroke="var(--field-line)" strokeWidth="1.2" opacity="0.55" />
          ))
        )}

        <line x1={losX} y1={TOP - 8} x2={losX} y2={BOT + 8} stroke="var(--amber)" strokeWidth="2" />
        <line x1={fdX} y1={TOP - 8} x2={fdX} y2={BOT + 8} stroke="#d6e000" strokeWidth="1.6"
          strokeDasharray="6 5" opacity="0.85" />

        {routes && Object.entries(routes).map(([role, waypoints], idx) => {
          const start = OFFENSE_LAYOUT[role];
          if (!start) return null;
          const sx = yardToX(losYards + start[0]);
          const sy = pctToY(start[1]);
          const pts = [[sx, sy], ...waypoints.map(([dy, yp]) => [yardToX(losYards + dy), pctToY(yp)])];
          const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
          const color = routeColor(winnerByName[roleName(off, role)]);
          return (
            <path key={role} className="route" style={{ animationDelay: `${idx * 0.08}s` }}
              d={d} fill="none" stroke={color} strokeWidth="2.4" strokeDasharray="1.5 6"
              strokeLinecap="round" opacity="0" />
          );
        })}

        {Object.entries(DEFENSE_LAYOUT).map(([role, [dx, yp]]) => (
          <Token key={role} x={yardToX(losYards + dx)} y={pctToY(yp)} label={role} side="defense"
            pulse={decidedNames.has(roleName(def, role))}
            ring={film && winnerByName[roleName(def, role)] === "defense" ? "var(--loss-red)" : null} />
        ))}
        {Object.entries(OFFENSE_LAYOUT).map(([role, [dx, yp]]) => (
          <Token key={role} x={yardToX(losYards + dx)} y={pctToY(yp)} label={role} side="offense"
            pulse={decidedNames.has(roleName(off, role))}
            ring={film && winnerByName[roleName(off, role)] === "offense" ? "var(--win-green)" : null} />
        ))}

        {/* the ball, travels to the result spot after the ruling */}
        {ballX != null && (
          <ellipse className="ball" cx={ballX} cy={pctToY(0.5)} rx="7" ry="4.5"
            fill="#7a3b14" stroke="#e8ecf4" strokeWidth="1" />
        )}
      </svg>

      <div className="legend">
        <span><span className="swatch" style={{ background: "var(--amber)" }} />Offense ({off.abbr})</span>
        <span><span className="swatch" style={{ background: "transparent", border: "1px solid var(--field-line)" }} />Defense ({def.abbr})</span>
        {film && <span><span className="swatch" style={{ background: "var(--win-green)" }} />Offense won</span>}
        {film && <span><span className="swatch" style={{ background: "var(--loss-red)" }} />Defense won</span>}
      </div>
    </div>
  );
}
