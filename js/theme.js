/**
 * theme.js — Theme Management Module
 * ExamSeat Pro | BCA Final Year Project
 */

'use strict';

const Theme = {
  storageKey: 'esp_theme',

  init() {
    this.ensureThemeToggleExists();
    this.applyFromStorage();
    this.bindEvents();
  },

  ensureThemeToggleExists() {
    // Optional: UI is injected only if markup doesn't exist
    const existing = document.getElementById('theme-toggle');
    if (existing) return;

    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    const footer = sidebar.querySelector('.sidebar-footer');
    if (!footer) return;

    const row = document.createElement('div');
    row.style.marginTop = '12px';
    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;justify-content:space-between">
        <div style="display:flex;flex-direction:column;gap:2px">
          <span style="font-size:11px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px">Theme</span>
          <span style="font-size:12px;color:var(--text-secondary)" id="theme-label">Dark</span>
        </div>
        <button class="btn btn-secondary" id="theme-toggle" type="button" style="padding:8px 12px">
          Toggle
        </button>
      </div>
    `;
    footer.appendChild(row);
  },

  applyFromStorage() {
    const mode = localStorage.getItem(this.storageKey);
    const resolved = mode === 'dark' ? 'dark' : 'light';

    document.body.classList.toggle('theme-light', resolved === 'light');
    document.body.classList.toggle('theme-dark', resolved !== 'light');

    const label = document.getElementById('theme-label');
    if (label) label.textContent = resolved === 'light' ? 'Light' : 'Dark';
  },

  toggle() {
    const isLight = document.body.classList.contains('theme-light');
    const next = isLight ? 'dark' : 'light';
    localStorage.setItem(this.storageKey, next);

    document.body.classList.toggle('theme-light', next === 'light');
    document.body.classList.toggle('theme-dark', next !== 'light');

    const label = document.getElementById('theme-label');
    if (label) label.textContent = next === 'light' ? 'Light' : 'Dark';
  },

  bindEvents() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;

    btn.onclick = () => this.toggle();
  }
};

window.addEventListener('DOMContentLoaded', () => Theme.init());

