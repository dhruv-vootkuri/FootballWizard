// A deterministic pixel-art face. No network, no images — the same player always
// renders the same blocky portrait, derived from a hash of their name. Helmet is
// colored by team; skin tone, eyes, brow, mouth and stubble vary per player.
const TEAM_HELMET = {
  KC: { shell: "#E31837", stripe: "#FFB81C" },
  BUF: { shell: "#00338D", stripe: "#C60C30" },
};
const SKIN_TONES = ["#f1c9a5", "#e8b98c", "#d99a6c", "#c68642", "#a26a38", "#7a4a24"];

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export default function PixelFace({ name = "", side = "offense", team = "", size = 132 }) {
  const seed = hashStr(name || "player");
  const bit = (n) => (seed >> n) & 1;
  const pick = (arr, shift) => arr[(seed >> shift) % arr.length];

  const helmet = TEAM_HELMET[team] || (side === "offense"
    ? { shell: "#c9a01e", stripe: "#2a1d00" }
    : { shell: "#5b6675", stripe: "#11161f" });
  const skin = pick(SKIN_TONES, 5);
  const shade = "#0000001f";
  const eye = "#161b22";
  const brow = bit(3);
  const stubble = bit(7);
  const grin = bit(9);
  const mask = "#cdd5df";

  const W = 9, H = 11, px = size / W, py = size / H;
  const cells = [];
  const put = (x, y, fill) => fill && cells.push(<rect key={`${x}-${y}`} x={x * px} y={y * py} width={px + 0.5} height={py + 0.5} fill={fill} />);

  // Helmet shell (rows 0-2) + earflaps down the sides.
  for (let x = 2; x <= 6; x++) put(x, 0, helmet.shell);
  for (let x = 1; x <= 7; x++) { put(x, 1, helmet.shell); put(x, 2, helmet.shell); }
  put(4, 0, helmet.stripe); put(4, 1, helmet.stripe); // center stripe
  put(1, 3, helmet.shell); put(7, 3, helmet.shell);   // earflaps

  // Face (rows 3-8).
  for (let y = 3; y <= 8; y++) for (let x = 2; x <= 6; x++) put(x, y, skin);
  put(2, 3, shade); put(6, 3, shade); // brow-line shading at temples
  if (brow) { put(3, 3, eye); put(5, 3, eye); }
  // Eyes (row 4), symmetric.
  put(3, 4, eye); put(5, 4, eye);
  // Nose hint + mouth.
  put(4, 6, shade);
  if (grin) { put(3, 7, eye); put(4, 7, eye); put(5, 7, eye); } else { put(4, 7, eye); }
  if (stubble) { for (let x = 2; x <= 6; x++) put(x, 8, "#00000022"); }

  // Facemask (row 9) + jersey collar (row 10).
  for (let x = 2; x <= 6; x++) put(x, 9, mask);
  put(3, 9, "#aab3bf"); put(5, 9, "#aab3bf");
  const collar = side === "offense" ? "#ffcf33" : "#aeb9c4";
  for (let x = 1; x <= 7; x++) put(x, 10, collar);

  return (
    <svg className="pixel-face" width={size} height={size} viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges" role="img" aria-label={`${name} pixel portrait`}>
      <rect x="0" y="0" width={size} height={size} fill="#0a0e15" />
      {cells}
    </svg>
  );
}
