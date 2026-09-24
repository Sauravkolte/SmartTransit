# ==============================================================================
# SmartTransit Frontend - Production Multi-Stage Dockerfile
# ==============================================================================
# Stage 1: Build React Vite SPA
# ==============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Cache NPM dependencies
COPY package*.json ./
RUN npm ci

# Copy application source code and compile production distribution
COPY . .
RUN npm run build

# ==============================================================================
# Stage 2: Lightweight Nginx Alpine Runtime
# ==============================================================================
FROM nginx:1.27-alpine AS runtime

# Remove default nginx welcome page
RUN rm -rf /usr/share/nginx/html/*

# Copy production distribution from build stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom production SPA Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose standard HTTP port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost/health || exit 1

# Start Nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
