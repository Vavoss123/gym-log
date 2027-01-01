// Which muscles an exercise works, and how worked each one is. Pure maths; bodymap.js draws it.
// target = sets a week that count as a full week for that muscle.
export const MUSCLES = {
  shoulders: { name: 'Shoulders', target: 10 }, chest: { name: 'Chest', target: 10 }, back: { name: 'Upper back', target: 10 }, traps: { name: 'Traps', target: 4 },
  biceps: { name: 'Biceps', target: 8 }, triceps: { name: 'Triceps', target: 8 }, forearms: { name: 'Forearms', target: 4 }, abs: { name: 'Abs', target: 8 }, lower: { name: 'Lower back', target: 4 },
  glutes: { name: 'Glutes', target: 10 }, quads: { name: 'Quads', target: 10 }, hams: { name: 'Hamstrings', target: 10 }, calves: { name: 'Calves', target: 8 },
};
export const IDS = Object.keys(MUSCLES);
// By figure, so your own exercises count too. 1 = does the work, 0.5 = helps.
const WORKS = {
  squat: { quads: 1, glutes: 1, lower: 0.5 }, 'squat-free': { quads: 1, glutes: 1 }, hinge: { hams: 1, glutes: 1, lower: 1, back: 0.5, traps: 0.5, forearms: 0.5 },
  row: { back: 1, biceps: 0.5, traps: 0.5, forearms: 0.5 }, bench: { chest: 1, triceps: 0.5, shoulders: 0.5 }, press: { shoulders: 1, triceps: 0.5, traps: 0.5 },
  curl: { biceps: 1, forearms: 0.5 }, pushdown: { triceps: 1 }, lateral: { shoulders: 1, traps: 0.5 }, jacks: { calves: 0.5, shoulders: 0.5, quads: 0.5 },
  pullup: { back: 1, biceps: 0.5, forearms: 0.5 }, dip: { chest: 1, triceps: 1, shoulders: 0.5 }, pulldown: { back: 1, biceps: 0.5, forearms: 0.5 },
  pushup: { chest: 1, triceps: 0.5, shoulders: 0.5, abs: 0.5 }, plank: { abs: 1, lower: 0.5 }, climber: { abs: 1, quads: 0.5, shoulders: 0.5 },
  lunge: { quads: 1, glutes: 1, hams: 0.5 }, legpress: { quads: 1, glutes: 1 }, legext: { quads: 1 }, legcurl: { hams: 1 }, bridge: { glutes: 1, hams: 0.5 },
  calf: { calves: 1 }, crunch: { abs: 1 }, legraise: { abs: 1 },
  run: { calves: 1, quads: 0.5, hams: 0.5, glutes: 0.5 }, walk: { calves: 0.5, quads: 0.5, glutes: 0.5 },
};
WORKS.treadmill = WORKS.run; WORKS.treadwalk = WORKS.walk; Object.assign(WORKS, {
  'bench-db': WORKS.bench, chestpress: WORKS.bench, dbpress: WORKS.press, cablerow: WORKS.row, 'hinge-db': WORKS.hinge, inclinepush: WORKS.pushup, splitsquat: WORKS.lunge, thrust: WORKS.bridge, 'thrust-bar': WORKS.bridge,
  goblet: { quads: 1, glutes: 1, abs: 0.5 }, stepup: { quads: 1, glutes: 1, hams: 0.5 }, wallsit: { quads: 1, glutes: 0.5 }, swing: { glutes: 1, hams: 1, lower: 0.5, shoulders: 0.5 },
  frontraise: { shoulders: 1 }, triext: { triceps: 1 }, birddog: { lower: 1, abs: 0.5, glutes: 0.5 }, deadbug: { abs: 1 }, bicycle: { abs: 1 }, kneeraise: { abs: 1, forearms: 0.5 }, superman: { lower: 1, glutes: 0.5, hams: 0.5 },
  inclinewalk: { glutes: 1, calves: 1, quads: 0.5, hams: 0.5 }, bike: { quads: 1, glutes: 0.5, hams: 0.5, calves: 0.5 }, cross: { quads: 1, glutes: 0.5, hams: 0.5, calves: 0.5, back: 0.5 }, stairs: { quads: 1, glutes: 1, calves: 0.5 },
  rower: { back: 1, quads: 0.5, hams: 0.5, biceps: 0.5 }, skip: { calves: 1, quads: 0.5 },
  highknees: WORKS.run, broadjump: { quads: 1, glutes: 1, hams: 0.5, calves: 0.5 }, start: { glutes: 1, hams: 1, calves: 0.5, quads: 0.5 }, shuffle: { quads: 1, glutes: 1, calves: 0.5 }, farmer: { forearms: 1, traps: 1, abs: 0.5 }, wallmarch: { quads: 0.5, glutes: 0.5, abs: 0.5 },
  woodchop: { abs: 1, shoulders: 0.5 }, pallof: { abs: 1, shoulders: 0.5 }, reachthrough: { abs: 1, shoulders: 0.5 }, shouldertap: { abs: 1, shoulders: 0.5, chest: 0.5 }, revcrunch: { abs: 1 },
  inclinebench: WORKS.bench, 'inclinebench-db': WORKS.bench, chestrow: WORKS.row, facepull: { shoulders: 1, back: 0.5, traps: 0.5 }, reversefly: { shoulders: 1, back: 0.5, traps: 0.5 }, cablefly: { chest: 1, shoulders: 0.5 }, pikepush: { shoulders: 1, triceps: 0.5 }, wallpress: { shoulders: 1 },
  pronepull: { back: 1, shoulders: 0.5 }, backwidow: { back: 1, shoulders: 0.5 }, iytw: { shoulders: 1, traps: 1, back: 0.5 }, snowangel: { shoulders: 1, back: 1, lower: 0.5 },
  selfcurl: { biceps: 1, forearms: 0.5 }, wristhold: { forearms: 1 }, wristcurl: { forearms: 1 },
  slrdl: { hams: 1, glutes: 1, lower: 0.5 }, revlunge: WORKS.lunge, 'revlunge-db': WORKS.lunge, sidelunge: WORKS.lunge, 'sidelunge-db': WORKS.lunge, trapbar: { quads: 1, hams: 1, glutes: 1, lower: 0.5, traps: 0.5, forearms: 0.5 }, walkout: { hams: 1, glutes: 0.5 }, slbridge: WORKS.bridge, lyingcurl: WORKS.legcurl,
  abductor: { glutes: 1 }, sideleg: { glutes: 1 }, adductor: { quads: 0.5 }, innerleg: { quads: 0.5 }, // inner thighs aren't on the map, so this is the nearest
  slcalf: WORKS.calf, bentcalf: WORKS.calf, seatedcalf: WORKS.calf, tibraise: { calves: 0.5 }, squatcalf: { quads: 1, glutes: 1, calves: 1 },
  inclinepress: WORKS.bench, pecdeck: { chest: 1, shoulders: 0.5 }, shoulderpress: { shoulders: 1, triceps: 0.5 }, lateralmachine: WORKS.lateral, cabletriext: { triceps: 1 }, assistdip: WORKS.dip, dipmachine: { triceps: 1, chest: 0.5, shoulders: 0.5 }, abmachine: { abs: 1 }, machinerow: WORKS.row, tbar: WORKS.row, preacher: WORKS.curl, cablecurl: WORKS.curl, calfpress: WORKS.calf, hacksquat: { quads: 1, glutes: 1 }, hyperext: { lower: 1, glutes: 1, hams: 0.5 },
});
/** Exercises that share a figure with another but work something else. */
const BY_ID = Object.assign(Object.create(null), { hammer: { biceps: 1, forearms: 1 }, 'rev-curl': { forearms: 1, biceps: 0.5 }, 'rev-cable-curl': { forearms: 1, biceps: 0.5 }, 'close-pushup': { triceps: 1, chest: 0.5, shoulders: 0.5 } });
/** Figures that loosen you up. They don't count as work for any muscle. */
export const STRETCHES = new Set(['sidebend', 'armswing', 'fold', 'hipstretch']);
export const MOVING = new Set(['highknees', 'run', 'walk', 'treadmill', 'treadwalk', 'inclinewalk', 'bike', 'cross', 'stairs', 'rower', 'skip']);
/** Muscles for an exercise, hardest worked first: { chest: 1, triceps: 0.5 } */
export const worksOf = (ex) => BY_ID[ex?.id] || WORKS[ex?.anim] || {};
/** Ten minutes of cardio counts like one set. */
export const TEN_MIN = 600;
const amount = (anim, sets) => (MOVING.has(anim) ? sets.reduce((n, s) => n + (s.r || 0), 0) / TEN_MIN : sets.length);

