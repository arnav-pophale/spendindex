FROM node:24-bookworm-slim AS frontend-build
WORKDIR /ui
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS backend-build
WORKDIR /app
COPY backend/pom.xml ./
COPY backend/src/main/ ./src/main/
COPY --from=frontend-build /ui/dist/ ./src/main/resources/static/
RUN mvn -B -Dmaven.test.skip=true package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN groupadd --system spendindex && useradd --system --gid spendindex --no-create-home spendindex
COPY --from=backend-build /app/target/spendindex-backend-0.0.1-SNAPSHOT.jar /app/app.jar
USER spendindex
ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]
