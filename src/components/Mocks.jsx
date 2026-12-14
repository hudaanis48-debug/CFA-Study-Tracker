import { ask } from './Dialog.jsx';
import { useState } from 'react';
import { uid } from '../data/topics.js';
import { fmtDate, parseISO, todayISO } from '../utils.js';
import LineChart from './LineChart.jsx';

const blank = () => ({ date: todayISO(), name: '', score: '' });

export default function Mocks({ state, update }) {
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [target, setTarget] = useState(70);
  const mocks = [...state.mocks].sort((a, b) => a.date.localeCompare(b.date));

  const submit = (e) => {
    e.preventDefault();
    const score = Number(form.score);
    if (form.score === '' || score < 0 || score > 100) return;
    const entry = { date: form.date, name: form.name.trim(), score };
    if (editing) {
      update('mocks', (ms) => ms.map((m) => (m.id === editing ? { ...m, ...entry } : m)));
      setEditing(null);
    } else update('mocks', (ms) => [...ms, { id: uid(), ...entry }]);
    setForm(blank());
  };

  const best = mocks.length ? Math.max(...mocks.map((m) => m.score)) : null;
  const last = mocks[mocks.length - 1];
  const prev = mocks[mocks.length - 2];
  const delta = last && prev ? last.score - prev.score : null;

  return (
    <div className="stack">
      <section className="card">
        <h2>{editing ? 'Edit mock exam' : 'Record a mock exam'}</h2>
        <form className="form-grid" onSubmit={submit}>
          <label className="field"><span>Date</span>
            <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </label>
          <label className="field"><span>Name (optional)</span>
            <input placeholder="e.g. Mock A" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="field"><span>Score %</span>
            <input type="number" min="0" max="100" step="0.1" required value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} />
          </label>
          <div className="form-actions">
            <button className="btn primary" type="submit">{editing ? 'Save changes' : 'Add'}</button>
            {editing && <button className="btn" type="button" onClick={() => { setEditing(null); setForm(blank()); }}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Mock exam scores</h2>
          <label className="target-input small">
            Target line
            <input type="number" min="0" max="100" value={target} onChange={(e) => setTarget(Number(e.target.value))} />%
          </label>
        </div>
        {mocks.length > 0 && (
          <div className="mock-stats small muted">
            Latest <strong>{last.score}%</strong>
            {delta !== null && <span className={delta >= 0 ? 'up' : 'down'}> {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)} pts</span>}
            {' · '}Best <strong>{best}%</strong> · {mocks.length} mock{mocks.length === 1 ? '' : 's'}
          </div>
        )}
        {mocks.length === 0 ? (
          <p className="muted">No mocks recorded yet. Your score trend will appear here.</p>
        ) : (
          <LineChart
            points={mocks.map((m) => ({ x: parseISO(m.date).getTime(), y: m.score, label: m.name || fmtDate(m.date), date: fmtDate(m.date) }))}
            target={target}
          />
        )}
      </section>

      {mocks.length > 0 && (
        <section className="card">
          <h2>All mocks</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Name</th><th className="num">Score</th><th /></tr></thead>
              <tbody>
                {[...mocks].reverse().map((m) => (
                  <tr key={m.id} className={editing === m.id ? 'editing' : ''}>
                    <td className="nowrap">{fmtDate(m.date)}</td>
                    <td>{m.name || '—'}</td>
                    <td className="num">{m.score}%</td>
                    <td className="row-actions">
                      <button className="btn icon" aria-label="Edit" onClick={() => { setEditing(m.id); setForm({ date: m.date, name: m.name, score: m.score }); }}>✎</button>
                      <button className="btn icon danger" aria-label="Delete" onClick={() => ask('Delete this mock?').then((ok) => ok && update('mocks', (ms) => ms.filter((x) => x.id !== m.id)))}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
