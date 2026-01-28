# Dockerfile
FROM node:18-alpine AS base

WORKDIR /app

# --- Contracts Stage ---
FROM base AS contracts
COPY package*.json ./
RUN npm install
COPY . .
# Expose Hardhat node port
EXPOSE 8545
CMD ["npx", "hardhat", "node"]

# --- Frontend Stage ---
FROM base AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ .
EXPOSE 3000
CMD ["npm", "run", "dev"]
