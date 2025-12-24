# RT E-Voting Backend

Election voting system backend - offline-first, single-device architecture.

## Features

- SQLite database with WAL mode for durability
- Express.js REST API
- Graceful shutdown handling
- Schema validation with foreign key constraints
- Immutable candidates data
- Vote integrity safeguards

## Development

```bash
# Install dependencies
npm install

# Development server
npm run dev

# Build
npm run build

# Database initialization
npm run db:init

# Run migrations
npm run db:migrate
```

## Docker

```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f api

# Stop
docker-compose down
```

## Database

- **Path**: `/data/rt_election.db`
- **Mode**: WAL (Write-Ahead Logging)
- **Constraints**: Foreign keys enabled, NOT NULL enforced
- **Tables**:
  - `candidates`: Immutable election candidates
  - `votes`: Append-only vote records
  - `session_state`: Single-record lock state

## API Endpoints (Sprint 0)

- `GET /` - API info
- `GET /api/health` - Health check

More endpoints added in subsequent sprints.
