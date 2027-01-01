// Unsaved edits. Each workout or plan keeps its own on this device until it's saved or discarded,
// so opening another one, or the phone closing the app, doesn't lose anything.

/** saved(id) finds what an edit starts from. mend(draft) takes out anything that has been deleted since. */
export function draftBox(storage, kind, saved, mend) {
  const key = `gym.v1.edits.${kind}`, all = new Map();
  try {
    for (const [id, x] of Object.entries(JSON.parse(storage.getItem(key)) || {})) if (x?.d?.id === id && Array.isArray(x.d.items || x.d.days)) all.set(id, x);
  } catch { /* nothing kept */ }
  const changed = (x) => JSON.stringify(x.d) !== x.base;
  const box = {
    /** Call after every change. */
    keep() { try { storage.setItem(key, JSON.stringify(Object.fromEntries([...all].filter(([, x]) => changed(x))))); } catch { /* storage full: still kept while the app is open */ } },
    add(d) { all.set(d.id, { d, base: JSON.stringify(d) }); return d; },
    /** The edit in progress, or a copy of the saved one to start from. Null if there's neither. */
    open(id) {
      const x = all.get(id), from = saved(id);
      if (x && (x.d.isNew || changed(x))) { mend(x.d); return x.d; }
      all.delete(id);
      return from ? box.add(structuredClone(from)) : null;
    },
    /** The edit of this one, if it has changes. */
    of: (id) => { const x = all.get(id); return x && changed(x) ? x.d : null; },
    unsaved: () => [...all.values()].filter(changed).map((x) => x.d),
    /** A new one that was started and not saved yet. */
    started: () => [...all.values()].map((x) => x.d).find((d) => d.isNew) || null,
    drop(id) { all.delete(id); box.keep(); },
    clear() { all.clear(); box.keep(); },
  };
  return box;
}
