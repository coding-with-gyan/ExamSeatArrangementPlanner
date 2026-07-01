/**
 * app.js — Global State, Router, and Utilities
 * ExamSeat Pro | BCA Final Year Project
 */

'use strict';

// ============================================================
// GLOBAL STATE
// ============================================================
const State = {
  courses: [],
  students: [],
  rooms: [],
  exams: [],
  // { examId: { roomId: [{studentId, row, col, seatNo}], ...} }
  arrangements: {},



  load() {
    try {
      this.courses = JSON.parse(localStorage.getItem('esp_courses') || '[]');
      this.students = JSON.parse(localStorage.getItem('esp_students') || '[]');
      this.rooms = JSON.parse(localStorage.getItem('esp_rooms') || '[]');
      this.exams = JSON.parse(localStorage.getItem('esp_exams') || '[]');
      this.arrangements = JSON.parse(localStorage.getItem('esp_arrangements') || '{}');

    } catch (e) {
      console.error('Failed to load state:', e);
    }
  },

  save() {
    localStorage.setItem('esp_courses', JSON.stringify(this.courses));
    localStorage.setItem('esp_students', JSON.stringify(this.students));
    localStorage.setItem('esp_rooms', JSON.stringify(this.rooms));
    localStorage.setItem('esp_exams', JSON.stringify(this.exams));
    localStorage.setItem('esp_arrangements', JSON.stringify(this.arrangements));

  },

  getStudent(id) { return this.students.find(s => s.id === id); },
  getRoom(id) { return this.rooms.find(r => r.id === id); },
  getExam(id) { return this.exams.find(e => e.id === id); },

  normalizeExamStatus() {
    // Ensure all existing exams have a status field.
    if (!Array.isArray(this.exams)) return;
    this.exams.forEach(ex => {
      if (!ex.status) ex.status = 'pending';
    });
  },


  getCourses() {
    const courses = Array.isArray(this.courses) ? [...new Set(this.courses)] : [];

    // Backward compatibility: if user has old data but no `esp_courses`, derive from students.
    if (courses.length === 0 && this.students.length > 0) {
      const derived = [...new Set(this.students.map(s => s.course).filter(Boolean))].sort();
      return derived;
    }

    return courses.filter(Boolean).sort();
  },


  seed() {
    // Seed with sample data for demonstration
    const sampleStudents = [];
    const courses = [
      { name: 'BCA', prefix: 'BCA24' },
      { name: 'B.Sc CS', prefix: 'BSC24' },
      { name: 'BBA', prefix: 'BBA24' },
    ];

    // Seed courses store
    this.courses = courses.map(c => c.name);

    const names = [
      'Aarav Sharma','Ananya Singh','Arjun Verma','Bhavna Gupta','Chirag Patel',
      'Deepika Rao','Dhruv Kumar','Esha Jain','Farhan Khan','Gayatri Nair',
      'Harshit Mehta','Isha Agarwal','Jayant Yadav','Kavya Reddy','Lakshay Thakur',
      'Mansi Dubey','Naman Saxena','Nisha Pandey','Om Prakash','Priya Tiwari',
      'Rahul Mishra','Ritika Chauhan','Sanjay Tripathi','Shreya Malhotra','Tarun Bhatia',
      'Uma Devi','Varun Kapoor','Vidya Srivastava','Yogesh Chandra','Zara Ansari',
    ];
    let rollCounter = 1;
    names.forEach((name, i) => {
      const course = courses[i % courses.length];
      sampleStudents.push({
        id: `s${Date.now()}-${i}`,
        roll: `${course.prefix}${String(rollCounter++).padStart(3,'0')}`,
        name,
        course: course.name,
        year: '3',
        gender: i % 3 === 0 ? 'Female' : 'Male',
        email: `${name.toLowerCase().replace(' ','.')}@college.edu`,
      });
    });

    const sampleRooms = [
      { id: `r1`, number: 'A-101', block: 'Block A', rows: 5, cols: 6, invigilator: 'Prof. Sharma' },
      { id: `r2`, number: 'A-102', block: 'Block A', rows: 5, cols: 6, invigilator: 'Prof. Verma' },
      { id: `r3`, number: 'B-201', block: 'Block B', rows: 4, cols: 5, invigilator: 'Dr. Gupta' },
    ];

    const today = new Date();
    const fmtDate = d => d.toISOString().split('T')[0];
    const d1 = new Date(today); d1.setDate(today.getDate() + 5);
    const d2 = new Date(today); d2.setDate(today.getDate() + 7);

    const sampleExams = [
      {
        id: 'ex1', subject: 'Data Structures & Algorithms', code: 'BCA301',
        date: fmtDate(d1), time: '09:00', duration: 180, semester: 5,
        courses: ['BCA', 'B.Sc CS'], rooms: ['r1', 'r2'],
        status: 'pending',
      },
      {
        id: 'ex2', subject: 'Database Management System', code: 'BCA302',
        date: fmtDate(d2), time: '14:00', duration: 180, semester: 5,
        courses: ['BCA', 'BBA'], rooms: ['r1', 'r3'],
        status: 'pending',
      },
    ];


    this.students = sampleStudents;
    this.rooms = sampleRooms;
    this.exams = sampleExams;
    this.arrangements = {};

    // Ensure seeded courses are persisted
    if (!Array.isArray(this.courses) || this.courses.length === 0) {
      this.courses = courses.map(c => c.name);
    }

    this.save();

  }
};

