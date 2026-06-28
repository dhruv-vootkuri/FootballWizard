// Fixed playbooks. Both teams use the same 12-play offensive book
// (5 pass / 5 run / 2 special) and the same defensive call sheet.
// Assignments are keyed by the roles fielded each play (see data/teams.js).

export const OFFENSE_PLAYBOOK = {
  pass: [
    {
      id: "slant_right",
      name: "Slant Right",
      formation: "Shotgun Spread",
      personnel: "11",
      playType: "pass",
      assignments: {
        QB: "read middle LB first, target WR1 on the slant, check down to RB if covered",
        WR1: "slant route inside, beat press off the line",
        WR2: "fade route outside, occupy CB2 deep",
        WR3: "flat route, safety valve underneath",
        TE: "chip the edge rusher, release into the flat",
        RB: "check-down option, pass block if pressure shows",
        OL: "slide protection right, pick up interior rush",
      },
    },
    {
      id: "four_verts",
      name: "Four Verticals",
      formation: "Shotgun Spread",
      personnel: "10",
      playType: "pass",
      assignments: {
        QB: "read the safeties, hit the seam against single-high, throw with timing",
        WR1: "vertical outside, win deep on the boundary",
        WR2: "seam vertical, split the safeties",
        WR3: "vertical, bend to the open hash",
        TE: "seam vertical, sit in the soft spot vs zone",
        RB: "block first, leak out late as a hot read",
        OL: "max protect, hold the pocket for the deep shot",
      },
    },
    {
      id: "mesh",
      name: "Mesh Concept",
      formation: "Shotgun Spread",
      personnel: "11",
      playType: "pass",
      assignments: {
        QB: "read the crossers, find the open man on the rub, throw on the move",
        WR1: "shallow crosser left-to-right, rub off the TE",
        WR2: "corner route, clear out the deep third",
        WR3: "shallow crosser right-to-left, mirror WR1",
        TE: "sit route at 10 yards in the soft spot",
        RB: "swing route to the flat, outlet vs blitz",
        OL: "full slide protection",
      },
    },
    {
      id: "dagger",
      name: "Dagger",
      formation: "Shotgun",
      personnel: "11",
      playType: "pass",
      assignments: {
        QB: "high-low the safety: dig under the post, take the deep in if the LB widens",
        WR1: "deep post, clear the safety out of the middle",
        WR2: "deep dig at 15 yards behind the linebackers",
        WR3: "comeback at 12, backside outlet",
        TE: "block the edge, release late to the flat",
        RB: "pass protect, check release",
        OL: "play-pass slide, sell pass protection",
      },
    },
    {
      id: "screen_left",
      name: "Bubble Screen Left",
      formation: "Shotgun Spread",
      personnel: "11",
      playType: "pass",
      assignments: {
        QB: "quick read the flat defender, fire the bubble now if numbers are there",
        WR1: "bubble screen left, catch and follow the blocks",
        WR2: "stalk block the CB2 immediately",
        WR3: "crack block the nearest linebacker",
        TE: "arc release and lead block on the edge",
        RB: "fake the dive, sell the run",
        OL: "release two linemen to the screen side",
      },
    },
  ],
  run: [
    {
      id: "inside_zone",
      name: "Inside Zone",
      formation: "I-Formation",
      personnel: "21",
      playType: "run",
      assignments: {
        QB: "hand off to the RB, read the backside end",
        RB: "follow the lead block, press the line then cut to the open gap",
        OL: "zone block left, create the inside lane",
        TE: "seal the edge defensive end",
        WR1: "crack block on the CB1",
        WR2: "stalk block CB2 on the perimeter",
        WR3: "block the alley safety",
      },
    },
    {
      id: "power_right",
      name: "Power Right",
      formation: "I-Formation",
      personnel: "21",
      playType: "run",
      assignments: {
        QB: "hand off downhill, carry out the bootleg fake",
        RB: "follow the pulling guard, hit the hole with pad level down",
        OL: "down block, pull the backside guard to lead",
        TE: "kick out the edge defender",
        WR1: "block the playside corner",
        WR2: "cut off the backside corner",
        WR3: "seal the safety in the box",
      },
    },
    {
      id: "outside_zone",
      name: "Outside Zone Right",
      formation: "Singleback",
      personnel: "11",
      playType: "run",
      assignments: {
        QB: "stretch handoff, ride the mesh and read the edge",
        RB: "stretch the edge, read the block and cut downhill off the tackle",
        OL: "reach block playside, run to the second level",
        TE: "reach the edge defender, hook him inside",
        WR1: "stalk the corner, wall him off",
        WR2: "block the deep safety",
        WR3: "crack the linebacker on the alley",
      },
    },
    {
      id: "draw",
      name: "Shotgun Draw",
      formation: "Shotgun",
      personnel: "11",
      playType: "run",
      assignments: {
        QB: "show pass, delay the handoff, sell the drop",
        RB: "pause, let the rush flow upfield, then burst through the lane",
        OL: "pass set to invite the rush, then drive the lane open",
        TE: "release like a route, then wall off the linebacker",
        WR1: "run off the corner vertically to clear space",
        WR2: "run off the corner vertically to clear space",
        WR3: "block the nickel/safety late",
      },
    },
    {
      id: "toss_sweep",
      name: "Toss Sweep Left",
      formation: "Singleback",
      personnel: "11",
      playType: "run",
      assignments: {
        QB: "pitch the toss, carry out the fake away",
        RB: "catch the toss, get to the edge, read the kick-out and turn upfield",
        OL: "pull playside, lead around the edge",
        TE: "kick out the force defender",
        WR1: "block the corner downfield",
        WR2: "crack the safety inside",
        WR3: "stalk the backside pursuit",
      },
    },
  ],
  special: [
    {
      id: "play_action_deep",
      name: "Play Action Deep",
      formation: "Pro Set",
      personnel: "21",
      playType: "pass",
      assignments: {
        QB: "fake the handoff, boot right, look deep to WR1 on the post",
        WR1: "post route deep, beat single coverage over the top",
        WR2: "deep comeback, second read off the boot",
        WR3: "drag across to the boot side as the outlet",
        TE: "sell the run block, leak into the flat late",
        RB: "sell the run fake, release into the flat late",
        OL: "sell run block, then transition to pass protection",
      },
    },
    {
      id: "qb_keeper",
      name: "Read Option Keep",
      formation: "Shotgun",
      personnel: "11",
      playType: "run",
      assignments: {
        QB: "read the edge defender, keep it and attack the perimeter if he crashes",
        RB: "fake the dive, sell the inside run path",
        OL: "zone block away from the read, leave the edge unblocked",
        TE: "arc release and block the alley defender for the QB",
        WR1: "block the playside corner downfield",
        WR2: "run off the safety",
        WR3: "crack the backside linebacker",
      },
    },
  ],
};

