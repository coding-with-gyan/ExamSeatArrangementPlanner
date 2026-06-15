/**
 * exams.js — Exam Management Module
 * ExamSeat Pro | BCA Final Year Project
 */

'use strict';

const Exams = {
  currentTab: 'upcoming',

  render() {
    this.renderList();
    this.bindEvents();
  },

  renderList() {
    const list = document.getElementById('exams-list');
    if (State.exams.length === 0) {
      list.innerHTML = `<div class="empty-rooms" id="empty-exams">
        <div class="empty-icon">📝</div>
        <p>No exams created yet.</p>
        <button class="btn btn-primary" onclick="document.getElementById('btn-add-exam').click()">Create First Exam</button>
      </div>`;
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sorted = [...State.exams].sort((a,b) => new Date(a.date) - new Date(b.date));

    // Categorize exams
    const upcomingExams = sorted.filter(ex => new Date(ex.date + 'T00:00:00') >= today);
    const pastExams = sorted.filter(ex => new Date(ex.date + 'T00:00:00') < today);

    // Render based on current tab
    const examsToShow = this.currentTab === 'upcoming' ? upcomingExams : pastExams;

    if (examsToShow.length === 0) {
      const emptyMessage = this.currentTab === 'upcoming' 
        ? 'No upcoming exams scheduled.' 
        : 'No past exams found.';
      list.innerHTML = `<div class="empty-rooms">
        <div class="empty-icon">${this.currentTab === 'upcoming' ? '📅' : '📚'}</div>
        <p>${emptyMessage}</p>
      </div>`;
      return;
    }

    list.innerHTML = examsToShow.map(ex => this.renderExamCard(ex)).join('');
  },

  switchTab(tab) {
    this.currentTab = tab;
    document.querySelectorAll('.exam-tab').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${tab}`).classList.add('active');
    this.renderList();
  },

  renderExamCard(ex) {
    const d = new Date(ex.date + 'T00:00:00');
    const status = ex.status || 'pending';

    const day = d.getDate().toString().padStart(2,'0');
    const month = d.toLocaleString('default',{month:'short'}).toUpperCase();
    const hasArr = !!State.arrangements[ex.id];
    const rooms = ex.rooms.map(rid => State.getRoom(rid)).filter(Boolean);
    const totalCap = rooms.reduce((a,r) => a + r.rows * r.cols, 0);
    const enrolledCount = State.students.filter(s => ex.courses.includes(s.course)).length;

    return `<div class="exam-card" id="exam-card-${ex.id}">
      <div class="exam-date-box">
        <div class="exam-day">${day}</div>
        <div class="exam-month">${month}</div>
      </div>
      <div class="exam-info">
        <div class="exam-subject">${ex.subject}</div>
        <div class="exam-meta">
          ${ex.code ? `<strong>${ex.code}</strong> • ` : ''}
          🕐 ${fmtTime(ex.time)} • ⏱ ${fmtDuration(ex.duration)} • Sem ${ex.semester}
        </div>
        <div class="exam-tags">
          ${ex.courses.map(c => `<span class="exam-tag" style="color:${getCourseVar(c)}">${c}</span>`).join('')}
          <span class="exam-tag">🏛️ ${rooms.length} Room(s) (${totalCap} seats)</span>
          <span class="exam-tag">👥 ${enrolledCount} Students</span>
          <span class="exam-tag ${status === 'completed' ? 'has-arrangement-badge' : 'no-arrangement-badge'}">${status === 'completed' ? '✅ Completed' : '⏳ Pending'}</span>
          <span class="${hasArr ? 'has-arrangement-badge' : 'no-arrangement-badge'}">${hasArr ? '✅ Arranged' : '⏳ Not Arranged'}</span>
        </div>
      </div>
      <div class="exam-actions">

        <button class="btn btn-accent btn-icon" onclick="App.navigate('seating');setTimeout(()=>Seating.selectExam('${ex.id}'),100)" title="Generate Seating">🎲</button>
        <button class="btn btn-secondary btn-icon" onclick="Exams.toggleStatus('${ex.id}')" title="Toggle Exam Status">${(ex.status||'pending')==='completed'?'↩️ Mark Pending':'✅ Mark Completed'}</button>
        <button class="btn btn-secondary btn-icon" onclick="Exams.edit('${ex.id}')" title="Edit">✏️</button>
        <button class="btn btn-danger btn-icon" onclick="Exams.delete('${ex.id}')" title="Delete">🗑️</button>

      </div>
    </div>`;
  },

  openAddModal() {
    document.getElementById('exam-modal-title').textContent = 'Create Exam';
    document.getElementById('exam-id').value = '';
    document.getElementById('exam-form').reset();
    document.getElementById('exam-semester').value = '6';
    document.getElementById('exam-duration').value = '180';
    document.getElementById('exam-time').value = '09:00';
    this.populateCourseCheckboxes([]);
    this.populateRoomCheckboxes([]);
    Modal.open('modal-exam');
  },

  edit(id) {
    const ex = State.getExam(id);
    if (!ex) return;
    document.getElementById('exam-modal-title').textContent = 'Edit Exam';
    document.getElementById('exam-id').value = ex.id;
    document.getElementById('exam-subject').value = ex.subject;
    document.getElementById('exam-code').value = ex.code || '';
    document.getElementById('exam-date').value = ex.date;
    document.getElementById('exam-time').value = ex.time;
    document.getElementById('exam-duration').value = ex.duration;
    document.getElementById('exam-semester').value = ex.semester;
    this.populateCourseCheckboxes(ex.courses);
    this.populateRoomCheckboxes(ex.rooms);
    Modal.open('modal-exam');
  },

  delete(id) {
    if (!confirm('Delete this exam and all its seating arrangements?')) return;
    State.exams = State.exams.filter(e => e.id !== id);
    delete State.arrangements[id];
    State.save();
    this.render();
    Dashboard.render();
    showToast('Exam deleted.');
  },

  toggleStatus(id) {
    const ex = State.getExam(id);
    if (!ex) return;
    ex.status = (ex.status === 'completed') ? 'pending' : 'completed';
    // If marking completed, keep arrangements as-is.
    State.save();
    this.render();
    Dashboard.render();
    showToast(`Exam marked as ${ex.status}.`);
  },


  populateCourseCheckboxes(selected) {
    const container = document.getElementById('exam-courses-checkboxes');
    const courses = State.getCourses();
    if (courses.length === 0) {
      container.innerHTML = '<p class="hint-text">Add students first to see available courses.</p>';
      return;
    }
    container.innerHTML = courses.map(c => {
      const checked = selected.includes(c);
      return `<label class="checkbox-item ${checked ? 'checked' : ''}">
        <input type="checkbox" name="exam-course" value="${c}" ${checked ? 'checked' : ''} onchange="this.parentElement.classList.toggle('checked',this.checked)">
        <span style="color:${getCourseVar(c)}">${c}</span>
      </label>`;
    }).join('');
  },

  populateRoomCheckboxes(selected) {
    const container = document.getElementById('exam-rooms-checkboxes');
    if (State.rooms.length === 0) {
      container.innerHTML = '<p class="hint-text">Add rooms first to assign them.</p>';
      return;
    }
    container.innerHTML = State.rooms.map(r => {
      const checked = selected.includes(r.id);
      return `<label class="checkbox-item ${checked ? 'checked' : ''}">
        <input type="checkbox" name="exam-room" value="${r.id}" ${checked ? 'checked' : ''} onchange="this.parentElement.classList.toggle('checked',this.checked)">
        ${r.number} (${r.rows*r.cols} seats)
      </label>`;
    }).join('');
  },

  save(e) {
    e.preventDefault();
    const id = document.getElementById('exam-id').value;
    const subject = document.getElementById('exam-subject').value.trim();
    const code = document.getElementById('exam-code').value.trim();
    const date = document.getElementById('exam-date').value;
    const time = document.getElementById('exam-time').value;
    const duration = parseInt(document.getElementById('exam-duration').value);
    const semester = parseInt(document.getElementById('exam-semester').value);

    const courses = [...document.querySelectorAll('input[name="exam-course"]:checked')].map(c => c.value);
    const rooms = [...document.querySelectorAll('input[name="exam-room"]:checked')].map(r => r.value);

    if (!subject || !date || !time) { showToast('Please fill all required fields.', 'error'); return; }
    if (courses.length === 0) { showToast('Please select at least one course.', 'error'); return; }
    if (rooms.length === 0) { showToast('Please select at least one room.', 'error'); return; }

    // Capacity check
    const totalCap = rooms.reduce((a, rid) => {
      const r = State.getRoom(rid);
      return a + (r ? r.rows * r.cols : 0);
    }, 0);
    const enrolled = State.students.filter(s => courses.includes(s.course)).length;
    if (enrolled > totalCap) {
      if (!confirm(`Warning: ${enrolled} students enrolled but only ${totalCap} seats available. Continue anyway?`)) return;
    }

    const examData = { subject, code, date, time, duration, semester, courses, rooms };

    if (id) {
      const ex = State.getExam(id);
      Object.assign(ex, examData);
      // Clear arrangement if config changed
      delete State.arrangements[id];
      showToast('Exam updated. Please regenerate seating arrangement.');
    } else {
      State.exams.push({ id: uid(), ...examData });
      showToast('Exam created successfully!');
    }

    State.save();
    Modal.close('modal-exam');
    this.render();
    Dashboard.render();
  },

  bindEvents() {
    document.getElementById('btn-add-exam').onclick = () => this.openAddModal();
    document.getElementById('exam-form').onsubmit = e => this.save(e);
    document.getElementById('close-exam-modal').onclick = () => Modal.close('modal-exam');
    document.getElementById('cancel-exam').onclick = () => Modal.close('modal-exam');

    // Tab switching
    document.querySelectorAll('.exam-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.switchTab(tab.dataset.tab);
      });
    });
  }
};
