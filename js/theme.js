/**
 * theme.js — Theme Management Module
 * ExamSeat Pro
 */

'use strict';

const Theme = {
  storageKey: 'esp_theme',

  init() {
    this.applyFromStorage();
    this.bindEvents();
  },

  applyFromStorage() {
    const mode = localStorage.getItem(this.storageKey);
    // Default to light mode
    const resolved = mode === 'dark' ? 'dark' : 'light';
    document.body.classList.toggle('theme-light', resolved === 'light');
    document.body.classList.toggle('theme-dark', resolved === 'dark');
    this._updateToggleLabel(resolved);
  },

  toggle() {
    const isLight = document.body.classList.contains('theme-light');
    const next = isLight ? 'dark' : 'light';
    localStorage.setItem(this.storageKey, next);
    document.body.classList.toggle('theme-light', next === 'light');
    document.body.classList.toggle('theme-dark', next === 'dark');
    this._updateToggleLabel(next);
    
    // Sync 3D scene lighting and grid floor with theme changes
    if (typeof ThreeManager !== 'undefined') {
      ThreeManager.updateTheme();
    }
  },

  _updateToggleLabel(mode) {
    const label = document.querySelector('.theme-toggle-label');
    if (label) {
      label.textContent = mode === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
    }
  },

  bindEvents() {
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.onclick = () => this.toggle();
  }
};

window.addEventListener('DOMContentLoaded', () => Theme.init());
