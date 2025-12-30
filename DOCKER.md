# Docker Setup Guide

RT E-Voting system is fully containerized for easy deployment across different environments.

## Quick Start

### Start All Services

```bash
docker-compose up -d
```

This will start:
- **Frontend**: http://localhost:3030 (Nginx + React)
- **Backend API**: http://localhost:3001 (Express.js)

### Stop All Services

```bash
docker-compose down
```

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f web
```

---

## Architecture

### Frontend Container (`rt-e-voting-web`)

- **Base Image**: `nginx:alpine`
- **Port**: 3030
- **Build Stage**: Multi-stage build
  1. Build stage: Node 20 Alpine → compile React with Vite
  2. Runtime stage: Nginx Alpine → serve static files

**Responsibilities**:
- Serves React SPA (Single Page Application)
- Proxies `/api/*` requests to backend
- Caches static assets (js, css, images)
- Handles React Router fallback to `index.html`

### Backend Container (`rt-e-voting-api`)

- **Base Image**: `node:20-alpine`
- **Port**: 3001
- **Runtime**: `tsx` (TypeScript executor for ES modules)

**Responsibilities**:
- REST API endpoints (vote submission, results, admin operations)
- SQLite database management
- Vote ledger and session state
- Real-time tally calculations

---

## File Structure

```
.
├── Dockerfile                # Backend Dockerfile
├── docker-compose.yml        # Docker Compose orchestration
├── .dockerignore             # Files to exclude from Docker build
├── frontend/
│   ├── Dockerfile           # Frontend Dockerfile
│   ├── nginx.conf          # Nginx configuration
│   ├── src/                # React source
│   ├── package.json        # Dependencies
│   └── vite.config.ts      # Build config
└── backend/
    ├── src/                # TypeScript source
    ├── package.json        # Dependencies
    └── tsconfig.json       # TypeScript config
```

---

## Configuration

### Environment Variables

**Backend** (`Dockerfile`):
- `NODE_ENV`: `production`
- `PORT`: `3001`

**Frontend** (`Dockerfile`):
- Automatic API detection:
  - Dev: `http://localhost:3001`
  - Prod: `/api` (proxied via Nginx)

To override frontend API URL:
```bash
docker-compose up -e VITE_API_URL=http://api-server:3001
```

### Data Persistence

Election data is stored in a Docker volume:

```yaml
volumes:
  election_data:
    driver: local
```

Located at: `/data` inside the API container

To access data from host:
```bash
docker exec rt-e-voting-api sqlite3 /data/election.db "SELECT * FROM votes;"
```

---

## Development vs Production

### Development (Local)

```bash
cd frontend && npm run dev
cd backend && npm run dev
```

- Hot reload enabled
- Full source maps
- No optimizations

### Production (Docker)

```bash
docker-compose up -d
```

- Vite optimized build
- Nginx caching
- Minified assets
- Production health checks

---

## Troubleshooting

### Frontend Can't Connect to API

**Issue**: CORS errors in browser console

**Solution**: Nginx proxy is already configured. If you modified `frontend/nginx.conf`, ensure the `location /api/` block points to the backend:

```nginx
location /api/ {
    proxy_pass http://api:3001/api/;
}
```

### Database Locked

**Issue**: SQLite database locked errors

**Solution**: Ensure only one API instance is running. Check:
```bash
docker-compose ps
docker-compose down
```

### Health Check Failing

**Issue**: Containers marked as "unhealthy"

**Solution**: Health checks have 10-30 second startup grace periods. Give containers time to initialize:

```bash
docker-compose logs api  # Check startup logs
sleep 30 && docker-compose ps
```

---

## Advanced Usage

### Rebuild Images

```bash
docker-compose build --no-cache
```

### Push to Registry

```bash
docker tag rt-e-voting-api myregistry/rt-e-voting-api:latest
docker tag rt-e-voting-web myregistry/rt-e-voting-web:latest
docker push myregistry/rt-e-voting-api:latest
docker push myregistry/rt-e-voting-web:latest
```

### Run Single Service for Testing

```bash
# Start only API
docker-compose up -d api

# Start only frontend
docker-compose up -d web
```

### Shell Access

```bash
# API container
docker exec -it rt-e-voting-api sh

# Frontend container
docker exec -it rt-e-voting-web sh
```

### Clean Up Everything

```bash
docker-compose down -v  # Remove volumes too
docker system prune     # Clean unused images/containers
```

---

## Performance Notes

- Frontend build: ~6-8 seconds (cached)
- Backend startup: ~2-3 seconds
- Total startup time: ~10-15 seconds
- Multi-stage build reduces final image size
- Nginx efficiently serves static assets

---

## Security Notes

⚠️ **For Production**:
- Change hardcoded admin password (`admin123`)
- Enable HTTPS/TLS
- Add authentication layer
- Restrict CORS origins
- Use secrets management for sensitive data
- Run with read-only filesystem where possible

