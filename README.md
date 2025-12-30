# RT E-Voting System

An **offline-first, single-device election system** for neighborhood (RT) leadership elections. Designed for non-technical users (elderly residents) with a tablet/laptop interface, prioritizing **election integrity over UX convenience**.

**Status:** ✅ Fully Functional (Sprints 0-4 Complete)  
**Version:** 0.1.0

---

## 🎯 Key Features

✅ **Offline-first architecture** — No internet dependency, runs locally  
✅ **Single-device operation** — One laptop/tablet per voting station  
✅ **SQLite persistence** — Votes stored durably with WAL mode  
✅ **Vote integrity** — Idempotency protection, no duplicate votes  
✅ **Session locking** — Prevents multiple votes from same device  
✅ **Real-time results** — Admin dashboard with live vote aggregation  
✅ **Election control** — Start/complete/reset elections safely  
✅ **No authentication** — Physical device control provides access  
✅ **Multi-device unlock** — Prevents admin from voting twice  
✅ **Reset safety** — Two-step confirmation with pre-reset snapshots  

---

## 📦 What's Included

```
rt-e-voting/
├── backend/              # Express.js API server
│   ├── src/
│   │   ├── server.ts     # REST endpoints (13 endpoints)
│   │   ├── types.ts      # Domain types
│   │   ├── constants.ts  # Candidates data
│   │   └── db/           # Database layer
│   └── package.json
├── frontend/             # React + Vite UI
│   ├── App.tsx           # Main voting interface
│   ├── components/       # UI components
│   ├── services/         # API client + election logic
│   └── package.json
├── docker-compose.yml    # Docker setup
└── docs/                 # Sprint documentation
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (or Docker)
- npm or yarn

### Option 1: Docker (Recommended)

```bash
# Start both API and frontend with one command
docker-compose up -d

# Frontend runs on: http://localhost:3030
# Backend API runs on: http://localhost:3001 (proxied from frontend)
# Nginx automatically routes /api/* to the backend
```

To view logs:
```bash
# View all services
docker-compose logs -f

# View specific service
docker-compose logs -f api
docker-compose logs -f web
```

To stop:
```bash
docker-compose down
```

### Option 2: Local Development

#### Terminal 1: Backend API

```bash
cd backend
npm install
npm run dev
# Server runs on http://localhost:3001
```

#### Terminal 2: Frontend

```bash
cd frontend
npm install
npm run dev
# Frontend runs on http://localhost:3030
```

Open browser to `http://localhost:3030`

---

## 💻 How to Use the Application

### **Voter Flow**

#### 1. **Initial Screen — Candidate Selection**
   - Four candidate cards displayed in 2×2 grid
   - Each card shows name and description
   - Click/tap any card to select

#### 2. **Confirmation Modal**
   - Selected candidate displayed prominently
   - **"Konfirmasi"** (Confirm) button to submit vote
   - **"Batal"** (Cancel) button to go back

#### 3. **Vote Submitted**
   - Screen locks with message: **"Terima Kasih, tunggu giliran berikutnya"** (Thank you, wait for your turn)
   - Next voter must unlock the device before voting
   - Vote recorded in database with timestamp

---

### **Admin Features**

#### **Access Admin Dashboard**
1. Click the **"Kelola"** (Manage) button on bottom-right
2. Enter password: `admin123`
3. Admin dashboard opens

#### **Dashboard Features**

**Status Badge:**
- **Pemilihan Sedang Berlangsung** (Voting In Progress) — Results hidden during voting
- **Pemilihan Selesai** (Election Complete) — Results fully visible

**Vote Results:**
- Real-time bar chart showing votes per candidate
- Vote counts and percentages
- Leading candidate highlighted
- Auto-updates every 2 seconds

**Admin Actions:**

##### A) **Unlock Session** (for next voter)
- Button: **"Buka Sesi Pemilih"**
- Requires password
- Allows next voter to vote
- Session auto-locks after vote

##### B) **Complete Election**
- Button: **"Selesaikan Pemilihan"**
- Marks election as COMPLETED
- Results become visible to public
- Session automatically unlocks

