# Stage 1: build and generate Prisma client
FROM node:18 AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate

# Stage 2: production image (Debian base for Prisma; Alpine can cause schema engine issues)
FROM node:18-slim
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 app
WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY package*.json ./
COPY . .

USER app
EXPOSE 3001
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
