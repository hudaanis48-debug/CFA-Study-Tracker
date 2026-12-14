import { BADGES, bestStreak } from '../badges.js';
import { currentStreak, STUDY_DAY_MINUTES } from '../streaks.js';
import { fmtDate } from '../utils.js';
import { BadgeIcon, FlameIcon } from './Icons.jsx';

const GROUPS = [
  ['streak', 'Streaks'],
  ['hours', 'Study hours'],
  ['questions', 'Practice questions'],
  ['mock', 'Mock exams'],
  ['topic', 'Topics'],
];

export default function Badges({ state }) {
  const earned = state.badges || {};
  const best = bestStreak(state);
  const count = BADGES.filter((b) => earned[b.id]).length;

  return (
    <div className="stack">
      <section className="card badges-head">
        <div>
          <h2>Badges</h2>
          <p className="muted small">
            {count} of {BADGES.length} earned. A study day is {STUDY_DAY_MINUTES}+ minutes logged on one date.
          </p>
        </div>
        <div className="streak-pair">
          <div><FlameIcon size={18} /> <strong>{currentStreak(state.sessions)}</strong> <span className="muted small">current</span></div>
          <div><strong>{best}</strong> <span className="muted small">longest</span></div>
        </div>
      </section>

      {GROUPS.map(([group, title]) => (
        <section key={group} className="card">
          <h2>{title}</h2>
          <div className="badge-grid">
            {BADGES.filter((b) => b.group === group).map((b) => {
              const date = earned[b.id];
              const [have, need, unit] = b.progress(state, best);
              return (
                <div key={b.id} className={date ? `badge-card earned g-${group}` : 'badge-card locked'}>
                  <div className="badge-medal" aria-hidden="true"><BadgeIcon group={group} size={26} /></div>
                  <div className="badge-text">
                    <strong>{b.name}</strong>
                    {date ? (
                      <span className="small earned-date">Earned {fmtDate(date)}</span>
                    ) : (
                      <>
                        <span className="small muted">{b.how}</span>
                        {need > 1 && (
                          <>
                            <div className="meter thin"><div className="meter-fill" style={{ width: `${(have / need) * 100}%` }} /></div>
                            <span className="small muted">{have} / {need} {unit}</span>
                          </>
                        )}
                      </>
                    )}
                  </div>
                  <span className="sr-only">{date ? 'Earned' : 'Locked'}</span>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