##### C) **Reset Election**
- Button: **"Reset Pemilihan"**
- **Two-step process for safety:**
  1. Click "Reset Pemilihan" → receive token (30-second validity)
  2. Click "Konfirmasi Reset" → election clears
- Creates pre-reset snapshot (backup)
- Returns system to fresh state
- Session unlocks

---

## 📡 API Endpoints

### Voting Endpoints

#### **GET /api/candidates**
Returns list of candidates with current vote counts.

```bash
curl http://localhost:3001/api/candidates
```

**Response:**
```json
{
  "success": true,
  "data": {
    "candidates": [
      {
        "candidateId": "cand_001",
        "candidateName": "Bapak Dedi",
        "voteCount": 5,
        "percentage": 50
      }
    ],
    "totalVotes": 10
  }
}
```

#### **POST /api/vote**
Cast a vote. Protected by idempotency key to prevent duplicates.

```bash
curl -X POST http://localhost:3001/api/vote \
  -H "Content-Type: application/json" \
  -d '{
    "candidateId": "cand_001",
    "clientId": "voter-123",
    "idempotencyKey": "vote-uuid-456"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "voteId": "vote-uuid",
    "timestamp": "2025-12-26T10:30:00Z",
    "isDuplicate": false,
    "isLocked": true
  }
}
```

### Session Endpoints

#### **GET /api/session/status**
Check if voting session is locked.

```bash
curl http://localhost:3001/api/session/status
```

**Response:**
```json
{
  "success": true,
  "data": {
    "isLocked": true,
    "lastUnlockTime": "2025-12-26T10:25:00Z"
  }
}
```

#### **POST /api/session/unlock**
Unlock session for next voter (admin only). Validates device_id to prevent same-device unlock.

```bash
curl -X POST http://localhost:3001/api/session/unlock \
  -H "Content-Type: application/json" \
  -d '{
    "password": "admin123",
    "deviceId": "device-uuid"
  }'
```

### Results Endpoints

#### **GET /api/results**
Get current vote aggregation with election status.

```bash
curl http://localhost:3001/api/results
```

**Response:**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "candidateId": "cand_001",
        "candidateName": "Bapak Dedi",
        "voteCount": 5,
        "percentage": 50
      }
    ],
    "totalVotes": 10,
    "electionStatus": "VOTING"
  }
}
```

#### **GET /api/election/status**
Get current election status (VOTING or COMPLETED).

```bash
curl http://localhost:3001/api/election/status
```

### Election Control Endpoints

#### **POST /api/election/complete**
Mark election as COMPLETED (admin only). Results become visible.

```bash
curl -X POST http://localhost:3001/api/election/complete \
  -H "Content-Type: application/json" \
  -d '{"password": "admin123"}'
```

#### **POST /api/election/reset/token**
Generate reset token (30-second validity, admin only).

```bash
curl -X POST http://localhost:3001/api/election/reset/token \
  -H "Content-Type: application/json" \
  -d '{"password": "admin123"}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "reset-token-uuid",
    "expiresAt": "2025-12-26T10:31:00Z"
  }
}
```

#### **POST /api/election/reset/confirm**
Confirm reset (clears all votes, creates snapshot, admin only).

```bash
curl -X POST http://localhost:3001/api/election/reset/confirm \
  -H "Content-Type: application/json" \
  -d '{"token": "reset-token-uuid"}'
```

#### **GET /api/election/snapshots**
List all pre-reset snapshots (for audit trail).

```bash
curl http://localhost:3001/api/election/snapshots
```

### Health & Status

#### **GET /api/health**
Health check endpoint.

```bash
curl http://localhost:3001/api/health
```

---

## 🏗️ Architecture Overview

### Frontend Stack
- **React 19** with hooks
- **Vite** build tool (instant dev server)
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **Recharts** for real-time bar charts

### Backend Stack
- **Express.js** REST API
- **SQLite** with WAL mode for durability
- **TypeScript** for type safety
- **UUID** for idempotency keys

### Data Flow

```
Voter Device
    ↓
[React UI] → CandidateCard → ConfirmationModal → API Call
    ↓
[Express API] → Vote Mutex Lock → Validate Candidate
    ↓
[SQLite DB] ← Insert Vote (Atomic Transaction)
    ↓
