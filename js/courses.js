/**
 * courses.js — Course Management Module (Admin)
 * ExamSeat Pro | BCA Final Year Project
 */

'use strict';

const Courses = {
  filtered: [],

  render() {
    this.filtered = [...State.getCourses()];
    this.renderList();
    this.bindEvents();
  },

  renderList() {
    const list = document.getElementById('courses-list');
    if (!list) return;

    if (!Array.isArray(State.courses) || State.courses.length === 0) {
      list.innerHTML = `
        <div class="empty-rooms" id="empty-courses">
          <div class="empty-icon">🎓</div>
          <p>No courses added yet.</p>
          <button class="btn btn-primary" onclick="document.getElementById('btn-add-course').click()">Add Your First Course</button>
        </div>`;
      return;
    }

    // State.courses is stored as array of course names (strings)
    const courses = [...State.courses].filter(Boolean).sort();

    list.innerHTML = courses.map((c, idx) => {
      const usedCount = State.students.filter(s => s.course === c).length;
      return `
        <div class="exam-card" style="justify-content:space-between" id="course-card-${idx}">
          <div class="exam-info">
            <div class="exam-subject">${c}</div>
            <div class="exam-meta">Used by <strong>${usedCount}</strong> student(s)</div>
          </div>
          <div class="exam-actions">
            <button class="btn btn-secondary btn-icon" onclick="Courses.edit('${c}')" title="Edit">✏️</button>
            <button class="btn btn-danger btn-icon" onclick="Courses.delete('${c}')" title="Delete">🗑️</button>
          </div>
        </div>`;
    }).join('');
  },

  openAddModal() {
    document.getElementById('course-modal-title').textContent = 'Add Course';
    document.getElementById('course-name').value = '';
    document.getElementById('course-name').focus();
    document.getElementById('course-original-name').value = '';
    Modal.open('modal-course');
  },

  edit(courseName) {
    document.getElementById('course-modal-title').textContent = 'Edit Course';
    document.getElementById('course-name').value = courseName;
    document.getElementById('course-original-name').value = courseName;
    document.getElementById('course-name').focus();
    Modal.open('modal-course');
  },

  delete(courseName) {
    const usedCount = State.students.filter(s => s.course === courseName).length;
    if (usedCount > 0) {
      showToast('Cannot delete: course is used by students.', 'error');
      return;
    }

    if (!confirm(`Delete course "${courseName}"?`)) return;

    State.courses = State.courses.filter(c => c !== courseName);
    State.save();

    this.render();
    Dashboard.render();
    showToast('Course deleted.');
  },

  save(e) {
    e.preventDefault();

    const original = document.getElementById('course-original-name').value.trim();
    const name = document.getElementById('course-name').value.trim();

    if (!name) {
      showToast('Course name is required.', 'error');
      return;
    }

    if (State.courses.includes(name) && name !== original) {
      showToast('Course name already exists.', 'error');
      return;
    }

    if (original) {
      // Update course string everywhere (students that match the old name)
      State.courses = State.courses.map(c => (c === original ? name : c));
      State.students = State.students.map(s => (s.course === original ? { ...s, course: name } : s));
      showToast('Course updated.');
    } else {
      State.courses.push(name);
      showToast('Course added.');
    }

    State.save();
    Modal.close('modal-course');
    this.render();
    Dashboard.render();

    // Refresh students & exams if user is on those pages
    if (App && App.currentPage === 'students') Students.render();
    if (App && App.currentPage === 'exams') Exams.render();
  },

  bindEvents() {
    const addBtn = document.getElementById('btn-add-course');
    if (addBtn) addBtn.onclick = () => this.openAddModal();

    const closeBtn = document.getElementById('close-course-modal');
    const cancelBtn = document.getElementById('cancel-course');
    if (closeBtn) closeBtn.onclick = () => Modal.close('modal-course');
    if (cancelBtn) cancelBtn.onclick = () => Modal.close('modal-course');

    const form = document.getElementById('course-form');
    if (form) form.onsubmit = e => this.save(e);
  }
};

window.addEventListener('DOMContentLoaded', () => {
  // No-op; Courses.render is called by App.navigate('courses')
});

