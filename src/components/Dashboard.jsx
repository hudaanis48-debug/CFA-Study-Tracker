import {
  daysUntil, fmtDate, fmtHours, minutesByTopic, overallProgress, weekStartISO,
  accuracyByTopic, assessTopic, topicProgress,
} from '../utils.js';
import { getReminders, todayMinutes } from '../reminders.js';
import { currentStreak, todayStatus, STUDY_DAY_MINUTES } from '../streaks.js';
import { BADGES, bestStreak } from '../badges.js';
import { FlameIcon, BadgeIcon } from './Icons.jsx';
import { examPhase, getChecklist, summary as checklistSummary } from '../checklist.js';

export default function Dashboard({ state, goTo }) {
  const { settings, sessions, topics, practice, mocks } = state;
  const days = daysUntil(settings.examDate);
  const totalMin = sessions.reduce((a, s) => a + Number(s.minutes || 0), 0);
  const wk = weekStartISO();
  const weekMin = sessions.filter((s) => s.date >= wk).reduce((a, s) => a + Number(s.minutes || 0), 0);
  const weekPct = settings.weeklyTarget ? Math.min(100, (weekMin / 60 / settings.weeklyTarget) * 100) : 0;
  const progress = overallProgress(topics);
  const byTopic = minutesByTopic(sessions);
  const acc = accuracyByTopic(practice);
  const focus = topics
    .map((t) => ({ t, a: assessTopic(t, acc[t.id]) }))
    .filter((x) => x.a.flagged)
    .sort((x, y) => y.a.score - x.a.score)
    .slice(0, 3);
  const lastMock = [...mocks].sort((a, b) => b.date.localeCompare(a.date))[0];
  const today = todayMinutes(sessions);
  const dailyGoal = getReminders(state).dailyGoal;
  const streak = currentStreak(sessions);
  const best = bestStreak(state);
  const ts = todayStatus(sessions);
  const earned = Object.entries(state.badges || {}).sort((a, b) => b[1].localeCompare(a[1]));
  const phase = examPhase(settings.examDate);
  const cl = phase === 'focus' ? checklistSummary(getChecklist(state), settings.examDate) : null;
  const totalQ = practice.reduce((a, p) => a + Number(p.attempted || 0), 0);

  return (
    <div className="stack">
      {cl && (
        <section className={cl.overdue.length ? 'card exam-card overdue' : 'card exam-card'}>
          <div className="exam-card-main">
            <div>
              <h2>Exam checklist</h2>
              <p className="small muted">
                {days === 0 ? 'Exam day. ' : `${days} day${days === 1 ? '' : 's'} to go. `}
                {cl.done} of {cl.total} done
                {cl.overdue.length > 0 && <strong className="danger-text"> · {cl.overdue.length} overdue</strong>}
                {cl.today.length > 0 && <> · {cl.today.length} due today</>}
                {!cl.overdue.length && !cl.today.length && cl.next && <> · next: {cl.next.text}</>}
              </p>
            </div>
            <button className="btn primary" onClick={() => goTo('checklist')}>Open checklist</button>
          </div>
          <div className="meter thin"><div className="meter-fill" style={{ width: `${cl.total ? (cl.done / cl.total) * 100 : 0}%` }} /></div>
        </section>
      )}
      <section className="kpis">
        <div className="card kpi">
          <div className="kpi-label">Days to exam</div>
          <div className="kpi-value">{days === null ? '—' : days < 0 ? 'Past' : days}</div>
          <div className="kpi-sub">{fmtDate(settings.examDate)}</div>
        </div>
        <div className="card kpi">
          <div className="kpi-label">Total hours studied</div>
          <div className="kpi-value">{fmtHours(totalMin)}</div>
          <div className="kpi-sub">{sessions.length} sessions</div>
        </div>
        <div className="card kpi">
          <div className="kpi-label">This week</div>
          <div className="kpi-value">
            {fmtHours(weekMin)}
            <span className="kpi-of"> / {settings.weeklyTarget} h</span>
          </div>
          <div className="meter" aria-label={`${weekPct.toFixed(0)}% of weekly target`}>
            <div className="meter-fill" style={{ width: `${weekPct}%` }} />
          </div>
          <div className="kpi-sub">Today {fmtHours(today)} / {dailyGoal} h</div>
        </div>
        <div className="card kpi">
          <div className="kpi-label">Overall progress</div>
          <div className="kpi-value">{progress.toFixed(0)}%</div>
          <div className="meter">
            <div className="meter-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="kpi-sub">weighted by exam weight</div>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2>Topics</h2>
            <button className="btn link" onClick={() => goTo('topics')}>Manage →</button>
          </div>
          <ul className="bars">
            {topics.map((t) => (
              <li key={t.id}>
                <div className="bar-row">
                  <span className="bar-name">{t.name}</span>
                  <span className="muted small">{fmtHours(byTopic[t.id] || 0)} h · {t.status}</span>
                </div>
                <div className="meter thin">
                  <div className="meter-fill" style={{ width: `${topicProgress(t) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="stack">
          <section className="card streak-card">
            <div className="streak-main">
              <span className={streak ? 'flame on' : 'flame'}><FlameIcon size={26} /></span>
              <div>
                <div className="kpi-value">{streak}<span className="kpi-of"> day{streak === 1 ? '' : 's'}</span></div>
                <div className="kpi-label">Current streak</div>
              </div>
              <div className="streak-best">
                <div className="kpi-value sm">{best}</div>
                <div className="kpi-label">Longest</div>
              </div>
            </div>
            <p className="small muted streak-hint">
              {ts.done
                ? 'Today counts. Nice work.'
                : ts.minutes > 0
                  ? `${ts.needed} more min today to count it (${STUDY_DAY_MINUTES} min = 1 study day).`
                  : `Log ${STUDY_DAY_MINUTES}+ min today to ${streak ? 'keep the streak going' : 'start a streak'}.`}
            </p>
            <button className="badge-strip" onClick={() => goTo('badges')}>
              <span className="small"><strong>{earned.length}</strong> of {BADGES.length} badges</span>
              <span className="mini-medals">
                {earned.slice(0, 5).map(([id]) => {
                  const b = BADGES.find((x) => x.id === id);
                  return b ? <span key={id} className={`mini-medal g-${b.group}`} title={b.name}><BadgeIcon group={b.group} size={14} /></span> : null;
                })}
              </span>
              <span className="small link-text">View →</span>
            </button>
          </section>
          <section className="card">
            <div className="card-head">
              <h2>Focus next</h2>
              <button className="btn link" onClick={() => goTo('focus')}>See all →</button>
            </div>
            {focus.length === 0 ? (
              <p className="muted">No weak areas flagged. Keep logging confidence and practice questions.</p>
            ) : (
              <ol className="focus-mini">
                {focus.map(({ t, a }) => (
                  <li key={t.id}>
                    <strong>{t.name}</strong>
                    <span className="muted small">{a.reasons.join(' · ')}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <section className="card mini-stats">
            <div>
              <div className="kpi-label">Practice questions</div>
              <div className="kpi-value sm">{totalQ}</div>
            </div>
            <div>
              <div className="kpi-label">Latest mock</div>
              <div className="kpi-value sm">{lastMock ? `${lastMock.score}%` : '—'}</div>
            </div>
            <button className="btn primary" onClick={() => goTo('timer')}>Start studying</button>
          </section>
        </div>
      </div>
    </div>
  );
}
