import { accuracyByTopic, assessTopic, fmtHours, minutesByTopic, LOW_ACCURACY, LOW_CONFIDENCE, MIN_QUESTIONS } from '../utils.js';
import Confidence from './Confidence.jsx';

export default function FocusNext({ state, update }) {
  const acc = accuracyByTopic(state.practice);
  const mins = minutesByTopic(state.sessions);
  const ranked = state.topics
    .map((t) => ({ t, a: assessTopic(t, acc[t.id]) }))
    .sort((x, y) => Number(y.a.flagged) - Number(x.a.flagged) || y.a.score - x.a.score);
  const flagged = ranked.filter((r) => r.a.flagged).length;

  const setConf = (id, confidence) =>
    update('topics', (ts) => ts.map((t) => (t.id === id ? { ...t, confidence } : t)));

  return (
    <section className="card">
      <div className="card-head">
        <h2>Focus next</h2>
        <span className="muted small">{flagged} weak area{flagged === 1 ? '' : 's'} flagged</span>
      </div>
      <p className="muted small">
        Flagged when confidence is {LOW_CONFIDENCE} or lower, or accuracy is under {LOW_ACCURACY}% (after at
        least {MIN_QUESTIONS} questions). Ranked by how weak the topic is, scaled by its exam weight.
      </p>
      <ol className="focus-list">
        {ranked.map(({ t, a }, i) => (
          <li key={t.id} className={a.flagged ? 'focus-item weak' : 'focus-item'}>
            <span className="rank">{i + 1}</span>
            <div className="focus-body">
              <div className="focus-title">
                <strong>{t.name}</strong>
                {a.flagged && <span className="badge warn">⚠ Weak area</span>}
              </div>
              <div className="muted small">
                {t.weightMin}–{t.weightMax}% of exam · {fmtHours(mins[t.id] || 0)} h studied · {t.status}
                {a.accuracy !== null && ` · ${a.accuracy.toFixed(0)}% accuracy`}
              </div>
              {a.reasons.length > 0 && <div className="reasons small">{a.reasons.join(' · ')}</div>}
            </div>
            <Confidence value={t.confidence} onChange={(n) => setConf(t.id, n)} />
          </li>
        ))}
      </ol>
    </section>
  );
}
