/**
 * students.js — Student Management Module
 * ExamSeat Pro | BCA Final Year Project
 */

'use strict';

const Students = {
  filtered: [],

  render() {
    this.filtered = [...State.students];
    this.renderTable();
    this.updateCourseFilter();
    this.updateDatalist();
    this.bindEvents();
  },

  updateCourseFilter() {
    const sel = document.getElementById('student-filter-course');
    const current = sel.value;
    const courses = State.getCourses();
    sel.innerHTML = `<option value="">All Courses</option>` +
      courses.map(c => `<option value="${c}" ${current===c?'selected':''}>${c}</option>`).join('');
  },

  updateDatalist() {
    const dl = document.getElementById('course-list');
    const courses = State.getCourses();
    dl.innerHTML = courses.map(c => `<option value="${c}"></option>`).join('');
  },


  applyFilters() {
    const search = document.getElementById('student-search').value.toLowerCase().trim();
    const course = document.getElementById('student-filter-course').value;
    const year = document.getElementById('student-filter-year').value;
    this.filtered = State.students.filter(s => {
      const matchSearch = !search || s.name.toLowerCase().includes(search) || s.roll.toLowerCase().includes(search);
      const matchCourse = !course || s.course === course;
      const matchYear = !year || s.year === year;
      return matchSearch && matchCourse && matchYear;
    });
    this.renderTable();
  },

  renderTable() {
    const tbody = document.getElementById('students-tbody');
    if (this.filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-td">
        ${State.students.length === 0 ? 'No students added yet. Click <strong>Add Student</strong> to begin.' : 'No students match the current filters.'}
      </td></tr>`;
      return;
    }
    tbody.innerHTML = this.filtered.map((s, i) => {
      const bg = getCourseBg(s.course, 0.2);
      const col = getCourseVar(s.course);
      return `<tr>
        <td style="color:var(--text-muted)">${i + 1}</td>
        <td><code style="background:var(--surface-3);padding:2px 8px;border-radius:6px;font-size:12px">${s.roll}</code></td>
        <td><strong>${s.name}</strong>${s.email ? `<br><span style="font-size:11px;color:var(--text-muted)">${s.email}</span>` : ''}</td>
        <td><span class="course-chip" style="background:${bg};color:${col};border:1px solid ${col}">${s.course}</span></td>
        <td>Year ${s.year}</td>
        <td><span style="font-size:18px">${s.gender==='Female'?'👩':s.gender==='Other'?'🧑':'👨'}</span> ${s.gender}</td>
        <td>
          <div class="action-btns">
            <button class="btn btn-secondary btn-icon" onclick="Students.edit('${s.id}')" title="Edit">✏️</button>
            <button class="btn btn-danger btn-icon" onclick="Students.delete('${s.id}')" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>`;
    }).join('');
  },

  openAddModal() {
    document.getElementById('student-modal-title').textContent = 'Add Student';
    document.getElementById('student-id').value = '';
    document.getElementById('student-form').reset();
    Modal.open('modal-student');
  },

  edit(id) {
    const s = State.getStudent(id);
    if (!s) return;
    document.getElementById('student-modal-title').textContent = 'Edit Student';
    document.getElementById('student-id').value = s.id;
    document.getElementById('student-roll').value = s.roll;
    document.getElementById('student-name').value = s.name;
    document.getElementById('student-course').value = s.course;
    document.getElementById('student-year').value = s.year;
    document.getElementById('student-gender').value = s.gender;
    document.getElementById('student-email').value = s.email || '';
    Modal.open('modal-student');
  },

  delete(id) {
    if (!confirm('Delete this student? This action cannot be undone.')) return;
    State.students = State.students.filter(s => s.id !== id);
    State.save();
    this.render();
    Dashboard.render();
    showToast('Student deleted.');
  },

  save(e) {
    e.preventDefault();
    const id = document.getElementById('student-id').value;
    const roll = document.getElementById('student-roll').value.trim();
    const name = document.getElementById('student-name').value.trim();
    const course = document.getElementById('student-course').value.trim();
    const year = document.getElementById('student-year').value;
    const gender = document.getElementById('student-gender').value;
    const email = document.getElementById('student-email').value.trim();

    if (!roll || !name || !course || !year) { showToast('Please fill all required fields.', 'error'); return; }

    // Course must exist in admin-controlled course list
    const knownCourses = State.getCourses();
    if (!knownCourses.includes(course)) {
      showToast('Selected course is not available. Please add it from Courses first.', 'error');
      return;
    }


    // Check duplicate roll
    const dup = State.students.find(s => s.roll === roll && s.id !== id);
    if (dup) { showToast('Roll number already exists!', 'error'); return; }

    if (id) {
      const s = State.getStudent(id);
      Object.assign(s, { roll, name, course, year, gender, email });
      showToast('Student updated successfully!');
    } else {
      State.students.push({ id: uid(), roll, name, course, year, gender, email });
      showToast('Student added successfully!');
    }

    State.save();
    Modal.close('modal-student');
    this.render();
    Dashboard.render();
  },

  importCSV() {
    const text = document.getElementById('csv-input').value.trim();
    if (!text) { showToast('Please paste CSV data first.', 'warn'); return; }
    const lines = text.split('\n').filter(l => l.trim());
    const parsed = [];
    const errors = [];

    lines.forEach((line, i) => {
      const parts = line.split(',').map(p => p.trim());
      if (parts.length < 4) { errors.push(`Line ${i+1}: Not enough columns`); return; }
      const [roll, name, course, year, gender='Male'] = parts;
      if (!roll || !name || !course || !year) { errors.push(`Line ${i+1}: Missing required data`); return; }
      parsed.push({ id: uid(), roll, name, course, year: year.replace(/\D/g,''), gender, email: '' });
    });

    const preview = document.getElementById('csv-preview');
    if (errors.length > 0) {
      preview.innerHTML = `<p style="color:var(--danger);font-size:12px">⚠️ ${errors.length} error(s): ${errors.join('; ')}</p>`;
    }
    if (parsed.length > 0) {
      preview.innerHTML += `<div class="table-card" style="margin-top:8px">
        <table class="data-table" style="font-size:12px">
          <thead><tr><th>Roll</th><th>Name</th><th>Course</th><th>Year</th><th>Gender</th></tr></thead>
          <tbody>${parsed.map(s => `<tr><td>${s.roll}</td><td>${s.name}</td><td>${s.course}</td><td>${s.year}</td><td>${s.gender}</td></tr>`).join('')}</tbody>
        </table>
      </div>
      <p style="margin-top:8px;font-size:12px;color:var(--success)">✅ ${parsed.length} student(s) ready to import</p>`;
      document.getElementById('import-csv-btn').disabled = false;
      document.getElementById('import-csv-btn')._data = parsed;
    }
  },

  doImport() {
    const btn = document.getElementById('import-csv-btn');
    const data = btn._data;
    if (!data) return;
    let added = 0;
    data.forEach(s => {
      if (!State.students.find(x => x.roll === s.roll)) {
        State.students.push(s);
        added++;
      }
    });
    State.save();
    Modal.close('modal-csv');
    this.render();
    Dashboard.render();
    showToast(`Imported ${added} student(s) successfully!`);
    document.getElementById('csv-input').value = '';
    document.getElementById('csv-preview').innerHTML = '';
    document.getElementById('import-csv-btn').disabled = true;
  },

  bindEvents() {
    document.getElementById('btn-add-student').onclick = () => this.openAddModal();
    document.getElementById('student-form').onsubmit = e => this.save(e);
    document.getElementById('close-student-modal').onclick = () => Modal.close('modal-student');
    document.getElementById('cancel-student').onclick = () => Modal.close('modal-student');
    document.getElementById('student-search').oninput = () => this.applyFilters();
    document.getElementById('student-filter-course').onchange = () => this.applyFilters();
    document.getElementById('student-filter-year').onchange = () => this.applyFilters();
    document.getElementById('btn-import-csv').onclick = () => Modal.open('modal-csv');
    document.getElementById('close-csv-modal').onclick = () => Modal.close('modal-csv');
    document.getElementById('cancel-csv').onclick = () => Modal.close('modal-csv');
    document.getElementById('parse-csv').onclick = () => this.importCSV();
    document.getElementById('import-csv-btn').onclick = () => this.doImport();
  }
};
