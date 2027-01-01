// When to remind you to save a backup: three weeks and three sessions since the last one.
const DAY = 86400000;
/** { fresh: sessions since the last backup, weeks, never } or null when there's no need. */
export function backupDue({ sessions, runs, backup }, now) {
  const at = backup.at, all = [...sessions, ...runs].map((x) => x.t), fresh = all.filter((t) => t > (at ?? -1)).length, from = at ?? Math.min(...all);
  return fresh < 3 || now - from < 21 * DAY || now < (backup.later ?? 0) ? null : { fresh, weeks: Math.floor((now - from) / (7 * DAY)), never: at === null };
}
export const LATER = 7 * DAY;
