# 🔁 Sprint 4 — Election Reset, Safety & Governance

**Status:** Not Started
**Priority:** High
**Target Date:** Week 5

## 🎯 Goal

Make reset **intentional, safe, and auditable**.

---

## 👥 User Stories

- [ ] US-A04 — Reset Election Data
- [ ] US-S02 — Enforce API Access Control (full)

---

## 🔧 Backend Work

- [ ] Implement reset endpoint
  - [ ] Confirmation token / two-step trigger
- [ ] Protect reset endpoint
- [ ] Add pre-reset snapshot export
- [ ] Log reset metadata (timestamp)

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

- [ ] Reset cannot happen accidentally
- [ ] Votes cleared safely
- [ ] System returns to pristine state

---

## 📝 Notes

Reset is a critical administrative function that must be intentional and auditable. Protection against accidental triggers is essential.
