# 🧑‍🗳 Sprint 1 — Voting Core (Single Vote, Perfectly)

**Status:** Not Started
**Priority:** Critical
**Target Date:** Week 2

## 🎯 Goal

Enable **exactly one vote** to be recorded correctly.

---

## 👥 User Stories

- [ ] US-V01 — View Candidate Options
- [ ] US-V02 — Select Candidate
- [ ] US-V03 — Confirm Vote
- [ ] US-V04 — Cast Vote Successfully

---

## 🔧 Backend Work

- [ ] Implement `GET /api/candidates` endpoint
  - [ ] Aggregate vote counts
- [ ] Implement `POST /api/vote` endpoint
  - [ ] Strict validation
  - [ ] Atomic insert transaction
  - [ ] Vote mutex / lock
  - [ ] Request idempotency guard

---

## 🔗 Integration Work

- [ ] Define voting lifecycle states: idle → selecting → confirming → submitted
- [ ] Block UI until backend ACK
- [ ] Define retry-safe logic (no duplicate insert)

---

## 🧪 Validation & Failure Scenarios

- [ ] Test double-click submit
- [ ] Test network timeout mid-request
- [ ] Test API returns 500 after insert
- [ ] Test candidate ID spoof attempt

---

## ✅ Definition of Done

- [ ] Only one row per vote submission
- [ ] Duplicate submissions are rejected
- [ ] Votes always counted correctly
- [ ] No frontend assumption overrides backend

---

## 📝 Notes

This sprint establishes the core voting mechanism with strict integrity guarantees. Must pass all failure scenarios before moving forward.