const blank = () => Object.fromEntries(IDS.map((m) => [m, { sets: 0, last: null, by: Object.create(null) }]));
function add(out, ex, name, n, t) {
  for (const [m, share] of n > 0 ? Object.entries(worksOf(ex)) : []) {
    out[m].sets += n * share; out[m].by[name] = (out[m].by[name] || 0) + n * share;
    if (t > (out[m].last ?? -1)) out[m].last = t;
  }
}
/** Sets per muscle from everything logged since `from`: { chest: { sets, last, by: { 'Bench press': 4 } } }. exOf finds an exercise by id. */
export function tally({ sessions = [], runs = [] }, exOf, from = 0) {
  const out = blank();
  for (const s of sessions) if (s.t >= from) for (const i of s.items) { const ex = exOf(i.exId); add(out, ex, i.name, amount(ex?.anim, i.sets), s.t); }
  for (const r of runs) if (r.t >= from) add(out, { anim: 'run' }, r.place ? 'Treadmill runs' : 'Runs', r.ms / 1000 / TEN_MIN, r.t);
  return out;
}
/** The same, for a workout that hasn't been done yet. */
export function planned(items, exOf) {
  const out = blank();
  for (const i of items) { const ex = exOf(i.exId); add(out, ex, ex?.name, amount(ex?.anim, Array.from({ length: i.sets }, () => ({ r: i.reps }))), 0); }
  return out;
}

