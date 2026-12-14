import { ask } from './Dialog.jsx';
import { useState } from 'react';
import { uid } from '../data/topics.js';
import { fmtDate, fmtHours, todayISO, topicName } from '../utils.js';

const blank = (topics) => ({ date: todayISO(), topicId: topics[0]?.id ?? '', minutes: 60, note: '' });

export default function StudyLog({ state, update }) {
  const { topics, sessions } = state;
  const [form, setForm] = useState(() => blank(topics));
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const minutes = Number(form.minutes);
    if (!form.topicId || !form.date || !(minutes > 0)) return;
    const entry = { ...form, minutes, note: form.note.trim() };
    if (editing) {
      update('sessions', (ss) => ss.map((s) => (s.id === editing ? { ...s, ...entry } : s)));
      setEditing(null);
    } else {
      update('sessions', (ss) => [...ss, { id: uid(), ...entry }]);
    }
    setForm({ ...blank(topics), topicId: form.topicId });
  };

  const startEdit = (s) => {
    setEditing(s.id);
    setForm({ date: s.date, topicId: s.topicId, minutes: s.minutes, note: s.note || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = (s) => {
    ask('Delete this session?').then((ok) => {
      if (!ok) return;
      update('sessions', (ss) => ss.filter((x) => x.id !== s.id));
      if (editing === s.id) { setEditing(null); setForm(blank(topics)); }
    });
  };

  const list = sessions
    .filter((s) => !filter || s.topicId === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  const listMin = list.reduce((a, s) => a + Number(s.minutes), 0);

  return (
    <div className="stack">
      <section className="card">
        <h2>{editing ? 'Edit session' : 'Log a study session'}</h2>
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>Date</span>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </label>
          <label className="field">
            <span>Topic</span>
            <select value={form.topicId} onChange={(e) => setForm({ ...form, topicId: e.target.value })} required>
              {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Minutes</span>
            <input type="number" min="1" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} required />
          </label>
          <label className="field span-2">
            <span>Note</span>
            <input maxLength={200} placeholder="What did you cover?" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
          <div className="form-actions">
            <button className="btn primary" type="submit">{editing ? 'Save changes' : 'Add session'}</button>
            {editing && <button className="btn" type="button" onClick={() => { setEditing(null); setForm(blank(topics)); }}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Sessions</h2>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by topic">
            <option value="">All topics</option>
            {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <p className="muted small">{list.length} sessions · {fmtHours(listMin)} h</p>
        {list.length === 0 ? (
          <p className="muted">No sessions yet. Add one above or use the timer.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Topic</th><th className="num">Minutes</th><th>Note</th><th /></tr></thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id} className={editing === s.id ? 'editing' : ''}>
                    <td className="nowrap">{fmtDate(s.date)}</td>
                    <td>{topicName(topics, s.topicId)}</td>
                    <td className="num">{s.minutes}</td>
                    <td className="note">{s.note}</td>
                    <td className="row-actions">
                      <button className="btn icon" onClick={() => startEdit(s)} aria-label="Edit">✎</button>
                      <button className="btn icon danger" onClick={() => remove(s)} aria-label="Delete">✕</button>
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
