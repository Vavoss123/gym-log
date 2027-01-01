// Share codes: a workout or plan squeezed into letters and numbers, to paste into a message and then into the app.
// Everything is inside the code. Nothing is stored online.
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const LONG = [0, 2, 3, 5, 6, 7, 9, 10, 11]; // letters needed for this many bytes
const NAME = { w: 'GYMWORKOUT', p: 'GYMPLAN' };
const MAX = 200000;

/** Eight bytes at a time become eleven letters and numbers, so chat apps have no symbols to trip over. */
function letters(bytes) {
  let out = '';
  for (let at = 0; at < bytes.length; at += 8) {
    const part = bytes.subarray(at, at + 8);
    let n = 0n, s = '';
    for (const b of part) n = n * 256n + BigInt(b);
    for (let i = LONG[part.length]; i > 0; i--) { s = ABC[Number(n % 62n)] + s; n /= 62n; }
    out += s;
  }
  return out;
}
/** Back to bytes, or null if it can't be one of ours. */
function bytesOf(text) {
  const last = LONG.indexOf(text.length % 11);
  if (!text || last < 0) return null;
  const out = new Uint8Array(Math.floor(text.length / 11) * 8 + last);
  for (let at = 0, to = 0; at < text.length; at += 11) {
    const part = text.slice(at, at + 11), size = LONG.indexOf(part.length);
    let n = 0n;
    for (const c of part) n = n * 62n + BigInt(ABC.indexOf(c));
    if (n >= 256n ** BigInt(size)) return null;
    for (let i = size - 1; i >= 0; i--) { out[to + i] = Number(n & 255n); n >>= 8n; }
    to += size;
  }
  return out;
}
/** Runs bytes through a (de)compressor. Throws if they're damaged or there are more than `max`. */
async function through(bytes, stream, max = Infinity) {
  const read = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = [];
  for (let size = 0; ;) {
    const { done, value } = await read.read();
    if (done) return new Uint8Array(await new Blob(parts).arrayBuffer());
    if ((size += value.length) > max) { read.cancel().catch(() => {}); throw new Error('too big'); }
    parts.push(value);
  }
}
const open = (packed) => Uint8Array.from(atob(packed.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
function pack(bytes) { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''); }

/** kind is 'w' for a workout or 'p' for a plan, and packed is what encodeWorkout or encodePlan gave. */
export const toCode = async (kind, packed) => NAME[kind] + letters(await through(open(packed), new CompressionStream('deflate')));
/**
 * Finds a code in whatever was pasted: { kind, packed }, or null. 'deflate' carries a checksum, so a code with a letter missing is refused.
 * Some apps break long lines, so the next words are tried as part of it too.
 */
export async function fromCode(text) {
  for (const m of String(text).slice(0, MAX * 2).matchAll(/GYM(WORKOUT|PLAN)([0-9A-Za-z]+(?:\s+[0-9A-Za-z]+)*)/g)) {
    let code = '';
    for (const word of m[2].split(/\s+/).slice(0, 80)) {
      const bytes = bytesOf(code += word);
      if (bytes) try { return { kind: m[1] === 'PLAN' ? 'p' : 'w', packed: pack(await through(bytes, new DecompressionStream('deflate'), MAX)) }; } catch { /* not all of it yet */ }
    }
  }
  return null;
}
