/* VSS shared theme controller — persistent, accessible light/dark mode. */
(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'vss-theme';
  const read = () => {
    try { return localStorage.getItem(key) === 'dark' ? 'dark' : 'light'; }
    catch (_) { return root.dataset.theme === 'dark' ? 'dark' : 'light'; }
  };
  const paint = mode => {
    const theme = mode === 'dark' ? 'dark' : 'light';
    root.dataset.theme = theme;
    try { localStorage.setItem(key, theme); } catch (_) {}
    const icon = theme === 'dark' ? '☀' : '☾';
    const top = document.getElementById('themeToggle');
    if (top) {
      top.textContent = icon;
      top.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      top.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    }
    const bottom = document.getElementById('bottomThemeToggle');
    const bottomIcon = bottom && bottom.querySelector('span');
    if (bottomIcon) bottomIcon.textContent = icon;
  };
  paint(read());
  const toggle = document.getElementById('themeToggle');
  if (toggle) toggle.addEventListener('click', () => paint(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  window.addEventListener('storage', event => {
    if (event.key === key) paint(event.newValue === 'dark' ? 'dark' : 'light');
  });
})();
