# 🔒 Sprint 2 — Session Locking & Double Vote Prevention

**Status:** Not Started
**Priority:** Critical
**Target Date:** Week 3

## 🎯 Goal

Prevent **human error and abuse**, not hackers.

---

## 👥 User Stories

- [ ] US-V05 — Prevent Multiple Votes
- [ ] US-A01 — Unlock Voting Session
- [ ] US-I02 — Atomic Vote Submission (full)

---

## 🔧 Backend Work

- [ ] Introduce session state (LOCKED / UNLOCKED)
- [ ] Enforce votes allowed only when UNLOCKED
- [ ] Implement `POST /api/session/unlock` endpoint
- [ ] Auto-lock session on successful vote

---

## 🔗 Integration Work

- [ ] Ensure frontend reflects backend session truth
- [ ] Disable UI optimistically but confirm server lock
- [ ] Handle unlock failures visibly

---

## 🧪 Validation & Failure Scenarios

- [ ] Test vote attempted while locked
- [ ] Test unlock spam
- [ ] Test power loss during unlocked session
- [ ] Test two voters touching screen simultaneously

---

## ✅ Definition of Done

- [ ] No vote possible without explicit unlock
- [ ] Session always locks after vote
- [ ] Admin is sole gatekeeper of voting flow

---

## 📝 Notes

Session control is critical for preventing double voting and human error. Frontend and backend must stay in sync.
