import { useEffect, useRef, useState } from 'react';

// In-page replacement for window.confirm / window.alert, which some embedded
// browsers (and sandboxed previews) silently ignore.
let push = null;

export function ask(message, { okLabel = 'Delete', cancelLabel = 'Cancel', danger = true } = {}) {
  return new Promise((resolve) => {
    if (!push) return resolve(window.confirm(message));
    push({ message, okLabel, cancelLabel, danger, resolve });
  });
}

export function notify(message) {
  return ask(message, { okLabel: 'OK', cancelLabel: null, danger: false });
}

export default function DialogHost() {
  const [dlg, setDlg] = useState(null);
  const okRef = useRef(null);

  useEffect(() => {
    push = setDlg;
    return () => { push = null; };
  }, []);

  useEffect(() => {
    if (!dlg) return;
    okRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && close(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dlg]);

  const close = (result) => {
    dlg?.resolve(result);
    setDlg(null);
  };

  if (!dlg) return null;
  return (
    <div className="modal-backdrop" onClick={() => close(false)}>
      <div className="modal card" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <p>{dlg.message}</p>
        <div className="form-actions end">
          {dlg.cancelLabel && <button className="btn" onClick={() => close(false)}>{dlg.cancelLabel}</button>}
          <button ref={okRef} className={dlg.danger ? 'btn danger-fill' : 'btn primary'} onClick={() => close(true)}>
            {dlg.okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
