// Top-down SVG field rendering a single beat FRAME. Each frame carries all 22
// players' positions, jersey numbers, and current thoughts. As the user steps
// through the play, frames change and players slide to their new spots. Hover a
// player to read their mind at that moment. The ball follows its carrier.
import { useState } from "react";

const VB_W = 1000, VB_H = 520;
const EZ = 70, X0 = EZ, X1 = VB_W - EZ, PLAY_W = X1 - X0;
const TOP = 48, BOT = 488;

const yardToX = (yards) => X0 + (Math.max(0, Math.min(100, yards)) / 100) * PLAY_W;
const pctToY = (p) => TOP + Math.max(0, Math.min(1, p)) * (BOT - TOP);

export default function FieldView({ livePlay, currentBeat = 0, state }) {
  const [hover, setHover] = useState(null);

  const hasPlay = Boolean(livePlay && livePlay.beats && livePlay.beats[currentBeat]);
  const frame = hasPlay ? livePlay.beats[currentBeat] : null;

  const losYards = hasPlay ? livePlay.losYards : state?.fieldPosition ?? 25;
  const fdYards = Math.min(100, hasPlay ? livePlay.firstDownYards : (state ? state.fieldPosition + state.yardsToGo : 35));
  const offAbbr = hasPlay ? livePlay.offenseAbbr : (state ? state.teams[state.possession].abbr : "");
  const defAbbr = hasPlay ? livePlay.defenseAbbr : (state ? state.teams[state.possession === "home" ? "away" : "home"].abbr : "");
  const carrier = frame?.ballCarrier;

  const yardLines = [];
  for (let y = 0; y <= 100; y += 10) yardLines.push(yardToX(y));
  const hashRows = [pctToY(0.34), pctToY(0.66)];
  const numberFor = (y) => (y <= 50 ? y : 100 - y);

  const ballX = hasPlay ? yardToX(frame.ballYards) : yardToX(losYards);
  const ballY = (() => {
    if (!hasPlay) return pctToY(0.5);
    const c = carrier && carrier !== "none" && frame.players[carrier];
    return c ? pctToY(c.y) : pctToY(0.5);
  })();

  const PixelPlayer = ({ p }) => {
    const x = yardToX(p.x), y = pctToY(p.y);
    const isCarrier = hasPlay && carrier === p.role;
    const jersey = p.side === "offense" ? "#ffcf33" : "#aeb9c4";
    const helmet = p.side === "offense" ? "#c9a01e" : "#7d8893";
    const numColor = p.side === "offense" ? "#2a1d00" : "#11161f";
    return (
      <g className="pixel-player" transform={`translate(${x} ${y})`}
        onMouseEnter={() => setHover({ ...p, px: x, py: y })}
        onMouseLeave={() => setHover((h) => (h && h.role === p.role ? null : h))}>
        {isCarrier && <rect x="-11" y="-15" width="22" height="29" fill="none" stroke="var(--win-green)" strokeWidth="2.5" />}
        <rect x="-6" y="-12" width="12" height="7" rx="1" fill={helmet} stroke="#0a0e15" strokeWidth="1.5" />
        <rect x="-8" y="-5" width="16" height="14" rx="1" fill={jersey} stroke="#0a0e15" strokeWidth="1.5" />
        <text x="0" y="6" textAnchor="middle" fontSize="11" fill={numColor}>{p.number}</text>
        <rect x="-11" y="-15" width="22" height="30" fill="transparent" style={{ cursor: "pointer" }} />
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
        {hashRows.map((hy, r) => yardLines.map((x, i) => (
          <line key={`${r}-${i}`} x1={x} y1={hy - 5} x2={x} y2={hy + 5} stroke="var(--field-line)" strokeWidth="1.2" opacity="0.5" />
        )))}

        <line x1={yardToX(losYards)} y1={TOP - 8} x2={yardToX(losYards)} y2={BOT + 8} stroke="var(--amber)" strokeWidth="2" />
        <line x1={yardToX(fdYards)} y1={TOP - 8} x2={yardToX(fdYards)} y2={BOT + 8} stroke="#d6e000" strokeWidth="1.6" strokeDasharray="6 5" opacity="0.85" />

        {hasPlay && Object.values(frame.players).map((p) => <PixelPlayer key={p.role} p={p} />)}

        {hasPlay && (
          <g className="ball-g" transform={`translate(${ballX} ${ballY})`}>
            <ellipse rx="7" ry="4.5" fill="#7a3b14" stroke="#e8ecf4" strokeWidth="1" />
          </g>
        )}

        {!hasPlay && (
          <text x={VB_W / 2} y={(TOP + BOT) / 2} fill="var(--muted)" fontSize="16" textAnchor="middle">
            Call a play and snap it
          </text>
        )}
      </svg>

      {hover && hover.thought && (
        <div className="player-tip" style={{ left: `${(hover.px / VB_W) * 100}%`, top: `${(hover.py / VB_H) * 100}%` }}>
          <div className="pt-name">#{hover.number} {hover.name}</div>
          <div className="pt-thought">“{hover.thought}”</div>
        </div>
      )}

      <div className="legend">
        <span><span className="swatch" style={{ background: "#ffcf33" }} />Offense ({offAbbr})</span>
        <span><span className="swatch" style={{ background: "#aeb9c4" }} />Defense ({defAbbr})</span>
        <span style={{ color: "var(--muted)" }}>hover a player to read their mind</span>
        {hasPlay && <span><span className="swatch" style={{ border: "2px solid var(--win-green)", background: "transparent" }} />has the ball</span>}
      </div>
    </div>
  );
}
