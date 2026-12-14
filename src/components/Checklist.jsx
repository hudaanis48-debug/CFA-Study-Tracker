import { useEffect, useState } from 'react';
import {
  FOCUS_DAYS, getChecklist, buildChecklist, newItem, dueDate, daysBeforeFor, daysBetween,
  examPhase, itemStatus, summary, printableHTML, standalonePrintFile,
} from '../checklist.js';
import { fmtDate, todayISO } from '../utils.js';
import { getDesktop } from '../notify.js';
import { ask, notify } from './Dialog.jsx';

const STATUS_LABEL = { overdue: 'Overdue', today: 'Due today' };

export default function Checklist({ state, update }) {
  const checklist = getChecklist(state);
  const examDate = state.settings?.examDate || '';
  const today = todayISO();
  const phase = examPhase(examDate, today);
  const left = examDate ? daysBetween(today, examDate) : null;
  const sum = summary(checklist, examDate, today);
  const [notesOpen, setNotesOpen] = useState({});
  const [printing, setPrinting] = useState(false);

  // Save the default list the first time, so items keep stable ids (and ticks) from then on.
  useEffect(() => {
    if (!state.checklist) update('checklist', (cl) => cl || buildChecklist());
  }, [state.checklist]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!state.checklist) return null;

  const save = (fn) => update('checklist', (cl) => fn(structuredClone(cl)));
  const editItem = (gid, iid, fields) =>
    save((cl) => {
      const it = cl.groups.find((g) => g.id === gid)?.items.find((i) => i.id === iid);
      if (it) Object.assign(it, fields);
      return cl;
    });
  const removeItem = (gid, item) =>
    ask(`Delete "${item.text}" from your checklist?`).then((ok) =>
      ok && save((cl) => {
        const g = cl.groups.find((x) => x.id === gid);
        g.items = g.items.filter((i) => i.id !== item.id);
        return cl;
      })
    );
  const moveItem = (gid, idx, dir) =>
    save((cl) => {
      const items = cl.groups.find((g) => g.id === gid).items;
      const j = idx + dir;
      if (j >= 0 && j < items.length) [items[idx], items[j]] = [items[j], items[idx]];
      return cl;
    });
  const addItem = (gid, text) =>
    save((cl) => {
      cl.groups.find((g) => g.id === gid).items.push(newItem(text));
      return cl;
    });
  const setExamDate = (date) => update('settings', (s) => ({ ...s, examDate: date }));

  const resetDefaults = () =>
    ask('Replace your checklist with the default list? Your ticks, notes and custom items will be lost.', { okLabel: 'Reset checklist' })
      .then((ok) => ok && update('checklist', buildChecklist()));

  const print = async () => {
    // 1. Opened on its own (local or self-hosted): the browser prints the clean print layout.
    if (!window.claude) return window.print();
    // 2. Claude desktop app: it can print the window.
    const desktop = await getDesktop();
    if (desktop?.window?.print) {
      setPrinting(true);
      try { if (await desktop.window.print()) return; } catch { /* fall through */ } finally { setPrinting(false); }
    }
    // 3. Claude on the web can't print from inside the page: save a print-ready file instead.
    const downloads = await window.claude.use('downloads').catch(() => null);
    if (downloads) {
      try {
        await downloads.save({ filename: 'cfa-exam-checklist.html', data: standalonePrintFile(checklist, examDate) });
        notify('Saved cfa-exam-checklist.html. Open it and it will bring up the print dialog.');
        return;
      } catch (e) {
        if (e?.code === 'declined') return;
      }
    }
    notify('Printing is not available here. Open this page in a browser tab or the Claude desktop app to print.');
  };

  const attention = [...sum.today, ...sum.overdue]; // due today first, then overdue

  return (
    <div className={printing ? 'stack checklist printing' : 'stack checklist'}>
      <section className="card checklist-head">
        <div className="countdown">
          {phase === 'none' ? (
            <>
              <div className="kpi-label">Exam date</div>
              <p className="muted small">Set your exam date to get due dates and a countdown.</p>
              <input type="date" aria-label="Exam date" onChange={(e) => e.target.value && setExamDate(e.target.value)} />
            </>
          ) : (
            <>
              <div className="kpi-value">
                {phase === 'past' ? 'Done' : left === 0 ? 'Today' : left}
                {phase !== 'past' && left > 0 && <span className="kpi-of"> day{left === 1 ? '' : 's'} left</span>}
              </div>
              <div className="kpi-sub">
                Exam {fmtDate(examDate)}
                {phase === 'focus' && left > 0 && ' · final stretch'}
              </div>
            </>
          )}
        </div>
        <div className="overall">
          <div className="bar-row">
            <strong>Checklist</strong>
            <span className="small muted">{sum.done} of {sum.total} done</span>
          </div>
          <div className="meter"><div className="meter-fill" style={{ width: `${sum.total ? (sum.done / sum.total) * 100 : 0}%` }} /></div>
          <div className="form-actions">
            <button className="btn primary" onClick={print}>Print checklist</button>
            <button className="btn" onClick={resetDefaults}>Reset to default list</button>
          </div>
        </div>
      </section>

      {phase === 'past' && (
        <section className="card notice">
          <p>
            Your exam date ({fmtDate(examDate)}) has passed, so nothing is marked overdue. Booked a new sitting?
            Update the date and the due dates will move with it.
          </p>
          <input type="date" aria-label="New exam date" defaultValue={examDate} onChange={(e) => e.target.value && setExamDate(e.target.value)} />
        </section>
      )}
      {phase === 'before' && (
        <p className="muted small hint-line">
          This list becomes your main focus {FOCUS_DAYS} days before the exam. Due dates are counted back from your exam date.
        </p>
      )}

      {attention.length > 0 && (
        <section className="card attention">
          <h2>Needs attention</h2>
          <ul className="cl-items">
            {attention.map((i) => (
              <li key={i.id} className={`cl-item ${itemStatus(i, examDate, today)}`}>
                <input type="checkbox" checked={false} aria-label={`Tick ${i.text}`} onChange={() => editItem(i.groupId, i.id, { done: true })} />
                <span className="cl-text-static">{i.text}</span>
                <span className="small muted">{i.group}</span>
                <span className={`pill ${itemStatus(i, examDate, today)}`}>{STATUS_LABEL[itemStatus(i, examDate, today)]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {checklist.groups.map((g) => {
        const done = g.items.filter((i) => i.done).length;
        return (
          <section key={g.id} className="card cl-group">
            <div className="bar-row">
              <h2>{g.name}</h2>
              <span className="small muted">{done}/{g.items.length}</span>
            </div>
            <div className="meter thin"><div className="meter-fill" style={{ width: `${g.items.length ? (done / g.items.length) * 100 : 0}%` }} /></div>
            <ul className="cl-items">
              {g.items.map((it, idx) => {
                const st = itemStatus(it, examDate, today);
                const due = dueDate(it, examDate);
                return (
                  <li key={it.id} className={`cl-item ${st}`}>
                    <input type="checkbox" checked={it.done} aria-label="Done" onChange={(e) => editItem(g.id, it.id, { done: e.target.checked })} />
                    <div className="cl-main">
                      <input className="cl-text" value={it.text} aria-label="Item" onChange={(e) => editItem(g.id, it.id, { text: e.target.value })} />
                      {(notesOpen[it.id] || it.note) && (
                        <input className="cl-note" value={it.note} placeholder="Add a note…" aria-label="Note"
                          autoFocus={notesOpen[it.id] && !it.note}
                          onChange={(e) => editItem(g.id, it.id, { note: e.target.value })} />
                      )}
                    </div>
                    <div className="cl-meta">
                      {STATUS_LABEL[st] && <span className={`pill ${st}`}>{STATUS_LABEL[st]}</span>}
                      <input type="date" className="cl-due" aria-label="Due date" value={due || ''} disabled={!examDate}
                        title={examDate ? 'Due date' : 'Set your exam date first'}
                        onChange={(e) => editItem(g.id, it.id, { daysBefore: e.target.value ? daysBeforeFor(e.target.value, examDate) : null })} />
                      <div className="row-actions">
                        <button className="btn icon" aria-label="Add note" title="Note" onClick={() => setNotesOpen((o) => ({ ...o, [it.id]: !o[it.id] }))}>✎</button>
                        <button className="btn icon" aria-label="Move up" onClick={() => moveItem(g.id, idx, -1)}>↑</button>
                        <button className="btn icon" aria-label="Move down" onClick={() => moveItem(g.id, idx, 1)}>↓</button>
                        <button className="btn icon danger" aria-label="Delete item" onClick={() => removeItem(g.id, it)}>✕</button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <AddItem onAdd={(t) => addItem(g.id, t)} />
          </section>
        );
      })}

      {/* Clean black-and-white sheet, only shown when printing. */}
      <div className="print-sheet" dangerouslySetInnerHTML={{ __html: printableHTML(checklist, examDate, today) }} />
    </div>
  );
}

function AddItem({ onAdd }) {
  const [text, setText] = useState('');
  return (
    <form
      className="inline-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onAdd(text.trim());
        setText('');
      }}
    >
      <input placeholder="Add an item…" value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn" type="submit">Add</button>
    </form>
  );
}
