import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChecklist, dueDate, examPhase, itemStatus, summary, daysBeforeFor, printableHTML, FOCUS_DAYS } from '../src/checklist.js';

const TODAY = '2026-11-28';
const find = (cl, text) => cl.groups.flatMap((g) => g.items).find((i) => i.text === text);

test('default list: 6 groups, 22 items, all unticked', () => {
  const cl = buildChecklist();
  assert.deepEqual(cl.groups.map((g) => g.items.length), [4, 3, 4, 4, 4, 3]);
  assert.ok(cl.groups.flatMap((g) => g.items).every((i) => !i.done));
});

test('default due dates follow the exam date (documents 10 days before, bag 1 day before)', () => {
  const cl = buildChecklist();
  assert.equal(dueDate(find(cl, 'Admission ticket printed or saved'), '2027-02-18'), '2027-02-08');
  assert.equal(dueDate(find(cl, 'Bag packed'), '2027-02-18'), '2027-02-17');
  assert.equal(dueDate(find(cl, 'Eat breakfast'), '2027-02-18'), '2027-02-18');
  // Moving the exam date moves the due date with it.
  assert.equal(dueDate(find(cl, 'Bag packed'), '2027-05-20'), '2027-05-19');
});

test('no exam date: no due dates, nothing overdue, phase none', () => {
  const cl = buildChecklist();
  assert.equal(examPhase(null, TODAY), 'none');
  assert.equal(dueDate(find(cl, 'Bag packed'), null), null);
  const s = summary(cl, null, TODAY);
  assert.equal(s.overdue.length, 0);
  assert.equal(s.today.length, 0);
  assert.equal(s.next, null);
  assert.ok(cl.groups.flatMap((g) => g.items).every((i) => itemStatus(i, null, TODAY) === 'nodate'));
});

test('exam date in the past: phase past, nothing shown as overdue', () => {
  const cl = buildChecklist();
  assert.equal(examPhase('2026-11-01', TODAY), 'past');
  const s = summary(cl, '2026-11-01', TODAY);
  assert.equal(s.overdue.length, 0);
  assert.equal(s.today.length, 0);
});

test('exam date tomorrow: day-before items due today, earlier ones overdue, morning items upcoming', () => {
  const cl = buildChecklist();
  const exam = '2026-11-29';
  assert.equal(examPhase(exam, TODAY), 'focus');
  const s = summary(cl, exam, TODAY);
  assert.deepEqual(s.today.map((i) => i.text), ['Bag packed', 'Alarm set', 'Early sleep', 'No new topics, only light revision']);
  assert.equal(s.overdue.length, 22 - 4 - 3); // everything due 2+ days before
  assert.equal(itemStatus(find(cl, 'Eat breakfast'), exam, TODAY), 'upcoming');
  // Ticking an overdue item clears it.
  find(cl, 'Exam registration confirmed').done = true;
  assert.equal(summary(cl, exam, TODAY).overdue.length, 14);
});

test('focus window starts 14 days out', () => {
  assert.equal(FOCUS_DAYS, 14);
  assert.equal(examPhase('2026-12-12', TODAY), 'focus'); // 14 days
  assert.equal(examPhase('2026-12-13', TODAY), 'before'); // 15 days
  assert.equal(examPhase(TODAY, TODAY), 'focus'); // exam day
});

test('editing a default item keeps its tick; deleting removes it from counts', () => {
  const cl = buildChecklist();
  const item = find(cl, 'Alarm set');
  item.done = true;
  item.text = 'Two alarms set (phone + clock)';
  item.note = 'Set for 6:00';
  item.daysBefore = daysBeforeFor('2027-02-16', '2027-02-18');
  assert.equal(item.daysBefore, 2);
  assert.equal(find(cl, 'Two alarms set (phone + clock)').done, true);
  assert.equal(summary(cl, '2027-02-18', TODAY).done, 1);

  const g = cl.groups.find((x) => x.name === 'Calculator');
  g.items = g.items.filter((i) => i.text !== 'Fresh battery or spare calculator');
  const s = summary(cl, '2027-02-18', TODAY);
  assert.equal(s.total, 21);
  assert.equal(s.done, 1);
});

test('print layout escapes user text and shows ticks and notes', () => {
  const cl = buildChecklist();
  const i = find(cl, 'Bag packed');
  i.done = true; i.note = 'Pencils <2>';
  const html = printableHTML(cl, '2027-02-18', TODAY);
  assert.ok(html.includes('Pencils &lt;2&gt;'));
  assert.ok(html.includes('&#10003;'));
  assert.ok(html.includes('82 days left'));
});
