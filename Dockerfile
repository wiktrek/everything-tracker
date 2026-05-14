# syntax=docker/dockerfile:1

FROM oven/bun:1.3.11 AS frontend-builder
WORKDIR /app
RUN mkdir -p /app/backend/web
WORKDIR /app/frontend
COPY frontend/package.json frontend/bun.lock ./
RUN bun install --frozen-lockfile
COPY frontend/ ./
RUN bun run build

FROM golang:1.26.2-alpine AS backend-builder
WORKDIR /app
COPY backend/go.mod backend/go.sum ./backend/
WORKDIR /app/backend
RUN go mod download
COPY backend/ ./
COPY --from=frontend-builder /app/backend/web/dist ./web/dist
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/tracker .

FROM alpine:3.22
RUN adduser -D -u 10001 appuser
WORKDIR /app
ENV PRODUCTION=true
COPY --from=backend-builder /bin/tracker /app/tracker
COPY --from=backend-builder /app/backend/web/dist /app/web/dist
EXPOSE 8080
USER appuser
CMD ["/app/tracker"]
