// Video links, and which part of a video to play. The part is kept in the link itself (t= and end=), so it's shared and backed up with it.

const HOST = /^((www|m|music)\.)?youtube(-nocookie)?\.com$/;
/** The bit worth watching in each built-in video, in seconds: no logos, hellos or goodbyes. Videos that are all useful aren't listed. */
const PARTS = {
  sqNwDkUU_Ps: [28, 55], qHDrQglWgS4: [15, 47], rO_iEImwHyo: [57, 92], RApyTtH6qAo: [266, 306], d_TfENBv38s: [14, 43], L3QlEL8n7A0: [16, 46], p5dCqF7wWUw: [25, 56], VArtkSV3eN0: [44, 74], '8NBNM8haZx0': [122, 150], HxsFneJFM2c: [8, 38],
  LaLKNS7mxrk: [214, 249], NIqgTCTd2MM: [70, 101], yISC2qwdh9I: [12, 45], sM6X37l95B8: [10, 42], '6_eLpWiNijE': [26, 56], SZU9Rm0sNOo: [47, 75], SQkUNxMNIww: [561, 595], '13K8CIuUlXY': [372, 404], 'uB-9aqwpO4I': [4, 34], mziPKITnPeQ: [33, 57],
  DoACGlPyQTI: [42, 62], '0WtwA3p_OmQ': [64, 95], OJoQj2HLcv4: [32, 64], '2Tu5s-pl1bo': [10, 46], _b6ch2nIchk: [100, 132], jWOwdMdtAfk: [78, 110], IODxDxX7oi4: [31, 57], F1Lq9LnyvVc: [34, 62], XERJRwGDa1Q: [14, 48], '8TZmPjoY6hQ': [44, 74],
  ep6MsYPCKuc: [12, 44], ocy3UYV3ikc: [0, 26], 'egcK49J5Q-Y': [0, 26], 'Z0QeYB-o77c': [74, 105], eN11ojJIVZE: [0, 33], VNgxEhOoOjo: [50, 86], DjGubFHUk5I: [12, 39], '9PbG7e2tqjE': [44, 61], vvZHaPGOIWU: [16, 48], PM4PMHEIjmM: [28, 60],
  'lrhTa-GqCPY': [0, 28], AXPF2ps_V10: [14, 47], theH8ZVi66U: [14, 46], '5xR8tvg4-yM': [12, 38], i2r_o6JRdyU: [33, 63], lhwT35sshrI: [4, 34], Bx6elAOgxMI: [24, 54], iRBeEc0zEtA: [21, 42], QpOgJLqeo14: [5, 31], C3tLEvqrW4E: [3, 24], nQKgHwi8W9E: [0, 21],
  VesHgJR14E8: [83, 116], TnhIyp4kmO8: [23, 51], N7iyBxXATpo: [40, 74], SLYwsE_W1eM: [9, 38], 'kbmVlw-i0Vs': [84, 124], pMarNxAvHPc: [3, 30], LQ1VKHflOXQ: [44, 79], 'zvNcL6MV0-s': [30, 53], KDEl3AmZbVE: [14, 53], 'TV14-w3vXkk': [12, 49], BW6JwixlJYs: [4, 33], PvkuxMpCajs: [5, 28],
  // These ones you follow along with, so only the start and end are cut.
  divaflydT7M: [18, 345], '2y_A4xfbGUU': [45, 440], SbURodJWeMM: [30, 358], tQTS_gGZxro: [74, 679], dB5W4LZf0JU: [25, 300],
};
/** Two exercises can share a video but need different parts of it. */
const OTHER = { 'wrist-flex-hold': ['Z0QeYB-o77c', [466, 497]] };
/** Filmed upright on a phone. */
const TALL = new Set(['sM6X37l95B8', 'xAAoPPCkQ_Y', '2Tu5s-pl1bo', 'XERJRwGDa1Q']);

/** Seconds from "90", "90s", "1m30s" or "1h2m3s", the ways YouTube writes a time. */
function fromLink(v) {
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(v || '');
  return m && m[0] ? Math.min(43200, (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0)) : null;
}
const parse = (url) => { try { return new URL(url); } catch { return null; } };
/** The YouTube id in a link, or null for any other site. */
export function videoId(url) {
  const u = parse(url);
  if (!u) return null;
  const id = u.hostname === 'youtu.be' ? u.pathname.split('/')[1] : HOST.test(u.hostname) ? u.searchParams.get('v') || /^\/(?:shorts|embed|live|v)\/([^/]+)/.exec(u.pathname)?.[1] : null;
  return /^[\w-]{11}$/.test(id || '') ? id : null;
}
/** What to play for a link: { id, from, to, tall }, with `to` null for the end. Times in the link win over the built-in ones. Null if it can't play here. */
export function clipFrom(url, exId) {
  const id = videoId(url);
  if (!id) return null;
  const u = parse(url), q = new URLSearchParams(u.hash.slice(1)), at = fromLink(u.searchParams.get('t') || u.searchParams.get('start') || q.get('t')), till = fromLink(u.searchParams.get('end'));
  const own = at !== null || till !== null, built = Object.hasOwn(OTHER, exId || '') && OTHER[exId][0] === id ? OTHER[exId][1] : Object.hasOwn(PARTS, id) ? PARTS[id] : [0, null];
  const [from, to] = own ? [at ?? 0, till] : built;
  return { id, from, to: to !== null && to > from ? to : null, tall: TALL.has(id) || /^\/shorts\//.test(u.pathname) };
}
/** The same link with a different part to play. */
export function withPart(url, from, to) {
  const u = new URL(url);
  for (const k of ['t', 'start', 'end', 'time_continue']) u.searchParams.delete(k);
  u.hash = '';
  u.searchParams.set('t', `${from}s`);
  if (to !== null) u.searchParams.set('end', to);
  return u.href;
}
/** Seconds from a time someone typed: "1:05", "1.05", "65" or "1:02:03". Null if it isn't one. */
export function seconds(text) {
  const m = /^(?:(?:(\d{1,2})[:.])?(\d{1,3})[:.])?(\d{1,5})$/.exec(String(text).trim());
  return !m || (m[2] !== undefined && +m[3] > 59) || (m[1] !== undefined && +m[2] > 59) ? null : (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + +m[3];
}
export const PARTS_IDS = Object.keys(PARTS);
