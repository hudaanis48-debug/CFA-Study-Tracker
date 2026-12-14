import { STUDY_DAY_MINUTES, dateStreakReached, localISO, longestStreak } from './streaks.js';

// Date on which a running total (sorted by date) first reaches `target`.
function dateTotalReached(rows, valueOf, target) {
  let total = 0;
  for (const r of [...rows].sort((a, b) => a.date.localeCompare(b.date))) {
    total += Number(valueOf(r)) || 0;
    if (total >= target) return r.date;
  }
  return null;
}

const firstDate = (rows) => (rows.length ? [...rows].map((r) => r.date).sort()[0] : null);
const totalMinutes = (s) => s.sessions.reduce((a, x) => a + (Number(x.minutes) || 0), 0);
const totalQuestions = (s) => s.practice.reduce((a, x) => a + (Number(x.attempted) || 0), 0);

const streak = (n) => ({
  id: `streak-${n}`,
  group: 'streak',
  name: `${n}-day streak`,
  how: `Study at least ${STUDY_DAY_MINUTES} minutes a day for ${n} days in a row.`,
  progress: (s, best) => [Math.min(best, n), n, 'days'],
  earnedOn: (s) => dateStreakReached(s.sessions, n),
});

const hours = (h, name) => ({
  id: `hours-${h}`,
  group: 'hours',
  name,
  how: `Log ${h} hours of study in total.`,
  progress: (s) => [Math.min(Math.floor(totalMinutes(s) / 6) / 10, h), h, 'h'],
  earnedOn: (s) => dateTotalReached(s.sessions, (x) => x.minutes, h * 60),
});

const questions = (q) => ({
  id: `questions-${q}`,
  group: 'questions',
  name: `${q} questions`,
  how: `Attempt ${q} practice questions in total.`,
  progress: (s) => [Math.min(totalQuestions(s), q), q, 'questions'],
  earnedOn: (s) => dateTotalReached(s.practice, (x) => x.attempted, q),
});

export const BADGES = [
  streak(3),
  streak(7),
  streak(30),
  hours(10, 'First 10 hours'),
  hours(50, '50 hours'),
  hours(100, '100 hours'),
  {
    id: 'questions-first',
    group: 'questions',
    name: 'First practice set',
    how: 'Log your first set of practice questions.',
    progress: (s) => [Math.min(s.practice.length, 1), 1, 'set'],
    earnedOn: (s) => firstDate(s.practice),
  },
  questions(100),
  questions(500),
  {
    id: 'mock-first',
    group: 'mock',
    name: 'First mock exam',
    how: 'Record your first mock exam score.',
    progress: (s) => [Math.min(s.mocks.length, 1), 1, 'mock'],
    earnedOn: (s) => firstDate(s.mocks),
  },
  {
    id: 'topic-done',
    group: 'topic',
    name: 'First topic done',
    how: 'Mark a topic as Done on the Topics page.',
    progress: (s) => [Math.min(s.topics.filter((t) => t.status === 'Done').length, 1), 1, 'topic'],
    // Topic status has no history, so the date is the day it's first seen as Done.
    earnedOn: (s, today) => (s.topics.some((t) => t.status === 'Done') ? today : null),
  },
];

/**
 * Compare what the data qualifies for with what's already saved.
 * Returns only badges that are new: [{ id, date }]. Saved badges are never removed.
 */
export function findNewBadges(state, today = localISO(new Date())) {
  const earned = state.badges || {};
  const out = [];
  for (const b of BADGES) {
    if (earned[b.id]) continue;
    const date = b.earnedOn(state, today);
    if (date) out.push({ id: b.id, date: date > today ? today : date });
  }
  return out;
}

/** Longest streak ever: the saved best or what the log shows now, whichever is higher. */
export const bestStreak = (state) => Math.max(state.streakBest || 0, longestStreak(state.sessions));

export const badgeById = (id) => BADGES.find((b) => b.id === id);
