# CFA Study Tracker

A small React + Vite app for tracking CFA exam prep. No backend: everything is saved in your browser's `localStorage`. Use **Settings → Export backup** to move data between devices.

## Run

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/` that you can open from any static host.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` runs the tests, builds the app and publishes it on every push to `main`.

1. Push this project to a GitHub repository.
2. In the repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main`, or run the workflow from the **Actions** tab. The site will be at `https://<your-username>.github.io/<repo-name>/`.

Your study data stays in each browser's localStorage, so moving from another copy of the app starts empty. Use **Settings → Export backup** on the old copy and **Import** on the new one.

## Features

- **Setup:** pick your level, exam date and weekly hour target. The app loads that level's topic areas and exam weight ranges. Level I also loads its learning modules as readings.
- **Dashboard:** days to the exam, total hours, hours this week against your target, and overall progress weighted by exam weight.
- **Topics:** status, confidence (1–5), hours spent (from the log), editable weights, and readings you can tick off. You can add, rename, reorder or delete topics and readings.
- **Study log:** add, edit, delete and filter sessions.
- **Timer:** a start/stop timer that keeps running across page reloads and saves the session to the log when you stop it.
- **Practice:** questions attempted and correct per topic, with accuracy per topic.
- **Focus next:** topics with confidence ≤ 2, or accuracy under 70% after at least 10 questions, are flagged and ranked. The ranking also takes exam weight into account.
- **Mock exams:** score history and a line chart with an adjustable target line.
- **Streaks & badges:** a study day is 30+ minutes logged on one local date (`STUDY_DAY_MINUTES` in `src/streaks.js`). The Dashboard shows the current and longest streak, and the Badges tab shows all 11 badges. Badges are worked out from your existing log and saved with the date you earned them.
- **Exam checklist:** 22 default items in 6 groups, all editable. Due dates are stored as days before the exam, so they move if the exam date changes. In the last 14 days (`FOCUS_DAYS` in `src/checklist.js`), the app opens on the checklist and the Dashboard shows a reminder card. **Print checklist** gives a black-and-white layout.
- **Reminders and dark mode:** see Settings.

Run the tests (streaks, badges, checklist) with `npm test`.

The thresholds are in `src/utils.js`, and the default topic lists are in `src/data/topics.js`.
