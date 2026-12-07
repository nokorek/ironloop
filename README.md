# Ironloop

A free, offline workout tracker you install on your Android home screen (a PWA).
No account, no server, no ads. Everything is stored on your phone in IndexedDB.

React + TypeScript + Vite · dark mode · kg and km · works offline.

## Deploy free on GitHub Pages (step by step)

You need a free GitHub account (https://github.com/signup) and Git installed on your PC.

1. **Create the repo.** On GitHub click **New repository**. Name it e.g. `ironloop`, keep it **Public**
   (free Pages needs public on a free account), do **not** add a README. Click **Create repository**.
2. **Push this folder.** In PowerShell, inside this `Ironloop` folder:
   ```powershell
   git init -b main
   git add .
   git commit -m "Ironloop"
   git remote add origin https://github.com/YOUR-USERNAME/ironloop.git
   git push -u origin main
   ```
3. **Turn on Pages.** In the repo go to **Settings → Pages → Build and deployment → Source** and choose
   **GitHub Actions**.
4. **Wait ~1–2 minutes.** Open the **Actions** tab. The *Deploy to GitHub Pages* run builds, tests and publishes.
   When it is green, your app is live at `https://YOUR-USERNAME.github.io/ironloop/`.
   (Every future `git push` to `main` redeploys automatically.)
5. **Install on Android.** Open that URL in **Chrome** on your phone → menu **⋮ → Install app**
   (or *Add to Home screen*). Open it once with internet so it can cache itself, then it works fully offline.

The app uses relative paths (`base: './'`), so it works under any repo name.

## Your data

* Stored only on the phone. Uninstalling the app or clearing Chrome's site data **deletes it**.
* **Me → Export everything as JSON** makes a full backup. **Restore from JSON backup** puts it back (also on a new phone).
* **Me → Export workouts as CSV** gives a Hevy-style CSV you can open in Excel/Sheets.
* Backing up once a week is a good habit.

## Import from Hevy

In Hevy: **Profile → Settings → Export & Import Data → Export Workouts** (CSV). Move the file to your phone, then in
Ironloop: **Me → Import Hevy workouts (CSV)**. Workouts, sets, set types (warm-up / drop / failure), RPE, notes,
supersets, distance and duration are mapped. Exercises that match the built-in library (or common Hevy names) are
linked; unknown ones become custom exercises. Importing the same file twice skips what is already there.

## Features

* Log sets with weight / reps / RPE, "previous" column, pre-filled from last time, 1-tap complete
* Set types (warm-up, normal, drop, failure), supersets, notes, rest timer per exercise (vibration + beep)
* Bodyweight, weighted bodyweight, duration and distance exercises
* Routines + folders, rep ranges, rest per exercise, ~65 built-in exercises with form cues, unlimited custom ones
* Pre-loaded **UL Infinity** loop (Upper A → Lower A → Upper B → Lower B → …) + abs routine
* Stats: per-exercise graphs (heaviest, e1RM, best set volume, total reps), PRs with 🏆 alerts, sets per muscle per
  week, muscle distribution + body heatmap, weekly/monthly volume, monthly report, calendar, streaks, heatmap
* Body weight and measurements with graphs
* Auto progression, warm-up calculator, plate calculator (20 kg bar), deload every 4th week,
  friendly failure warning, **Copy for AI coach**

## Develop

```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (maths, progression, Hevy import/export)
npm run build      # type-check + production build into dist/
npm run icons      # regenerate the PNG icons from public/icon.svg
```
