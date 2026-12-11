# backend/Dockerfile
# Packages the API into a container image for Google Cloud Run. Built in three stages so the final image
# holds only what runs in production: compiled JavaScript and production packages, no TypeScript or tests.
# Build locally with:  docker build -t portfolio-api .   (from the backend folder)

# ---- Stage 1: install every package (including dev tools needed to compile) ----
FROM node:24-alpine AS deps
WORKDIR /app
# Copy only the package files first: Docker caches this step, so code changes don't re-download packages.
COPY package.json package-lock.json ./
RUN npm ci

# ---- Stage 2: compile TypeScript into dist/ ----
FROM deps AS build
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# ---- Stage 3: the small image that actually runs ----
FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
# Production packages only, and no leftover download cache, to keep the image small.
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
# Run as the unprivileged "node" user that the base image provides, not as root.
USER node
# Cloud Run sends traffic to the port in $PORT (8080 by default); the app reads PORT from the environment.
EXPOSE 8080
CMD ["node", "dist/server.js"]