// ============================================================
// ROUTER
// ============================================================
const App = {
  currentPage: 'dashboard',

  navigate(page) {
    if (page !== 'seating' && ThreeManager.roomViewer) {
      ThreeManager.roomViewer.destroy();
      ThreeManager.roomViewer = null;
    }
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const pageEl = document.getElementById(`page-${page}`);
    const navEl = document.getElementById(`nav-${page}`);
    if (pageEl) pageEl.classList.add('active');
    if (navEl) navEl.classList.add('active');

    this.currentPage = page;

    // Lifecycle hooks
    if (page === 'dashboard') Dashboard.render();
    if (page === 'students') Students.render();
    if (page === 'rooms') Rooms.render();
    if (page === 'courses') Courses.render();
    if (page === 'exams') Exams.render();
    if (page === 'seating') Seating.render();
    if (page === 'reports') Reports.render();




    // Close sidebar on mobile
    document.getElementById('sidebar').classList.remove('open');
  },

  init() {
    State.load();
    State.normalizeExamStatus();

    // Initialize interactive 3D background floating elements
    ThreeManager.initBackground();

    // Seed demo data if empty
    if (State.students.length === 0 && State.rooms.length === 0) {
      State.seed();
    }

    // Backward compatibility: if courses missing but students exist, derive.
    if ((!State.courses || State.courses.length === 0) && State.students.length > 0) {
      State.courses = [...new Set(State.students.map(s => s.course).filter(Boolean))].sort();
      State.save();
    }


    // Nav links
    document.querySelectorAll('.nav-item').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        this.navigate(el.dataset.page);
      });
    });

    // Hamburger
    const hamburger = document.getElementById('hamburger');
    hamburger.addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    // Overlay to close sidebar on mobile
    document.getElementById('modal-overlay').addEventListener('click', () => {
      Modal.closeAll();
    });

    this.navigate('dashboard');
  }
};

// ============================================================
// MODAL SYSTEM
// ============================================================
const Modal = {
  open(id) {
    document.getElementById('modal-overlay').classList.add('active');
    document.getElementById(id).classList.add('active');
    document.body.style.overflow = 'hidden';
  },
  close(id) {
    document.getElementById(id).classList.remove('active');
    const anyOpen = document.querySelectorAll('.modal.active').length > 0;
    if (!anyOpen) {
      document.getElementById('modal-overlay').classList.remove('active');
      document.body.style.overflow = '';
    }
  },
  closeAll() {
    document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
    document.getElementById('modal-overlay').classList.remove('active');
    document.body.style.overflow = '';
  }
};

// ============================================================
// TOAST
// ============================================================
function showToast(msg, type = 'success', duration = 3000) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  setTimeout(() => { toast.className = 'toast'; }, duration);
}

// ============================================================
// UTILITIES
// ============================================================
function uid() { return `${Date.now()}-${Math.random().toString(36).slice(2,7)}`; }

function fmtDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

function fmtTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':');
  const ampm = +h >= 12 ? 'PM' : 'AM';
  const h12 = +h % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

