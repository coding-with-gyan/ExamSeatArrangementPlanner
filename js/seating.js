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

    // Update 3D/tilt preview (lightweight, no WebGL)
    this.render3DTiltPreview(examId);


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

    // Populate the 3D Room Select dropdown
    const roomSelect = document.getElementById('seating-3d-room-select');
    if (roomSelect) {
      const currentSelectedRoom = roomSelect.value;
      roomSelect.innerHTML = exam.rooms.map(rid => {
        const r = State.getRoom(rid);
        return r ? `<option value="${rid}">${r.number}${r.block ? ` — ${r.block}` : ''}</option>` : '';
      }).join('');
      if (exam.rooms.includes(currentSelectedRoom)) {
        roomSelect.value = currentSelectedRoom;
      }
    }

    // Generate 3D Room Legend
    const legend3D = document.getElementById('seating-3d-legend');
    if (legend3D) {
      legend3D.innerHTML = `
        <div class="legend-item"><div class="legend-dot" style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.2)"></div>Empty</div>
        ${exam.courses.map(c => `<div class="legend-item">
          <div class="legend-dot" style="background:${getCourseBg(c, 0.7)};border:1px solid ${getCourseVar(c)}"></div>${c}
        </div>`).join('')}
      `;
    }

    // Refresh 3D Room if active
    const is3dActive = document.getElementById('tab-view-3d') && document.getElementById('tab-view-3d').classList.contains('active');
    if (is3dActive) {
      this.render3DRoom();
    }
  },

  render3DRoom() {
    const examId = document.getElementById('seating-exam-select').value;
    const roomSelect = document.getElementById('seating-3d-room-select');
    if (!examId || !roomSelect) return;

    const roomId = roomSelect.value;
    if (!roomId) return;

    const arr = State.arrangements[examId];
    if (!arr || !arr.arrangement || !arr.arrangement[roomId]) return;

    const seatData = arr.arrangement[roomId];
    
    const detailCard = document.getElementById('seating-3d-detail-card');
    if (detailCard) detailCard.classList.add('hidden');

    ThreeManager.initRoomViewer('seating-3d-canvas-container', examId, roomId, seatData);
  },

  render3DTiltPreview(examId) {
    const exam = State.getExam(examId);
    const arr = State.arrangements[examId];
    if (!exam || !arr) return;

    // Create container if missing
    let wrap = document.getElementById('seating-3d-tilt-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'seating-3d-tilt-wrap';
      wrap.style.marginBottom = '24px';
      wrap.innerHTML = `
        <div class="visual-guide-card" style="padding:18px 18px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px">
            <div>
              <div class="visual-guide-title" style="font-size:14px;margin-bottom:4px">🧊 3D Tilt Seating Preview</div>
              <div style="font-size:12px;color:var(--text-secondary)">Auto-updates after arrangement generation</div>
            </div>
            <div style="font-size:12px;color:var(--text-muted)">Tip: move mouse over the preview</div>
          </div>
          <div id="seating-3d-tilt-stage" class="seating-3d-stage hidden"></div>
        </div>
      `;
      const out = document.getElementById('seating-output');
      if (out) out.insertBefore(wrap, out.firstChild);
    }

    const stage = document.getElementById('seating-3d-tilt-stage');
    const firstRoomId = exam.rooms && exam.rooms.length ? exam.rooms[0] : null;
    if (!firstRoomId || !arr.arrangement || !arr.arrangement[firstRoomId]) {
      stage.classList.add('hidden');
      stage.innerHTML = '';
      return;
    }

    const room = State.getRoom(firstRoomId);
    const seats = arr.arrangement[firstRoomId];
    if (!room || !Array.isArray(seats)) {
      stage.classList.add('hidden');
      stage.innerHTML = '';
      return;
    }

    // Build lookup
    const seatMap = new Map(); // row-col -> seat
    seats.forEach(s => seatMap.set(`${s.row}-${s.col}`, s));

    // Create a compact preview (cap size for performance)
    const maxRows = Math.min(room.rows, 10);
    const maxCols = Math.min(room.cols, 10);

    // Compute courses in preview for legend-like coloring
    const getStudent = (studentId) => State.getStudent(studentId);

    let grid = `<div class="seating-3d-grid" style="grid-template-columns:repeat(${maxCols}, minmax(22px,1fr))">`;
    for (let r = 0; r < maxRows; r++) {
      for (let c = 0; c < maxCols; c++) {
        const seat = seatMap.get(`${r}-${c}`);
        if (!seat || !seat.studentId) {
          grid += `<div class="seating-3d-tile empty" title="Empty"></div>`;
        } else {
          const st = getStudent(seat.studentId);
          const bg = st ? getCourseBg(st.course, 0.28) : 'rgba(255,255,255,0.10)';
          const bd = st ? getCourseBg(st.course, 0.65) : 'rgba(255,255,255,0.25)';
          const label = st ? `${st.roll}\n${st.name}` : 'Student';
          grid += `
            <div class="seating-3d-tile occupied" 
              style="background:${bg};border-color:${bd}"
              title="${label.replace(/\n/g,' - ')}">
              <span class="seating-3d-roll">${seat.seatNo}</span>
            </div>`;
        }
      }
    }
    grid += `</div>`;

    stage.classList.remove('hidden');
    stage.innerHTML = `
      <div class="seating-3d-chip">Room: <strong>${room.number}${room.block ? ' — ' + room.block : ''}</strong></div>
      ${grid}
      <div class="seating-3d-cta">Hover = tilt • Displays top-left ${maxRows}×${maxCols}</div>
    `;

    // Bind pointer tilt (only once)
    if (!stage.dataset.tiltBound) {
      stage.dataset.tiltBound = '1';
      const tileStage = stage;
      const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
      tileStage.addEventListener('mousemove', (e) => {
        const rect = tileStage.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const rotY = clamp((x - 0.5) * 14, -10, 10);
        const rotX = clamp((0.5 - y) * 12, -10, 10);
        tileStage.style.setProperty('--tilt-x', `${rotX}deg`);
        tileStage.style.setProperty('--tilt-y', `${rotY}deg`);
      });
      tileStage.addEventListener('mouseleave', () => {
        tileStage.style.setProperty('--tilt-x', `0deg`);
        tileStage.style.setProperty('--tilt-y', `0deg`);
      });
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

    // 2D / 3D Tab Switchers
    const tab2d = document.getElementById('tab-view-2d');
    const tab3d = document.getElementById('tab-view-3d');
    const view2d = document.getElementById('seating-2d-view');
    const view3d = document.getElementById('seating-3d-view');

    if (tab2d && tab3d) {
      tab2d.onclick = () => {
        tab2d.classList.add('active');
        tab3d.classList.remove('active');
        view2d.classList.remove('hidden');
        view3d.classList.add('hidden');
        if (ThreeManager.roomViewer) {
          ThreeManager.roomViewer.destroy();
          ThreeManager.roomViewer = null;
        }
      };

      tab3d.onclick = () => {
        tab3d.classList.add('active');
        tab2d.classList.remove('active');
        view3d.classList.remove('hidden');
        view2d.classList.add('hidden');
        this.render3DRoom();
      };
    }

    // 3D Overlay Controls
    const btnTour = document.getElementById('btn-3d-tour');
    if (btnTour) {
      btnTour.onclick = () => {
        if (ThreeManager.roomViewer) {
          const isPlaying = !ThreeManager.roomViewer.isTouring;
          ThreeManager.roomViewer.setTourState(isPlaying);
        }
      };
    }

    const btnReset = document.getElementById('btn-3d-reset');
    if (btnReset) {
      btnReset.onclick = () => {
        if (ThreeManager.roomViewer) {
          ThreeManager.roomViewer.resetCamera();
        }
      };
    }

    const btnCloseDetail = document.getElementById('btn-close-3d-detail');
    if (btnCloseDetail) {
      btnCloseDetail.onclick = () => {
        const card = document.getElementById('seating-3d-detail-card');
        if (card) card.classList.add('hidden');
      };
    }

    const roomSelect3d = document.getElementById('seating-3d-room-select');
    if (roomSelect3d) {
      roomSelect3d.onchange = () => {
        this.render3DRoom();
      };
    }
  }
};