const share = (t, m) => t[m].sets / MUSCLES[m].target;
const step = (x, a, b, c) => (x <= 0 ? 0 : x < a ? 1 : x < b ? 2 : x < c ? 3 : 4);
/** Heat from 0 (cold) to 4 (target reached) for a week. */
export const weekHeat = (t) => Object.fromEntries(IDS.map((m) => [m, step(share(t, m), 0.35, 0.7, 0.999)]));
/** Heat from 0 to 4 by number of sets, compared with the muscle that got the most. */
export function setHeat(t) { const top = Math.max(...IDS.map((m) => t[m].sets)); return Object.fromEntries(IDS.map((m) => [m, top ? step(t[m].sets / top, 0.25, 0.5, 0.8) : 0])); }
/** Out of 100: how close every muscle is to its weekly target. Extra sets for one don't make up for another. */
export const weekScore = (t) => Math.round((100 * IDS.reduce((n, m) => n + Math.min(1, share(t, m)), 0)) / IDS.length);
/** Out of 100: how evenly the work is spread. Muscles below your average pull it down. */
export function balance(t) {
  const mean = IDS.reduce((n, m) => n + share(t, m), 0) / IDS.length;
  return mean ? Math.round((100 * IDS.reduce((n, m) => n + Math.min(1, share(t, m) / mean), 0)) / IDS.length) : 0;
}
export const weekWord = (n) => (n >= 90 ? 'Full heat' : n >= 70 ? 'Strong week' : n >= 45 ? 'Good week' : n >= 20 ? 'Warming up' : n > 0 ? 'Just started' : 'Cold');
export const evenWord = (n) => (n >= 85 ? 'Well balanced' : n >= 65 ? 'Fairly balanced' : n > 0 ? 'Uneven' : 'Nothing yet');
/** Muscles from fewest to most sets. */
export const coldest = (t) => [...IDS].sort((a, b) => t[a].sets - t[b].sets);
