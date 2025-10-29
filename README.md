# HR Management System — Initial Setup & Bootstrap

This guide explains how to set up a brand-new environment, configure environment variables, export a database schema, initialize a fresh database, and run the client and server.

## 1) Prerequisites

- Node.js 18+ and npm 8+
- PostgreSQL 13+ with psql and pg_dump on PATH
- Git

## 2) Repository Layout

```
application/
├── client/
└── server/
    ├── database/
    │   ├── schema/          # main-db.sql
    │   └── seeds/
    ├── scripts/             # export-main-db.sh, db-initialize.sh
    ├── src/
    └── package.json
```

## 3) Environment Configuration

Copy and edit the server environment file:

```bash
cp server/.env.example server/.env
```

Example database section in server/.env:

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=main-db
DB_USER=postgres
DB_PASSWORD=change_me
```

The scripts also honor PGHOST, PGPORT, PGUSER, PGPASSWORD.

## 4) Install Dependencies

```bash
# Server
cd server && npm ci && cd ..

# Client
cd client && npm ci && cd ..
```

## 5) Export Database Schema (Non-destructive)

Export full schema (tables, columns, indexes, functions, triggers, metadata) from the configured DB:

```bash
bash server/scripts/export-main-db.sh
```

- Output: server/database/schema/main-db.sql
- Defaults DB_NAME to main-db unless overridden
- Schema-only (no data)

## 6) Initialize a Fresh Database From Schema

Create the database and import main-db.sql:

```bash
cd server
npm run db:initialize
```

- Creates DB if missing and imports server/database/schema/main-db.sql
- If DB exists, it aborts. To drop & recreate:

```bash
FORCE_RECREATE=true npm run db:initialize
```

Optional advanced initializer:

```bash
npm run db:initialize:advanced
```

## 7) Optional: Seed Data

```bash
cd server
npm run db:seed
```

## 8) Run Locally (Development)

Server:

```bash
cd server
npm run dev
```

Client:

```bash
cd client
npm run dev
```

## 9) Build & Run (Production-style)

Server:

```bash
cd server
npm run build
npm start
```

Client:

```bash
cd client
npm run build
# Serve client/dist with your preferred HTTP server
```

## 10) Useful Server Scripts

- npm run db:initialize — Create DB and import database/schema/main-db.sql
- npm run db:initialize:advanced — Advanced TS initializer
- npm run db:migrate — Apply migrations (if any)
- npm run db:seed — Seed data
- npm run db:status — Migration status (if available)
- npm run db:export-schema — Advanced export routine

Shell utilities:
- server/scripts/export-main-db.sh — Export full schema to database/schema/main-db.sql
- server/scripts/db-initialize.sh — Create DB and import database/schema/main-db.sql

## 11) Quick Start

```bash
cp server/.env.example server/.env
(cd server && npm ci) && (cd client && npm ci)
bash server/scripts/export-main-db.sh
(cd server && npm run db:initialize)
(cd server && npm run dev) & (cd client && npm run dev)
```