Session Auto-Lock → Return Response → UI Lock Message
    ↓
Next Voter → Admin Unlock → [Backend Check Multi-Device] → Vote
```

### Database Schema

**candidates** table (immutable)
```
id (PRIMARY KEY)
name
description
```

**votes** table (append-only)
```
id (UUID)
candidate_id (FK)
timestamp
client_id
device_id
created_at
```

**session_state** table
```
id (singleton)
is_locked (BOOLEAN)
updated_at
```

**election_status** table
```
id (singleton)
status (VOTING | COMPLETED)
updated_at
```

**reset_token** table (audit)
```
token (UUID, PRIMARY KEY)
password_hash
expires_at
created_at
```

---

## 🔒 Safety Guarantees

### Vote Integrity
- ✅ **Exactly one vote per submission** — Idempotency keys prevent duplicates
- ✅ **No race conditions** — Vote submission mutex serializes requests
- ✅ **No data loss** — SQLite WAL mode ensures durability
- ✅ **Append-only** — Votes never updated or deleted (reset creates snapshots)

### Session Control
- ✅ **Auto-lock after vote** — Prevents accidental double voting
- ✅ **Multi-device unlock** — Admin can't vote twice on same device
- ✅ **Candidate validation** — Only valid candidates accepted
- ✅ **Error recovery** — Proper error messages for debugging

### Election Integrity
- ✅ **Pre-reset snapshots** — All votes backed up before clearing
- ✅ **Reset tokens** — 30-second expiry prevents accidental resets
- ✅ **Audit trail** — Reset events logged with metadata
- ✅ **Results gating** — Results hidden during VOTING state

---

## 🧪 Testing

### Manual Testing Workflow

#### Test 1: Single Vote
```bash
1. Start app → Candidate grid visible
2. Click "Bapak Dedi"
3. Click "Konfirmasi"
4. Verify: "Terima Kasih..." message appears
5. Check admin dashboard → 1 vote for Bapak Dedi
```

#### Test 2: Double-Click Protection
```bash
1. Session locked
2. Attempt to vote twice with same vote (e.g., rapid clicks)
3. Verify: Second attempt fails with "Session is locked" message
4. Admin unlocks
5. Next voter can vote normally
```

#### Test 3: Multi-Device Unlock
```bash
Device A (Voting Device):
1. Vote submitted → Session locked

Device B (Admin Device):
1. Click "Kelola" → Enter password
2. Click "Buka Sesi Pemilih" → Success
3. Device A now unlocked for next voter

