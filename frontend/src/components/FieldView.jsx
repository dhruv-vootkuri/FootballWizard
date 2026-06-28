// Top-down SVG field. Renders yard lines, hash marks, labeled end zones, and
// player tokens (offense amber, defense white). After a play resolves, routes
// animate in as dotted lines colored by the matchup outcome (green = offense
// won, red = defense won), then freeze — that frozen frame is the post-play film.

const VB_W = 1000;
const VB_H = 520;
const EZ = 70; // end-zone pixel width
const X0 = EZ;
const X1 = VB_W - EZ;
const PLAY_W = X1 - X0;
const TOP = 48;
const BOT = 488;

const yardToX = (yards) => X0 + (Math.max(0, Math.min(100, yards)) / 100) * PLAY_W;
const pctToY = (p) => TOP + p * (BOT - TOP);

// Offense alignment, expressed as (yards delta from LOS, vertical %).
// Offense attacks toward x = 100 (right), so "behind the LOS" is negative delta.
const OFFENSE_LAYOUT = {
  OL: [0, 0.5],
  QB: [-7, 0.5],
  RB: [-7, 0.63],
  TE: [1.5, 0.6],
  WR1: [0, 0.16],
  WR2: [0, 0.84],
  WR3: [0, 0.31],
};
const DEFENSE_LAYOUT = {
  DL: [2.5, 0.5],
  LB1: [7, 0.4],
  LB2: [7, 0.6],
  CB1: [1.5, 0.16],
  CB2: [1.5, 0.84],
  S1: [15, 0.34],
  S2: [15, 0.66],
};

// Route shapes per offensive role (list of [yards-delta, vertical%] waypoints
// from the player's start). Chosen to read clearly on a pass vs a run.
const PASS_ROUTES = {
  WR1: [[6, 0.16], [9, 0.4]],
  WR2: [[16, 0.86]],
  WR3: [[8, 0.31], [11, 0.46]],
  TE: [[6, 0.55]],
  RB: [[2, 0.72]],
  QB: [[-4, 0.5]],
};
const RUN_ROUTES = {
  RB: [[2, 0.5], [9, 0.52]],
  QB: [[-2, 0.5]],
  TE: [[3, 0.62]],
  WR1: [[3, 0.16]],
  WR2: [[3, 0.84]],
};

function buildWinnerByName(film) {
  const map = {};
  if (!film) return map;
  for (const m of film.matchups || []) {
    for (const name of m.players || []) {
      // winnerSide: which side won this matchup
      map[name] = m.winnerSide;
    }
  }
  return map;
}

function routeColor(side) {
  if (side === "offense") return "var(--win-green)";
  if (side === "defense") return "var(--loss-red)";
  return "var(--amber)";
}

