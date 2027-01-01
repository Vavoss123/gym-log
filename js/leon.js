// The 12-week Leon Kennedy plan: every row of each day as [gym exercise, home exercise], or one exercise for both.
// An exercise: [id, sets, reps or [from, to], break, note, video]. Breaks are inside the ranges the plan gives for each kind of work.
const HEAVY = 180, MUSCLE = 120, SMALL = 90, CORE = 60, EACH = { side: 'Each side.', leg: 'Each leg.', arm: 'Each arm.' };
const mobility = ['shoulder-mob', 1, 300, 0, 'Then 5 minutes of lighter practice sets.'], legWarmUp = [['jog', 1, 300, 0], ['dyn-stretch', 1, 300, 0, 'Then 5 minutes of light sets.']], coolDown = ['stretch', 1, 600, 0];
/** [id, name, effort, colour, about, rows] */
export const LEON_DAYS = [
  ['p-leon-mon', 'Power, speed and core', 'hard', 0, 'Precise, short efforts first. Use a clear, flat lane with extra space to slow down.', [
    ['walk', 1, 300, 0], ['jog', 1, 300, 0], ['run-drills', 1, 300, 0],
    ['broad-jump', 3, 3, SMALL, 'Hold each landing. Reset between jumps.'], ['standing-start', 4, 1, 120, '10 m each.'],
    ['side-shuffle', 6, 1, CORE, '3 each way. Go 3 m, brake and return. Stay low.'],
    ['jog', 1, 300, 0], ['fast-run', 4, 60, 120, '7 out of 10 effort. Jog or walk in the breaks.'], ['walk', 1, 480, 0],
    [['woodchop', 3, 10, CORE, EACH.side], ['reach-through', 3, 8, CORE, EACH.side]],
    [['pallof', 3, 10, CORE, EACH.side], ['shoulder-tap', 3, 10, CORE, EACH.side]],
    ['rev-crunch', 3, [12, 15], CORE], ['dead-bug', 2, 10, CORE, EACH.side], ['stretch', 1, 900, 0, 'Easy walking, then stretches.']]],
  ['p-leon-tue', 'Upper-body strength', 'moderate', 1, 'Keep 1 to 3 clean reps in reserve.', [
    mobility,
    [['incline-bench', 3, [5, 7], HEAVY], ['slow-pushup', 3, [10, 20], MUSCLE]],
    [['weighted-pullup', 4, [5, 8], HEAVY, 'Leave the weight empty until you’re ready to add some.'], ['prone-pulldown', 4, [15, 20], SMALL]],
    [['chest-row', 3, [6, 10], HEAVY], ['back-widow', 3, [12, 20], SMALL]],
    [['bench', 2, [6, 8], HEAVY], ['paused-pushup', 2, [10, 20], MUSCLE]],
    [['db-press', 2, [6, 10], HEAVY, 'Standing.', 'iRBeEc0zEtA'], ['pike-pushup', 2, [8, 12], MUSCLE]],
    [['lat-raise', 4, [12, 20], SMALL], ['wall-press', 4, [20, 30], SMALL, EACH.arm]],
    [['face-pull', 2, [12, 15], SMALL], ['iytw', 2, 6, SMALL, 'In each position: I, Y, T and W.']],
    [['pushdown', 3, [10, 15], SMALL, 'With the rope.'], ['close-pushup', 3, [8, 15], SMALL]],
    [['rev-curl', 3, [10, 12], SMALL, 'With an EZ bar.'], ['self-curl', 3, 12, SMALL, EACH.arm]],
    [['farmer', 3, [30, 40], SMALL], ['wrist-iso', 3, 20, SMALL, 'In each direction.']],
    coolDown]],
  ['p-leon-wed', 'Lower-body strength', 'hard', 2, 'Use a controlled range. Start light on the calf raises.', [
    ...legWarmUp,
    [['squat', 4, [4, 6], HEAVY], ['slow-split', 4, [10, 15], MUSCLE, EACH.leg]],
    [['db-rdl', 3, [6, 8], HEAVY, '', 'QFbZevA7dps'], ['sl-rdl', 3, 12, MUSCLE, EACH.leg]],
    [['db-rev-lunge', 3, 8, MUSCLE, EACH.leg], ['rev-lunge', 3, 12, MUSCLE, EACH.leg]],
    [['leg-curl', 3, [10, 12], SMALL], ['ham-walkout', 3, [8, 12], SMALL]],
    [['abductor', 2, [12, 15], SMALL], ['side-abduct', 2, 15, SMALL, EACH.side]],
    [['calf', 4, [8, 12], MUSCLE], ['sl-calf', 4, [8, 12], MUSCLE, EACH.leg]],
    ['tib-raise', 3, [15, 20], SMALL], ['wall-sit', 3, [30, 45], MUSCLE], coolDown]],
  ['p-leon-thu', 'Upper-body muscle growth', 'moderate', 3, 'Use controlled reps. Keep the run easy ahead of Friday’s leg session.', [
    mobility,
    [['incline-db', 4, [8, 12], MUSCLE], ['paused-pushup', 4, [12, 20], MUSCLE]],
    [['pulldown', 3, [8, 12], MUSCLE], ['prone-pulldown', 3, [15, 20], SMALL]],
    [['cable-row', 4, [8, 12], MUSCLE], ['back-widow', 4, [12, 20], SMALL]],
    [['lat-raise', 4, [12, 20], SMALL], ['wall-press', 4, [20, 30], SMALL, EACH.arm]],
    [['cable-fly', 2, [12, 15], SMALL], ['slow-pushup', 2, [10, 15], MUSCLE]],
    [['rev-pec-deck', 3, [12, 20], SMALL], ['snow-angel', 3, [12, 15], SMALL]],
    [['tri-ext', 3, [10, 15], SMALL], ['close-pushup', 3, [8, 15], SMALL]],
    [['curl', 2, [10, 12], SMALL, 'With dumbbells.'], ['self-curl', 2, 12, SMALL, EACH.arm]],
    ['walk', 1, 300, 0], ['jog', 1, 1200, 0, 'Easy enough to talk.'], ['walk', 1, 300, 0], coolDown]],
  ['p-leon-fri', 'Legs, forearms and core', 'hard', 4, 'Finish the week with controlled trunk rotation and wrist work.', [
    ...legWarmUp,
    [['trap-bar', 3, [5, 6], HEAVY], ['sl-bridge', 3, 12, MUSCLE, EACH.leg]],
    [['leg-press', 3, [10, 12], MUSCLE], ['paused-split', 3, 12, MUSCLE, EACH.leg]],
    [['db-lat-lunge', 2, 10, MUSCLE, EACH.leg], ['lat-lunge', 2, 12, MUSCLE, EACH.leg]],
    [['lying-curl', 3, [10, 15], SMALL], ['ham-walkout', 3, [8, 12], SMALL]],
    [['adductor', 2, [12, 15], SMALL], ['side-adduct', 2, 15, SMALL, EACH.side]],
    [['seated-calf', 4, [10, 15], MUSCLE], ['bent-calf', 4, [10, 15], MUSCLE]],
    ['tib-raise', 2, [15, 20], SMALL],
    [['wrist-ext', 2, [12, 15], SMALL], ['wrist-ext-hold', 2, 20, SMALL, EACH.side]],
    [['wrist-curl', 2, [12, 15], SMALL], ['wrist-flex-hold', 2, 20, SMALL, EACH.side]],
    ['reach-through', 3, 8, CORE, EACH.side], coolDown]],
];
/** Other ways to do an exercise that the plan offers besides its gym and home pairs: [instead of, exercise]. */
export const LEON_SWAPS = [['side-shuffle', ['mirror-drill', 4, 10, CORE, 'Mirror a partner’s sideways movements.']], ['broad-jump', ['squat-calf', 3, 6, SMALL, 'Low impact, for small spaces.']], ['standing-start', ['wall-march', 3, 8, 120, 'Each side. Low impact, for small spaces.']]];

