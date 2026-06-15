/**
 * seating.js — Core Seating Arrangement Generator
 * ExamSeat Pro | BCA Final Year Project
 *
 * Algorithm:
 * 1. Collect enrolled students grouped by course, sort by roll number
 * 2. Interleave students from different courses (anti-malpractice)
 * 3. Fill rooms sequentially row by row, overflow to next room
 * 4. Store arrangement and render visual seat grid
 */

'use strict';

const Seating = {
  render() {
    this.populateExamSelect();
    this.bindEvents();
  },

  populateExamSelect() {
    const sel = document.getElementById('seating-exam-select');
    const current = sel.value;
    sel.innerHTML = `<option value="">-- Choose an Exam --</option>` +
      State.exams.map(ex => {
        const hasArr = !!State.arrangements[ex.id];
        return `<option value="${ex.id}" ${current===ex.id?'selected':''}>${ex.subject} — ${fmtDate(ex.date)}${hasArr?' ✅':''}</option>`;
      }).join('');
    if (current) sel.value = current;
  },

  selectExam(id) {
    document.getElementById('seating-exam-select').value = id;
    if (State.arrangements[id]) {
      this.renderArrangement(id);
    }
  },

  // ============================================================
  // CORE ALGORITHM
  // ============================================================
  generateArrangement(examId, mode) {
    const exam = State.getExam(examId);
    if (!exam) return null;

    // Get students per course
    const courseGroups = {};
    exam.courses.forEach(c => {
      courseGroups[c] = State.students
        .filter(s => s.course === c)
        .sort((a,b) => a.roll.localeCompare(b.roll, undefined, {numeric:true}));
    });

    // Flatten by mode
    let studentQueue = [];
    if (mode === 'interleave') {
      // Interleave students from different courses round-robin
      const groups = Object.values(courseGroups);
      const maxLen = Math.max(...groups.map(g => g.length));
      for (let i = 0; i < maxLen; i++) {
        groups.forEach(g => { if (i < g.length) studentQueue.push(g[i]); });
      }
    } else if (mode === 'random') {
      studentQueue = Object.values(courseGroups).flat();
      // Fisher-Yates shuffle
      for (let i = studentQueue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [studentQueue[i], studentQueue[j]] = [studentQueue[j], studentQueue[i]];
      }
    } else if (mode === 'eligible-shuffle') {
      // Eligible shuffle: only students from selected exam courses, but also
      // limited by total selected rooms capacity.
      studentQueue = Object.values(courseGroups).flat();
      const totalCap = exam.rooms.reduce((a, rid) => {
        const r = State.getRoom(rid);
        return a + (r ? r.rows * r.cols : 0);
      }, 0);

      // If more students than seats, take only first N after shuffle
      // (shuffle first to randomize which ones get seated)
      for (let i = studentQueue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [studentQueue[i], studentQueue[j]] = [studentQueue[j], studentQueue[i]];
      }

      studentQueue = studentQueue.slice(0, totalCap);
    } else {
      // Roll number order across all courses combined
      studentQueue = Object.values(courseGroups).flat()
        .sort((a,b) => a.roll.localeCompare(b.roll, undefined, {numeric:true}));
    }


    // Assign to rooms
    const arrangement = {}; // { roomId: [{studentId, row, col, seatNo}] }
    let sIdx = 0;

    for (const roomId of exam.rooms) {
      const room = State.getRoom(roomId);
      if (!room) continue;
      arrangement[roomId] = [];
      let seatNo = 1;

      for (let row = 0; row < room.rows; row++) {
        for (let col = 0; col < room.cols; col++) {
          if (sIdx >= studentQueue.length) {
            arrangement[roomId].push({ studentId: null, row, col, seatNo: seatNo++ });
          } else {
            arrangement[roomId].push({
              studentId: studentQueue[sIdx].id,
              row, col, seatNo: seatNo++
            });
            sIdx++;
          }
        }
      }
    }

    const unallocated = studentQueue.slice(sIdx).map(s => s.id);
    return { arrangement, unallocated, totalSeated: sIdx };
  },

  // ============================================================
  // RENDER ARRANGEMENT
  // ============================================================
  renderArrangement(examId) {
    const exam = State.getExam(examId);
    const arr = State.arrangements[examId];
    if (!exam || !arr) return;

    document.getElementById('seating-empty').classList.add('hidden');
    document.getElementById('seating-output').classList.remove('hidden');

    // Summary
    const totalSeats = exam.rooms.reduce((a, rid) => {
      const r = State.getRoom(rid); return a + (r ? r.rows*r.cols : 0);
    }, 0);
    const seated = Object.values(arr.arrangement).flat().filter(s => s.studentId).length;
    const enrolled = State.students.filter(s => exam.courses.includes(s.course)).length;
    const unallocated = arr.unallocated ? arr.unallocated.length : 0;

    document.getElementById('seating-summary').innerHTML = `
      <div class="summary-item"><div class="summary-num">${enrolled}</div><div class="summary-label">Enrolled</div></div>
      <div class="summary-divider"></div>
      <div class="summary-item"><div class="summary-num">${seated}</div><div class="summary-label">Seated</div></div>
      <div class="summary-divider"></div>
      <div class="summary-item"><div class="summary-num">${totalSeats - seated}</div><div class="summary-label">Empty Seats</div></div>
      <div class="summary-divider"></div>
      <div class="summary-item"><div class="summary-num">${exam.rooms.length}</div><div class="summary-label">Rooms Used</div></div>
      ${unallocated > 0 ? `<div class="summary-divider"></div>
      <div class="summary-item"><div class="summary-num" style="color:var(--danger)">${unallocated}</div><div class="summary-label">Unallocated</div></div>` : ''}
      <div style="margin-left:auto;text-align:right">
        <div style="font-size:13px;color:var(--text-secondary)">📝 ${exam.subject}</div>
        <div style="font-size:12px;color:var(--text-muted)">${fmtDate(exam.date)} • ${fmtTime(exam.time)}</div>
      </div>
    `;

    // Room grids
    const output = document.getElementById('seating-rooms-output');
    output.innerHTML = '';

    exam.rooms.forEach(roomId => {
      const room = State.getRoom(roomId);
      const seats = arr.arrangement[roomId];
      if (!room || !seats) return;

      const seatedCount = seats.filter(s => s.studentId).length;
      const section = document.createElement('div');
      section.className = 'seating-room-section';

      // Legend for this room
      const coursesInRoom = [...new Set(seats.filter(s => s.studentId).map(s => {
        const st = State.getStudent(s.studentId);
        return st ? st.course : null;
      }).filter(Boolean))];

      const legendHtml = `<div class="seating-legend">
        <div class="legend-item"><div class="legend-dot" style="background:rgba(255,255,255,0.08)"></div>Empty</div>
        ${coursesInRoom.map(c => `<div class="legend-item">
          <div class="legend-dot" style="background:${getCourseBg(c,0.6)}"></div>${c}
        </div>`).join('')}
      </div>`;

      // Build seat grid with row labels
      const gridCols = room.cols + 1; // +1 for row label
      let gridHtml = `<div class="seat-grid" style="grid-template-columns: 32px repeat(${room.cols}, minmax(78px,1fr))">`;

      // Header row (col numbers)
      gridHtml += `<div class="row-label"></div>`;
      for (let c = 0; c < room.cols; c++) {
        gridHtml += `<div class="row-label" style="height:24px;font-size:10px">${String.fromCharCode(65+c)}</div>`;
      }

      // Data rows
      for (let row = 0; row < room.rows; row++) {
        gridHtml += `<div class="row-label">${row+1}</div>`;
        for (let col = 0; col < room.cols; col++) {
          const seat = seats.find(s => s.row === row && s.col === col);
          if (!seat || !seat.studentId) {
            gridHtml += `<div class="seat-cell empty">
              <span style="font-size:16px;opacity:0.3">💺</span>
              <span class="seat-label">${row+1}${String.fromCharCode(65+col)}</span>
            </div>`;
          } else {
            const student = State.getStudent(seat.studentId);
            if (!student) { gridHtml += `<div class="seat-cell empty"></div>`; continue; }
            const bg = getCourseBg(student.course, 0.25);
            const border = getCourseBg(student.course, 0.6);
            const nameParts = student.name.split(' ');
            const shortName = nameParts.length > 1 ? `${nameParts[0]} ${nameParts[nameParts.length-1][0]}.` : student.name;
            gridHtml += `<div class="seat-cell occupied" style="background:${bg};border-color:${border}" title="${student.name} (${student.roll}) — ${student.course}">
              <span class="seat-roll">${student.roll}</span>
              <span class="seat-name">${shortName}</span>
              <span class="seat-label">${row+1}${String.fromCharCode(65+col)}</span>
            </div>`;
          }
        }
      }
      gridHtml += `</div>`;

      section.innerHTML = `
        <div class="seating-room-header">
          <div>
            <div class="seating-room-title">🏛️ Room ${room.number}${room.block ? ` — ${room.block}` : ''}</div>
            <div class="seating-room-meta">${seatedCount} / ${room.rows * room.cols} seats occupied${room.invigilator ? ` • 👤 ${room.invigilator}` : ''}</div>
          </div>
          <button class="btn btn-secondary" onclick="Seating.printRoom('${roomId}','${examId}')">🖨️ Print Room</button>
        </div>
        <div class="seat-grid-container">${gridHtml}</div>
        ${legendHtml}
      `;
      output.appendChild(section);
    });

    // Unallocated students warning
    if (unallocated > 0) {
      const unallocStudents = arr.unallocated.map(id => State.getStudent(id)).filter(Boolean);
      const warningEl = document.createElement('div');
      warningEl.innerHTML = `<div style="background:rgba(255,77,109,0.1);border:1px solid rgba(255,77,109,0.3);border-radius:12px;padding:16px;margin-top:16px">
        <strong style="color:var(--danger)">⚠️ ${unallocated} student(s) could not be seated — insufficient room capacity</strong>
        <div style="margin-top:8px;font-size:13px;color:var(--text-secondary)">${unallocStudents.map(s => `${s.name} (${s.roll})`).join(', ')}</div>
      </div>`;
      output.appendChild(warningEl);
    }
  },

  printRoom(roomId, examId) {
    App.navigate('reports');
    setTimeout(() => {
      document.getElementById('report-exam-select').value = examId;
      Reports.loadReport(examId);
    }, 150);
  },

  bindEvents() {
    document.getElementById('btn-generate-seating').onclick = () => {
      // Guest (anonymous) limit: 3 seating generations per guest sign-in.
      // Admin (email/google) is not limited.
      try {
        const user = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
        const isGuest = user && user.isAnonymous === true;

        if (isGuest) {
          const remainingKey = 'esp_guest_generation_remaining';
          const remainingRaw = localStorage.getItem(remainingKey);
          const remaining = remainingRaw === null ? 3 : parseInt(remainingRaw, 10);

          if (!Number.isFinite(remaining) || remaining <= 0) {
            showToast('Guest limit reached (3 generations). Please sign in again to continue.', 'error');
            return;
          }

          localStorage.setItem(remainingKey, String(remaining - 1));
        }
      } catch (e) {
        console.warn('Guest limit check failed:', e);
      }

      const examId = document.getElementById('seating-exam-select').value;
      const mode = document.getElementById('seating-mode').value;


      if (!examId) { showToast('Please select an exam.', 'warn'); return; }
      const exam = State.getExam(examId);
      if (!exam) return;

      const enrolled = State.students.filter(s => exam.courses.includes(s.course)).length;
      if (enrolled === 0) { showToast('No students enrolled in the selected courses!', 'error'); return; }

      const result = this.generateArrangement(examId, mode);
      if (!result) { showToast('Failed to generate arrangement.', 'error'); return; }

      State.arrangements[examId] = result;
      State.save();

      this.renderArrangement(examId);
      this.populateExamSelect(); // Refresh to show checkmark
      showToast(`Seating arrangement generated! ${result.totalSeated} students seated.`);
    };

    document.getElementById('seating-exam-select').onchange = e => {
      const id = e.target.value;
      if (id && State.arrangements[id]) {
        this.renderArrangement(id);
      } else {
        document.getElementById('seating-output').classList.add('hidden');
        document.getElementById('seating-empty').classList.remove('hidden');
      }
    };
  }
};
