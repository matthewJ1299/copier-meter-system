# Changelog

## [Unreleased]

### Added

- Root-level `docker-compose.yml` for full-stack deployment (PostgreSQL, backend, frontend).
- Frontend `Dockerfile` (multi-stage: Node build, nginx serve) and `nginx.conf` for SPA routing.
- Frontend `.dockerignore` for smaller build context.
- Root `env.example` for Docker Compose and Coolify deployment variables.
- Documentation for deploying to Coolify and running with Docker Compose (see README).
