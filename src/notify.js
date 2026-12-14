// Notification delivery, best channel first:
//  1. Claude desktop app (artifact installed as an app): desktop.notification
//  2. Browser Notification API (when self-hosted or run locally)
//  3. In-app banner (always)

let desktopPromise = null;

export function getDesktop() {
  if (!desktopPromise) {
    desktopPromise =
      typeof window !== 'undefined' && window.claude?.use
        ? window.claude.use('desktop').catch(() => null)
        : Promise.resolve(null);
  }
  return desktopPromise;
}

const webSupported = () => typeof window !== 'undefined' && 'Notification' in window && window.isSecureContext;

// Returns { channel: 'desktop' | 'web' | 'in-app', state, canInstall }
export async function notificationStatus() {
  const desktop = await getDesktop();
  if (desktop?.notification) {
    let state = 'prompt';
    try { state = await desktop.permissions.state('notifications'); } catch { /* unknown */ }
    return { channel: 'desktop', state, canInstall: false };
  }
  let canInstall = false;
  try { canInstall = (await desktop?.install?.state()) === 'available'; } catch { /* ignore */ }
  if (webSupported() && !window.claude) {
    return { channel: 'web', state: Notification.permission === 'default' ? 'prompt' : Notification.permission, canInstall };
  }
  return { channel: 'in-app', state: 'granted', canInstall };
}

// Must be called from a click.
export async function requestNotifications() {
  const desktop = await getDesktop();
  if (desktop?.notification) {
    try {
      const res = await desktop.permissions.request(['notifications']);
      return res.notifications;
    } catch {
      return 'denied';
    }
  }
  if (webSupported() && !window.claude) {
    try {
      const p = await Notification.requestPermission();
      return p === 'default' ? 'prompt' : p;
    } catch {
      return 'denied';
    }
  }
  return 'granted';
}

export async function installDesktopApp() {
  const desktop = await getDesktop();
  try { return await desktop?.install?.request(); } catch { return 'failed'; }
}

let toastPush = null;
export const setToastHandler = (fn) => { toastPush = fn; };

export const showToast = (body, opts = {}) => toastPush?.(body, opts);

export async function sendNotification(body) {
  toastPush?.(body, { kind: 'reminder' });
  const desktop = await getDesktop();
  if (desktop?.notification) {
    try { await desktop.notification.show({ body: body.slice(0, 300) }); return; } catch { /* fall through */ }
  }
  if (webSupported() && !window.claude && Notification.permission === 'granted') {
    try { new Notification('CFA Study Tracker', { body, tag: 'cfa-reminder' }); } catch { /* ignore */ }
  }
}

// Give the installed desktop app its own icon.
export async function setDesktopIcon() {
  const desktop = await getDesktop();
  if (!desktop?.app?.dock?.setIcon) return;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#2456c9';
  g.beginPath();
  g.roundRect(16, 16, 224, 224, 52);
  g.fill();
  g.fillStyle = '#ffffff';
  g.font = '800 78px system-ui, -apple-system, Segoe UI, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('CFA', 128, 120);
  g.fillRect(70, 170, 116, 10);
  desktop.app.dock.setIcon(c.toDataURL('image/png')).catch(() => {});
}
