// The PPLUL split: push, pull, legs, upper, lower. An exercise is [id, sets, reps or [from, to], break, note, video, weight in kg].
// A list of them is a choice: the first one is in the workout, and the others are offered when you swap it.
const R = [8, 12], BIG = 120, MID = 90, SMALL = 60, UP_TO_3 = '2 or 3 sets.';
/** The same exercise for a day where it's optional, or has fewer sets. */
const but = ([id, sets, reps, rest, note, video, weight], more) => [id, sets, reps, rest, [more, note].filter(Boolean).join(' '), video, weight];

const incline = ['incline-press', 3, R, MID, '10 kg each side.', '', 20], fly = ['pec-deck', 3, R, MID, '', '', 45];
const shoulders = [['shoulder-machine', 3, R, MID, '', '', 18], ['db-press', 3, R, MID, '10 kg dumbbells.', '', 10]], sides = [['lat-machine', 3, R, SMALL, '', '', 18], ['lat-raise', 3, R, SMALL, '6 kg dumbbells.', '', 6]];
const pushdown = ['pushdown', 3, R, SMALL, '', '', 18], overhead = ['cable-tri-ext', 3, R, SMALL, '', '', 10.2], dips = ['dip-machine', 3, R, MID, '', '', 45];
const pulldown = ['pulldown', 3, R, MID, '32 kg plus the 2.3 kg add-on.', '', 34.3], diverging = ['machine-row', 3, R, MID, '', '', 36], tbar = ['t-bar', 3, R, MID, '10 kg each side to start.', '', 20], cable = ['cable-row', 3, R, MID, 'Close-grip handle.', '', 39];
const preacher = ['preacher', 3, R, SMALL, '', '', 27], hammer = ['hammer', 3, R, SMALL, '10 kg dumbbells.', '', 10], reverse = ['rev-cable-curl', 2, R, SMALL, 'Optional. In place of both wrist curls.'], abs = ['ab-machine', 3, R, SMALL, '', '', 45];
const press = [['leg-press', 3, R, BIG, '50 kg each side.', '', 100], ['hack-squat', 3, R, BIG, '10 kg each side.', '', 20]], calves = ['calf-press', 3, R, SMALL, '55 kg each side.', '', 110], quads = ['leg-ext', 3, R, MID, '', '', 79], curl = ['lying-curl', 3, R, MID, 'Machine settings 1 and 5.', '', 36];
const out = ['abductor', 3, R, SMALL, '', '', 59], squeeze = ['adductor', 3, R, SMALL, '', '', 45], back = [['hyperext', 3, R, MID, 'Hold the weight to your chest.', '', 15], ['rdl', 3, R, MID]];

/** [id, name, effort, colour, about, rows] */
export const PPLUL_DAYS = [
  ['p-pplul-push', 'Push', 'moderate', 0, 'Shoulders, chest and triceps.', [
    incline, fly, shoulders, sides, pushdown, overhead,
    [['assist-dip', 3, R, MID, `${UP_TO_3} 14 kg of help from the machine. Less help is harder.`], but(dips, UP_TO_3)],
    ['wrist-curl', 3, R, SMALL, `Optional. ${UP_TO_3} 6 kg dumbbells.`, '', 6], abs]],
  ['p-pplul-pull', 'Pull', 'moderate', 1, 'Back and biceps.', [
    pulldown, [but(diverging, UP_TO_3), but(tbar, UP_TO_3)], but(cable, UP_TO_3),
    ['rev-pec-deck', 3, R, SMALL, '25 kg plus the 2.3 kg add-on.', '', 27.3], preacher, but(hammer, UP_TO_3),
    [['wrist-curl', 2, R, SMALL, 'Optional. Palms up, 6 kg dumbbells.', '', 6], reverse], [['wrist-ext', 2, R, SMALL, 'Optional. Palms down, 4 kg dumbbells.', '', 4], reverse], abs]],
  ['p-pplul-legs', 'Legs', 'hard', 2, '', [
    press, calves, quads, curl, out, squeeze, back, ['wall-sit', 1, 60, SMALL, 'Optional.'], abs]],
  ['p-pplul-upper', 'Upper', 'moderate', 3, 'Chest, back, shoulders and arms.', [
    incline, but(fly, UP_TO_3), but(pulldown, UP_TO_3), [but(cable, UP_TO_3), but(diverging, UP_TO_3), but(tbar, UP_TO_3)],
    [pushdown, overhead], preacher, sides, but(hammer, `Optional. ${UP_TO_3}`), but(dips, `Optional. ${UP_TO_3}`), but(abs, UP_TO_3)]],
  ['p-pplul-lower', 'Lower', 'hard', 4, '', [
    press, calves, quads, but(curl, UP_TO_3), out, but(squeeze, `Optional. ${UP_TO_3}`), back, abs]],
];
/** The choices in a day, as [exercise, one to offer in its place], both ways round. */
export const choices = (rows) => rows.filter((r) => Array.isArray(r[0])).flatMap((r) => r.flatMap((a) => r.filter((b) => b !== a).map((b) => [a[0], b])));
