// Deterministic pre-snap alignment. Returns each role's position as
// { x: yardLine (0-100, offense's own-goal frame), y: lane (0=top .. 1=bottom) }.
// Offense attacks toward x=100, so "behind the line" is x < los.
// This is the authoritative snap alignment — players are placed by formula so
// they are always in the right spots; the resolver moves them from here.

export function initialFormation(losYards, playType, formationName = "") {
  const f = (formationName || "").toLowerCase();
  const underCenter = f.includes("i-form") || f.includes("pro set") || f.includes("singleback");
  const deepBack = f.includes("i-form") || f.includes("pro set");

  const qb = underCenter ? { x: losYards - 2, y: 0.5 } : { x: losYards - 6.5, y: 0.5 };
  const rb = deepBack
    ? { x: losYards - 9, y: 0.5 }
    : underCenter
      ? { x: losYards - 6, y: 0.46 }
      : { x: losYards - 6.5, y: 0.42 };

  const pos = {
    // Offensive line, shoulder to shoulder on the LOS (vary lane, same x).
    LT: { x: losYards, y: 0.38 },
    LG: { x: losYards, y: 0.44 },
    C: { x: losYards, y: 0.5 },
    RG: { x: losYards, y: 0.56 },
    RT: { x: losYards, y: 0.62 },
    TE: { x: losYards + 0.4, y: 0.68 }, // tight, just off RT
    WR1: { x: losYards, y: 0.1 }, // split left
    WR3: { x: losYards, y: 0.24 }, // slot left
    WR2: { x: losYards, y: 0.9 }, // split right
    QB: qb,
    RB: rb,

    // Defense, mirrored across the LOS (x > los).
    LE: { x: losYards + 1.5, y: 0.34 },
    DT1: { x: losYards + 1.5, y: 0.45 },
    DT2: { x: losYards + 1.5, y: 0.55 },
    RE: { x: losYards + 1.5, y: 0.66 },
    WLB: { x: losYards + 5.5, y: 0.34 },
    MLB: { x: losYards + 5.5, y: 0.5 },
    SLB: { x: losYards + 5.5, y: 0.66 },
    CB1: { x: losYards + 1, y: 0.1 }, // over WR1
    CB2: { x: losYards + 1, y: 0.9 }, // over WR2
    SS: { x: losYards + 5, y: 0.25 }, // rolled down over the slot WR (nickel look)
    FS: { x: losYards + 15, y: 0.5 }, // deep middle, center field
  };

  return pos;
}
