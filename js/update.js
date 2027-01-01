// Notices when a newer version of the app has arrived, so people don't have to close and reopen it to find out.

const MINUTE = 6e4;

/**
 * Keeps the offline copy, and calls `ready` once a newer one has replaced the one this screen was opened from.
 * Returns look(), which asks if there's a newer version, at most once a minute. Phones bring an app back without checking.
 */
export function watchUpdates(sw, ready, now = Date.now) {
  let had = !!sw.controller, reg = null, last = now(); // the very first copy isn't an update
  sw.addEventListener('controllerchange', () => { if (had) ready(); had = true; });
  sw.register('sw.js').then((r) => { reg = r; }).catch(() => {});
  return () => {
    if (!reg || now() - last < MINUTE) return;
    last = now();
    reg.update().catch(() => { /* no connection: it asks again next time */ });
  };
}
