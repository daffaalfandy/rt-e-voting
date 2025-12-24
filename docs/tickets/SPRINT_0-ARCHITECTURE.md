# 🚀 Sprint 0 — Architecture, Integrity & Ground Rules

**Status:** ✅ COMPLETE
**Priority:** Critical
**Target Date:** Week 1

## 🎯 Goal

Create an **unbreakable foundation** before any voting logic exists.

---

## 👥 User Stories

- [x] US-S01 — Persist Votes Across Restarts
- [x] US-S03 — Validate Vote Input (partial)
- [x] US-S02 — Enforce API Access Control (partial)

---

## 🔧 Backend Work

- [x] Docker Compose setup (API + volume)
- [x] SQLite initialization with WAL mode
- [x] Database migration system (even if minimal)
- [x] Seed candidates table (immutable by default)
- [x] Enforce foreign key constraints
- [x] Enforce NOT NULL constraints
- [x] Configure graceful shutdown handlers
- [x] Configure SIGTERM handling (flush state)

---

## 🔗 Integration Work

- [x] Define canonical API response envelope
- [x] Establish API error taxonomy
- [x] Create OpenAPI spec (even if internal)
- [x] Define frontend contract (fields, nullability)

---

## 🧪 Validation & Failure Scenarios

- [x] Kill container mid-write
- [x] Restart system repeatedly
- [x] Attempt to corrupt DB
- [x] Test missing DB file on startup

---

## ✅ Definition of Done

- [x] System restarts without data loss
- [x] SQLite persists votes reliably
- [x] API responses are deterministic
- [x] DB schema cannot accept invalid votes

---

## 📝 Notes

All infrastructure foundation established:
- Express.js backend with TypeScript
- SQLite database with WAL mode durability
- Database schema with foreign key constraints
- Graceful shutdown handlers
- Standardized API response envelope
- Error taxonomy defined
- OpenAPI specification
- 4 candidates seeded and ready for voting

Ready to proceed to Sprint 1 — Voting Core.
