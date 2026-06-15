/**
 * Firebase Configuration
 * 
 * Firebase project credentials for Exam Seat Planner
 * Project: exam-seat-planner-7d498
 */

const firebaseConfig = {
  apiKey: "AIzaSyC9BOmrwTgoBFwSoxODEQnYsmCGmm9LOpo",
  authDomain: "exam-seat-planner-7d498.firebaseapp.com",
  projectId: "exam-seat-planner-7d498",
  storageBucket: "exam-seat-planner-7d498.firebasestorage.app",
  messagingSenderId: "336216312933",
  appId: "1:336216312933:web:85f1e4b7697b8f79b9ca8c",
  measurementId: "G-M50HLQ0BPF"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { firebase };
}
