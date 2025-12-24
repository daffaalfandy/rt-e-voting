# 🚀 Sprint 0 — Architecture, Integrity & Ground Rules

**Status:** Not Started
**Priority:** Critical
**Target Date:** Week 1

## 🎯 Goal

Create an **unbreakable foundation** before any voting logic exists.

---

## 👥 User Stories

- [ ] US-S01 — Persist Votes Across Restarts
- [ ] US-S03 — Validate Vote Input (partial)
- [ ] US-S02 — Enforce API Access Control (partial)

---

## 🔧 Backend Work

- [ ] Docker Compose setup (API + volume)
- [ ] SQLite initialization with WAL mode
- [ ] Database migration system (even if minimal)
- [ ] Seed candidates table (immutable by default)
- [ ] Enforce foreign key constraints
- [ ] Enforce NOT NULL constraints
- [ ] Configure graceful shutdown handlers
- [ ] Configure SIGTERM handling (flush state)

---

## 🔗 Integration Work

- [ ] Define canonical API response envelope
- [ ] Establish API error taxonomy
- [ ] Create OpenAPI spec (even if internal)
- [ ] Define frontend contract (fields, nullability)

---

## 🧪 Validation & Failure Scenarios

- [ ] Kill container mid-write
- [ ] Restart system repeatedly
- [ ] Attempt to corrupt DB
- [ ] Test missing DB file on startup

---

## ✅ Definition of Done

- [ ] System restarts without data loss
- [ ] SQLite persists votes reliably
- [ ] API responses are deterministic
- [ ] DB schema cannot accept invalid votes

---

## 📝 Notes

This sprint establishes the critical infrastructure and data integrity safeguards. All subsequent sprints depend on these foundations.
