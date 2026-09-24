# SmartTransit — Production Deployment Guide

This guide provides end-to-end instructions for deploying the **SmartTransit** real-time smart bus tracking and fleet management platform to production environments using Docker Compose, reverse proxy routing, and SSL termination.

---

## 1. System Requirements

| Component | Minimum Specification | Recommended Specification |
| :--- | :--- | :--- |
| **Operating System** | Ubuntu 22.04 LTS / Debian 12 / RHEL 9 | Ubuntu 24.04 LTS |
| **CPU** | 2 vCPU | 4+ vCPU |
| **RAM** | 4 GB | 8 GB+ |
| **Disk Storage** | 30 GB SSD | 80 GB NVMe SSD |
| **Container Engine**| Docker Engine 24+ & Docker Compose v2 | Docker Engine 26+ |

---

## 2. Infrastructure Architecture

In production, all services run inside isolated Docker containers on a dedicated bridge network (`smarttransit-network`):

```
                        [ Internet / Mobile Clients ]
                                     │
                                     ▼ (Ports 80 & 443)
                        ┌────────────────────────┐
                        │     Nginx Gateway      │
                        │    (SSL Termination)   │
                        └──────────┬─────────────┘
                                   │
                ┌──────────────────┴──────────────────┐
                │                                     │
                ▼                                     ▼
     ┌─────────────────────┐               ┌─────────────────────┐
     │  Frontend Container │               │   Backend Container │
     │  (React 18 + Vite)  │               │ (Spring Boot / JRE) │
     │       Port 80       │               │      Port 8080      │
     └─────────────────────┘               └──────────┬──────────┘
                                                      │
                                      ┌───────────────┴───────────────┐
                                      │                               │
                                      ▼                               ▼
                           ┌─────────────────────┐         ┌─────────────────────┐
                           │  PostgreSQL 16 DB   │         │    Redis 7 Cache    │
                           │   (Port 5432 / DB)  │         │ (Live GPS & PubSub) │
                           └─────────────────────┘         └─────────────────────┘
```

---

## 3. Step-by-Step Deployment

### Step 3.1: Server Initialization & Docker Setup

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Docker & Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Verify Docker installation
docker --version
docker compose version
```

### Step 3.2: Clone Repository & Configure Environment

```bash
# Clone the repository
git clone https://github.com/Sauravkolte/SmartTransit.git /opt/smarttransit
cd /opt/smarttransit

# Create production environment variables
cp docker/.env.example .env
```

Edit `.env` with strong production secrets:

```env
# Database Settings
DB_NAME=smarttransit
DB_USERNAME=smarttransit_app
DB_PASSWORD=YOUR_STRONG_POSTGRES_PASSWORD_HERE
DB_PORT=5432

# Redis Cache Settings
REDIS_PORT=6379
REDIS_PASSWORD=YOUR_STRONG_REDIS_PASSWORD_HERE

# JWT Authentication Secrets (Must be at least 64 characters for HMAC-SHA256)
JWT_SECRET=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970_STRONG_PRODUCTION_SECRET
JWT_ACCESS_EXPIRATION_MS=900000        # 15 minutes
JWT_REFRESH_EXPIRATION_MS=604800000    # 7 days

# CORS Allowed Domains
CORS_ALLOWED_ORIGINS=https://smarttransit.yourdomain.com,https://api.smarttransit.yourdomain.com

# Server & Gateway
SERVER_PORT=8080
GATEWAY_PORT=80
```

### Step 3.3: Build & Launch Container Stack

Run the unified Docker Compose build:

```bash
docker compose up -d --build
```

Check the health status of all running containers:

```bash
docker compose ps
```

Expected output:
```text
NAME                   IMAGE                       STATUS                    PORTS
smarttransit-postgres  postgres:16-alpine          Up (healthy)              0.0.0.0:5432->5432/tcp
smarttransit-redis     redis:7-alpine              Up (healthy)              0.0.0.0:6379->6379/tcp
smarttransit-backend   smarttransit/backend:1.0.0  Up (healthy)              0.0.0.0:8080->8080/tcp
smarttransit-frontend  smarttransit/frontend:1.0.0 Up (healthy)              80/tcp
smarttransit-gateway   nginx:1.27-alpine           Up                        0.0.0.0:80->80/tcp, 0.0.0.0:443->443/tcp
smarttransit-pgadmin   dpage/pgadmin4:latest       Up (healthy)              0.0.0.0:5050->80/tcp
```

---

## 4. Domain & SSL Configuration (Let's Encrypt / Certbot)

For live production domains (e.g. `smarttransit.example.com`), configure free automated SSL certificates using Let's Encrypt Certbot:

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain SSL Certificate
sudo certbot certonly --webroot -w /var/www/certbot -d smarttransit.example.com
```

Mount certificates into `docker/nginx/nginx.conf`:

```nginx
server {
    listen 443 ssl http2;
    server_name smarttransit.example.com;

    ssl_certificate /etc/letsencrypt/live/smarttransit.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/smarttransit.example.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # ... remaining proxy locations ...
}
```

---

## 5. Maintenance, Backup & Disaster Recovery

### Database Backup Runbook

To take a zero-downtime compressed PostgreSQL backup:

```bash
# Backup database to timestamped file
docker exec -t smarttransit-postgres pg_dump -U smarttransit -d smarttransit -Fc > /opt/backups/smarttransit_$(date +%Y%m%d_%H%M%S).dump
```

### Database Restore Runbook

To restore from a backup file:

```bash
# Copy dump into container
cat /opt/backups/smarttransit_backup.dump | docker exec -i smarttransit-postgres pg_restore -U smarttransit -d smarttransit --clean --if-exists
```

### Log Inspection

```bash
# Follow backend logs
docker compose logs -f backend

# Follow telemetry cache logs
docker compose logs -f redis

# Follow gateway access logs
docker compose logs -f gateway
```

---

## 6. Default Administrator Credentials

Upon initial deployment, default accounts are seeded:

| Role | Username / Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin@smarttransit.com` | `Admin@123` | Full Fleet, Routes, Drivers & Settings Control |
| **Fleet Dispatcher** | `dispatcher@smarttransit.com` | `Dispatcher@123` | Active Monitoring, Emergency SOS, Trip Controls |
| **Demo Driver** | `driver@smarttransit.com` | `Driver@123` | Mobile GPS Streaming, Trip Schedules |
| **Demo Passenger** | `passenger@smarttransit.com` | `Passenger@123` | Live Bus Tracking, Stop ETAs, Favorites |
