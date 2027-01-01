// A playlist link on a plan, and how to open it in the app it belongs to.
// [name, website, Android app]. With an Android app named, its link opens there and falls back to the website.
const APPS = [
  ['Spotify', /^(open\.spotify\.com|spotify\.link|spotify\.app\.link)$/, 'com.spotify.music'], ['YouTube Music', /^music\.youtube\.com$/, 'com.google.android.apps.youtube.music'], ['YouTube', /^((www|m)\.)?youtube\.com$|^youtu\.be$/, 'com.google.android.youtube'],
  ['Apple Music', /^(geo\.)?music\.apple\.com$/], ['Amazon Music', /^music\.amazon\.[a-z.]+$/], ['Deezer', /^(www\.)?deezer\.com$|^link\.deezer\.com$|^deezer\.page\.link$/], ['TIDAL', /^((www|listen)\.)?tidal\.com$/], ['SoundCloud', /^((www|m|on)\.)?soundcloud\.com$/],
];
/** The link in whatever was pasted: a web address, a "listen to this" message, or a spotify: code. '' if there isn't one. */
export function cleanMusic(v) {
  if (typeof v !== 'string' || v.length > 2000) return '';
  const code = /\bspotify:(playlist|album|artist|track|show|episode):([A-Za-z0-9]{10,40})\b/.exec(v);
  if (code) return `https://open.spotify.com/${code[1]}/${code[2]}`;
  const text = /https?:\/\/[^\s<>"]+/i.exec(v)?.[0] ?? (/^[\w-]+(\.[\w-]+)+\/\S+$/.test(v.trim()) ? 'https://' + v.trim() : '');
  try { const u = new URL(text); u.protocol = 'https:'; return u.hostname.includes('.') && !u.username && u.href.length <= 500 ? u.href : ''; } catch { return ''; }
}
/** { name, href } for a saved link: the music app's name, or '' for a site it doesn't know. */
export function musicApp(url, android = false) {
  const u = new URL(url), [name = '', , pkg] = APPS.find(([, site]) => site.test(u.hostname)) || [];
  return { name, href: android && pkg ? `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=${pkg};S.browser_fallback_url=${encodeURIComponent(url)};end` : url };
}
