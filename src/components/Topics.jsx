import { ask } from './Dialog.jsx';
import { useState } from 'react';
import { STATUSES, uid } from '../data/topics.js';
import { fmtHours, minutesByTopic, topicProgress } from '../utils.js';
import Confidence from './Confidence.jsx';

export default function Topics({ state, update }) {
  const [newName, setNewName] = useState('');
  const [open, setOpen] = useState({});
  const byTopic = minutesByTopic(state.sessions);
  const totalMin = state.topics.reduce((a, t) => a + Number(t.weightMin || 0), 0);
  const totalMax = state.topics.reduce((a, t) => a + Number(t.weightMax || 0), 0);

  const patch = (id, fields) =>
    update('topics', (ts) => ts.map((t) => (t.id === id ? { ...t, ...fields } : t)));

  const addTopic = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    update('topics', (ts) => [
      ...ts,
      { id: uid(), name: newName.trim(), weightMin: 0, weightMax: 0, status: 'Not started', confidence: 0, readings: [] },
    ]);
    setNewName('');
  };

  const removeTopic = (t) => {
    ask(`Delete "${t.name}"? Logged sessions and questions for it will stay but show as a deleted topic.`).then(
      (ok) => ok && update('topics', (ts) => ts.filter((x) => x.id !== t.id))
    );
  };

  const move = (idx, dir) =>
    update('topics', (ts) => {
      const next = [...ts];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return ts;
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });

  return (
    <div className="stack">
      <section className="card">
        <div className="card-head">
          <h2>Topic tracker</h2>
          <span className="muted small">
            Weights total {totalMin}–{totalMax}%
          </span>
        </div>
        <form className="inline-form" onSubmit={addTopic}>
          <input placeholder="Add a topic…" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <button className="btn primary" type="submit">Add topic</button>
        </form>
      </section>

      {state.topics.map((t, idx) => {
        const doneReadings = t.readings.filter((r) => r.done).length;
        return (
          <section key={t.id} className={`card topic status-${t.status.replace(' ', '-').toLowerCase()}`}>
            <div className="topic-head">
              <input
                className="topic-name"
                value={t.name}
                onChange={(e) => patch(t.id, { name: e.target.value })}
                aria-label="Topic name"
              />
              <div className="row-actions">
                <button className="btn icon" onClick={() => move(idx, -1)} title="Move up" aria-label="Move up">↑</button>
                <button className="btn icon" onClick={() => move(idx, 1)} title="Move down" aria-label="Move down">↓</button>
                <button className="btn icon danger" onClick={() => removeTopic(t)} title="Delete topic" aria-label="Delete topic">✕</button>
              </div>
            </div>

            <div className="topic-grid">
              <label className="field compact">
                <span>Status</span>
                <select value={t.status} onChange={(e) => patch(t.id, { status: e.target.value })}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <div className="field compact">
                <span>Confidence</span>
                <Confidence value={t.confidence} onChange={(n) => patch(t.id, { confidence: n })} />
              </div>
              <div className="field compact">
                <span>Hours spent</span>
                <strong className="big-num">{fmtHours(byTopic[t.id] || 0)}</strong>
              </div>
              <div className="field compact">
                <span>Exam weight %</span>
                <div className="weight">
                  <input type="number" min="0" max="100" value={t.weightMin}
                    onChange={(e) => patch(t.id, { weightMin: Number(e.target.value) })} aria-label="Min weight" />
                  <span>–</span>
                  <input type="number" min="0" max="100" value={t.weightMax}
                    onChange={(e) => patch(t.id, { weightMax: Number(e.target.value) })} aria-label="Max weight" />
                </div>
              </div>
            </div>

            <div className="meter thin">
              <div className="meter-fill" style={{ width: `${topicProgress(t) * 100}%` }} />
            </div>

            <button className="btn link readings-toggle" onClick={() => setOpen((o) => ({ ...o, [t.id]: !o[t.id] }))}>
              {open[t.id] ? '▾' : '▸'} Readings ({doneReadings}/{t.readings.length})
            </button>
            {open[t.id] && <Readings topic={t} patch={patch} />}
          </section>
        );
      })}
    </div>
  );
}

function Readings({ topic, patch }) {
  const [name, setName] = useState('');
  const set = (readings) => patch(topic.id, { readings });
  const edit = (id, fields) => set(topic.readings.map((r) => (r.id === id ? { ...r, ...fields } : r)));

  return (
    <div className="readings">
      {topic.readings.length === 0 && <p className="muted small">No readings yet — add your learning modules below.</p>}
      <ul>
        {topic.readings.map((r) => (
          <li key={r.id} className={r.done ? 'done' : ''}>
            <input type="checkbox" checked={r.done} onChange={(e) => edit(r.id, { done: e.target.checked })} aria-label="Done" />
            <input className="reading-name" value={r.name} onChange={(e) => edit(r.id, { name: e.target.value })} aria-label="Reading name" />
            <button className="btn icon danger" onClick={() => set(topic.readings.filter((x) => x.id !== r.id))} aria-label="Delete reading">✕</button>
          </li>
        ))}
      </ul>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          set([...topic.readings, { id: uid(), name: name.trim(), done: false }]);
          setName('');
        }}
      >
        <input placeholder="Add a reading…" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn" type="submit">Add</button>
      </form>
    </div>
  );
}
