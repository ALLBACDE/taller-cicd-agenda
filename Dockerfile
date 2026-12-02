# ---------- Etapa 1: compilar el frontend (React + Vite) ----------
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- Etapa 2: dependencias de producción del backend ----------
FROM node:22-alpine AS backend-deps
# better-sqlite3 es un módulo nativo: se necesitan herramientas de compilación
RUN apk add --no-cache python3 make g++
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev

# ---------- Etapa 3: imagen final, pequeña y sin herramientas de build ----------
FROM node:22-alpine
ENV NODE_ENV=production PORT=3000
ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION}
WORKDIR /app
COPY --from=backend-deps /app/backend/node_modules ./node_modules
COPY backend/src ./src
COPY --from=frontend /app/frontend/dist ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "src/server.js"]
