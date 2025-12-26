# 📋 Master Ticket — RT E-Voting System Project

**Status:** Not Started
**Priority:** Critical
**Project Timeline:** 6 Weeks

## 📖 Overview

This is the master ticket for the RT E-Voting system project. The project is organized into 6 risk-driven sprints, each focusing on critical functionality in order of importance.

---

## 🎯 Key Principles

- **Offline-first:** System operates independently with no internet
- **Single device:** Designed for laptop/tablet use
- **Non-technical users:** Simple, intuitive interface for RT residents
- **Election integrity > UX:** Safety and accuracy take priority
- **SQLite-based:** Single-writer database model
- **No authentication:** Physical device control provides access control

---

## 📊 Sprint Roadmap

### ✅ Sprint 0 — Architecture, Integrity & Ground Rules
**Target:** Week 1 | **Status:** [x] Done

- [x] Docker Compose setup
- [x] SQLite WAL mode initialization
- [x] Database migration system
- [x] Seed candidates table
- [x] Constraint enforcement (FK, NOT NULL)
- [x] Graceful shutdown handlers
- [x] API response envelope
- [x] OpenAPI specification
- [x] Validation: Data persistence across restarts

**Ticket:** [SPRINT_0-ARCHITECTURE.md](SPRINT_0-ARCHITECTURE.md)

---

### ✅ Sprint 1 — Voting Core (Single Vote, Perfectly)
**Target:** Week 2 | **Status:** [x] Done
~
- [x] `GET /api/candidates` endpoint
- [x] `POST /api/vote` endpoint
- [x] Vote mutex / request idempotency
- [x] Frontend voting lifecycle states
- [x] Atomic vote submission
- [x] Failure scenarios: double-click, timeouts, spoofing

**Ticket:** [SPRINT_1-VOTING_CORE.md](SPRINT_1-VOTING_CORE.md)

---

### ✅ Sprint 2 — Session Locking & Double Vote Prevention
**Target:** Week 3 | **Status:** [x] Done

- [x] Session state management (LOCKED/UNLOCKED)
- [x] `POST /api/session/unlock` endpoint
- [x] Auto-lock on successful vote
- [x] Frontend/backend session sync
- [x] Failure scenarios: concurrent voters, power loss

**Ticket:** [SPRINT_2-SESSION_LOCKING.md](SPRINT_2-SESSION_LOCKING.md)

---

### ✅ Sprint 3 — Results, Transparency & Admin Control
**Target:** Week 4 | **Status:** [~] In Progress

- [x] Real-time vote aggregation
- [x] Percentage calculations
- [x] Leading candidate identification
- [x] Admin dashboard (read-only, gated by election status)
- [x] Election status tracking (VOTING/COMPLETED)
- [x] GET /api/results endpoint
- [x] GET /api/election/status endpoint
- [x] POST /api/election/complete endpoint
- [x] Multi-device unlock validation
- [x] Results visibility control

**Ticket:** [SPRINT_3-RESULTS_TRANSPARENCY.md](SPRINT_3-RESULTS_TRANSPARENCY.md)
**Implementation:** [SPRINT_3_IMPLEMENTATION.md](../SPRINT_3_IMPLEMENTATION.md)
**Test Plan:** [SPRINT_3_TEST_PLAN.md](../SPRINT_3_TEST_PLAN.md)

---

### ✅ Sprint 4 — Election Reset, Safety & Governance
**Target:** Week 5 | **Status:** [~] In Progress

- [x] Reset endpoint with confirmation token
- [x] Pre-reset snapshot export
- [x] Reset metadata logging
- [x] API access control (full)
- [ ] Failure scenarios: reset during voting, accidental double reset

**Ticket:** [SPRINT_4-RESET_SAFETY.md](SPRINT_4-RESET_SAFETY.md)

---

### ✅ Sprint 5 — Operational Hardening & Election Day Readiness
**Target:** Week 6 | **Status:** [ ] Not Started

- [ ] Health endpoint
- [ ] Disk space monitoring
- [ ] Graceful error messages
- [ ] Read-only fallback mode
- [ ] Admin status indicators
- [ ] Offline diagnostics screen
- [ ] Failure scenarios: disk full, DB locked, panic clicks

**Ticket:** [SPRINT_5-OPERATIONAL_HARDENING.md](SPRINT_5-OPERATIONAL_HARDENING.md)

---

## 🎬 Getting Started

1. Review this master ticket and the sprint-specific tickets in the `docs/tickets/` folder
2. Start with Sprint 0 — this establishes all critical infrastructure
3. Use the checklists to track progress on each item
4. Mark sprints complete only when all Definition of Done items are verified
5. All sprints are **risk-ordered**, not feature-ordered

---

## 📌 Risk Hierarchy

1. Vote integrity & duplication prevention
2. Session control & error handling
3. Data loss prevention
4. Correct vote tallying
5. Operational misuse prevention
6. Frontend/backend consistency

---

## ✨ Final Outcome

After all 6 sprints, the system will be:

- ✅ Tamper-resistant
- ✅ Offline-safe
- ✅ Human-error-tolerant
- ✅ Election-ready
- ✅ Legally defensible vote flow
