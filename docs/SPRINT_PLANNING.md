# 🧠 Assumptions & Planning Principles

### Constraints (from PRD)

* Offline-first
* Single device (laptop / tablet)
* Non-technical users (RT residents)
* Election integrity > UX convenience
* SQLite (single-writer DB)
* No authentication system (physical control instead)

### Risk-Driven Planning

Highest risks first:

1. **Vote integrity & duplication**
2. **Session control errors**
3. **Data loss**
4. **Incorrect tally**
5. **Operational misuse by admin**
6. **Frontend/backend drift**

Sprints are therefore **risk-ordered**, not feature-ordered.

---

# 🗓 Sprint Structure

* **Sprint length:** 1 week
* **Total:** 6 sprints
* **Release target:** Fully operational RT election kit

Each sprint includes:

* 🎯 Goal
* 🧩 User stories
* 🔧 Backend work
* 🔗 Integration work
* 🧪 Validation & failure scenarios
* ✅ Definition of Done (DoD)

---

# 🚀 Sprint 0 — Architecture, Integrity & Ground Rules

## 🎯 Goal

Create an **unbreakable foundation** before any voting logic exists.

---

### User Stories

* US-S01 — Persist Votes Across Restarts
* US-S03 — Validate Vote Input (partial)
* US-S02 — Enforce API Access Control (partial)

---

### 🔧 Backend Work

* Docker Compose setup (API + volume)
* SQLite initialization with WAL mode
* Database migration system (even if minimal)
* Seed candidates table (immutable by default)
* Enforce:

  * Foreign key constraints
  * NOT NULL constraints
* Configure:

  * Graceful shutdown handlers
  * SIGTERM handling (flush state)

---

### 🔗 Integration Work

* Define canonical API response envelope
* Establish API error taxonomy
* Create OpenAPI spec (even if internal)
* Define frontend contract (fields, nullability)

---

### 🧪 Validation & Failure Scenarios

* Kill container mid-write
* Restart system repeatedly
* Corrupt DB attempt
* Missing DB file on startup

---

### ✅ Definition of Done

* System restarts without data loss
* SQLite persists votes reliably
* API responses are deterministic
* DB schema cannot accept invalid votes

---

# 🧑‍🗳 Sprint 1 — Voting Core (Single Vote, Perfectly)

## 🎯 Goal

Enable **exactly one vote** to be recorded correctly.

---

### User Stories

* US-V01 — View Candidate Options
* US-V02 — Select Candidate
* US-V03 — Confirm Vote
* US-V04 — Cast Vote Successfully

---

### 🔧 Backend Work

* `GET /api/candidates`

  * Aggregate vote counts
* `POST /api/vote`

  * Strict validation
  * Atomic insert transaction
* Introduce:

  * Vote mutex / lock
  * Request idempotency guard

---

### 🔗 Integration Work

* Define voting lifecycle states:

  * idle → selecting → confirming → submitted
* Block UI until backend ACK
* Define retry-safe logic (no duplicate insert)

---

### 🧪 Validation & Failure Scenarios

* Double-click submit
* Network timeout mid-request
* API returns 500 after insert
* Candidate ID spoof attempt

---

### ✅ Definition of Done

* Only one row per vote submission
* Duplicate submissions are rejected
* Votes always counted correctly
* No frontend assumption overrides backend

---

# 🔒 Sprint 2 — Session Locking & Double Vote Prevention

## 🎯 Goal

Prevent **human error and abuse**, not hackers.

---

### User Stories

* US-V05 — Prevent Multiple Votes
* US-A01 — Unlock Voting Session
* US-I02 — Atomic Vote Submission (full)

---

### 🔧 Backend Work

* Introduce session state:

  * `LOCKED` / `UNLOCKED`
* Enforce:

  * Votes allowed only when UNLOCKED
* `POST /api/session/unlock`
* Session auto-lock on successful vote

---

### 🔗 Integration Work

* Frontend must reflect backend session truth
* Disable UI optimistically but confirm server lock
* Handle unlock failures visibly

---

### 🧪 Validation & Failure Scenarios

* Vote attempted while locked
* Unlock spam
* Power loss during unlocked session
* Two voters touching screen simultaneously

---

### ✅ Definition of Done

* No vote possible without explicit unlock
* Session always locks after vote
* Admin is sole gatekeeper of voting flow

---

# 📊 Sprint 3 — Results, Transparency & Admin Control

## 🎯 Goal

Provide **trustworthy, understandable results**.

---

### User Stories

* US-A02 — View Real-Time Results
* US-A03 — Identify Leading Candidate
* US-I01 — Frontend State Sync
* Partial US-A04 — Reset (dry run)

---

### 🔧 Backend Work

* Enhance candidate aggregation:

  * Count
  * Percentage
  * Leading flag (derived or client-side)
* Optimize queries for frequent polling
* Add read-only mode guardrails

---

### 🔗 Integration Work

* Ensure dashboard never mutates state
* Consistent calculation rules
* Tie handling contract

---

### 🧪 Validation & Failure Scenarios

* Zero votes
* Tie votes
* Rapid vote increments
* Dashboard open during voting

---

### ✅ Definition of Done

* Results match DB exactly
* No phantom votes
* Leading indicator correct under all conditions

---

# 🔁 Sprint 4 — Election Reset, Safety & Governance

## 🎯 Goal

Make reset **intentional, safe, and auditable**.

---

### User Stories

* US-A04 — Reset Election Data
* US-S02 — Enforce API Access Control (full)

---

### 🔧 Backend Work

* Implement reset endpoint:

  * Confirmation token / two-step trigger
* Protect reset endpoint
* Add pre-reset snapshot export
* Log reset metadata (timestamp)

---

### 🔗 Integration Work

* Hard UI warnings
* Clear post-reset state expectations
* Prevent reset during unlocked session

---

### 🧪 Validation & Failure Scenarios

* Reset during active vote
* Accidental double reset
* Reset without candidates loaded

---

### ✅ Definition of Done

* Reset cannot happen accidentally
* Votes cleared safely
* System returns to pristine state

---

# 🧪 Sprint 5 — Operational Hardening & Election Day Readiness

## 🎯 Goal

Prepare system for **real election day chaos**.

---

### User Stories

* All US-S stories (final)
* Operational readiness scenarios

---

### 🔧 Backend Work

* Health endpoint
* Disk space checks
* Graceful error messages
* Read-only fallback mode

---

### 🔗 Integration Work

* Admin status indicators
* Error recovery UX rules
* Offline diagnostics screen

---

### 🧪 Validation & Failure Scenarios

* Disk full
* DB locked
* Accidental refresh
* Admin panic clicks

---

### ✅ Definition of Done

* System survives abuse
* No silent failures
* Admin can always recover or stop safely

---

# 🏁 Final Outcome

After Sprint 5, you have:

✅ Tamper-resistant
✅ Offline-safe
✅ Human-error-tolerant
✅ Election-ready
✅ Legally defensible vote flow