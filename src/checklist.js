// Exam-day checklist. Due dates are stored as "days before the exam", so they
// follow the exam date if it changes. Pure functions here; UI in components/Checklist.jsx.
import { addDays, localISO } from './streaks.js';
import { uid } from './data/topics.js';

/** The checklist becomes the main focus this many days before the exam. */
export const FOCUS_DAYS = 14;

const DEFAULTS = [
  ['Registration and documents', [
    ['Exam registration confirmed', 14],
    ['Admission ticket printed or saved', 10],
    ['Valid ID (check name matches registration)', 10],
    ['Check ID expiry date', 10],
  ]],
  ['Calculator', [
    ['Approved calculator (BA II Plus or HP 12C) ready', 7],
    ['Fresh battery or spare calculator', 7],
    ['Calculator settings checked (decimal places, mode)', 3],
  ]],
  ['Test center', [
    ['Test center address and route checked', 7],
    ['Travel time worked out, with a backup plan', 5],
    ['Plan to arrive early', 2],
    ['Know what items are not allowed inside', 3],
  ]],
  ['Last week revision', [
    ['Formula sheet reviewed', 2],
    ['Weak topics reviewed', 3],
    ['One last mock exam done', 5],
    ['Mistake review done', 3],
  ]],
  ['Day before', [
    ['Bag packed', 1],
    ['Alarm set', 1],
    ['Early sleep', 1],
    ['No new topics, only light revision', 1],
  ]],
  ['Exam morning', [
    ['Eat breakfast', 0],
    ['Documents and calculator in the bag', 0],
    ['Leave on time', 0],
  ]],
];

export const newItem = (text, daysBefore = null) => ({ id: uid(), text, daysBefore, done: false, note: '' });

export function buildChecklist() {
  return {
    groups: DEFAULTS.map(([name, items]) => ({ id: uid(), name, items: items.map(([t, d]) => newItem(t, d)) })),
  };
}

export const getChecklist = (state) => state.checklist || buildChecklist();

const toDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const daysBetween = (fromISO, toISO) => Math.round((toDate(toISO) - toDate(fromISO)) / 86400000);

/** Due date for an item, or null when there's no exam date or no due date. */
export function dueDate(item, examDate) {
  if (!examDate || item.daysBefore === null || item.daysBefore === undefined || item.daysBefore === '') return null;
  return addDays(examDate, -Number(item.daysBefore));
}

/** daysBefore for a date the user picked. */
export const daysBeforeFor = (pickedISO, examDate) => daysBetween(pickedISO, examDate);

/** 'none' | 'before' (more than FOCUS_DAYS out) | 'focus' (within FOCUS_DAYS) | 'past' */
export function examPhase(examDate, today = localISO(new Date())) {
  if (!examDate) return 'none';
  const left = daysBetween(today, examDate);
  if (left < 0) return 'past';
  return left <= FOCUS_DAYS ? 'focus' : 'before';
}

/** 'done' | 'overdue' | 'today' | 'upcoming' | 'nodate'. No red once the exam has passed. */
export function itemStatus(item, examDate, today = localISO(new Date())) {
  if (item.done) return 'done';
  const due = dueDate(item, examDate);
  if (!due) return 'nodate';
  if (examPhase(examDate, today) === 'past') return 'upcoming';
  if (due < today) return 'overdue';
  if (due === today) return 'today';
  return 'upcoming';
}

export function summary(checklist, examDate, today = localISO(new Date())) {
  const items = checklist.groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.name, groupId: g.id })));
  const status = (i) => itemStatus(i, examDate, today);
  const pending = items.filter((i) => !i.done);
  const next = pending
    .map((i) => ({ ...i, due: dueDate(i, examDate) }))
    .filter((i) => i.due)
    .sort((a, b) => a.due.localeCompare(b.due))[0] || null;
  return {
    total: items.length,
    done: items.length - pending.length,
    overdue: items.filter((i) => status(i) === 'overdue'),
    today: items.filter((i) => status(i) === 'today'),
    next,
  };
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (iso) => toDate(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

/** Black-and-white printable checklist (used on screen for printing and as a saved file). */
export function printableHTML(checklist, examDate, today = localISO(new Date())) {
  const left = examDate ? daysBetween(today, examDate) : null;
  const head = examDate
    ? `Exam: ${esc(toDate(examDate).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}${left >= 0 ? ` &middot; ${left} day${left === 1 ? '' : 's'} left` : ''}`
    : 'Exam date not set';
  const groups = checklist.groups.map((g) => `
    <section class="ps-group">
      <h2>${esc(g.name)} <span>${g.items.filter((i) => i.done).length}/${g.items.length}</span></h2>
      <ul>${g.items.map((i) => {
        const due = dueDate(i, examDate);
        return `<li><span class="ps-box">${i.done ? '&#10003;' : ''}</span><div><span class="ps-text">${esc(i.text)}</span>${due ? `<span class="ps-due">by ${esc(fmt(due))}</span>` : ''}${i.note ? `<div class="ps-note">${esc(i.note)}</div>` : ''}</div></li>`;
      }).join('')}</ul>
    </section>`).join('');
  return `<header class="ps-head"><h1>CFA exam day checklist</h1><p>${head}</p></header>${groups}`;
}

export const PRINT_CSS = `
.ps-head{border-bottom:2px solid #000;margin-bottom:14px;padding-bottom:6px}
.ps-head h1{font-size:20px;margin:0 0 2px}.ps-head p{margin:0;font-size:13px}
.ps-group{break-inside:avoid;margin-bottom:14px}
.ps-group h2{font-size:14px;margin:0 0 6px;display:flex;justify-content:space-between;border-bottom:1px solid #000;padding-bottom:2px}
.ps-group h2 span{font-weight:400}
.ps-group ul{list-style:none;margin:0;padding:0}
.ps-group li{display:flex;gap:10px;padding:4px 0;font-size:13px;border-bottom:1px dotted #999}
.ps-box{width:14px;height:14px;border:1.5px solid #000;flex:none;display:grid;place-items:center;font-size:12px;line-height:1;margin-top:1px}
.ps-due{margin-left:8px;font-size:11px;color:#333}
.ps-note{font-size:11px;font-style:italic;color:#333;margin-top:1px}
`;

export function standalonePrintFile(checklist, examDate) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>CFA exam day checklist</title>
<style>body{font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#000;background:#fff;max-width:720px;margin:24px auto;padding:0 16px}${PRINT_CSS}</style>
</head><body>${printableHTML(checklist, examDate)}<script>window.onload=function(){window.print()}<\/script></body></html>`;
}
