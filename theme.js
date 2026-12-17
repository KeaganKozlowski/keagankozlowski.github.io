/* Theme (light / dark) and accent colour. The <head> script applies the saved
   choice before first paint; this file handles switching. */
(() => {
  'use strict';
  const KOZ = (window.KOZ = window.KOZ || {});
  const root = document.documentElement;
  const ACCENTS = ['red', 'blue', 'green', 'yellow'];

  const read = (k) => { try { return localStorage.getItem('koz:' + k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem('koz:' + k, v); } catch { /* private mode */ } };

  const current = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
  const accent = () => root.dataset.accent || 'red';

  function syncUi() {
    const dark = current() === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('aria-pressed', String(dark));
      const label = btn.querySelector('.theme-label');
      if (label) label.textContent = dark ? 'Light mode' : 'Dark mode';
    });
    document.querySelectorAll('[data-accent-pick]').forEach((s) => {
      s.setAttribute('aria-pressed', String(s.dataset.accentPick === accent()));
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
  }

  function setTheme(theme, persist = true) {
    if (theme !== 'dark' && theme !== 'light') return false;
    root.dataset.theme = theme;
    if (persist) write('theme', theme);
    syncUi();
    document.dispatchEvent(new CustomEvent('koz:theme', { detail: theme }));
    return true;
  }

  function toggle() {
    setTheme(current() === 'dark' ? 'light' : 'dark');
    KOZ.achievements && KOZ.achievements.unlock('night');
  }

  function setAccent(name) {
    if (!ACCENTS.includes(name)) return false;
    if (name === 'red') delete root.dataset.accent;
    else root.dataset.accent = name;
    write('accent', name);
    syncUi();
    document.dispatchEvent(new CustomEvent('koz:theme', { detail: current() }));
    if (name !== 'red' && KOZ.achievements) KOZ.achievements.unlock('wax');
    return true;
  }

  // Follow the OS setting until the visitor picks one themselves.
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystemChange = (e) => { if (!read('theme')) setTheme(e.matches ? 'dark' : 'light', false); };
  media.addEventListener ? media.addEventListener('change', onSystemChange) : media.addListener(onSystemChange);

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-theme-toggle]');
    if (t) { toggle(); return; }
    const s = e.target.closest('[data-accent-pick]');
    if (s) setAccent(s.dataset.accentPick);
  });

  KOZ.theme = { set: setTheme, toggle, setAccent, accents: ACCENTS, current, accent };
  syncUi();
})();