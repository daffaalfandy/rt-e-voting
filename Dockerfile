FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY backend/package.json backend/package-lock.json ./

# Install all dependencies (including devDependencies for tsx)
RUN npm ci

# Copy source code
COPY backend/src ./src
COPY backend/tsconfig.json ./

# Create data directory
RUN mkdir -p /data

# Initialize database on startup
RUN npm run db:init || true

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=10s --timeout=5s --retries=3 --start-period=10s \
  CMD node -e "require('http').get('http://localhost:3001/api/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start application with tsx to resolve TypeScript path aliases
CMD ["sh", "-c", "npm run db:init && npx tsx src/index.ts"]
