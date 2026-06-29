// Thin client. /snap streams the 22 pre-snap reads; /step resolves one event.
const BASE = "/api";

async function req(path, options) {
  const res = await fetch(BASE + path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
const postJSON = (path, body) =>
  req(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

async function stream(path, body, onEvent) {
  const res = await fetch(BASE + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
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
  newGame: (home, away) => postJSON("/game", { home, away }),
  snap: (gameId, offense, defense, coachMessages, onEvent) =>
    stream("/snap", { gameId, offense, defense, coachMessages }, onEvent),
  step: (gameId, command) => postJSON("/step", { gameId, command }),
  run: (gameId, onEvent) => stream("/run", { gameId }, onEvent),
  timeout: (gameId, side) => postJSON("/timeout", { gameId, side }),
};
