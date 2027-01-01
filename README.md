# Gym log

Workout timer, calorie estimates, shareable workouts, and charts for body weight, lifts and runs.

**Use it:** https://vavoss123.github.io/gym-log/

On Android, open that link in Chrome, then menu > Add to Home screen or Install app.
On iPhone, open it in Safari, then Share > Add to Home Screen.

- Run it on a computer: `npm start`, then open http://localhost:4173
- Test it: `npm test`
- Put it online: upload `index.html`, `styles.css`, `sw.js`, `manifest.webmanifest`, `js/` and `icons/` to any static host with https. There is no build step.
- After changing any file that's online, change `VERSION` in `sw.js`, or phones keep the old copy.

Data stays in the browser it was entered in. Shared workouts travel inside the link itself.
