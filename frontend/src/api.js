// Thin client for the backend API.
const BASE = "/api";

async function req(path, options) {
  const res = await fetch(BASE + path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  catalog: () => req("/catalog"),
  newGame: (home, away) =>
    req("/game", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ home, away }),
    }),
  play: (gameId, offense, defense) =>
    req("/play", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gameId, offense, defense }),
    }),
};