export default function FieldView({ state, film }) {
  if (!state) return null;
  const offKey = state.possession;
  const defKey = offKey === "home" ? "away" : "home";
  const off = state.teams[offKey];
  const def = state.teams[defKey];

  const losYards = state.fieldPosition;
  const firstDownYards = Math.min(100, state.fieldPosition + state.yardsToGo);
  const losX = yardToX(losYards);
  const fdX = yardToX(firstDownYards);

  const roleName = (team, role) => team.players.find((p) => p.role === role)?.name || role;
  const winnerByName = buildWinnerByName(film);

  // Yard lines every 10.
  const yardLines = [];
  for (let y = 0; y <= 100; y += 10) {
    const x = yardToX(y);
    yardLines.push(x);
  }

  // Hash mark rows.
  const hashRows = [pctToY(0.34), pctToY(0.66)];

  // Player token.
  const Token = ({ x, y, label, side, ring }) => (
    <g>
      <circle
        cx={x}
        cy={y}
        r={13}
        fill={side === "offense" ? "var(--amber)" : "transparent"}
        stroke={ring || (side === "offense" ? "var(--amber)" : "var(--field-line)")}
        strokeWidth={ring ? 3 : 2}
      />
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fontSize="10"
        fontFamily="var(--mono)"
        fill={side === "offense" ? "#1a1205" : "var(--field-line)"}
      >
        {label}
      </text>
    </g>
  );

  const routes = film
    ? (film.playType === "run" ? RUN_ROUTES : PASS_ROUTES)
    : null;

  return (
    <div className="field-wrap">
      <svg className="field-svg" viewBox={`0 0 ${VB_W} ${VB_H}`} role="img" aria-label="Field">
        {/* turf */}
        <rect x="0" y={TOP - 8} width={VB_W} height={BOT - TOP + 16} fill="var(--field-green)" />
        {/* end zones */}
        <rect x="0" y={TOP - 8} width={EZ} height={BOT - TOP + 16} fill="#13281d" />
        <rect x={X1} y={TOP - 8} width={EZ} height={BOT - TOP + 16} fill="#13281d" />
        <text x={EZ / 2} y={(TOP + BOT) / 2} fill="var(--field-line)" fontSize="20"
          fontFamily="var(--mono)" textAnchor="middle"
          transform={`rotate(-90 ${EZ / 2} ${(TOP + BOT) / 2})`} opacity="0.7">
          {def.abbr}
        </text>
        <text x={X1 + EZ / 2} y={(TOP + BOT) / 2} fill="var(--field-line)" fontSize="20"
          fontFamily="var(--mono)" textAnchor="middle"
          transform={`rotate(90 ${X1 + EZ / 2} ${(TOP + BOT) / 2})`} opacity="0.7">
          {off.abbr}
        </text>

        {/* yard lines */}
        {yardLines.map((x, i) => (
          <line key={i} x1={x} y1={TOP} x2={x} y2={BOT}
            stroke="var(--field-line)" strokeWidth={i % 5 === 0 ? 1.4 : 0.7} opacity="0.4" />
        ))}
        {/* hash marks */}
        {hashRows.map((hy, r) =>
          yardLines.map((x, i) => (
            <line key={`${r}-${i}`} x1={x} y1={hy - 5} x2={x} y2={hy + 5}
              stroke="var(--field-line)" strokeWidth="0.7" opacity="0.4" />
          ))
        )}

        {/* line of scrimmage + first down */}
        <line x1={losX} y1={TOP - 8} x2={losX} y2={BOT + 8} stroke="var(--amber)" strokeWidth="2" />
        <line x1={fdX} y1={TOP - 8} x2={fdX} y2={BOT + 8} stroke="#d6e000" strokeWidth="1.6"
          strokeDasharray="6 5" opacity="0.85" />

        {/* routes (only after a play resolves) */}
        {routes &&
          Object.entries(routes).map(([role, waypoints], idx) => {
            const start = OFFENSE_LAYOUT[role];
            if (!start) return null;
            const sx = yardToX(losYards + start[0]);
            const sy = pctToY(start[1]);
            const pts = [[sx, sy], ...waypoints.map(([dy, yp]) => [yardToX(losYards + dy), pctToY(yp)])];
            const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
            const name = roleName(off, role);
            const color = routeColor(winnerByName[name]);
            return (
              <path
                key={role}
                className="route"
                style={{ animationDelay: `${idx * 0.08}s` }}
                d={d}
                fill="none"
                stroke={color}
                strokeWidth="2.4"
                strokeDasharray="1.5 6"
                strokeLinecap="round"
                opacity="0"
              />
            );
          })}

        {/* defense tokens */}
        {Object.entries(DEFENSE_LAYOUT).map(([role, [dx, yp]]) => (
          <Token
            key={role}
            x={yardToX(losYards + dx)}
            y={pctToY(yp)}
            label={role}
            side="defense"
            ring={film && winnerByName[roleName(def, role)] === "defense" ? "var(--loss-red)" : null}
          />
        ))}

        {/* offense tokens */}
        {Object.entries(OFFENSE_LAYOUT).map(([role, [dx, yp]]) => (
          <Token
            key={role}
            x={yardToX(losYards + dx)}
            y={pctToY(yp)}
            label={role}
            side="offense"
            ring={film && winnerByName[roleName(off, role)] === "offense" ? "var(--win-green)" : null}
          />
        ))}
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
