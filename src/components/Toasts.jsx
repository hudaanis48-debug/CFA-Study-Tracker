import { useEffect, useState } from 'react';
import { setToastHandler } from '../notify.js';
import { BadgeIcon } from './Icons.jsx';

export default function Toasts({ onStudy, onBadges }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    setToastHandler((body, opts = {}) => setItems((xs) => [...xs.slice(-2), { id: Date.now() + Math.random(), body, ...opts }]));
    return () => setToastHandler(null);
  }, []);
  const dismiss = (id) => setItems((xs) => xs.filter((x) => x.id !== id));
  if (!items.length) return null;
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={t.kind === 'badge' ? 'toast badge-toast' : 'toast'}>
          {t.kind === 'badge' ? <BadgeIcon group={t.group} size={20} /> : <BellIcon />}
          <p>{t.body}</p>
          <div className="toast-actions">
            {t.kind === 'badge'
              ? <button className="btn primary" onClick={() => { dismiss(t.id); onBadges(); }}>See badges</button>
              : <button className="btn primary" onClick={() => { dismiss(t.id); onStudy(); }}>Start timer</button>}
            <button className="btn icon" aria-label="Dismiss" onClick={() => dismiss(t.id)}>✕</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function BellIcon({ off = false }) {
  return (
    <svg className="bell" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  );
}
