# ==============================================================================
# SmartTransit Backend - Production Multi-Stage Dockerfile
# ==============================================================================
# Stage 1: Build & Package
# ==============================================================================
FROM maven:3.9.8-eclipse-temurin-21-alpine AS builder

WORKDIR /app

# Cache Maven dependencies layer
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source code and build executable Spring Boot JAR
COPY src ./src
RUN mvn clean package -DskipTests -B

# ==============================================================================
# Stage 2: Minimal Production JRE Runtime
# ==============================================================================
FROM eclipse-temurin:21-jre-alpine AS runtime

# Install curl, wget, and timezone data for health checking and container observability
RUN apk --no-cache add curl wget tzdata \
    && cp /usr/share/zoneinfo/Asia/Kolkata /etc/localtime \
    && echo "Asia/Kolkata" > /etc/timezone

# Create dedicated non-root application user and group for container security
RUN addgroup -S smarttransit && adduser -S smarttransit -G smarttransit

WORKDIR /app

# Copy packaged JAR from builder stage
COPY --from=builder /app/target/*.jar /app/smarttransit-backend.jar

# Enforce secure ownership
RUN chown -R smarttransit:smarttransit /app

# Switch to non-root user
USER smarttransit

# Expose Spring Boot default port
EXPOSE 8080

# Production JVM tuning: G1GC, container-aware RAM sizing, fast entropy
ENV JAVA_OPTS="-XX:+UseG1GC -XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"

# Actuator health check probe
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:8080/actuator/health || exit 1

# Launch application
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/smarttransit-backend.jar"]