// starts = [sets, metres], fast = rounds of 1 minute fast (0 = 15 easy minutes instead), easy = minutes on Thursday
export const PHASES = [
  { from: 1, to: 2, focus: 'Adaptation', how: 'Find working weights and a steady pace.', starts: [4, 10], fast: 4, easy: 20 },
  { from: 3, to: 4, focus: 'Foundation', how: 'Add reps while keeping control.', starts: [5, 10], fast: 4, easy: 25 },
  { from: 5, to: 6, focus: 'Strength', how: 'Increase resistance gradually.', starts: [4, 15], fast: 5, easy: 25 },
  { from: 7, to: 7, focus: 'Deload', how: 'A lighter week, with about 40% fewer sets.', starts: [3, 10], fast: 0, easy: 15, light: true },
  { from: 8, to: 9, focus: 'Muscle growth', how: 'Build back towards the full set count.', starts: [4, 15], fast: 5, easy: 25 },
  { from: 10, to: 11, focus: 'Performance', how: 'Improve loads and running pace.', starts: [4, 20], fast: 5, easy: 25 },
  { from: 12, to: 12, focus: 'Assessment', how: 'Review progress and ease accessory work.', starts: [4, 10], fast: 0, easy: 20 },
];
export const LEON_WEEKS = 12;
export const phaseAt = (week) => PHASES.find((p) => week >= p.from && week <= p.to) || null;
/** The exercises of a day as they should be in a given week. Runs follow the plan unless you've changed them yourself; week 7 has fewer sets. */
export function leonWeek(items, week) {
  const p = phaseAt(week), at = items.findIndex((i) => i.exId === 'fast-run');
  if (!p) return items;
  const [sets, metres] = p.starts, runs = at > 0 && items[at - 1].exId === 'jog' && items[at - 1].reps === 300 && items[at].sets === 4 && items[at].reps === 60 && items[at + 1]?.exId === 'walk' && items[at + 1].reps === 480;
  return items.flatMap((i, n) => {
    if (i.exId === 'standing-start' && i.sets === 4 && /^\d+ m\b/.test(i.note || '')) return [{ ...i, sets, note: i.note.replace(/^\d+/, metres) }];
    if (runs && n === at - 1 && !p.fast) return [{ ...i, reps: 900, note: i.note || 'Easy only this week.' }];
    if (runs && n === at) return p.fast ? [{ ...i, sets: p.fast }] : [];
    if (runs && n === at + 1) return p.fast ? [{ ...i, reps: 1500 - 300 - 180 * p.fast }] : [];
    if (i.exId === 'jog' && i.reps === 1200) return [{ ...i, reps: p.easy * 60 }];
    return [p.light && i.sets > 1 ? { ...i, sets: Math.max(1, Math.round(i.sets * 0.6)) } : i];
  });
}

