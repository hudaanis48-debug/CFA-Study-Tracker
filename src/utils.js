import { STATUS_PROGRESS } from './data/topics.js';

export const STORAGE_KEY = 'cfa-study-tracker:v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked — nothing we can do */
  }
}

export const todayISO = () => {
  const d = new Date();
  return toISO(d);
};

export const toISO = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// Parse a YYYY-MM-DD string as a local date (avoids UTC off-by-one).
export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function daysUntil(iso) {
  if (!iso) return null;
  const today = parseISO(todayISO());
  return Math.round((parseISO(iso) - today) / 86400000);
}

// Monday of the current week.
export function weekStartISO(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return toISO(d);
}

export const fmtHours = (minutes) => {
  const h = minutes / 60;
  return h >= 10 ? h.toFixed(0) : h.toFixed(1);
};

export const fmtDate = (iso) =>
  parseISO(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function minutesByTopic(sessions) {
  const map = {};
  for (const s of sessions) map[s.topicId] = (map[s.topicId] || 0) + Number(s.minutes || 0);
  return map;
}

export function accuracyByTopic(practice) {
  const map = {};
  for (const p of practice) {
    const m = (map[p.topicId] ||= { attempted: 0, correct: 0 });
    m.attempted += Number(p.attempted || 0);
    m.correct += Number(p.correct || 0);
  }
  for (const k of Object.keys(map)) {
    const m = map[k];
    m.accuracy = m.attempted > 0 ? (m.correct / m.attempted) * 100 : null;
  }
  return map;
}

export const weightMid = (t) => (Number(t.weightMin || 0) + Number(t.weightMax || 0)) / 2;

// Progress of one topic, 0..1. Uses the status, but if readings exist and more of
// them are ticked off than the status implies, the readings win.
export function topicProgress(t) {
  const fromStatus = STATUS_PROGRESS[t.status] ?? 0;
  if (t.status === 'Done') return 1;
  if (!t.readings?.length) return fromStatus;
  const fromReadings = t.readings.filter((r) => r.done).length / t.readings.length;
  return Math.max(fromStatus, fromReadings * 0.9);
}

// Exam-weighted overall progress, 0..100.
export function overallProgress(topics) {
  const total = topics.reduce((a, t) => a + (weightMid(t) || 1), 0);
  if (!total) return 0;
  const done = topics.reduce((a, t) => a + (weightMid(t) || 1) * topicProgress(t), 0);
  return (done / total) * 100;
}

export const LOW_CONFIDENCE = 2; // ≤ this is flagged
export const LOW_ACCURACY = 70; // < this % is flagged
export const MIN_QUESTIONS = 10; // need this many attempts before accuracy counts

// Weakness score 0..1 (higher = needs more attention) plus human-readable reasons.
export function assessTopic(t, acc) {
  const conf = Number(t.confidence || 0); // 0 = not rated
  const confGap = conf ? (5 - conf) / 4 : 0.5;
  const hasAcc = acc && acc.attempted >= MIN_QUESTIONS && acc.accuracy !== null;
  const accGap = hasAcc ? Math.max(0, (100 - acc.accuracy) / 100) : 0.5; // unknown = middling
  const reasons = [];
  if (!conf) reasons.push('Confidence not rated');
  else if (conf <= LOW_CONFIDENCE) reasons.push(`Low confidence (${conf}/5)`);
  if (hasAcc && acc.accuracy < LOW_ACCURACY) reasons.push(`Low accuracy (${acc.accuracy.toFixed(0)}%)`);
  if (!acc || acc.attempted === 0) reasons.push('No practice questions yet');
  else if (!hasAcc) reasons.push(`Only ${acc.attempted} questions so far`);
  // Weight matters: a weak 15–20% topic outranks a weak 5–8% one.
  const weightFactor = 0.75 + Math.min(weightMid(t), 35) / 70;
  const score = (confGap * 0.5 + accGap * 0.5) * weightFactor;
  const flagged = (conf > 0 && conf <= LOW_CONFIDENCE) || (hasAcc && acc.accuracy < LOW_ACCURACY);
  return { score, reasons, flagged, accuracy: hasAcc ? acc.accuracy : null };
}

export function topicName(topics, id) {
  return topics.find((t) => t.id === id)?.name ?? '(deleted topic)';
}
