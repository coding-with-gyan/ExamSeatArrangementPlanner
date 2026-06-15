/**
 * reports.js — Reports Module
 * ExamSeat Pro | BCA Final Year Project
 */

'use strict';

const Reports = {
  currentExamId: null,
  currentTab: 'seating-chart',

  render() {
    this.populateExamSelect();
    this.bindEvents();
  },

  populateExamSelect() {
    const sel = document.getElementById('report-exam-select');
    const arranged = State.exams.filter(ex => !!State.arrangements[ex.id]);
    sel.innerHTML = `<option value="">-- Choose an Exam --</option>` +
      arranged.map(ex => `<option value="${ex.id}">${ex.subject} — ${fmtDate(ex.date)}</option>`).join('');

    if (this.currentExamId && arranged.find(e => e.id === this.currentExamId)) {
      sel.value = this.currentExamId;
      this.loadReport(this.currentExamId);
    }
  },

  loadReport(examId) {
    this.currentExamId = examId;
    if (!examId || !State.arrangements[examId]) {
      document.getElementById('report-output').classList.add('hidden');
      document.getElementById('report-empty').classList.remove('hidden');
      return;
    }
    document.getElementById('report-output').classList.remove('hidden');
    document.getElementById('report-empty').classList.add('hidden');
    this.renderTab(this.currentTab);
  },

  renderTab(tab) {
    this.currentTab = tab;
    document.querySelectorAll('.report-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === tab);
    });
    const content = document.getElementById('report-content');
    if (tab === 'seating-chart') content.innerHTML = this.buildSeatingChart();
    else if (tab === 'hall-tickets') content.innerHTML = this.buildHallTickets();
    else if (tab === 'summary') content.innerHTML = this.buildSummaryTable();
  },

  // ============================================================
  // SEATING CHART PER ROOM
  // ============================================================
  buildSeatingChart() {
    const examId = this.currentExamId;
    const exam = State.getExam(examId);
    const arr = State.arrangements[examId];
    if (!exam || !arr) return '';

    let html = `<div style="margin-bottom:20px">
      <h2 style="font-size:20px;font-weight:800;margin-bottom:4px">${exam.subject}</h2>
      <p style="color:var(--text-secondary);font-size:13px">${exam.code ? exam.code + ' • ' : ''}${fmtDate(exam.date)} • ${fmtTime(exam.time)} • Duration: ${fmtDuration(exam.duration)}</p>
    </div>`;

    exam.rooms.forEach(roomId => {
      const room = State.getRoom(roomId);
      const seats = arr.arrangement[roomId];
      if (!room || !seats) return;

      const seatedCount = seats.filter(s => s.studentId).length;
      html += `<div style="margin-bottom:32px;page-break-inside:avoid">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid var(--border)">
          <div>
            <strong style="font-size:16px">Room ${room.number}${room.block ? ' — ' + room.block : ''}</strong>
            <span style="font-size:12px;color:var(--text-muted);margin-left:12px">${seatedCount}/${room.rows*room.cols} seats • ${room.invigilator ? 'Invigilator: ' + room.invigilator : ''}</span>
          </div>
        </div>
        <div style="overflow-x:auto">
          <table style="border-collapse:collapse;min-width:${room.cols * 120}px;width:100%">
            <thead>
              <tr>
                <th style="padding:8px;font-size:11px;background:var(--surface-3);border:1px solid var(--border);width:36px">Row</th>
                ${Array.from({length:room.cols},(_,c)=>`<th style="padding:8px;font-size:11px;background:var(--surface-3);border:1px solid var(--border)">Col ${String.fromCharCode(65+c)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${Array.from({length:room.rows},(_,row)=>`<tr>
                <td style="padding:8px;font-size:12px;font-weight:700;text-align:center;background:var(--surface-3);border:1px solid var(--border)">${row+1}</td>
                ${Array.from({length:room.cols},(_,col)=>{
                  const seat = seats.find(s=>s.row===row&&s.col===col);
                  if (!seat || !seat.studentId) return `<td style="padding:8px;border:1px solid var(--border);background:var(--surface-2);text-align:center;color:var(--text-muted);font-size:11px">—</td>`;
                  const st = State.getStudent(seat.studentId);
                  if (!st) return `<td style="padding:8px;border:1px solid var(--border)"></td>`;
                  const bg = getCourseBg(st.course, 0.15);
                  return `<td style="padding:6px 8px;border:1px solid var(--border);background:${bg};vertical-align:top">
                    <div style="font-size:10px;font-weight:700;color:var(--text-primary)">${st.roll}</div>
                    <div style="font-size:11px;color:var(--text-primary)">${st.name}</div>
                    <div style="font-size:9px;color:var(--text-muted)">${st.course}</div>
                  </td>`;
                }).join('')}
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    });
    return html;
  },

  // ============================================================
  // HALL TICKETS
  // ============================================================
  buildHallTickets() {
    const examId = this.currentExamId;
    const exam = State.getExam(examId);
    const arr = State.arrangements[examId];
    if (!exam || !arr) return '';

    // Build lookup: studentId -> {roomId, row, col, seatNo}
    const seatLookup = {};
    Object.entries(arr.arrangement).forEach(([roomId, seats]) => {
      seats.forEach(s => {
        if (s.studentId) seatLookup[s.studentId] = { roomId, row: s.row, col: s.col, seatNo: s.seatNo };
      });
    });

    const students = State.students
      .filter(s => exam.courses.includes(s.course) && seatLookup[s.id])
      .sort((a,b) => a.roll.localeCompare(b.roll, undefined, {numeric:true}));

    let html = `<div class="hall-tickets-grid">`;
    students.forEach(st => {
      const info = seatLookup[st.id];
      const room = State.getRoom(info.roomId);
      const seatLabel = `${info.row+1}-${String.fromCharCode(65+info.col)}`;

      html += `<div class="hall-ticket">
        <div class="hall-ticket-header">
          <div>
            <div class="hth-college">🎓 ExamSeat Pro University</div>
            <div class="hth-title">HALL TICKET — ${exam.subject}</div>
          </div>
          <div style="text-align:right;color:rgba(255,255,255,0.7);font-size:11px">${exam.code || ''}</div>
        </div>
        <div class="hall-ticket-body">
          <div class="ht-field"><span class="ht-key">Student Name</span><span class="ht-val">${st.name}</span></div>
          <div class="ht-field"><span class="ht-key">Roll Number</span><span class="ht-val">${st.roll}</span></div>
          <div class="ht-field"><span class="ht-key">Course</span><span class="ht-val" style="color:${getCourseVar(st.course)}">${st.course} • Year ${st.year}</span></div>
          <div class="ht-field"><span class="ht-key">Exam Date</span><span class="ht-val">${fmtDate(exam.date)}</span></div>
          <div class="ht-field"><span class="ht-key">Exam Time</span><span class="ht-val">${fmtTime(exam.time)}</span></div>
          <div class="ht-field"><span class="ht-key">Duration</span><span class="ht-val">${fmtDuration(exam.duration)}</span></div>
          <div class="ht-field"><span class="ht-key">Exam Room</span><span class="ht-val" style="color:var(--accent)">Room ${room ? room.number : '?'}${room && room.block ? ' — ' + room.block : ''}</span></div>
          <div class="ht-field"><span class="ht-key">Seat Number</span><span class="ht-val" style="color:var(--primary-light);font-size:18px">Seat ${info.seatNo} (${seatLabel})</span></div>
        </div>
        <div class="hall-ticket-footer">
          Semester ${exam.semester} Examination • Carry this hall ticket to the examination hall
        </div>
      </div>`;
    });
    html += `</div>`;
    return html;
  },

  // ============================================================
  // SUMMARY TABLE
  // ============================================================
  buildSummaryTable() {
    const examId = this.currentExamId;
    const exam = State.getExam(examId);
    const arr = State.arrangements[examId];
    if (!exam || !arr) return '';

    // Build lookup
    const seatLookup = {};
    Object.entries(arr.arrangement).forEach(([roomId, seats]) => {
      seats.forEach(s => {
        if (s.studentId) seatLookup[s.studentId] = { roomId, row: s.row, col: s.col, seatNo: s.seatNo };
      });
    });

    const students = State.students
      .filter(s => exam.courses.includes(s.course))
      .sort((a,b) => a.roll.localeCompare(b.roll, undefined, {numeric:true}));

    return `<div style="margin-bottom:16px">
      <h3 style="font-size:16px;font-weight:700;margin-bottom:4px">${exam.subject} — Complete Allocation Summary</h3>
      <p style="font-size:13px;color:var(--text-secondary)">${fmtDate(exam.date)} • ${fmtTime(exam.time)} • ${students.filter(s=>seatLookup[s.id]).length} students allocated</p>
    </div>
    <div class="summary-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Roll No</th>
            <th>Student Name</th>
            <th>Course</th>
            <th>Year</th>
            <th>Exam Room</th>
            <th>Seat No</th>
            <th>Seat Position</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${students.map((st, i) => {
            const info = seatLookup[st.id];
            const room = info ? State.getRoom(info.roomId) : null;
            const seatLabel = info ? `${info.row+1}-${String.fromCharCode(65+info.col)}` : '—';
            const bg = getCourseBg(st.course, 0.15);
            const col = getCourseVar(st.course);
            return `<tr>
              <td style="color:var(--text-muted)">${i+1}</td>
              <td><code style="background:var(--surface-3);padding:2px 8px;border-radius:6px;font-size:12px">${st.roll}</code></td>
              <td><strong>${st.name}</strong></td>
              <td><span class="course-chip" style="background:${bg};color:${col};border:1px solid ${col}">${st.course}</span></td>
              <td>Year ${st.year}</td>
              <td>${room ? `<strong>Room ${room.number}</strong>${room.block?' — '+room.block:''}` : '<span style="color:var(--danger)">Not Assigned</span>'}</td>
              <td>${info ? `<strong>Seat ${info.seatNo}</strong>` : '—'}</td>
              <td>${seatLabel}</td>
              <td>${info
                ? `<span style="color:var(--success);font-weight:600">✅ Allocated</span>`
                : `<span style="color:var(--danger);font-weight:600">❌ Unallocated</span>`}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
  },

  bindEvents() {
    document.getElementById('report-exam-select').onchange = e => {
      this.loadReport(e.target.value);
    };

    document.querySelectorAll('.report-tab').forEach(tab => {
      tab.onclick = () => this.renderTab(tab.dataset.tab);
    });

    document.getElementById('btn-print-report').onclick = () => {
      window.print();
    };
  }
};
