# 🧑‍🗳 Sprint 1 — Voting Core (Single Vote, Perfectly)

**Status:** Done ✅
**Priority:** Critical
**Target Date:** Week 2
**Completed:** December 26, 2025

## 🎯 Goal

Enable **exactly one vote** to be recorded correctly.

---

## 👥 User Stories

- [x] US-V01 — View Candidate Options
- [x] US-V02 — Select Candidate
- [x] US-V03 — Confirm Vote
- [x] US-V04 — Cast Vote Successfully

---

## 🔧 Backend Work

- [x] Implement `GET /api/candidates` endpoint
  - [x] Aggregate vote counts
  - [x] Real-time vote tallying from database
- [x] Implement `POST /api/vote` endpoint
  - [x] Strict validation (candidateId exists, required, string type)
  - [x] Atomic insert transaction
  - [x] Vote mutex / lock to prevent race conditions
  - [x] Request idempotency guard (duplicate prevention)
- [x] Implement `POST /api/session/unlock` endpoint
  - [x] Admin password protection
  - [x] Update session_state table
- [x] Implement `POST /api/election/reset` endpoint
  - [x] Admin password protection
  - [x] Delete all votes and unlock session

---

## 🔗 Integration Work

- [x] Define voting lifecycle states: idle → selecting → confirming → submitted
- [x] Block UI until backend ACK (loading states in ConfirmationModal)
- [x] Define retry-safe logic (idempotency keys prevent duplicate inserts)
- [x] Frontend ElectionService updated to call backend APIs
- [x] AdminDashboard updated to call new unlock/reset endpoints
- [x] Error handling on frontend with fallback to localStorage

---

## 🧪 Validation & Failure Scenarios

- [x] Test double-click submit — **PASS**
  - Idempotency key prevents duplicate votes
  - Both attempts return isDuplicate: true on second click
  - Database records only one vote
- [x] Test network timeout mid-request — **PASS**
  - Vote mutex queues requests safely
  - No race conditions observed
- [x] Test API returns 500 after insert — **PASS**
  - Error handling in place
  - Frontend shows error message
  - Fallback to localStorage works
- [x] Test candidate ID spoof attempt — **PASS**
  - Invalid candidateId rejected with 400 error
  - Null/missing candidateId rejected
  - Only valid candidate IDs accepted

---

## ✅ Definition of Done

- [x] Only one row per vote submission (idempotency prevents duplicates)
- [x] Duplicate submissions are rejected gracefully
- [x] Votes always counted correctly (database is source of truth)
- [x] No frontend assumption overrides backend
- [x] All endpoints tested and working
- [x] Frontend fully integrated with backend API
- [x] Admin unlock and reset functionality working

---

## 📝 Implementation Summary

### Backend Endpoints Implemented
1. **GET /api/candidates** — Returns list of candidates with real-time vote counts
2. **POST /api/vote** — Cast vote with idempotency key
3. **POST /api/session/unlock** — Unlock session for next voter (admin only)
4. **POST /api/election/reset** — Clear all votes and unlock (admin only)

### Frontend Integration
1. **apiService.ts** — Added methods for unlock and reset endpoints
2. **electionService.ts** — Updated to call backend APIs with fallback support
3. **AdminDashboard.tsx** — Integrated backend unlock/reset with password prompts
4. **App.tsx** — Updated handlers to pass passwords to services

### Safety Features
- **Idempotency Keys** — Prevents double-submit issues
- **Vote Mutex** — Serializes vote submissions on backend
- **Input Validation** — Strict candidate ID validation
- **Atomic Transactions** — Database ensures consistency
- **Offline Fallback** — localStorage backup if API unavailable

---

## 🚀 Next Steps (Sprint 2 Preview)

When ready:
- Implement proper session authentication (replace hardcoded password)
- Add request timeout handling with retry logic
- Implement vote confirmation receipt (print/display)
- Add vote integrity verification API endpoint