function fmtDuration(mins) {
  const h = Math.floor(mins / 60), m = mins % 60;
  return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

function getCourseBg(courseName, alpha = 1) {
  const colors = [
    [108,99,255],[0,212,170],[255,107,157],[255,169,77],[51,154,240],[190,75,219],[81,207,102],[255,107,107]
  ];
  const all = [...new Set(State.students.map(s => s.course))].sort();
  const idx = all.indexOf(courseName) % colors.length;
  const [r,g,b] = colors[Math.max(0,idx)];
  return `rgba(${r},${g},${b},${alpha})`;
}

function getCourseVar(courseName) {
  const all = [...new Set(State.students.map(s => s.course))].sort();
  const idx = all.indexOf(courseName) % 8;
  return `var(--c${idx})`;
}

// ============================================================
// DASHBOARD
// ============================================================
const Dashboard = {
  render() {
    const courses = State.getCourses();
    const totalSeats = State.rooms.reduce((a,r) => a + r.rows * r.cols, 0);
    const arrangementsCount = Object.keys(State.arrangements).length;

    document.getElementById('stat-num-students').textContent = State.students.length;
    document.getElementById('stat-num-rooms').textContent = State.rooms.length;
    document.getElementById('stat-capacity').textContent = totalSeats;
    document.getElementById('stat-num-exams').textContent = State.exams.length;
    document.getElementById('stat-arrangements').textContent = arrangementsCount;
    document.getElementById('stat-num-courses').textContent = courses.length;

    // Dynamic Progress Fills
    const maxStudents = 100;
    const maxRooms = 10;
    const maxExams = 10;
    const maxCourses = 10;

    const pctStudents = Math.min(100, Math.max(10, (State.students.length / maxStudents) * 100));
    const pctRooms = Math.min(100, Math.max(10, (State.rooms.length / maxRooms) * 100));
    const pctExams = Math.min(100, Math.max(10, (State.exams.length / maxExams) * 100));
    const pctCourses = Math.min(100, Math.max(10, (courses.length / maxCourses) * 100));

    const pStudents = document.getElementById('progress-students');
    const pRooms = document.getElementById('progress-rooms');
    const pExams = document.getElementById('progress-exams');
    const pCourses = document.getElementById('progress-courses');

    if (pStudents) pStudents.style.width = `${pctStudents}%`;
    if (pRooms) pRooms.style.width = `${pctRooms}%`;
    if (pExams) pExams.style.width = `${pctExams}%`;
    if (pCourses) pCourses.style.width = `${pctCourses}%`;

    // Dynamic Badges
    const bStudents = document.getElementById('stat-badge-students');
    const bRooms = document.getElementById('stat-badge-rooms');
    const bExams = document.getElementById('stat-badge-exams');
    const bCourses = document.getElementById('stat-badge-courses');

    if (bStudents) bStudents.textContent = 'Active';
    if (bRooms) bRooms.textContent = `${totalSeats} seats`;
    if (bExams) bExams.textContent = `${arrangementsCount} arranged`;
    if (bCourses) bCourses.textContent = `${courses.length} depts`;

    // Seated count on Welcome Hero Banner
    const totalSeated = Object.values(State.arrangements).reduce((total, arr) => {
      return total + Object.values(arr.arrangement).flat().filter(s => s.studentId).length;
    }, 0);
    const bannerSeated = document.getElementById('banner-seated-count');
    if (bannerSeated) bannerSeated.textContent = totalSeated;

    // Recent exams
    const recEl = document.getElementById('recent-exams-list');
    const sorted = [...State.exams].sort((a,b) => new Date(a.date) - new Date(b.date)).slice(0, 4);
    if (sorted.length === 0) {
      recEl.innerHTML = '<p class="empty-state">No exams scheduled yet.<br>Go to <strong>Exams</strong> to create one.</p>';
    } else {
      recEl.innerHTML = sorted.map(ex => {
        const hasArr = !!State.arrangements[ex.id];
        return `<div class="recent-item">
          <div>
            <div class="recent-subject">${ex.subject}</div>
            <div class="recent-date">${fmtDate(ex.date)} • ${fmtTime(ex.time)}</div>
          </div>
          <span class="${hasArr ? 'has-arrangement-badge' : 'no-arrangement-badge'}">${hasArr ? '✅ Generated' : '⏳ Pending'}</span>
        </div>`;
      }).join('');
    }
  }
};

// ============================================================
// INIT
// ============================================================
window.addEventListener('DOMContentLoaded', () => App.init());
