import { ask } from './Dialog.jsx';
import { useEffect, useState } from 'react';
import { uid } from '../data/topics.js';
import { toISO } from '../utils.js';

const pad = (n) => String(n).padStart(2, '0');
const fmt = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

// Ticks once a second while a timer is running. The start time is stored, so the
// timer keeps counting across reloads and closed tabs.
export function useElapsed(timer) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!timer) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer]);
  return timer ? fmt(now - timer.startedAt) : '00:00:00';
}

export default function Timer({ state, update, elapsed }) {
  const { timer, topics } = state;
  const [topicId, setTopicId] = useState(topics[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(null);

  const start = () => {
    if (!topicId) return;
    setSaved(null);
    update('timer', { startedAt: Date.now(), topicId, note });
  };

  const stop = () => {
    const ms = Date.now() - timer.startedAt;
    const minutes = Math.max(1, Math.round(ms / 60000));
    const session = {
      id: uid(),
      date: toISO(new Date(timer.startedAt)),
      topicId: timer.topicId,
      minutes,
      note: (timer.note || '').trim(),
      createdAt: Date.now(),
    };
    update('sessions', (ss) => [...ss, session]);
    update('timer', null);
    setSaved(minutes);
    setNote('');
  };

  const discard = () => {
    ask('Discard this timer without saving?', { okLabel: 'Discard' }).then((ok) => ok && update('timer', null));
  };

  return (
    <section className="card timer-card">
      <h2>Study timer</h2>
      <div className={timer ? 'clock running' : 'clock'}>{elapsed}</div>
      {timer ? (
        <>
          <p className="muted">
            Studying <strong>{topics.find((t) => t.id === timer.topicId)?.name ?? '(deleted topic)'}</strong>
          </p>
          <label className="field">
            <span>Note</span>
            <input value={timer.note} maxLength={200}
              onChange={(e) => update('timer', { ...timer, note: e.target.value })} placeholder="What are you covering?" />
          </label>
          <div className="form-actions center">
            <button className="btn primary big" onClick={stop}>Stop &amp; save</button>
            <button className="btn" onClick={discard}>Discard</button>
          </div>
        </>
      ) : (
        <>
          <label className="field">
            <span>Topic</span>
            <select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
              {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Note (optional)</span>
            <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="What are you covering?" />
          </label>
          <div className="form-actions center">
            <button className="btn primary big" onClick={start} disabled={!topicId}>Start</button>
          </div>
          {saved && <p className="success">Saved a {saved}-minute session to your study log.</p>}
        </>
      )}
    </section>
  );
}
