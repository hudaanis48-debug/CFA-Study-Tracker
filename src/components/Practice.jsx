import { ask } from './Dialog.jsx';
import { useState } from 'react';
import { uid } from '../data/topics.js';
import { accuracyByTopic, fmtDate, todayISO, topicName, LOW_ACCURACY } from '../utils.js';

const blank = (topics) => ({ date: todayISO(), topicId: topics[0]?.id ?? '', attempted: 20, correct: '' });

export default function Practice({ state, update }) {
  const { topics, practice } = state;
  const [form, setForm] = useState(() => blank(topics));
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const acc = accuracyByTopic(practice);

  const submit = (e) => {
    e.preventDefault();
    const attempted = Number(form.attempted);
    const correct = Number(form.correct);
    if (!(attempted > 0) || form.correct === '' || correct < 0) return setError('Enter questions attempted and correct.');
    if (correct > attempted) return setError('Correct answers can’t exceed questions attempted.');
    setError('');
    const entry = { date: form.date, topicId: form.topicId, attempted, correct };
    if (editing) {
      update('practice', (ps) => ps.map((p) => (p.id === editing ? { ...p, ...entry } : p)));
      setEditing(null);
    } else update('practice', (ps) => [...ps, { id: uid(), ...entry }]);
    setForm({ ...blank(topics), topicId: form.topicId });
  };

  const rows = topics
    .map((t) => ({ t, a: acc[t.id] }))
    .sort((x, y) => (x.a?.accuracy ?? 101) - (y.a?.accuracy ?? 101));
  const total = practice.reduce((a, p) => ({ q: a.q + p.attempted, c: a.c + p.correct }), { q: 0, c: 0 });

  return (
    <div className="stack">
      <section className="card">
        <h2>{editing ? 'Edit practice entry' : 'Log practice questions'}</h2>
        <form className="form-grid" onSubmit={submit}>
          <label className="field"><span>Date</span>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </label>
          <label className="field"><span>Topic</span>
            <select value={form.topicId} onChange={(e) => setForm({ ...form, topicId: e.target.value })}>
              {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className="field"><span>Attempted</span>
            <input type="number" min="1" value={form.attempted} onChange={(e) => setForm({ ...form, attempted: e.target.value })} />
          </label>
          <label className="field"><span>Correct</span>
            <input type="number" min="0" value={form.correct} onChange={(e) => setForm({ ...form, correct: e.target.value })} />
          </label>
          <div className="form-actions">
            <button className="btn primary" type="submit">{editing ? 'Save changes' : 'Add'}</button>
            {editing && <button className="btn" type="button" onClick={() => { setEditing(null); setForm(blank(topics)); }}>Cancel</button>}
          </div>
        </form>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Accuracy by topic</h2>
          <span className="muted small">
            Overall {total.q ? `${((total.c / total.q) * 100).toFixed(0)}%` : '—'} · {total.q} questions
          </span>
        </div>
        <ul className="bars">
          {rows.map(({ t, a }) => {
            const pct = a?.accuracy;
            const low = pct !== null && pct !== undefined && pct < LOW_ACCURACY;
            return (
              <li key={t.id}>
                <div className="bar-row">
                  <span className="bar-name">{t.name}</span>
                  <span className={low ? 'small warn-text' : 'small muted'}>
                    {pct == null ? 'No questions' : `${pct.toFixed(0)}% · ${a.correct}/${a.attempted}`}
                    {low && ' ⚠'}
                  </span>
                </div>
                <div className="meter thin acc">
                  <div className={low ? 'meter-fill low' : 'meter-fill'} style={{ width: `${pct ?? 0}%` }} />
                  <div className="meter-mark" style={{ left: `${LOW_ACCURACY}%` }} title={`${LOW_ACCURACY}% threshold`} />
                </div>
              </li>
            );
          })}
        </ul>
        <p className="muted small">Marker shows the {LOW_ACCURACY}% threshold used to flag weak areas.</p>
      </section>

      <section className="card">
        <h2>History</h2>
        {practice.length === 0 ? <p className="muted">No practice logged yet.</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Topic</th><th className="num">Correct</th><th className="num">Accuracy</th><th /></tr></thead>
              <tbody>
                {[...practice].sort((a, b) => b.date.localeCompare(a.date)).map((p) => (
                  <tr key={p.id} className={editing === p.id ? 'editing' : ''}>
                    <td className="nowrap">{fmtDate(p.date)}</td>
                    <td>{topicName(topics, p.topicId)}</td>
                    <td className="num">{p.correct}/{p.attempted}</td>
                    <td className="num">{((p.correct / p.attempted) * 100).toFixed(0)}%</td>
                    <td className="row-actions">
                      <button className="btn icon" aria-label="Edit" onClick={() => { setEditing(p.id); setForm({ date: p.date, topicId: p.topicId, attempted: p.attempted, correct: p.correct }); }}>✎</button>
                      <button className="btn icon danger" aria-label="Delete" onClick={() => ask('Delete this entry?').then((ok) => ok && update('practice', (ps) => ps.filter((x) => x.id !== p.id)))}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
