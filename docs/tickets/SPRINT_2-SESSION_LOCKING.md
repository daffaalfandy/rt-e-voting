# 🔒 Sprint 2 — Session Locking & Double Vote Prevention

**Status:** Done ✅
**Priority:** Critical
**Target Date:** Week 3
**Completed:** December 26, 2025

## 🎯 Goal

Prevent **human error and abuse**, not hackers.

---

## 👥 User Stories

- [x] US-V05 — Prevent Multiple Votes
- [x] US-A01 — Unlock Voting Session
- [x] US-I02 — Atomic Vote Submission (full)

---

## 🔧 Backend Work

- [x] Introduce session state (LOCKED / UNLOCKED)
- [x] Enforce votes allowed only when UNLOCKED
- [x] Implement `POST /api/session/unlock` endpoint
- [x] Auto-lock session on successful vote
- [x] Implement `GET /api/session/status` endpoint for frontend sync
- [x] Fix idempotency check ordering: check duplicate before lock status

---

## 🔗 Integration Work

- [x] Ensure frontend reflects backend session truth
- [x] Disable UI optimistically but confirm server lock
- [x] Handle unlock failures visibly
- [x] Sync session status on app initialization

---

## 🧪 Validation & Failure Scenarios

### Test 1: Initial State (UNLOCKED)
- [x] **Status:** ✅ **PASS**
- [x] `GET /api/session/status` returns `{"isLocked": false}`
- [x] User can cast vote immediately

### Test 2: Vote Auto-Locks Session
- [x] **Status:** ✅ **PASS**
- [x] After `POST /api/vote` succeeds, response includes `{"isLocked": true}`
- [x] Session immediately transitions to LOCKED in database
- [x] `GET /api/session/status` confirms lock

### Test 3: Vote While Locked
- [x] **Status:** ✅ **PASS**
- [x] New vote submission returns `403 FORBIDDEN`
- [x] Error message: "Session is locked. Admin must unlock session before voting."
- [x] No vote inserted into database
- [x] Session remains locked

### Test 4: Admin Unlock
- [x] **Status:** ✅ **PASS**
- [x] `POST /api/session/unlock` with correct password unlocks session
- [x] Response includes `{"isLocked": false}`
- [x] Next voter can cast vote

### Test 5: Second Vote After Unlock
- [x] **Status:** ✅ **PASS**
- [x] After unlock, new vote is accepted
- [x] Vote is recorded with correct candidateId
- [x] Session auto-locks again
- [x] Both votes distinct in database (2 total)

### Test 6: Idempotency With Locked Session
- [x] **Status:** ✅ **PASS** (Critical fix)
- [x] Duplicate request with same idempotencyKey succeeds even when session is locked
- [x] Response includes `{"isDuplicate": true, "isLocked": true}`
- [x] No duplicate vote inserted
- [x] **Fix:** Idempotency check happens BEFORE lock status check

### Test 7: Reset Election
- [x] **Status:** ✅ **PASS** (from Sprint 1)
- [x] `POST /api/election/reset` clears all votes
- [x] Session unlocks automatically
- [x] Next voter can vote immediately

---

## ✅ Definition of Done

- [x] No vote possible without explicit unlock
- [x] Session always locks after vote
- [x] Admin is sole gatekeeper of voting flow
- [x] Idempotent requests handle locked state gracefully
- [x] Frontend syncs with backend session state on init
- [x] All failure scenarios tested and documented

---

## 📝 Implementation Summary

### Backend Changes
1. **Session Lock Enforcement** — Modified `/api/vote` to check session status before inserting
2. **Auto-Lock on Vote** — After successful vote insert, immediately lock session
3. **Idempotency Fix** — Moved idempotency check BEFORE lock check to handle double-submits safely
4. **Session Status Endpoint** — Added `GET /api/session/status` for frontend sync
5. **Response Fields** — All vote/session endpoints now return `isLocked` status

### Frontend Changes
1. **Session Sync on Init** — `App.tsx` calls `ElectionService.getSyncedSessionStatus()` on mount
2. **ElectionService Update** — Added `getSyncedSessionStatus()` method that queries backend
3. **Offline Fallback** — Frontend gracefully falls back to localStorage if backend unavailable
4. **API Service** — Added `getSessionStatus()` method to `apiService.ts`

### Key Safety Improvements
- **Double-submit Protection** — Idempotency keys prevent accidental vote duplication
- **Server-as-Source-of-Truth** — Frontend syncs with backend on load, not just local state
- **Graceful Lock Handling** — Duplicate requests succeed with isDuplicate: true, even when locked
- **Atomic Lock/Vote** — Both operations in same transaction, no race conditions possible

---

## 🚀 Next Steps (Sprint 3 Preview)

When ready:
- Implement real-time vote aggregation with percentages
- Add leading candidate identification
- Build admin dashboard with live results
- Add tie detection and display
- Implement read-only mode for results transparency
