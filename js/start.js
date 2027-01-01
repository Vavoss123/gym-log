// The app is made of many small files. If one doesn't arrive, nothing starts and the screen stays empty.
// So try again twice, then say what happened. Runs before everything else and depends on nothing.
(() => {
  const KEY = 'tries';
  let missing = false, going = false;
  addEventListener('error', (e) => {
    const at = e.target;
    if (going || !(at.id === 'main-script' || at.rel === 'stylesheet')) return;
    missing = true;
    let tries = 2;
    try { tries = Number(sessionStorage.getItem(KEY)) || 0; sessionStorage.setItem(KEY, tries + 1); } catch { /* can't count, so don't risk going round forever */ }
    if (tries < 2) { going = true; setTimeout(() => location.reload(), 300 * (tries + 1)); return; }
    if (at.rel) return; // plain-looking, but it works
    const box = document.createElement('div'), text = document.createElement('p'), again = document.createElement('button');
    box.className = 'stack'; again.className = 'btn';
    text.textContent = 'The app didn’t finish loading. Check your connection, then try again. Nothing you’ve saved is lost.';
    again.textContent = 'Try again'; again.onclick = () => location.reload();
    box.append(text, again); document.getElementById('app').replaceChildren(box);
  }, true);
  addEventListener('load', () => { if (!missing) try { sessionStorage.removeItem(KEY); } catch { /* nothing was counted */ } });
})();
