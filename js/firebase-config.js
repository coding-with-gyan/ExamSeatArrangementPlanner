/**
 * Firebase Configuration (compat SDK)
 *
 * This project’s `js/auth.js` uses the older compat style:
 *   firebase.initializeApp(...) and firebase.auth()
 *
 * Keep this file in compat format so Google/Email/Anonymous sign-in works.
 */

'use strict';

const firebaseConfig = {
  apiKey: "AIzaSyBe8V7abrIe1ZiLHruL8pAXSIc6GwlYUgk",
  authDomain: "examseatarrangementplanner.firebaseapp.com",
  projectId: "examseatarrangementplanner",
  storageBucket: "examseatarrangementplanner.firebasestorage.app",
  messagingSenderId: "396321042324",
  appId: "1:396321042324:web:59d1451ccc0ec461e2e981",
  measurementId: "G-QM4994WT1E"
};

// Initialize Firebase (global `firebase` is provided by firebase-app-compat.js)
firebase.initializeApp(firebaseConfig);

// Optional: export (doesn't affect browser usage)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { firebaseConfig };
}

