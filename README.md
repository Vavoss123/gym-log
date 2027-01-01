# Gym log

Plan your gym days, time your workouts, and watch your lifts, runs and body weight change.

**Use it:** https://vavoss123.github.io/gym-log/

On Android, open that link in Chrome, then menu > Add to Home screen or Install app.
On iPhone, open it in Safari, then Share > Add to Home Screen.

## What it does

- **Plans:** start a ready-made plan or build your own. Pick the days, times and length, and set the sets, reps and weight for every exercise. Run several plans at once and choose between their workouts on the days they share. Switch whenever you like: the old plan is saved with your place in it.
- **Workouts:** total timer, a break timer you can change, skip or turn off, moving figures that show the muscles working, and your own video links.
- **Treadmill:** time runs outside or on a treadmill, or add a treadmill run or walk to a workout. Log time, distance and incline; the incline counts towards calories.
- **Notes:** write on a workout, on any exercise, on a run, and after each session. Your last session's note is there the next time you train.
- **Muscles:** a front and back body map that heats up with what you've trained, for the last 7 days and all time, with a weekly score and a balance score.
- **Progress:** each workout is compared with the last one, with charts for lifts, runs and body weight.
- **Calendar:** see, move or skip gym days, and add them to Google Calendar or any app that opens calendar files. This is a copy: change your plan and the app reminds you to update it.
- **Reminders:** when a break is over, and on gym days. Phones can hold back reminders from web apps, so calendar alerts are the ones to rely on for exact times.
- **Sharing:** send a workout as a link. No accounts.

Calories are estimates. Data stays in the browser it was entered in, so save a backup now and then. Shared workouts travel inside the link itself, without your notes or history.

## For developers

- Run it: `npm start`, then open http://localhost:4173. Add `?sw` to the address to try offline use and reminders.
- Test it: `npm test`
- Put it online: upload `index.html`, `styles.css`, `sw.js`, `manifest.webmanifest`, `js/` and `icons/` to any static host with https. There is no build step.
- After changing any file that's online, change `VERSION` in `sw.js`, or phones keep the old copy.