// Flat list + lookup of all 12 offensive plays.
export const ALL_OFFENSE_PLAYS = [
  ...OFFENSE_PLAYBOOK.pass,
  ...OFFENSE_PLAYBOOK.run,
  ...OFFENSE_PLAYBOOK.special,
];

export function getOffensePlay(id) {
  return ALL_OFFENSE_PLAYS.find((p) => p.id === id) || null;
}

// Defensive call sheet. Each call = formation + coverage + per-role assignments.
// The offense sees the formation but NOT the coverage (fog of war) — the Judge
// accounts for man-vs-zone uncertainty.
export const DEFENSE_PLAYBOOK = [
  {
    id: "43_cover2",
    name: "4-3 Cover 2",
    formation: "4-3 Base",
    coverage: "Cover 2",
    assignments: {
      DL: "four-man rush, win with the front, keep contain",
      LB1: "drop to the hook/curl zone, read the QB's eyes",
      LB2: "carry the vertical seam, wall the crossers",
      CB1: "jam at the line, sink into the deep-outside flat",
      CB2: "jam and funnel inside, play the flat",
      S1: "split the deep half left, no ball over the top",
      S2: "split the deep half right, no ball over the top",
    },
  },
  {
    id: "nickel_cover3",
    name: "Nickel Cover 3",
    formation: "Nickel",
    coverage: "Cover 3",
    assignments: {
      DL: "four-man rush, collapse the pocket",
      LB1: "drop to the middle hook, spot-drop on the dig",
      LB2: "carry the seam, rob the crosser",
      CB1: "bail to the deep third outside",
      CB2: "bail to the deep third outside",
      S1: "deep middle third, center field, break on the post",
      S2: "rotate down to the curl/flat, support the run",
    },
  },
  {
    id: "43_cover1_man",
    name: "4-3 Cover 1 Man",
    formation: "4-3 Base",
    coverage: "Cover 1 (Man)",
    assignments: {
      DL: "four-man rush, get home before the man coverage breaks",
      LB1: "man the RB out of the backfield",
      LB2: "man the TE, trail through traffic",
      CB1: "press man WR1, trail every route",
      CB2: "press man WR2, no separation",
      S1: "free safety deep middle, help over the top",
      S2: "robber underneath, read the QB and jump the crosser",
    },
  },
  {
    id: "nickel_zero_blitz",
    name: "Nickel Zero Blitz",
    formation: "Nickel",
    coverage: "Cover 0 (Blitz)",
    assignments: {
      DL: "full pressure, win one-on-one now",
      LB1: "A-gap blitz, attack the QB",
      LB2: "edge blitz off the slot, force the throw",
      CB1: "press man WR1, no help — sticky coverage",
      CB2: "press man WR2, no help — sticky coverage",
      S1: "man the TE, no deep help",
      S2: "man the RB or slot, spy the scramble",
    },
  },
  {
    id: "dime_prevent",
    name: "Dime Cover 4",
    formation: "Dime",
    coverage: "Cover 4 (Quarters)",
    assignments: {
      DL: "three-man rush, keep everything in front",
      LB1: "drop deep, take away the dig",
      LB2: "drop deep, wall the seam",
      CB1: "quarters, sink on anything vertical",
      CB2: "quarters, sink on anything vertical",
      S1: "deep quarter, no ball behind you",
      S2: "deep quarter, rally up only on the catch",
    },
  },
  {
    id: "46_run_blitz",
    name: "46 Run Blitz",
    formation: "46 Bear",
    coverage: "Cover 1 (Run-First)",
    assignments: {
      DL: "crash gaps, penetrate and blow up the run",
      LB1: "fill downhill, attack the lead block",
      LB2: "scrape over the top, contain the cutback",
      CB1: "press man, force the run inside",
      CB2: "press man, set the edge",
      S1: "deep middle help over the top",
      S2: "fly into the box, extra run defender",
    },
  },
];

