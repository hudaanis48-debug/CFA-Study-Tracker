// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentStreak, longestStreak, studyDays, addDays, localISO, STUDY_DAY_MINUTES, dateStreakReached } from '../src/streaks.js';
import { findNewBadges } from '../src/badges.js';

const s = (date, minutes) => ({ id: date + minutes + Math.random(), date, minutes, topicId: 't' });
const TODAY = '2026-11-28';

test('threshold is 30 minutes', () => assert.equal(STUDY_DAY_MINUTES, 30));

test('normal days: consecutive study days build the streak', () => {
  const log = [s('2026-11-26', 45), s('2026-11-27', 30), s(TODAY, 60)];
  assert.equal(currentStreak(log, TODAY), 3);
  assert.equal(longestStreak(log), 3);
});

test('today not logged yet: streak still stands on yesterday', () => {
  const log = [s('2026-11-26', 45), s('2026-11-27', 40)];
  assert.equal(currentStreak(log, TODAY), 2);
});

test('missed day: current resets to 0, longest stays', () => {
  const log = [s('2026-11-24', 45), s('2026-11-25', 45), s('2026-11-26', 45)]; // nothing on 27th
  assert.equal(currentStreak(log, TODAY), 0);
  assert.equal(longestStreak(log), 3);
});

test('missed day in the middle: new streak starts after the gap', () => {
  const log = [s('2026-11-20', 60), s('2026-11-21', 60), s('2026-11-22', 60), s('2026-11-23', 60), s('2026-11-25', 60), s('2026-11-26', 60), s('2026-11-27', 60), s(TODAY, 60)].filter(x => x.date !== '2026-11-24');
  assert.equal(currentStreak(log, TODAY), 4);
  assert.equal(longestStreak(log), 4);
});

test('a day under 30 minutes counts as missed', () => {
  const log = [s('2026-11-26', 60), s('2026-11-27', 29), s(TODAY, 60)];
  assert.equal(currentStreak(log, TODAY), 1);
});

test('two logs on the same day are added together', () => {
  const log = [s('2026-11-27', 15), s('2026-11-27', 20), s(TODAY, 30)];
  assert.deepEqual(studyDays(log), ['2026-11-27', TODAY]);
  assert.equal(currentStreak(log, TODAY), 2);
});

test('two logs on the same day count as one day, not two', () => {
  const log = [s(TODAY, 40), s(TODAY, 50)];
  assert.equal(currentStreak(log, TODAY), 1);
  assert.equal(longestStreak(log), 1);
});

test('two short logs that stay under 30 do not count', () => {
  const log = [s(TODAY, 10), s(TODAY, 15)];
  assert.equal(currentStreak(log, TODAY), 0);
});

test('month, year and DST boundaries step one calendar day', () => {
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-08', 1), '2026-03-09'); // US DST start
  assert.equal(addDays('2026-11-01', 1), '2026-11-02'); // US DST end
  assert.equal(addDays('2026-03-29', 1), '2026-03-30'); // EU DST start
  const log = [s('2026-03-28', 30), s('2026-03-29', 30), s('2026-03-30', 30)];
  assert.equal(currentStreak(log, '2026-03-30'), 3);
});

test('local date is used, not UTC (11:30 pm local stays on the same day)', () => {
  const lateNight = new Date(2026, 10, 28, 23, 30); // local time
  assert.equal(localISO(lateNight), '2026-11-28');
  const justAfterMidnight = new Date(2026, 10, 29, 0, 5);
  assert.equal(localISO(justAfterMidnight), '2026-11-29');
});

test('streak badge date = day the streak first reached the length', () => {
  const log = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04'].map((d) => s(d, 30));
  assert.equal(dateStreakReached(log, 3), '2026-11-03');
});

test('badges come from existing data with the date earned; saved ones are not re-awarded', () => {
  const state = {
    sessions: [s('2026-11-01', 300), s('2026-11-02', 360), s('2026-11-03', 30)],
    practice: [{ date: '2026-11-02', attempted: 60, correct: 40 }, { date: '2026-11-05', attempted: 50, correct: 30 }],
    mocks: [{ date: '2026-11-10', score: 60 }],
    topics: [{ status: 'Done' }],
    badges: {},
  };
  const got = Object.fromEntries(findNewBadges(state, TODAY).map((b) => [b.id, b.date]));
  assert.deepEqual(got, {
    'streak-3': '2026-11-03',
    'hours-10': '2026-11-02',
    'questions-first': '2026-11-02',
    'questions-100': '2026-11-05',
    'mock-first': '2026-11-10',
    'topic-done': TODAY,
  });
  assert.equal(findNewBadges({ ...state, badges: got }, TODAY).length, 0);
});
