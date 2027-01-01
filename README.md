# Gym log

Plan your gym days, time your workouts, and watch your lifts, runs and body weight change.

**Use it:** https://vavoss123.github.io/gym-log/

On Android, open that link in Chrome, then menu > Add to Home screen or Install app.
On iPhone, open it in Safari, then Share > Add to Home Screen.

## What it does

- **Plans:** start a ready-made plan or build your own. Pick the days, times and length, and set the sets, reps and weight for every exercise. Run several plans at once and choose between their workouts on the days they share. Switch whenever you like: the old plan is saved with your place in it. Every ready-made plan has its own link, and some open only from it.
- **Playlists:** add a Spotify, YouTube Music or other playlist link to a plan and open it from the plan or during a workout. The link stays on your phone.
- **Workouts:** total timer, a break timer you can set to any length, skip or turn off, moving figures that show the muscles working, and a how-to video for many exercises. Supersets run back to back with one shared break. Barbell lifts come with warm-up sets and a picture of which plates to load.
- **Videos:** play inside the app, on repeat, and only the part that shows you the exercise. Add your own YouTube link and choose which part plays. The sound starts off so your music keeps going.
- **Lock:** tap the padlock during a workout or run and the screen ignores taps until you slide it across.
- **Change it as you go:** replace, skip or add an exercise during a workout. Only that session changes, and you can put a skipped one back. Fix a finished workout later if you typed something wrong.
- **Bests:** see when you beat your best, and get a suggested weight based on your last few sessions. It's a guide, so go by how you feel.
- **GPS runs:** live distance, pace right now, and the hill you’re on. A chart shows which parts were quicker or slower than your average, with the hills underneath, during the run and afterwards. Your route is coloured the same way, with a time for each km. Get a buzz when you reach the distance you set. Your route stays on your phone. In a browser the app has to stay open on screen while you run, so lock it with the padlock. The iPhone app keeps measuring with the phone locked.
- **Treadmill:** time runs outside or on a treadmill, or add a treadmill run or walk to a workout. Log time, distance and incline; the incline counts towards calories.
- **Notes:** write on a workout, on any exercise, on a run, and after each session. Your last session's note is there the next time you train.
- **Muscles:** a front and back body map that heats up with what you've trained, for the last 7 days and all time, with a weekly score and a balance score.
- **Progress:** graphs of your overall strength, endurance and cardio since you started, next to your body weight. Track your waist, hips, chest, arms, thighs and calves too, and save or send a picture of each month. Each workout is also compared with the last one, with charts for every lift and your runs.
- **Calendar:** see, move or skip gym days, and add them to Google Calendar or any app that opens calendar files. This is a copy: change your plan and the app reminds you to update it.
- **Reminders:** a message drops down when a break is over or you reach your distance, and your phone notifies you if you're in another app. You also get one on gym days. Phones can hold back reminders from web apps, so calendar alerts are the ones to rely on for exact times.
- **Supplements:** add what you take, how many, when, and a link to where you get it. You get a reminder each time, and tick it off on the Today screen, which counts how many you’ve had. Add the times to your calendar if your phone holds back reminders.
- **Sharing:** turn a workout, or a whole plan you made, into a code. Send it to a friend, who pastes it into the app. No accounts, and nothing is stored online. Ready-made plans have short links.
- **Backup:** save everything to a file and bring it back on any phone. The app reminds you every few weeks.
- **Updates:** when there's a new version, a bar at the bottom says so. Tap it to update. It waits until your workout is over, and nothing you've saved is lost.

Calories are estimates. Data stays in the browser it was entered in, so save a backup now and then. Shared workouts and plans travel inside the code itself, without your history, and with your notes only if you choose to include them. Videos come from YouTube when you tap one.

## For developers

- Run it: `npm start`, then open http://localhost:4173. Add `?sw` to the address to try offline use and reminders.
- Test it: `npm test`
- Put it online: upload `index.html`, `styles.css`, `sw.js`, `manifest.webmanifest`, `js/` and `icons/` to any static host with https. There is no build step.
- After changing any file that's online, change `VERSION` in `sw.js`, or phones keep the old copy.
