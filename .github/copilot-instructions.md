# Copilot Instructions for RT E-Voting System

## 🎯 Project Overview

**RT E-Voting** is an offline-first, single-device election system for neighborhood (RT) leadership elections. It's designed for non-technical users (elderly residents) with a tablet/laptop interface. The project prioritizes **election integrity over UX convenience** and follows a risk-driven sprint structure.

### Key Constraints
- **Offline-first**: No internet dependency
- **Single device**: Runs on one laptop/tablet  
- **Single-writer SQLite**: Local database for vote persistence
- **No authentication**: Physical device control provides access
- **Integrity > UX**: Data safety takes priority over convenience

---

## 📁 Architecture

### Frontend (React + Vite + TypeScript)
```
frontend/
├── App.tsx          # Main routing & state management (3 modes: VOTING/LOCKED/ADMIN)
├── types.ts         # Core interfaces: Candidate, Vote, ElectionResult, AppMode
├── constants.tsx    # CANDIDATES array + STORAGE_KEYS
├── services/
│   └── electionService.ts  # localStorage wrapper for vote operations
└── components/
    ├── CandidateCard.tsx        # 2x2 grid card for candidate selection
    ├── AdminDashboard.tsx       # Real-time vote tally (Recharts)
    ├── ConfirmationModal.tsx    # Vote confirmation before submission
    └── ui/Button.tsx            # Reusable button component
```

### Data Flow
1. **Voting Flow**: User selects candidate → ConfirmationModal → ElectionService.castVote() → localStorage persists
2. **Admin Flow**: Password prompt → AdminDashboard overlay → unlock/reset via ElectionService
3. **State Sync**: App watches localStorage via ElectionService methods; no backend yet (Sprint 0 focus)

### AppMode States
- `VOTING`: Normal voting screen (candidate grid + header)
- `LOCKED`: Post-vote screen ("Terima Kasih, tunggu giliran berikutnya")
- `ADMIN`: Admin dashboard overlay with results & controls

---

## 🏗️ Key Patterns & Conventions

### localStorage as Single Source of Truth
- **Storage keys** live in `constants.tsx` (`STORAGE_KEYS.VOTES`, `STORAGE_KEYS.IS_LOCKED`)
- `ElectionService` is the **only** class that reads/writes localStorage
- All components call ElectionService methods; never direct `localStorage` access
- Example: `ElectionService.castVote(candidateId)` → generates UUID, timestamp, pushes to votes array

### Type Safety (TypeScript)
- All component props use interfaces: `CandidateCardProps`, `ConfirmationModalProps`
- Candidate data immutable in `constants.tsx` (seeded, not user-modifiable)
- Enum `AppMode` defines all valid UI states
- Vote objects always include: `id` (UUID), `candidateId`, `timestamp` (ISO string)

### UI Components
- **Tailwind CSS** for all styling (no CSS modules)
- **Recharts** for admin dashboard bar charts (vote tally)
- **React 19** with hooks: `useState`, `useEffect`, `useCallback`, `useMemo`
- Button component in `ui/Button.tsx` accepts `variant` prop: `"default"`, `"secondary"`, `"ghost"`, `"danger"`
- Admin access protected by hardcoded password (`'admin123'`) via `prompt()` — **THIS MUST CHANGE** in Sprint 2

### Build & Dev
- **Vite** dev server on port 3000 (config: `vite.config.ts`)
- `npm run dev` to start
- `npm run build` produces `/dist` bundle
- Alias `@/*` resolves to root (e.g., `@/types` → `./types.ts`)

---

## 🚀 Sprint Context & Architecture Decisions

### Why localStorage (Not Backend Yet)?
Sprint 0 focus is **data persistence + integrity**, not API design. Frontend uses localStorage as a local database to prove vote reliability. Backend API will be introduced in Sprint 1 (`GET /api/candidates`, `POST /api/vote`).

### Why Manual Admin Password?
Sprint 0 has zero backend infrastructure. Admin unlock will shift to a proper session lock (`POST /api/session/unlock`) in Sprint 2.

### Vote Mutation Pattern
Votes are immutable once recorded. The system **never updates** a vote; only adds new votes or clears all (reset).

---

## 🔧 Development Workflows

### Adding a Feature
1. **Define types first** in `types.ts`
2. **Update constants** if needed (`candidates`, storage keys)
3. **Implement logic** in `ElectionService`
4. **Build UI component** consuming service methods
5. **Update App.tsx state** if new `AppMode` needed
6. **Test localStorage persistence** across browser restart

### Testing Vote Integrity
```bash
# Simulate vote persistence
npm run dev
# Cast vote → Open DevTools → Application tab → localStorage → rt_election_votes
# Hard refresh (Cmd+Shift+R) → Verify vote still present
```

### Admin Testing
- Enter password `admin123` in prompt to access AdminDashboard
- Unlock session = resets IS_LOCKED to false
- Reset election = clears all votes + unlocks
- Never test reset during active voting flow

---

## ⚠️ Critical Constraints & Anti-Patterns

### DO
- Always validate `candidateId` exists in CANDIDATES array before casting vote
- Use ElectionService for ALL vote/session operations
- Ensure AppMode state reflects backend truth (when backend exists)
- Keep UI responsive during vote submission (loading state in ConfirmationModal)

### DON'T
- Direct localStorage access outside ElectionService
- Modify CANDIDATES array at runtime
- Allow multiple votes without explicit unlock
- Assume frontend state == backend state (will diverge in Sprint 1+)
- Hardcode API endpoints (use environment config in `vite.config.ts` once backend exists)
- Summerize what's done in each sprint on separate files

---

## 📊 File Reference Guide

| File | Purpose | Key Info |
|------|---------|----------|
| `types.ts` | Canonical type definitions | Candidate, Vote, ElectionResult, AppMode |
| `constants.tsx` | Immutable data + storage keys | CANDIDATES array, STORAGE_KEYS object |
| `App.tsx` | State machine | 3 AppMode states, main entry point |
| `electionService.ts` | localStorage interface | Only place for vote read/write |
| `CandidateCard.tsx` | Voter selection UI | 2x2 grid, hover effects |
| `AdminDashboard.tsx` | Results + controls | Recharts bar chart, unlock/reset buttons |
| `ConfirmationModal.tsx` | Safety check | Confirms vote before submission |
| `vite.config.ts` | Build config | Server port 3000, @ alias |

---

## 🔮 Next Steps (Sprint 1 Preview)

When backend API is ready:
- Replace `ElectionService` localStorage calls with fetch requests to `GET /api/candidates`, `POST /api/vote`
- Add request retry logic (idempotency guards)
- Shift session lock to `POST /api/session/unlock`
- Introduce loading/error states in components
- Add request timeout handling in ConfirmationModal