Device A (Same Device):
1. Attempt to unlock immediately
2. Verify: 409 Conflict error (can't unlock same device)
```

#### Test 4: Reset Workflow
```bash
1. Multiple votes cast
2. Admin clicks "Reset Pemilihan"
3. Token generated (30-second validity)
4. Admin clicks "Konfirmasi Reset"
5. Verify:
   - All votes cleared
   - Session unlocked
   - Snapshot created in data/snapshots/
   - Next voter can vote
```

#### Test 5: Offline Resilience
```bash
1. Kill backend API
2. Attempt to vote
3. Verify: Frontend shows error message
4. Votes cached in localStorage
5. Restart API
6. Cached votes still available
```

---

## 📊 Project Status

| Sprint | Title | Status | Completed |
|--------|-------|--------|-----------|
| 0 | Architecture & Integrity | ✅ | Dec 24 |
| 1 | Voting Core | ✅ | Dec 26 |
| 2 | Session Locking | ✅ | Dec 26 |
| 3 | Results & Transparency | ✅ | Dec 26 |
| 4 | Reset Safety | ✅ | Dec 26 |
| 5 | Operational Hardening | 🚧 | In Progress |

**All voting, session, and election control logic is production-ready.**

---

## 🔧 Development & Customization

### Change Candidate List

Edit [backend/src/constants.ts](backend/src/constants.ts):

```typescript
export const CANDIDATES = [
  {
    id: "cand_001",
    name: "Nama Kandidat 1",
    description: "Deskripsi singkat",
  },
  {
    id: "cand_002",
    name: "Nama Kandidat 2",
    description: "Deskripsi singkat",
  },
  // ... more candidates
];
```

Then rebuild and restart the backend.

### Change Admin Password

Edit [backend/src/server.ts](backend/src/server.ts) and replace `admin123` with your password in all endpoints:

```typescript
const ADMIN_PASSWORD = "your-secure-password";
```

Then rebuild and restart.

### Database Files

- **Development**: `./data/rt_election.db`
- **Docker**: `/data/rt_election.db` (mounted volume)

To reset database: `rm ./data/rt_election.db` (backend will recreate on next start)

---

## 📖 Documentation

Detailed sprint documentation available in [docs/tickets/](docs/tickets/):

- [MASTER_TICKET.md](docs/tickets/MASTER_TICKET.md) — Project overview
- [SPRINT_0-ARCHITECTURE.md](docs/tickets/SPRINT_0-ARCHITECTURE.md) — Database & API setup
- [SPRINT_1-VOTING_CORE.md](docs/tickets/SPRINT_1-VOTING_CORE.md) — Vote submission logic
- [SPRINT_2-SESSION_LOCKING.md](docs/tickets/SPRINT_2-SESSION_LOCKING.md) — Session control
- [SPRINT_3-RESULTS_TRANSPARENCY.md](docs/tickets/SPRINT_3-RESULTS_TRANSPARENCY.md) — Results & admin dashboard
- [SPRINT_4-RESET_SAFETY.md](docs/tickets/SPRINT_4-RESET_SAFETY.md) — Reset two-step flow

---

## ⚠️ Important Notes

### Password Management
- Default admin password: `admin123`
- **Change this before election day**
- No authentication system (physical device control provides access)

### Offline Operation
- ✅ Works without internet
- ✅ Votes persisted locally in SQLite
- ✅ Frontend caches results for offline fallback
- ❌ Cannot sync across multiple devices

### Single Device
- System designed for **one voting station**
- All votes stored on one device
- Admin unlock requires separate admin device (multi-device validation)

### Browser Compatibility
- Modern browsers (Chrome, Firefox, Safari, Edge)
- Requires JavaScript enabled
- LocalStorage required for client ID persistence

---

## 🐛 Troubleshooting

### API Returns 500 Error

**Symptom:** `Internal Server Error` when casting vote

**Solution:**
```bash
# Check database file exists
ls -la data/

# Restart API
npm run dev

# Check logs for detailed error
```

### Session Stays Locked

**Symptom:** "Session is locked" even after admin unlock

**Solution:**
1. Check admin password is correct (`admin123`)
2. Verify unlock request from different device
3. Restart backend API

### Frontend Stuck on Confirmation

**Symptom:** "Konfirmasi" button doesn't respond

**Solution:**
1. Open DevTools → Console
2. Check for network errors
3. Verify backend API is running
4. Try hard refresh (Cmd+Shift+R on Mac)

### Database Corruption

**Symptom:** "Database is locked" or inconsistent vote counts

**Solution:**
```bash
# Backup current database
cp data/rt_election.db data/rt_election.db.backup

# Reset database (⚠️ DELETES ALL VOTES)
rm data/rt_election.db

# Restart backend (will recreate schema)
npm run dev
```

---

## 📝 License

MIT License — See project for details

---

## 👥 Contributors

RT E-Voting System Team

---

## 🚀 Production Deployment

### Pre-Election Checklist

- [ ] Change admin password from `admin123`
- [ ] Test voting workflow on target device
- [ ] Test admin unlock from separate device
- [ ] Test reset workflow with snapshots
- [ ] Backup database before election day
- [ ] Test offline mode (simulate network down)
- [ ] Clear browser cache and local storage
- [ ] Verify all 4 candidates display correctly

### Docker Deployment

```bash
# Build image
docker build -t rt-e-voting:latest .

# Run container
docker run -d \
  --name rt-e-voting-prod \
  -p 3001:3001 \
  -v election_data:/data \
  rt-e-voting:latest

# View logs
docker logs -f rt-e-voting-prod
```

---

## 📞 Support

For questions or issues, refer to the sprint documentation in [docs/tickets/](docs/tickets/).

---

**Built with ❤️ for transparent, accessible neighborhood elections**
