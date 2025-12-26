# 🔁 Sprint 4 — Election Reset, Safety & Governance

**Status:** In Progress
**Priority:** High
**Target Date:** Week 5

## 🎯 Goal

Make reset **intentional, safe, and auditable**.

---

## 👥 User Stories

- [x] US-A04 — Reset Election Data
- [x] US-S02 — Enforce API Access Control (full)

---

## 🔧 Backend Work

- [x] Implement reset endpoint
  - [x] Confirmation token / two-step trigger
- [x] Protect reset endpoint
- [x] Add pre-reset snapshot export
- [x] Log reset metadata (timestamp)

---

## 🔗 Integration Work

- [ ] Display hard UI warnings
- [ ] Clear post-reset state expectations
- [ ] Prevent reset during unlocked session

---

## 🧪 Validation & Failure Scenarios

- [ ] Test reset during active vote
- [ ] Test accidental double reset
- [ ] Test reset without candidates loaded

---

## ✅ Definition of Done

- [x] Reset cannot happen accidentally (two-step confirmation)
- [x] Votes cleared safely (snapshot created before deletion)
- [x] System returns to pristine state

---

## 📝 Implementation Details

### Backend Endpoints Added

#### 1. POST /api/election/reset/token
- Generates temporary confirmation token (30-second expiry)
- Validates election password (`admin123`)
- Prevents reset during unlocked session (voting in progress)
- Returns token and expiry time

#### 2. POST /api/election/reset/confirm
- Requires valid token from previous step
- Creates pre-reset snapshot (JSON file with all votes)
- Clears all votes atomically
- Logs reset event with metadata (votes cleared, timestamp)
- Returns to VOTING state, unlocks session
- Snapshots stored in `data/snapshots/` directory

#### 3. GET /api/election/reset/status
- Checks if active token exists
- Returns token status and expiry time
- Useful for frontend to track reset progress

#### 4. GET /api/election/snapshots
- Lists all pre-reset snapshots
- Returns snapshot metadata (ID, time, vote count)
- Snapshots ordered by creation time (most recent first)

### Database Schema Changes

- **reset_token table**: Stores temporary 30-second tokens
- **reset_log table**: Audit trail of reset events with vote counts
- Indexes on reset_log for chronological queries

### Failure Prevention

✓ Reset only allowed when session is LOCKED (no voting in progress)
✓ Two-step process prevents accidental triggers
✓ Token expiry ensures time window for confirmation
✓ Pre-reset snapshots preserve all data for audit
✓ Reset log provides full audit trail

---

## 🔮 Next Steps

- [ ] Frontend integration for two-step reset flow
- [ ] UI warnings and confirmation dialogs
- [ ] Snapshot download/export functionality
- [ ] Reset log viewing for audit purposes
