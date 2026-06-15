/**
 * admin-data.js — Admin utilities for data export/import and reset
 * ExamSeat Pro | BCA Final Year Project
 */

'use strict';

const AdminData = {
  storageKeys: ['esp_courses', 'esp_students', 'esp_rooms', 'esp_exams', 'esp_arrangements'],

  init() {
    this.ensureButtonsExists();
    this.bindEvents();
  },

  ensureButtonsExists() {
    // Optional injection into sidebar footer. Avoid duplicating.
    if (document.getElementById('btn-clear-data')) return;

    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    const footer = sidebar.querySelector('.sidebar-footer');
    if (!footer) return;

    const wrap = document.createElement('div');
    wrap.style.marginTop = '12px';
    wrap.style.display = 'flex';
    wrap.style.flexDirection = 'column';
    wrap.style.gap = '10px';

    wrap.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        <button class="btn btn-danger" id="btn-clear-data" type="button">🧹 Clear All Data</button>
      </div>
      <div style="font-size:11px;color:var(--text-muted);line-height:1.35">
        Clear removes saved data from this browser.
      </div>
    `;

    footer.appendChild(wrap);
  },

  bindEvents() {
    const clearBtn = document.getElementById('btn-clear-data');

    if (clearBtn) {
      clearBtn.onclick = () => this.clear();
    }
  },

  clear() {
    if (!confirm('Clear all saved data on this browser? This cannot be undone.')) return;
    this.storageKeys.forEach(k => localStorage.removeItem(k));

    // Force refresh (the app seeds demo data when student+room are empty)
    location.reload();
  }
};

window.addEventListener('DOMContentLoaded', () => AdminData.init());

