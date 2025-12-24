Below are **system-level user stories** derived from the PRD, written so they **fit backend + frontend integration**, while keeping **frontend implementation details abstracted** (since FE will be handled separately).

I’ve grouped them by **role** and **system responsibility**, and added **acceptance criteria** that align tightly with the API, DB, and session flow defined in the PRD.

---

# 📘 User Stories – RT E-Voting System

## 1. Voter (End User) Stories

### US-V01 — View Candidate Options

**As a Voter**,
I want to see all candidates clearly with photos and names,
so that I can easily recognize and choose my preferred candidate.

**Acceptance Criteria**

* System retrieves candidates from `GET /api/candidates`
* Exactly 4 candidates are displayed
* Each candidate includes:

  * Name
  * Photo (from `photo_path`)
  * Candidate number or identifier
* Vote count data may be present but is **not interactive** on the voting screen

---

### US-V02 — Select a Candidate

**As a Voter**,
I want to select a candidate by interacting with their card,
so that I can proceed to casting my vote.

**Acceptance Criteria**

* Selecting a candidate sets a temporary selection state
* No vote is recorded at this stage
* Only one candidate can be selected at a time
* Selection can be changed before confirmation

---

### US-V03 — Confirm Vote Selection

**As a Voter**,
I want to confirm my selected candidate before submitting,
so that accidental taps or misclicks do not result in an incorrect vote.

**Acceptance Criteria**

* System prompts for confirmation before final submission
* Confirmation clearly displays the selected candidate
* Voter can either:

  * Confirm → proceed to vote submission
  * Cancel → return to candidate selection
* No API call is made until confirmation

---

### US-V04 — Cast Vote Successfully

**As a Voter**,
I want my vote to be securely recorded,
so that it contributes accurately to the election results.

**Acceptance Criteria**

* On confirmation, frontend sends `POST /api/vote` with `candidateId`
* Backend validates:

  * `candidateId` is between 1–4
* Vote is persisted in SQLite `votes` table
* Backend returns success response
* Vote timestamp is automatically recorded

---

### US-V05 — Prevent Multiple Votes

**As a Voter**,
I should not be able to vote more than once per session,
to maintain election fairness.

**Acceptance Criteria**

* After a successful vote:

  * Voting UI becomes locked
  * No additional `POST /api/vote` calls are allowed
* System displays a non-interactive “Thank You” or completion state
* Lock persists until admin unlocks session

---

## 2. Admin (Committee) Stories

### US-A01 — Unlock Voting Session

**As an Admin**,
I want to unlock the voting screen for the next voter,
so that each resident can vote one-by-one in a controlled manner.

**Acceptance Criteria**

* Admin triggers `POST /api/session/unlock`
* Frontend voting state resets:

  * No candidate selected
  * UI becomes interactive again
* Unlock does **not** affect vote counts or database records

---

### US-A02 — View Real-Time Vote Results

**As an Admin**,
I want to see real-time vote counts and percentages,
so that election progress is transparent and trackable.

**Acceptance Criteria**

* Admin dashboard consumes `GET /api/candidates`
* Each candidate includes:

  * Total votes
  * Percentage of total votes
* Data reflects database state immediately after each vote
* No manual refresh is required (polling or refetch allowed)

---

### US-A03 — Identify Leading Candidate

**As an Admin**,
I want to easily see which candidate is currently leading,
so that results are readable at a glance.

**Acceptance Criteria**

* System calculates highest vote count
* Candidate with highest votes is visually distinguished
* In case of a tie:

  * Multiple candidates may appear as leading
* Backend logic remains unchanged; frontend derives presentation

---

### US-A04 — Reset Election Data

**As an Admin**,
I want to reset the election results,
so that the system can be reused for a new election.

**Acceptance Criteria**

* Admin triggers `POST /api/admin/reset`
* Backend clears the `votes` table
* Candidates remain unchanged
* Vote counts reset to zero
* Action is irreversible without backup restore

---

## 3. System & Reliability Stories

### US-S01 — Persist Votes Across Restarts

**As the System**,
I must persist votes to disk immediately,
so that data is not lost during power outages or restarts.

**Acceptance Criteria**

* SQLite database is file-based and mounted via Docker volume
* Votes remain intact after:

  * Container restart
  * OS reboot
* No in-memory-only vote storage is used

---

### US-S02 — Enforce API Access Control

**As the System**,
I must restrict API access to the local frontend,
to prevent unauthorized external manipulation.

**Acceptance Criteria**

* Backend only accepts requests from approved origin (localhost)
* Requests from external origins are rejected
* No internet dependency is required

---

### US-S03 — Validate Vote Input

**As the System**,
I must validate all vote submissions,
to prevent invalid or malicious data entry.

**Acceptance Criteria**

* `POST /api/vote` rejects:

  * Missing `candidateId`
  * Candidate IDs outside 1–4
* Invalid requests do not modify the database
* Appropriate error responses are returned

---

## 4. Integration-Focused Stories (Frontend ↔ Backend)

### US-I01 — Frontend State Sync With Backend

**As the System**,
frontend UI state must always reflect backend truth,
so that users never see stale or misleading information.

**Acceptance Criteria**

* All candidate data originates from backend APIs
* Vote counts are never hardcoded
* UI resets rely on `session/unlock` response, not local assumptions

---

### US-I02 — Atomic Vote Submission

**As the System**,
each vote must be recorded exactly once,
to avoid duplication or partial submissions.

**Acceptance Criteria**

* Vote API is idempotent per submission attempt
* UI disables submission while request is in-flight
* Vote is either fully recorded or fully rejected

---

## ✅ Summary

These user stories:

* Cover **all PRD functional requirements**
* Are **frontend-agnostic**, but integration-aware
* Map cleanly to:

  * API endpoints
  * Database schema
  * Session-based voting flow
* Can be directly used for:

  * Backend task breakdown
  * API contract testing
  * End-to-end QA scenarios

If you want, I can next:

* Convert these into **Jira tickets**
* Add **Gherkin / BDD scenarios**
* Or **split backend-only vs integration-only stories**