export function getDefenseCall(id) {
  return DEFENSE_PLAYBOOK.find((d) => d.id === id) || null;
}

// Derive a specific assignment for any of the 22 roles from the called plays.
// Skill players use the playbook's per-role assignments; linemen and the back
// seven get sensible assignments derived from the play type and coverage.
export function deriveAssignment(role, side, play, defCall) {
  if (side === "offense") {
    if (play.assignments[role]) return play.assignments[role];
    // Offensive line.
    if (["LT", "LG", "C", "RG", "RT"].includes(role)) {
      return play.playType === "run"
        ? "fire off the ball and drive your man to open the running lane"
        : "set, anchor the pocket, and protect the quarterback";
    }
    return `carry out your ${role} responsibility on ${play.name}`;
  }

  // Defense — map the call's group assignments onto the real positions.
  const a = defCall.assignments;
  if (["LE", "DT1", "DT2", "RE"].includes(role)) return a.DL || "win your gap and pressure the ball";
  if (role === "MLB") return a.LB1 || "read your keys and fill downhill";
  if (role === "WLB" || role === "SLB") return a.LB2 || "read the play and cover your zone";
  if (role === "CB1") return a.CB1 || "cover the outside receiver";
  if (role === "CB2") return a.CB2 || "cover the outside receiver";
  if (role === "FS") return a.S1 || "play deep and help over the top";
  if (role === "SS") return a.S2 || "read the play and support the run/coverage";
  return `play your ${role} role in ${defCall.name}`;
}
