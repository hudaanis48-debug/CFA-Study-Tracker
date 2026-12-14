import { useEffect, useState } from 'react';
import { getReminders, todayMinutes } from '../reminders.js';
import { installDesktopApp, notificationStatus, requestNotifications, sendNotification } from '../notify.js';
import { fmtHours, todayISO } from '../utils.js';
import { BellIcon } from './Toasts.jsx';

const CHANNEL_TEXT = {
  desktop: 'System notifications from the installed desktop app.',
  web: 'Browser notifications.',
  'in-app': 'In-app banners while this page is open.',
};

export default function Reminders({ state, update }) {
  const r = getReminders(state);
  const [status, setStatus] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => { notificationStatus().then(setStatus); }, []);

  const set = (fields) => update('reminders', () => ({ ...r, ...fields }));

  const toggle = async () => {
    if (r.enabled) return set({ enabled: false });
    // Don't fire reminders whose time already passed today the moment they're turned on.
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const today = todayISO();
    set({
      enabled: true,
      fired: { study: r.studyTime <= t ? today : null, check: r.checkTime <= t ? today : null, goal: r.fired?.goal },
    });
    if (status && status.state !== 'granted') {
      const s = await requestNotifications();
      setStatus({ ...status, state: s });
      if (s === 'denied') setMsg('Notifications were blocked, so reminders will show as in-app banners instead.');
    }
  };

  const install = async () => {
    const res = await installDesktopApp();
    setMsg(res === 'installed'
      ? 'Installing. Open the CFA Study Tracker app and turn reminders on there to get system notifications.'
      : 'The desktop app could not be installed from here.');
  };

  const done = todayMinutes(state.sessions);
  const pct = r.dailyGoal ? Math.min(100, (done / 60 / r.dailyGoal) * 100) : 0;

  return (
    <section className="card reminders" id="reminders">
      <div className="card-head">
        <h2>Study reminders</h2>
        <button className={r.enabled ? 'switch on' : 'switch'} role="switch" aria-checked={r.enabled} onClick={toggle}>
          <BellIcon off={!r.enabled} /> {r.enabled ? 'On' : 'Off'}
        </button>
      </div>

      <div className="today-goal">
        <div className="bar-row">
          <span>Today</span>
          <span className="muted small">{fmtHours(done)} / {r.dailyGoal} h</span>
        </div>
        <div className="meter"><div className="meter-fill" style={{ width: `${pct}%` }} /></div>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Daily goal (hours)</span>
          <input type="number" min="0.5" max="16" step="0.5" value={r.dailyGoal}
            onChange={(e) => set({ dailyGoal: Number(e.target.value) })} />
        </label>
        <label className="field">
          <span>Remind me to study at</span>
          <input type="time" value={r.studyTime} onChange={(e) => set({ studyTime: e.target.value, fired: { ...r.fired, study: null } })} />
        </label>
        <label className="field">
          <span>Check my hours at</span>
          <input type="time" value={r.checkTime} onChange={(e) => set({ checkTime: e.target.value, fired: { ...r.fired, check: null } })} />
        </label>
      </div>
      <label className="check-row">
        <input type="checkbox" checked={r.goalAlert} onChange={(e) => set({ goalAlert: e.target.checked })} />
        Tell me when I reach my daily goal
      </label>
      <p className="muted small">
        Reminders are skipped once you've hit your goal for the day or while the timer is running.
      </p>

      {status && (
        <div className="channel">
          <p className="small">
            <strong>Delivery:</strong> {CHANNEL_TEXT[status.channel]}
            {status.channel !== 'in-app' && status.state === 'denied' && ' (blocked, so in-app banners are used)'}
          </p>
          {status.channel === 'in-app' && (
            <p className="muted small">
              Reminders only arrive while this page is open.
              {status.canInstall
                ? ' Install it as a desktop app to get system notifications.'
                : ' For system notifications, open this page in the Claude desktop app and choose Install as app.'}
            </p>
          )}
          <div className="form-actions">
            {status.canInstall && <button className="btn primary" onClick={install}>Install as desktop app</button>}
            <button className="btn" onClick={() => sendNotification('Test reminder: this is how your study reminders will look.')}>
              Send a test
            </button>
          </div>
        </div>
      )}
      {msg && <p className="small">{msg}</p>}
    </section>
  );
}
