// Thin client for the backend API. Plays and timeouts stream NDJSON so the UI
// can react to each agent event (huddle → decisions → ruling → story) live.
const BASE = "/api";

async function req(path, options) {
  const res = await fetch(BASE + path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// POST a body, then read newline-delimited JSON events, calling onEvent per line.
async function stream(path, body, onEvent) {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (line) onEvent(JSON.parse(line));
    }
  }
  if (buf.trim()) onEvent(JSON.parse(buf.trim()));
}

export const api = {
  catalog: () => req("/catalog"),
  newGame: (home, away) =>
    req("/game", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ home, away }),
    }),
  playStream: (gameId, offense, defense, onEvent) =>
    stream("/play", { gameId, offense, defense }, onEvent),
  timeoutStream: (gameId, side, onEvent) =>
    stream("/timeout", { gameId, side }, onEvent),
};
