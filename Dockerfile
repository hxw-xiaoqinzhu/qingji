# Stage 1: Build Mobile Vue 3 Frontend (Direct Express API Mode — Zero External/Google Dependencies)
FROM node:20-slim AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN VITE_BACKEND_MODE=express VITE_API_BASE_URL=/api/v1 VITE_HASH_ROUTER=false npx vite build

# Stage 1.5: Build Standalone Super Admin Console (shadcn/ui Desktop App)
FROM node:20-slim AS admin-builder
WORKDIR /app/admin-frontend
COPY admin-frontend/package*.json ./
RUN npm ci
COPY admin-frontend/ ./
RUN VITE_API_BASE_URL=/api/v1 npx vite build

# Stage 2: Build Express + Prisma Backend
FROM node:20-slim AS backend-builder
WORKDIR /app/backend
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY backend/package*.json ./
COPY backend/prisma ./prisma
RUN npm ci
COPY backend/ ./
RUN npx prisma generate && npm run build

# Stage 3: Lean Production Single-Container Runtime (Frontend + Backend + Shared PostgreSQL)
FROM node:20-slim AS runner
WORKDIR /app
RUN apt-get update -y && apt-get install -y openssl ca-certificates tzdata && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV TZ=Asia/Shanghai
ENV PORT=3001
ENV UPLOADS_DIR="/app/data/uploads"
ENV STATIC_DIR="/app/public"
ENV ADMIN_STATIC_DIR="/app/admin-public"

COPY --from=backend-builder /app/backend/node_modules ./backend/node_modules
COPY --from=backend-builder /app/backend/dist ./backend/dist
COPY --from=backend-builder /app/backend/prisma ./backend/prisma
COPY --from=backend-builder /app/backend/package.json ./backend/package.json
COPY --from=frontend-builder /app/frontend/dist ./public
COPY --from=admin-builder /app/admin-frontend/dist ./admin-public
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh && mkdir -p /app/data/uploads && chmod -R 777 /app/data

VOLUME ["/app/data"]
EXPOSE 3001

ENTRYPOINT ["./docker-entrypoint.sh"]
