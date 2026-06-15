# 🎓 ExamSeat Pro — Exam Seating Arrangement Generator

> **BCA Final Year Project** | Web-based, fully client-side application

---

## 📌 Project Overview

**ExamSeat Pro** is a comprehensive **Exam Seating Arrangement Generator** built as a BCA Final Year Project. It automates the process of allocating students to seats in examination halls, ensuring anti-malpractice interleaving of students from different courses, and generating printable reports.

---

## ✨ Features

| Module | Description |
|--------|-------------|
| 🏠 **Dashboard** | Overview stats, recent exams, quick actions |
| 👨‍🎓 **Student Management** | Add/Edit/Delete students, CSV import, search & filter |
| 🏛️ **Room Management** | Define halls with rows × columns grid |
| 📝 **Exam Management** | Schedule exams, assign courses & rooms, capacity check |
| 🎲 **Seating Generator** | 3 algorithms: Interleaved, Roll-No Order, Random Shuffle |
| 📊 **Reports** | Seating chart, hall tickets, summary table — all printable |

---

## 🧠 Core Algorithm (Anti-Malpractice Interleaving)

```
Input: Students grouped by course, sorted by roll number
       Exam rooms with seat grids

Algorithm:
1. Group students by course: {BCA: [s1,s2,...], BSc: [s3,s4,...], ...}
2. Round-robin interleave: [BCA_s1, BSc_s1, BBA_s1, BCA_s2, BSc_s2, ...]
3. Fill seats row-by-row, left-to-right, overflow to next room
4. Store: { examId → { roomId → [{studentId, row, col, seatNo}] } }

Result: Adjacent students are always from DIFFERENT courses → no malpractice
```

---

## 🛠️ Technology Stack

- **HTML5** — Semantic structure, SPA architecture
- **CSS3** — Dark glassmorphism design, CSS Grid/Flexbox, animations
- **JavaScript (Vanilla ES6+)** — All business logic, localStorage persistence
- **Google Fonts** — Outfit & Inter typography
- **No backend, no frameworks** — 100% client-side

---

## 📁 File Structure

```
exam-seating-generator/
├── index.html          # Main SPA shell with all page templates
├── css/
│   └── style.css       # Full design system (600+ lines)
├── js/
│   ├── app.js          # Global state, router, utilities, dashboard
│   ├── students.js     # Student CRUD + CSV import
│   ├── rooms.js        # Room management
│   ├── exams.js        # Exam scheduling + validation
│   ├── seating.js      # Core generation algorithm + seat grid UI
│   └── reports.js      # Print reports (chart, hall tickets, summary)
└── README.md
```

---

## 🚀 How to Run

1. Open `index.html` directly in any modern browser (Chrome, Edge, Firefox)
2. The app comes pre-loaded with **sample data** (30 students, 3 rooms, 2 exams)
3. Navigate using the sidebar

> **No server required.** Works completely offline.

---

## 📊 Demo Data (Auto-loaded)

- **30 students** across 3 courses: BCA, B.Sc CS, BBA (3rd Year)
- **3 rooms**: A-101 (5×6=30 seats), A-102 (5×6=30 seats), B-201 (4×5=20 seats)
- **2 exams**: Data Structures, DBMS
- Generate seating → Go to "Generate Seating" → Select an exam → Click "Generate Arrangement"

---

## 🖨️ Printing

Go to **Reports** → Select exam → Choose tab → Click **Print This Report**

Print modes available:
- 🗺️ **Seating Chart** — Room-wise visual seat map
- 🎫 **Hall Tickets** — Individual printable hall tickets per student  
- 📋 **Summary Table** — Complete allocation list

---

## 👨‍💻 Academic Information

| Field | Details |
|-------|---------|
| **Project Title** | Exam Seating Arrangement Generator |
| **Course** | Bachelor of Computer Applications (BCA) |
| **Year** | Final Year (3rd Year) |
| **Technology** | HTML, CSS, JavaScript |
| **Type** | Web Application (Client-Side SPA) |

---

## 📚 Modules Demonstrated

1. **Data Structures** — Arrays, Objects, Maps for seat allocation
2. **Algorithms** — Interleaving, Sorting, Fisher-Yates shuffle
3. **Web Technologies** — HTML5, CSS3, JavaScript ES6+
4. **Database Concepts** — localStorage as persistent store
5. **UI/UX Design** — Responsive, accessible dark-mode interface
6. **Software Engineering** — Modular architecture, separation of concerns

---

*© 2025 ExamSeat Pro — BCA Final Year Project*
