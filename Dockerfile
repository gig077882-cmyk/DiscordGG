# Netrun deployment: full-stack DiscordGG (Vite frontend + Node/Express backend)
FROM node:20-slim AS frontend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV VITE_API_URL=
RUN npm run build

FROM node:20-slim AS backend-builder
WORKDIR /app/backend
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*
RUN npm config set python /usr/bin/python3
COPY backend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY backend/. .
RUN npm run build

FROM node:20-slim
WORKDIR /app
COPY --from=backend-builder /app/backend/dist ./backend/dist
COPY --from=backend-builder /app/backend/node_modules ./backend/node_modules
COPY --from=backend-builder /app/backend/package*.json ./backend/
COPY --from=frontend-builder /app/dist ./dist
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
CMD ["node", "backend/dist/index.js"]
