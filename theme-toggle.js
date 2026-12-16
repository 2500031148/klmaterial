// ============================================================
// Theme Toggle (Dark/Light) — KL Material
// Single source of truth for data-theme & localStorage persistence
// ============================================================

(function () {
  'use strict';

  const THEME_KEY = 'klm-theme-v1';
  const LEGACY_KEY = 'theme';

  function readSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY) || localStorage.getItem(LEGACY_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch (e) {
      return 'dark';
    }
  }

  function applyTheme(theme) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
    try {
      localStorage.setItem(THEME_KEY, resolved);
      localStorage.setItem(LEGACY_KEY, resolved);
    } catch (e) {}
    const btn = document.getElementById('themeToggleBtn');
    if (btn) btn.innerHTML = resolved === 'light' ? '🌙' : '☀️';
  }

  let currentTheme = readSavedTheme();
  applyTheme(currentTheme);

  window.addEventListener('storage', (e) => {
    if (e.key === THEME_KEY || e.key === LEGACY_KEY) {
      currentTheme = readSavedTheme();
      applyTheme(currentTheme);
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    const navLinks = document.querySelector('.nav-links, #nLinks');
    const mobileBtn = document.querySelector('.mobile-btn, #mobBtn');
    const navContainer = document.querySelector('.nav-container');

    if (!navContainer || document.getElementById('themeToggleBtn')) return;

    const btn = document.createElement('button');
    btn.id = 'themeToggleBtn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Toggle light/dark theme');
    btn.title = 'Toggle light/dark theme';
    btn.innerHTML = currentTheme === 'light' ? '🌙' : '☀️';

    btn.style.cssText = `
      background: transparent; border: none; font-size: 1.15rem;
      cursor: pointer; padding: 6px; margin-left: auto; margin-right: 12px;
      line-height: 1; transition: transform 0.2s ease;
    `;

    btn.addEventListener('mouseenter', () => { btn.style.transform = 'scale(1.1)'; });
    btn.addEventListener('mouseleave', () => { btn.style.transform = 'scale(1)'; });

    btn.addEventListener('click', () => {
      currentTheme = currentTheme === 'light' ? 'dark' : 'light';
      applyTheme(currentTheme);

      let t = document.getElementById('klToast');
      if (!t) {
        t = document.createElement('div');
        t.id = 'klToast';
        t.className = 'glass toast-msg';
        document.body.appendChild(t);
      }
      t.textContent = currentTheme === 'light' ? 'Light Mode On ☀️' : 'Dark Mode On 🌙';
      t.classList.add('show');
      setTimeout(() => t.classList.remove('show'), 2000);
    });

    if (mobileBtn) {
      navContainer.insertBefore(btn, mobileBtn);
    } else if (navLinks) {
      navContainer.insertBefore(btn, navLinks.nextSibling);
    } else {
      navContainer.appendChild(btn);
    }
  });
})();
