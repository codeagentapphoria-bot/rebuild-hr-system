# HR Management System — Setup Guide

This guide explains how to set up the HR Management System from scratch, including database setup, configuration, and running the application.

## 1) Prerequisites

- **Node.js 18+** and **npm 8+**
- **PostgreSQL 13+** with `psql` and `pg_dump` on PATH
- **Git**

## 2) Repository Layout

```
application/
├── client/                  # React frontend application
└── server/                  # Node.js/Express backend
    ├── database/
    │   ├── schema/          # Generated schema files (main-schema.sql)
    │   └── seeds/           # Seed data files
    ├── scripts/             # Database utility scripts
    ├── src/                 # Server source code
    └── package.json
```

## 3) Quick Start (For New Developers)

```bash
# 1. Clone the repository
git clone <repository-url>
cd application

# 2. Copy and configure environment variables
cp server/.env.example server/.env
# Edit server/.env with your database credentials

# 3. Install dependencies
cd server && npm ci && cd ..
cd client && npm ci && cd ..

# 4. Set up database (choose one method below)
# Option A: If you have an existing production/staging database to export from
cd server
npm run db:export-schema        # Export schema from existing DB
npm run db:generate-main-schema # Generate main-schema.sql
npm run db:initialize           # Initialize your local database

# Option B: If main-schema.sql already exists in the repo
cd server
npm run db:initialize           # Creates DB and applies schema

# 5. Seed initial data (optional)
npm run db:seed

# 6. Start the application
# Terminal 1 - Server
cd server
npm run dev

# Terminal 2 - Client
cd client
npm run dev
```

## 4) Detailed Setup Steps

### Step 1: Environment Configuration

Copy and edit the server environment file:

```bash
cp server/.env.example server/.env
```

**Important:** Edit `server/.env` with your database credentials:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=hr_management_system
DB_USER=your_username
DB_PASSWORD=your_password

# Note: Values with spaces must be quoted, e.g.:
# SMTP_PASS="value with spaces"
```

The scripts also honor standard PostgreSQL environment variables: `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`.

### Step 2: Install Dependencies

```bash
# Server dependencies
cd server
npm ci

# Client dependencies
cd ../client
npm ci
```

### Step 3: Database Schema Setup

#### Option A: Export Schema from Existing Database

If you have access to a production or staging database, export its schema:

```bash
cd server

# Export the current database schema
npm run db:export-schema

# Generate main-schema.sql from the latest export
npm run db:generate-main-schema
```

This will:
- Export the full database schema to `server/database/schema/prod_schema_*.sql`
- Generate `server/database/schema/main-schema.sql` from the latest export

#### Option B: Use Existing Schema File

If `server/database/schema/main-schema.sql` already exists in the repository, you can skip the export step.

### Step 4: Initialize Database

Initialize your local database. The script will:
- Create the database if it doesn't exist
- If database exists, apply schema to create missing tables/columns (non-destructive)

```bash
cd server

# Basic initialization (bash script)
npm run db:initialize

# OR advanced initialization (TypeScript, with better reconciliation)
npm run db:initialize:advanced
```

**What happens:**
- ✅ **Database doesn't exist:** Creates database and applies full schema
- ✅ **Database exists:** Applies schema to create missing tables/columns (ignores existing objects)
- ⚠️ **Force recreate:** Set `FORCE_RECREATE=true` to drop and recreate database

```bash
# To drop and recreate (WARNING: This deletes all data!)
FORCE_RECREATE=true npm run db:initialize
```

### Step 5: Seed Initial Data (Optional)

Populate the database with initial data:

```bash
cd server
npm run db:seed
```

Or use the setup script which does initialization + seeding:

```bash
npm run db:setup
```

## 5) Run the Application

### Development Mode

**Terminal 1 - Start Server:**
```bash
cd server
npm run dev
```
Server will run on `http://localhost:5000` (or port specified in `.env`)

**Terminal 2 - Start Client:**
```bash
cd client
npm run dev
```
Client will run on `http://localhost:3000` (or configured port)

### Production Build

**Build Server:**
```bash
cd server
npm run build
npm start
```

**Build Client:**
```bash
cd client
npm run build
# Output: client/dist/
# Serve with your preferred HTTP server (nginx, Apache, etc.)
```

## 6) Database Management Scripts

### Schema Management
- `npm run db:export-schema` — Export current database schema to `database/schema/prod_schema_*.sql`
- `npm run db:generate-main-schema` — Generate `main-schema.sql` from latest export
- `npm run db:initialize` — Initialize database (creates if missing, reconciles if exists)
- `npm run db:initialize:advanced` — Advanced TypeScript initializer with better reconciliation
- `npm run db:initialize:advance` — Alias for `db:initialize:advanced`

### Data Management
- `npm run db:seed` — Seed initial data into database
- `npm run db:setup` — Initialize database + seed data (one command)

### Migrations (Optional)
- `npm run db:migrate` — Apply incremental migrations (if migration files exist)
- `npm run db:status` — Check migration status

**Note:** The system primarily uses schema initialization rather than migrations. Use `db:migrate` only if you have migration files in `server/database/migrations/`.

## 7) Troubleshooting

### Database Already Exists Error

The `db:initialize` script now handles existing databases gracefully. It will:
- Apply the schema to create missing tables/columns
- Skip existing objects (errors are expected and ignored)

If you want to start fresh:
```bash
FORCE_RECREATE=true npm run db:initialize
```

### Schema File Not Found

If you see "Schema file not found":
```bash
cd server
# Export schema from existing database
npm run db:export-schema
npm run db:generate-main-schema

# Then initialize
npm run db:initialize
```

### Environment Variable Issues

If you see errors when sourcing `.env`:
- Ensure values with spaces are quoted: `SMTP_PASS="value with spaces"`
- The script only loads database-related variables, so other variables won't cause issues

### Connection Issues

Test your database connection:
```bash
cd server
npm run test:connection
```

## 8) Development Workflow

### After Pulling Latest Changes

If the schema has changed:
```bash
cd server
npm run db:initialize  # Applies missing tables/columns automatically
```

### Adding New Schema Changes

1. Make changes to your database (manually or via migration)
2. Export the updated schema:
   ```bash
   npm run db:export-schema
   npm run db:generate-main-schema
   ```
3. Commit the updated `main-schema.sql`

### Database Reset

To completely reset your local database:
```bash
cd server
FORCE_RECREATE=true npm run db:initialize
npm run db:seed
```

## 9) Project Structure

```
application/
├── client/                          # React frontend
│   ├── src/
│   │   ├── pages/                  # Page components
│   │   │   ├── hr/                 # HR management pages
│   │   │   ├── employee/           # Employee pages
│   │   │   └── department-head/     # Department head pages
│   │   ├── components/            # Reusable components
│   │   ├── services/               # API service layer
│   │   └── types/                  # TypeScript types
│   └── package.json
│
└── server/                         # Node.js/Express backend
    ├── src/
    │   ├── config/                 # Configuration
    │   ├── controllers/            # Request handlers
    │   ├── services/               # Business logic
    │   ├── routes/                 # API routes
    │   ├── middleware/             # Express middleware
    │   └── scripts/                # Utility scripts
    ├── database/
    │   ├── schema/                 # Schema files (main-schema.sql)
    │   └── seeds/                   # Seed data
    └── package.json
```

## 10) Need Help?

- Check server logs in the terminal
- Verify database connection with `npm run test:connection`
- Ensure all environment variables are set correctly in `server/.env`
- Check that PostgreSQL is running and accessible
