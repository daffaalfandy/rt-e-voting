This is the comprehensive **Product Requirements Document (PRD)** and **Technical Specification** for the **RT Election E-Voting System**. This document serves as the single source of truth for the development and deployment of the application.

---

# 📜 Product Requirements & Technical Specifications: RT E-Voting

## I. Product Requirements Document (PRD)

### 1. Project Vision

To provide a modern, transparent, and foolproof offline voting system for local neighborhood (RT) elections. The system replaces paper ballots with a high-readability digital interface optimized for users of all ages.

### 2. User Roles

* **Voter:** Residents who cast a single vote by selecting a candidate's photo.
* **Admin (Committee):** Officials who manage the election, reset sessions for new voters, and view final results.

### 3. Functional Requirements

* **F01: Candidate Selection:** Display 4 candidates in a grid with large photos, names, and numbers.
* **F02: Double-Vote Prevention:** The UI must lock immediately after a vote is cast.
* **F03: Modal Confirmation:** A secondary check to ensure the user didn't misclick a photo.
* **F04: Session Control:** A mechanism for the Admin to "Unlock" the screen for the next voter.
* **F05: Real-time Dashboard:** A visual representation of vote counts and percentages.
* **F06: Persistence:** Data must survive system restarts or power outages.

### 4. User Flow

1. **Registration:** Panitia (Admin) verifies the resident's ID manually.
2. **Activation:** Admin clicks "Unlock" on their control panel.
3. **Selection:** Voter selects a candidate card -> clicks "Pilih".
4. **Confirmation:** Voter confirms the choice in the pop-up.
5. **Lockout:** System displays "Thank You" and locks the screen.
6. **Cycle:** Admin prepares the booth for the next voter.

---

## II. Technical Specifications

### 1. System Architecture

The application follows a standard Client-Server model, containerized for easy deployment on any laptop.

* **Frontend:** ReactJS (Single Page Application) + Tailwind CSS.
* **Backend:** Node.js (Express.js) REST API.
* **Database:** SQLite (File-based database).
* **Environment:** Docker (Containerized for offline portability).

### 2. Database Schema (SQLite)

A single file `election.db` will contain the following tables:

#### **Table: `candidates**`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | INTEGER | Primary Key |
| `name` | TEXT | Not Null |
| `photo_path` | TEXT | Not Null (Reference to local image) |

#### **Table: `votes**`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | INTEGER | Primary Key, Auto-increment |
| `candidate_id` | INTEGER | Foreign Key (references candidates.id) |
| `created_at` | DATETIME | Default CURRENT_TIMESTAMP |

### 3. API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/candidates` | Returns all 4 candidates and current vote tallies. |
| `POST` | `/api/vote` | Receives `candidateId` and records a vote. |
| `POST` | `/api/session/unlock` | Resets the frontend state for the next voter. |
| `POST` | `/api/admin/reset` | Clears the `votes` table for a new election. |

### 4. Dockerization Strategy

The project will use a `docker-compose.yml` to orchestrate two services:

1. **`web-client`**: React app served via Nginx (Port 3000).
2. **`api-server`**: Node.js app (Port 5000) with a mounted volume for the SQLite file.

**Volume Mounting:**

```yaml
volumes:
  - ./data/election.db:/usr/src/app/database/election.db

```

---

## III. UI/UX Design Specifications

### 1. Voting Screen (The Grid)

* **Layout:** 2x2 Grid (for 4 candidates) to maximize photo size on a tablet or laptop.
* **Visuals:** Each card has a subtle shadow. On hover/tap, the border turns blue.
* **Typography:** Names in `font-bold`, size `text-2xl`.

### 2. Admin Dashboard

* **Chart:** Horizontal bar chart using Tailwind `bg-blue-500` for the progress bars.
* **Winner Highlight:** The candidate with the highest count gets a "GOLD" border or a "Leading" badge.

---

## IV. Security & Reliability

1. **Strict Localhost:** The API will only accept requests from the frontend origin to prevent external tampering.
2. **Crash Recovery:** Since SQLite writes to the disk immediately, a power failure will only lose the "current" unconfirmed vote, not the entire history.
3. **Input Validation:** The backend will only accept `candidate_id` values 1 through 4.