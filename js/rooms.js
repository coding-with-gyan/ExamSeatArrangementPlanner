/**
 * rooms.js — Room Management Module
 * ExamSeat Pro | BCA Final Year Project
 */

'use strict';

const Rooms = {
  render() {
    this.renderRooms();
    this.bindEvents();
  },

  renderRooms() {
    const grid = document.getElementById('rooms-grid');
    const emptyEl = document.getElementById('empty-rooms');

    if (State.rooms.length === 0) {
      if (emptyEl) emptyEl.style.display = 'block';
      grid.innerHTML = `<div class="empty-rooms" id="empty-rooms">
        <div class="empty-icon">🏛️</div>
        <p>No rooms added yet.</p>
        <button class="btn btn-primary" onclick="document.getElementById('btn-add-room').click()">Add Your First Room</button>
      </div>`;
      return;
    }

    grid.innerHTML = State.rooms.map(r => this.renderRoomCard(r)).join('');
  },

  renderRoomCard(r) {
    const capacity = r.rows * r.cols;
    // Mini seat preview (max 60 dots for display)
    const maxDots = Math.min(capacity, 60);
    const displayRows = Math.min(r.rows, 8);
    const displayCols = Math.min(r.cols, Math.ceil(maxDots / displayRows));
    const dotGrid = `<div class="room-grid-preview" style="grid-template-columns:repeat(${displayCols},1fr);max-width:${displayCols * 18}px">
      ${Array.from({length: displayRows * displayCols}, () => `<div class="seat-dot"></div>`).join('')}
    </div>`;

    return `<div class="room-card">
      <div class="room-card-header">
        <div class="room-number">🏛️ Room ${r.number}</div>
        ${r.block ? `<span class="room-block-badge">${r.block}</span>` : ''}
      </div>
      <div class="room-stats">
        <div class="room-stat">
          <div class="room-stat-num">${capacity}</div>
          <div class="room-stat-label">Capacity</div>
        </div>
        <div class="room-stat">
          <div class="room-stat-num">${r.rows}</div>
          <div class="room-stat-label">Rows</div>
        </div>
        <div class="room-stat">
          <div class="room-stat-num">${r.cols}</div>
          <div class="room-stat-label">Columns</div>
        </div>
      </div>
      ${dotGrid}
      ${r.invigilator ? `<div style="font-size:12px;color:var(--text-muted);margin-bottom:12px">👤 ${r.invigilator}</div>` : ''}
      <div class="room-actions">
        <button class="btn btn-secondary btn-icon" onclick="Rooms.edit('${r.id}')" title="Edit">✏️</button>
        <button class="btn btn-danger btn-icon" onclick="Rooms.delete('${r.id}')" title="Delete">🗑️</button>
      </div>
    </div>`;
  },

  openAddModal() {
    document.getElementById('room-modal-title').textContent = 'Add Room';
    document.getElementById('room-id').value = '';
    document.getElementById('room-form').reset();
    document.getElementById('room-rows').value = 5;
    document.getElementById('room-cols').value = 6;
    this.updateCapacityPreview();
    Modal.open('modal-room');
  },

  edit(id) {
    const r = State.getRoom(id);
    if (!r) return;
    document.getElementById('room-modal-title').textContent = 'Edit Room';
    document.getElementById('room-id').value = r.id;
    document.getElementById('room-number').value = r.number;
    document.getElementById('room-block').value = r.block || '';
    document.getElementById('room-rows').value = r.rows;
    document.getElementById('room-cols').value = r.cols;
    document.getElementById('room-invigilator').value = r.invigilator || '';
    this.updateCapacityPreview();
    Modal.open('modal-room');
  },

  delete(id) {
    // Check if room is used in any exam
    const usedInExam = State.exams.some(ex => ex.rooms.includes(id));
    if (usedInExam) {
      showToast('Cannot delete: Room is assigned to an exam.', 'error');
      return;
    }
    if (!confirm('Delete this room?')) return;
    State.rooms = State.rooms.filter(r => r.id !== id);
    State.save();
    this.render();
    Dashboard.render();
    showToast('Room deleted.');
  },

  updateCapacityPreview() {
    const rows = parseInt(document.getElementById('room-rows').value) || 0;
    const cols = parseInt(document.getElementById('room-cols').value) || 0;
    document.getElementById('room-capacity-preview').textContent = rows * cols;
  },

  save(e) {
    e.preventDefault();
    const id = document.getElementById('room-id').value;
    const number = document.getElementById('room-number').value.trim();
    const block = document.getElementById('room-block').value.trim();
    const rows = parseInt(document.getElementById('room-rows').value);
    const cols = parseInt(document.getElementById('room-cols').value);
    const invigilator = document.getElementById('room-invigilator').value.trim();

    if (!number || !rows || !cols) { showToast('Please fill all required fields.', 'error'); return; }
    if (rows < 1 || rows > 20 || cols < 1 || cols > 20) { showToast('Rows and columns must be between 1 and 20.', 'error'); return; }

    const dup = State.rooms.find(r => r.number === number && r.id !== id);
    if (dup) { showToast('Room number already exists!', 'error'); return; }

    if (id) {
      const r = State.getRoom(id);
      Object.assign(r, { number, block, rows, cols, invigilator });
      showToast('Room updated successfully!');
    } else {
      State.rooms.push({ id: uid(), number, block, rows, cols, invigilator });
      showToast('Room added successfully!');
    }

    State.save();
    Modal.close('modal-room');
    this.render();
    Dashboard.render();
  },

  bindEvents() {
    document.getElementById('btn-add-room').onclick = () => this.openAddModal();
    document.getElementById('room-form').onsubmit = e => this.save(e);
    document.getElementById('close-room-modal').onclick = () => Modal.close('modal-room');
    document.getElementById('cancel-room').onclick = () => Modal.close('modal-room');
    document.getElementById('room-rows').oninput = () => this.updateCapacityPreview();
    document.getElementById('room-cols').oninput = () => this.updateCapacityPreview();
  }
};
