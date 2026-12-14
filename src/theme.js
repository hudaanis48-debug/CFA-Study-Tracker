// Theme preference: 'light' | 'dark' | null (null = follow the device / host).
// index.html applies the saved choice before first paint; this module keeps it in sync.
export const THEME_KEY = 'cfa-study-tracker:theme';

export function getSavedTheme() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

export function applyTheme(pref) {
  const root = document.documentElement;
  if (pref) root.setAttribute('data-app-theme', pref);
  else root.removeAttribute('data-app-theme');
  try {
    if (pref) localStorage.setItem(THEME_KEY, pref);
    else localStorage.removeItem(THEME_KEY);
  } catch { /* storage blocked: still applies for this visit */ }
}

// What is actually showing right now.
export function effectiveTheme() {
  const root = document.documentElement;
  const pref = root.getAttribute('data-app-theme');
  if (pref) return pref;
  const host = root.getAttribute('data-theme'); // set by the Claude viewer, if any
  if (host === 'light' || host === 'dark') return host;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
