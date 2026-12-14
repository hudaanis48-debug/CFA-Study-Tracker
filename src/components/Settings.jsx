import { useRef, useState } from 'react';
import { buildTopics } from '../data/topics.js';
import { STORAGE_KEY, todayISO } from '../utils.js';
import Setup from './Setup.jsx';
import Reminders from './Reminders.jsx';
import { SunIcon, MoonIcon } from './Icons.jsx';
import { ask, notify } from './Dialog.jsx';

export default function Settings({ state, setState, update, themePref, setTheme }) {
  const fileRef = useRef(null);
  const [backup, setBackup] = useState('');
  const [copied, setCopied] = useState(false);

  const saveSettings = async (settings) => {
    if (settings.level !== state.settings.level) {
      const replace = await ask(
        `You switched to Level ${settings.level}. Replace your topic list with the Level ${settings.level} topics? Your study log, practice and mocks are kept either way.`,
        { okLabel: 'Replace topics', cancelLabel: 'Keep my topics', danger: false }
      );
      setState((s) => ({ ...s, settings, topics: replace ? buildTopics(settings.level) : s.topics }));
    } else setState((s) => ({ ...s, settings }));
    notify('Settings saved.');
  };

  const exportData = async () => {
    const json = JSON.stringify(state, null, 2);
    setBackup(json);
    setCopied(false);
    const downloads = window.claude ? await window.claude.use('downloads').catch(() => null) : null;
    if (downloads) {
      downloads.save({ filename: `cfa-tracker-backup-${todayISO()}.json`, data: json }).catch(() => {});
      return;
    }
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `cfa-tracker-backup-${todayISO()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch { /* downloads blocked — the text box below still works */ }
  };

  const copyBackup = () =>
    navigator.clipboard?.writeText(backup).then(() => setCopied(true), () => setCopied(false));

  const restore = async (txt) => {
    let data;
    try {
      data = JSON.parse(txt);
      if (!data.settings || !Array.isArray(data.topics)) throw new Error('bad');
    } catch {
      return notify('That is not a valid CFA tracker backup.');
    }
    if (await ask('Replace all current data with this backup?', { okLabel: 'Replace' }))
      setState({ sessions: [], practice: [], mocks: [], timer: null, ...data });
  };

  const importFile = (e) => {
    const file = e.target.files?.[0];
    if (file) file.text().then(restore);
    e.target.value = '';
  };

  const resetTopics = async () => {
    if (await ask(`Reset topics to the default Level ${state.settings.level} list? Your custom topics, statuses, confidence and readings will be lost.`, { okLabel: 'Reset topics' }))
      setState((s) => ({ ...s, topics: buildTopics(s.settings.level) }));
  };

  const resetAll = async () => {
    if (await ask('Delete ALL data and start over? This cannot be undone.', { okLabel: 'Delete everything' })) {
      try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
      setState({ settings: null, topics: [], sessions: [], practice: [], mocks: [], timer: null });
    }
  };

  return (
    <div className="stack settings">
      <section className="card">
        <h2>Appearance</h2>
        <div className="theme-pick" role="radiogroup" aria-label="Theme">
          {[
            ['light', 'Light', <SunIcon key="s" />],
            ['dark', 'Dark', <MoonIcon key="m" />],
            [null, 'Use device setting', null],
          ].map(([val, label, icon]) => (
            <button
              key={label}
              role="radio"
              aria-checked={themePref === val}
              className={themePref === val ? 'seg active' : 'seg'}
              onClick={() => setTheme(val)}
            >
              {icon} {label}
            </button>
          ))}
        </div>
      </section>
      <Reminders state={state} update={update} />
      <Setup initial={state.settings} onDone={saveSettings} submitLabel="Save settings" />
      <section className="card">
        <h2>Your data</h2>
        <p className="muted small">
          Data lives in this browser only. Export a backup to move it to another device or browser, then import it there.
        </p>
        <div className="form-actions">
          <button className="btn" onClick={exportData}>Export backup</button>
          <button className="btn" onClick={() => fileRef.current.click()}>Import backup file</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importFile} />
        </div>
        {backup && (
          <div className="backup-box">
            <p className="muted small">If no file downloaded, copy this text and save it somewhere safe.</p>
            <textarea readOnly value={backup} rows={6} onFocus={(e) => e.target.select()} />
            <button className="btn" onClick={copyBackup}>{copied ? 'Copied' : 'Copy to clipboard'}</button>
          </div>
        )}
        <details className="paste-restore">
          <summary className="small">Restore from pasted text</summary>
          <PasteRestore onRestore={restore} />
        </details>
      </section>
      <section className="card danger-zone">
        <h2>Reset</h2>
        <div className="form-actions">
          <button className="btn" onClick={resetTopics}>Reset topics to defaults</button>
          <button className="btn danger" onClick={resetAll}>Delete all data</button>
        </div>
      </section>
    </div>
  );
}

function PasteRestore({ onRestore }) {
  const [txt, setTxt] = useState('');
  return (
    <div className="backup-box">
      <textarea rows={5} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Paste backup JSON here" />
      <button className="btn" disabled={!txt.trim()} onClick={() => onRestore(txt)}>Restore</button>
    </div>
  );
}
