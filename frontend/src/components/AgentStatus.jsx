// Per-player fatigue indicators for the side currently on offense.
const SKILL = ["QB", "RB", "WR1", "WR2", "WR3", "TE"];

export default function AgentStatus({ team }) {
  if (!team) return null;
  const players = SKILL.map((r) => team.players.find((p) => p.role === r)).filter(Boolean);
  return (
    <div className="agent-status">
      {players.map((p) => (
        <div className="agent-pill" key={p.role}>
          <span className="nm">{p.name.split(" ").slice(-1)[0]}</span>
          <span className="fatigue-bar">
            <span className={p.fatigue < 60 ? "low" : ""} style={{ width: `${p.fatigue}%` }} />
          </span>
          {p.fatigue}%
        </div>
      ))}
    </div>
  );
}