const weeksText = (p) => (p.from === p.to ? `Week ${p.from}` : `Weeks ${p.from} to ${p.to}`);
/** [title, paragraphs]. A paragraph is text, a list of [left, right] rows, or a link { to, text }. */
export const LEON_NOTES = [
  ['Rest and effort', ['Reps in reserve are the extra clean reps you could still do when you finish a set. For holds, stop before you lose position.',
    [['Heavy lifts', '2 to 4 min rest, 1 to 3 in reserve'], ['Muscle building', '90 to 120 s rest, 1 to 2 in reserve'], ['Smaller exercises', '60 to 90 s rest, 1 to 2 in reserve'], ['Calves and wall sits', '90 to 120 s rest, 2 to 3 in reserve'], ['Core', '45 to 60 s rest, 1 to 2 in reserve']]]],
  ['When to go heavier', ['Once every set reaches the top of its rep range with good form, add 2.5 to 5%. At home, lower more slowly, pause for longer or use one arm or leg.']],
  ['Slow reps', ['For slow reps, take 7 seconds each. Use a weight you can manage and don’t bounce.', [['Lower', '3 s'], ['Pause', '1 s'], ['Lift', '2 s'], ['Reset', '1 s']]]],
  ['Running', ['Do starts at about 70% of sprint effort. Build towards 85 to 90% only while your steps stay smooth. Stop if you slow noticeably or feel pain.', 'Short of space, or new to impact? Use Swap for a low-impact version of the jumps and starts, and do slow side steps instead of quick turns.', 'If you can’t jog comfortably for 25 minutes yet, use walk-run intervals until you can.', { to: 'https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/', text: 'NHS Couch to 5K' }]],
  ['The next morning', ['Use less weight if joint pain or morning stiffness increases. Stop painful running. If it lasts, or you already have a tendon injury, see a physiotherapist.', { to: 'https://pubmed.ncbi.nlm.nih.gov/27747846/', text: 'Research on tendons, Bohm et al.' }]],
  ['Five priorities', ['Sets in a full gym week.', [['Shoulder width', '8 side, 5 rear'], ['Upper chest', '9'], ['Back', '7 pulls down, 7 rows'], ['Triceps and forearms', '6 and 7'], ['Core', 'Monday and Friday']], 'Training at home gives less resistance for pulling, grip and upper chest. If you can, do Tuesday and Thursday at the gym.', { to: 'https://acsm.org/resistance-training-guidelines-update-2026/', text: 'ACSM resistance training guidelines' }]],
  ['Food and sleep', ['Start near maintenance calories. Aim for 1.6 to 2.0 g of protein per kg of bodyweight a day, with enough carbohydrates to fuel lifting and running. Sleep 7 to 9 hours.', { to: 'https://pubmed.ncbi.nlm.nih.gov/28698222/', text: 'Research on protein, Morton et al.' }]],
  ['Long-term targets', ['Optional goals for after week 12. Your own progress is the comparison that matters.',
    [['Bench press', '1.25 × bodyweight'], ['Squat', '1.5 × bodyweight'], ['Deadlift', '2 × bodyweight'], ['Strict pull-ups', '15 to 20'], ['Push-ups in a row', '60'], ['Plank', '3 min'], ['5 km run', 'under 25 min'], ['10 km run', 'under 55 min'], ['Single-leg calf raises', '25 each leg'], ['Farmer’s walk', 'half your bodyweight per hand, 40 m']],
    'Compare the same 10 m starts in weeks 1 and 12, on the same surface and from the same stance.']],
];
export const phaseRows = PHASES.map((p) => ({ ...p, when: weeksText(p), runs: `Starts ${p.starts[0]} × ${p.starts[1]} m. ${p.fast ? `Fast runs ${p.fast} × 1 min` : 'Monday run 15 min easy'}. Thursday run ${p.easy} min.`.replace(/(\d) (min|m)\b/g, '$1\u00a0$2') }));
