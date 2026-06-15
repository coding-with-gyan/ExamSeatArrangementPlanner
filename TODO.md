# TODO.md

- [x] Add guest seating generation limit (3 uses) enforced via localStorage
  - [x] Update `js/auth.js` to initialize/reset guest counters on sign-in (anonymous) and authorized email/google sign-in
  - [x] Update `js/auth.js` signOut to reset guest counter
- [x] Update `js/seating.js` to block `Generate Arrangement` after 3 anonymous generations


  - [ ] Add user-facing toast/message when limit is reached
- [ ] Manual test plan
  - [ ] Guest login and generate seating 3 times (should work)
  - [ ] 4th attempt blocked
  - [ ] Logout + guest login again; limit resets to 3
  - [ ] Email login should not be blocked by the guest limit

