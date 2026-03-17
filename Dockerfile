# ── Stage 1: Build frontend ──────────────────────────────────────────────────
FROM node:20-alpine AS frontend-build
WORKDIR /app
COPY frontend/package.json frontend/
RUN cd frontend && npm install
COPY frontend/ frontend/
RUN cd frontend && npm run build

# ── Stage 2: Install backend deps ────────────────────────────────────────────
FROM node:20-alpine AS backend-deps
WORKDIR /app
COPY backend/package.json backend/
RUN cd backend && npm install --omit=dev

# ── Stage 3: Production image ────────────────────────────────────────────────
FROM node:20-alpine
WORKDIR /app

# Install tsx for running TypeScript directly
RUN npm install -g tsx

COPY backend/ backend/
COPY --from=backend-deps /app/backend/node_modules backend/node_modules
COPY --from=frontend-build /app/frontend/dist frontend/dist
COPY questions.csv .

ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

CMD ["tsx", "backend/src/index.ts"]
