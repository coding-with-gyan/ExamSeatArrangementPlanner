/**
 * auth.js — Firebase Authentication Module
 * ExamSeat Pro | BCA Final Year Project
 */

'use strict';

const Auth = {
  currentUser: null,

  init() {
    // Check if Firebase is initialized
    if (typeof firebase === 'undefined') {
      console.error('Firebase is not initialized. Please configure firebase-config.js');
      this.showError('Firebase not configured. Please check firebase-config.js');
      return;
    }

    // Listen for authentication state changes
    firebase.auth().onAuthStateChanged((user) => {
      if (user) {
        // User is signed in
        this.currentUser = user;
        this.showApp();
        console.log('User signed in:', user.email);
      } else {
        // User is signed out
        this.currentUser = null;
        this.showLogin();
        console.log('User signed out');
      }
    });

    // Bind events
    this.bindEvents();

    // Start rotating text animation
    this.startTextRotation();
  },

  startTextRotation() {
    const textElement = document.getElementById('hero-emoji-text');
    const titleElement = document.getElementById('hero-title');
    if (!textElement || !titleElement) return;

    const messages = [
      'Smart Exam Management',
      'Anti-Malpractice System',
      'Real-time Analytics',
      'Instant Reports',
      'Seating Optimization',
      'Hall Management'
    ];

    const titles = [
      'ExamSeat Planner',
      'Seating Arrangement',
      'Exam Management',
      'Hall Allocation',
      'Student Seating',
      'Exam Scheduler'
    ];

    let currentMessageIndex = 0;
    let currentTitleIndex = 0;

    setInterval(() => {
      // Fade out both elements
      textElement.style.opacity = '0';
      textElement.style.transform = 'translateY(10px)';
      titleElement.style.opacity = '0';
      titleElement.style.transform = 'translateY(-10px)';

      setTimeout(() => {
        // Change texts
        currentMessageIndex = (currentMessageIndex + 1) % messages.length;
        currentTitleIndex = (currentTitleIndex + 1) % titles.length;
        textElement.textContent = messages[currentMessageIndex];
        titleElement.textContent = titles[currentTitleIndex];

        // Fade in both elements
        textElement.style.opacity = '1';
        textElement.style.transform = 'translateY(0)';
        titleElement.style.opacity = '1';
        titleElement.style.transform = 'translateY(0)';
      }, 300);
    }, 1000);
  },

  bindEvents() {
    const googleLoginBtn = document.getElementById('btn-google-login');
    const logoutBtn = document.getElementById('btn-logout');
    const emailLoginForm = document.getElementById('email-login-form');
    const anonymousLoginBtn = document.getElementById('btn-anonymous-login');

    if (googleLoginBtn) {
      googleLoginBtn.addEventListener('click', () => this.signInWithGoogle());
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.signOut());
    }

    if (emailLoginForm) {
      emailLoginForm.addEventListener('submit', (e) => this.signInWithEmail(e));
    }

    if (anonymousLoginBtn) {
      anonymousLoginBtn.addEventListener('click', () => this.signInAnonymously());
    }
  },

  async signInAnonymously() {
    try {
      const result = await firebase.auth().signInAnonymously();

      // The signed-in user info
      const user = result.user;
      console.log('Anonymous sign-in successful:', user.uid);

      // Initialize guest generation limit (3 generations)
      // Reset when a new anonymous UID signs in.
      const guestKey = 'esp_guest_active_uid';
      const remainingKey = 'esp_guest_generation_remaining';
      const prevUid = localStorage.getItem(guestKey);

      if (prevUid !== user.uid) {
        localStorage.setItem(guestKey, user.uid);
        localStorage.setItem(remainingKey, '3');
      }

      // Clear any error message
      this.clearError();

    } catch (error) {
      console.error('Anonymous sign-in error:', error);
      this.handleAuthError(error);
    }
  },


  async signInWithEmail(event) {
    event.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    // Check if email is admin@gmail.com
    if (email !== 'admin@gmail.com') {
      this.showError('Access denied. Only admin@gmail.com is authorized to sign in.');
      console.log('Unauthorized sign-in attempt:', email);
      return;
    }

    // Make sure user exists: Email/Password sign-in requires that the account
    // is created in Firebase Authentication (or via a sign-up flow).
    // This app only supports signing in (not registering) via the email login form.


    try {
      // Sign in with Firebase email/password
      const result = await firebase.auth().signInWithEmailAndPassword(email, password);

      // The signed-in user info
      const user = result.user;
      console.log('Email sign-in successful:', user.email);

      // Admin users should not be affected by guest limit.
      // Reset guest counter so next guest session starts fresh.
      localStorage.removeItem('esp_guest_active_uid');
      localStorage.removeItem('esp_guest_generation_remaining');

      // Clear any error message
      this.clearError();

    } catch (error) {
      console.error('Email sign-in error:', error);
      this.handleAuthError(error);
    }

  },

  async signInWithGoogle() {
    try {
      const provider = new firebase.auth.GoogleAuthProvider();

      // Add scopes if needed
      provider.addScope('email');
      provider.addScope('profile');

      const result = await firebase.auth().signInWithPopup(provider);

      // The signed-in user info
      const user = result.user;
      console.log('Google sign-in successful:', user.email);

      // Check if the email is authorized
      if (user.email !== 'admin@gmail.com') {
        await firebase.auth().signOut();
        this.showError('Access denied. Only admin@gmail.com is authorized to sign in.');
        console.log('Unauthorized sign-in attempt:', user.email);
        return;
      }

      // Admin users should not be affected by guest limit.
      // Reset guest counter so next guest session starts fresh.
      localStorage.removeItem('esp_guest_active_uid');
      localStorage.removeItem('esp_guest_generation_remaining');

      // Clear any error message
      this.clearError();

    } catch (error) {
      console.error('Google sign-in error:', error);
      this.handleAuthError(error);
    }

  },

  async signOut() {
    try {
      await firebase.auth().signOut();
      console.log('User signed out successfully');

      // Reset guest limit so next guest session starts fresh.
      localStorage.removeItem('esp_guest_active_uid');
      localStorage.removeItem('esp_guest_generation_remaining');

      showToast('Signed out successfully');
    } catch (error) {
      console.error('Sign out error:', error);
      showToast('Error signing out', 'error');
    }
  },


  showLogin() {
    const loginPage = document.getElementById('login-page');
    const mainApp = document.getElementById('main-app');
    
    if (loginPage) loginPage.style.display = 'flex';
    if (mainApp) mainApp.style.display = 'none';
  },

  showApp() {
    const loginPage = document.getElementById('login-page');
    const mainApp = document.getElementById('main-app');
    
    if (loginPage) loginPage.style.display = 'none';
    if (mainApp) mainApp.style.display = 'block';
  },

  handleAuthError(error) {
    let errorMessage = 'Authentication failed. Please try again.';
    const currentDomain = window.location.hostname;
    const currentPort = window.location.port;
    const currentUrl = window.location.origin;

    switch (error.code) {
      case 'auth/popup-closed-by-user':
        errorMessage = 'Sign-in was cancelled.';
        break;
      case 'auth/popup-blocked':
        errorMessage = 'Sign-in popup was blocked. Please allow popups for this site.';
        break;
      case 'auth/unauthorized-domain':
        errorMessage = `Domain not authorized. Please add "${currentDomain}" or "${currentUrl}" to Firebase Console > Authentication > Settings > Authorized domains.`;
        console.log('Current URL:', currentUrl);
        console.log('Current Domain:', currentDomain);
        console.log('Current Port:', currentPort);
        break;
      case 'auth/configuration-not-found':
        errorMessage = 'Firebase configuration not found. Please check firebase-config.js';
        break;
      case 'auth/api-key-not-allowed':
        errorMessage = 'API key not allowed. Please check Firebase Console settings.';
        break;
      default:
        errorMessage = error.message || errorMessage;
    }

    this.showError(errorMessage);
    showToast(errorMessage, 'error');
  },

  showError(message) {
    const errorDiv = document.getElementById('login-error');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = 'block';
    }
  },

  clearError() {
    const errorDiv = document.getElementById('login-error');
    if (errorDiv) {
      errorDiv.textContent = '';
      errorDiv.style.display = 'none';
    }
  },

  getCurrentUser() {
    return this.currentUser;
  },

  isAuthenticated() {
    return this.currentUser !== null;
  }
};

// Initialize auth when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  Auth.init();
});
