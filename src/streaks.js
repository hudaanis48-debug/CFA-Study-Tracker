// Streak logic. Pure functions, no React, so they're easy to test.
// Session dates are local calendar dates ("YYYY-MM-DD"), so the day
// changes at midnight in the user's own time zone.

/** Minutes of study needed in one day for it to count as a study day. */
export const STUDY_DAY_MINUTES = 30;

const pad = (n) => String(n).padStart(2, '0');
export const localISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Add whole calendar days to a "YYYY-MM-DD" string (DST-safe: uses local noon). */
export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return localISO(new Date(y, m - 1, d + n, 12));
}

/** Total minutes per date. Several logs on one day are added together. */
export function minutesByDate(sessions) {
  const map = {};
  for (const s of sessions) {
    if (!s?.date) continue;
    map[s.date] = (map[s.date] || 0) + (Number(s.minutes) || 0);
  }
  return map;
}

/** Sorted list of dates that reach the study-day threshold. */
export function studyDays(sessions, threshold = STUDY_DAY_MINUTES) {
  const byDate = minutesByDate(sessions);
  return Object.keys(byDate).filter((d) => byDate[d] >= threshold).sort();
}

/**
 * Current streak, counted back from today. Today isn't over yet, so if today
 * isn't a study day *yet* the streak still stands on yesterday. It resets to 0
 * once a whole day has passed without a study day.
 */
export function currentStreak(sessions, today = localISO(new Date()), threshold = STUDY_DAY_MINUTES) {
  const days = new Set(studyDays(sessions, threshold));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

/** Every run of consecutive study days: [{ start, end, length }]. */
export function streakRuns(sessions, threshold = STUDY_DAY_MINUTES) {
  const days = studyDays(sessions, threshold);
  const runs = [];
  for (const d of days) {
    const last = runs[runs.length - 1];
    if (last && addDays(last.end, 1) === d) {
      last.end = d;
      last.length++;
    } else runs.push({ start: d, end: d, length: 1 });
  }
  return runs;
}

export function longestStreak(sessions, threshold = STUDY_DAY_MINUTES) {
  return streakRuns(sessions, threshold).reduce((m, r) => Math.max(m, r.length), 0);
}

/** First date on which a streak reached `length` days, or null. */
export function dateStreakReached(sessions, length, threshold = STUDY_DAY_MINUTES) {
  const run = streakRuns(sessions, threshold).find((r) => r.length >= length);
  return run ? addDays(run.start, length - 1) : null;
}

/** Is today already a study day, and how many minutes are logged today? */
export function todayStatus(sessions, today = localISO(new Date()), threshold = STUDY_DAY_MINUTES) {
  const minutes = minutesByDate(sessions)[today] || 0;
  return { minutes, done: minutes >= threshold, needed: Math.max(0, threshold - minutes) };
}
