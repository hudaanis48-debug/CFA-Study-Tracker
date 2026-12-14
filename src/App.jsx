import { useEffect, useState } from 'react';
import { checkReminders, getReminders } from './reminders.js';
import { setDesktopIcon } from './notify.js';
import { applyTheme, effectiveTheme, getSavedTheme } from './theme.js';
import { SunIcon, MoonIcon } from './components/Icons.jsx';
import Toasts, { BellIcon } from './components/Toasts.jsx';
import { loadState, saveState } from './utils.js';
import { buildTopics } from './data/topics.js';
import Setup from './components/Setup.jsx';
import Dashboard from './components/Dashboard.jsx';
import Topics from './components/Topics.jsx';
import StudyLog from './components/StudyLog.jsx';
import Timer, { useElapsed } from './components/Timer.jsx';
import Practice from './components/Practice.jsx';
import FocusNext from './components/FocusNext.jsx';
import Mocks from './components/Mocks.jsx';
import Settings from './components/Settings.jsx';
import Badges from './components/Badges.jsx';
import Checklist from './components/Checklist.jsx';
import { examPhase, buildChecklist } from './checklist.js';
import { findNewBadges, badgeById, bestStreak } from './badges.js';
import { showToast } from './notify.js';
import DialogHost from './components/Dialog.jsx';

const TABS = [
  ['dashboard', 'Dashboard'],
  ['topics', 'Topics'],
  ['log', 'Study log'],
  ['timer', 'Timer'],
  ['practice', 'Practice'],
  ['focus', 'Focus next'],
  ['mocks', 'Mock exams'],
  ['badges', 'Badges'],
  ['checklist', 'Exam checklist'],
  ['settings', 'Settings'],
];

const EMPTY = { settings: null, topics: [], sessions: [], practice: [], mocks: [], timer: null };

export default function App() {
  const [state, setState] = useState(() => ({ ...EMPTY, ...(loadState() || {}) }));
  // In the final stretch before the exam, open on the checklist.
  const [tab, setTab] = useState(() => (examPhase(state.settings?.examDate) === 'focus' ? 'checklist' : 'dashboard'));
  const focusMode = examPhase(state.settings?.examDate) === 'focus';
  const tabs = focusMode
    ? [TABS[0], TABS.find(([id]) => id === 'checklist'), ...TABS.slice(1).filter(([id]) => id !== 'checklist')]
    : TABS;
  const [themePref, setThemePref] = useState(getSavedTheme);
  const [shownTheme, setShownTheme] = useState(effectiveTheme);

  // Keep the icon right when following the device (or Claude viewer) and it changes.
  useEffect(() => {
    const sync = () => setShownTheme(effectiveTheme());
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener?.('change', sync);
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-app-theme'] });
    return () => { mq?.removeEventListener?.('change', sync); mo.disconnect(); };
  }, []);

  const setTheme = (pref) => { applyTheme(pref); setThemePref(pref); setShownTheme(effectiveTheme()); };
  const themeProps = { themePref, setTheme };

  useEffect(() => saveState(state), [state]);

  // Patch helper: update(key, fn | value)
  const update = (key, next) =>
    setState((s) => ({ ...s, [key]: typeof next === 'function' ? next(s[key]) : next }));

  const elapsed = useElapsed(state.timer);

  useEffect(() => { setDesktopIcon(); }, []);

  // Check reminders every 30 s and whenever the page becomes visible.
  useEffect(() => {
    const tick = () => {
      const fired = checkReminders(state);
      if (fired) setState((s) => ({ ...s, reminders: { ...getReminders(s), fired } }));
    };
    tick();
    const id = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [state]);

  // Award badges and keep the longest streak, from the existing log. Saved badges are never removed.
  const { sessions, practice, mocks, topics } = state;
  useEffect(() => {
    if (!state.settings) return;
    const fresh = findNewBadges(state);
    const best = bestStreak(state);
    if (!fresh.length && best === (state.streakBest || 0)) return;
    setState((s) => ({
      ...s,
      streakBest: Math.max(s.streakBest || 0, best),
      badges: { ...(s.badges || {}), ...Object.fromEntries(fresh.map((b) => [b.id, b.date])) },
    }));
    if (fresh.length === 1) {
      const b = badgeById(fresh[0].id);
      showToast(`New badge: ${b.name}!`, { kind: 'badge', group: b.group });
    } else if (fresh.length > 1) {
      showToast(`You earned ${fresh.length} badges: ${fresh.map((f) => badgeById(f.id).name).join(', ')}.`, { kind: 'badge', group: 'streak' });
    }
  }, [sessions, practice, mocks, topics, state.settings]); // eslint-disable-line react-hooks/exhaustive-deps

  const remindersOn = getReminders(state).enabled;

  if (!state.settings) {
    return (
      <Setup
        onDone={(settings) =>
          setState({ ...EMPTY, settings, topics: buildTopics(settings.level), checklist: buildChecklist() })
        }
      />
    );
  }

  const props = { state, update, setState, goTo: setTab };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">CFA</span>
          <span>Level {state.settings.level} study tracker</span>
        </div>
        <div className="topbar-actions">
        <button
          className="theme-btn"
          onClick={() => setTheme(shownTheme === 'dark' ? 'light' : 'dark')}
          aria-label={shownTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={shownTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {shownTheme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
        <button
          className={remindersOn ? 'bell-btn on' : 'bell-btn'}
          onClick={() => { setTab('settings'); setTimeout(() => document.getElementById('reminders')?.scrollIntoView({ behavior: 'smooth' }), 50); }}
          aria-label={remindersOn ? 'Study reminders on' : 'Study reminders off'}
          title={remindersOn ? 'Reminders on' : 'Turn on study reminders'}
        >
          <BellIcon off={!remindersOn} />
          <span className="bell-label">{remindersOn ? 'Reminders on' : 'Reminders'}</span>
        </button>
        {state.timer && (
          <button className="timer-pill" onClick={() => setTab('timer')}>
            <span className="dot" /> {elapsed}
          </button>
        )}
        </div>
      </header>
      <nav className="tabs" role="tablist">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'tab active' : 'tab'}
            onClick={() => setTab(id)}
          >
            {label}
            {id === 'checklist' && focusMode && <span className="tab-dot" aria-label="(final stretch)" />}
          </button>
        ))}
      </nav>
      <main className="content">
        {tab === 'dashboard' && <Dashboard {...props} />}
        {tab === 'topics' && <Topics {...props} />}
        {tab === 'log' && <StudyLog {...props} />}
        {tab === 'timer' && <Timer {...props} elapsed={elapsed} />}
        {tab === 'practice' && <Practice {...props} />}
        {tab === 'focus' && <FocusNext {...props} />}
        {tab === 'mocks' && <Mocks {...props} />}
        {tab === 'badges' && <Badges {...props} />}
        {tab === 'checklist' && <Checklist {...props} />}
        {tab === 'settings' && <Settings {...props} {...themeProps} />}
      </main>
      <DialogHost />
      <Toasts onStudy={() => setTab('timer')} onBadges={() => setTab('badges')} />
    </div>
  );
}

