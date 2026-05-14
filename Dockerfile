# ============================================================
# Stage 1: Build the Spring Boot JAR using Maven
# ============================================================
FROM eclipse-temurin:21-jdk-alpine AS builder

WORKDIR /app

# Copy Maven wrapper and POM first (layer caching —
# dependencies are only re-downloaded when pom.xml changes)
COPY mvnw .
COPY .mvn .mvn
COPY pom.xml .

# Make mvnw executable and download dependencies
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

# Copy source code and build the JAR (skip tests for faster build)
COPY src ./src
RUN ./mvnw clean package -DskipTests -B

# ============================================================
# Stage 2: Run the JAR using a minimal JRE image
# ============================================================
FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

# Create a non-root user for security
RUN addgroup -S bmsgroup && adduser -S bmsuser -G bmsgroup

# Copy the compiled JAR from the builder stage
COPY --from=builder /app/target/BarberManagementSystem-0.0.1-SNAPSHOT.jar app.jar

# Set ownership
RUN chown bmsuser:bmsgroup app.jar

USER bmsuser

# Expose Spring Boot port
EXPOSE 8080

# Health check — waits for the API to respond
HEALTHCHECK --interval=30s --timeout=10s --start-period=90s --retries=5 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/api/services || exit 1

# Start the application
ENTRYPOINT ["java", "-jar", "app.jar"]
