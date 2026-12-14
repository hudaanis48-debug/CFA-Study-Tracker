import { accuracyByTopic, assessTopic, fmtHours, todayISO } from './utils.js';
import { sendNotification } from './notify.js';

export function defaultReminders(settings) {
  const perDay = Math.max(0.5, Math.round(((settings?.weeklyTarget || 14) / 7) * 2) / 2);
  return { enabled: false, studyTime: '18:00', checkTime: '21:00', dailyGoal: perDay, goalAlert: true, fired: {} };
}

export const getReminders = (state) => ({ ...defaultReminders(state.settings), ...(state.reminders || {}) });

export const todayMinutes = (sessions) => {
  const t = todayISO();
  return sessions.filter((s) => s.date === t).reduce((a, s) => a + Number(s.minutes || 0), 0);
};

const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

function suggestion(state) {
  const acc = accuracyByTopic(state.practice);
  const top = state.topics
    .map((t) => ({ t, a: assessTopic(t, acc[t.id]) }))
    .sort((x, y) => Number(y.a.flagged) - Number(x.a.flagged) || y.a.score - x.a.score)[0];
  return top ? ` Suggested topic: ${top.t.name}.` : '';
}

// Decide which reminder (if any) is due now. Returns the new `fired` map, or null if nothing changed.
export function checkReminders(state, now = new Date()) {
  const r = getReminders(state);
  if (!r.enabled || !state.settings) return null;
  const today = todayISO();
  const time = hhmm(now);
  const done = todayMinutes(state.sessions);
  const goal = Number(r.dailyGoal || 0) * 60;
  const fired = { ...(r.fired || {}) };
  let msg = null;

  if (r.goalAlert && goal > 0 && done >= goal && fired.goal !== today) {
    fired.goal = today;
    fired.study = fired.check = today;
    msg = `Daily goal reached: ${fmtHours(done)} h studied today. Nice work.`;
  } else if (!state.timer && r.checkTime && time >= r.checkTime && fired.check !== today) {
    fired.check = today;
    fired.study = today;
    if (done < goal)
      msg = `You've studied ${fmtHours(done)} h of your ${r.dailyGoal} h goal today. ${fmtHours(goal - done)} h to go.`;
  } else if (!state.timer && r.studyTime && time >= r.studyTime && fired.study !== today) {
    fired.study = today;
    if (done < goal)
      msg = done === 0
        ? `Time to study. Today's goal is ${r.dailyGoal} h.${suggestion(state)}`
        : `Study reminder: ${fmtHours(done)} of ${r.dailyGoal} h done today.${suggestion(state)}`;
  } else {
    return null;
  }
  if (msg) sendNotification(msg);
  return fired;
}
