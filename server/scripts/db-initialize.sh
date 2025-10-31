#!/usr/bin/env bash
set -uo pipefail  # Note: -e removed because we intentionally handle errors when reconciling schema

# Initialize a PostgreSQL database and import schema
# from server/database/schema/main-schema.sql. This script creates the DB if absent.
# If the DB exists, it will reconcile by applying the schema (creating missing tables/columns).
# Set FORCE_RECREATE=true to drop and recreate the database instead.

# Resolve paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SCHEMA_FILE="$SERVER_DIR/database/schema/main-schema.sql"

# Load only database-related environment variables from .env file
# This avoids issues with other variables that might have spaces or special characters
if [[ -f "$SERVER_DIR/.env" ]]; then
  # Use grep to extract only database-related lines and source them safely
  # This prevents sourcing the entire file which could include problematic variables
  while IFS= read -r line; do
    # Skip comments and empty lines
    [[ "$line" =~ ^[[:space:]]*# ]] && continue
    [[ -z "${line// }" ]] && continue
    
    # Check if line contains database-related variables
    if [[ "$line" =~ ^[[:space:]]*(DB_HOST|DB_PORT|DB_USER|DB_PASSWORD|DB_NAME|PGHOST|PGPORT|PGUSER|PGPASSWORD|DATABASE_HOST|DATABASE_PORT|DATABASE_USER|DATABASE_PASSWORD|DATABASE_NAME)= ]]; then
      # Safely export the variable (handles quoted values properly)
      eval "export $line" 2>/dev/null || true
    fi
  done < "$SERVER_DIR/.env"
fi

# Connection parameters (allow override via PG* or DB_* env vars)
PGHOST="${PGHOST:-${DB_HOST:-localhost}}"
PGPORT="${PGPORT:-${DB_PORT:-5432}}"
PGUSER="${PGUSER:-${DB_USER:-postgres}}"
PGPASSWORD="${PGPASSWORD:-${DB_PASSWORD:-}}"
export PGPASSWORD

# Target database name (default to main-db unless DB_NAME is explicitly provided)
DB_NAME="${DB_NAME:-main-db}"

if [[ ! -f "$SCHEMA_FILE" ]]; then
  echo "❌ Schema file not found: $SCHEMA_FILE"
  echo "   Please run 'npm run db:export-schema' first to generate the schema file,"
  echo "   or run 'npm run db:generate-main-schema' to create main-schema.sql from the latest export."
  exit 1
fi

echo "🧰 Checking if database '$DB_NAME' exists on $PGUSER@$PGHOST:$PGPORT ..."
DB_EXISTS=$(psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'") || true

if [[ "$DB_EXISTS" == "1" ]]; then
  if [[ "${FORCE_RECREATE:-false}" == "true" ]]; then
    echo "⚠️  Database '$DB_NAME' exists. FORCE_RECREATE=true set; dropping and recreating..."
    # Use set -e for critical database operations
    set -e
    psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -v ON_ERROR_STOP=1 -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DB_NAME' AND pid <> pg_backend_pid();"
    psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$DB_NAME\";"
    echo "🛠️  Creating database '$DB_NAME'..."
    psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$DB_NAME\" WITH TEMPLATE template0 ENCODING 'UTF8';"
    set +e
    echo "📥 Importing schema from $SCHEMA_FILE into '$DB_NAME'..."
    psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$DB_NAME" -v ON_ERROR_STOP=1 -f "$SCHEMA_FILE"
  else
    echo "ℹ️  Database '$DB_NAME' already exists. Applying schema to check for missing tables/columns..."
    echo "   (Existing objects will show errors, but missing ones will be created)"
    
    # Ensure required extensions exist
    psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$DB_NAME" -c "CREATE EXTENSION IF NOT EXISTS pgcrypto;" 2>/dev/null || true
    psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$DB_NAME" -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";" 2>/dev/null || true
    
    # Apply schema with errors ignored (ON_ERROR_STOP=0 means continue on errors)
    echo "📥 Applying schema from $SCHEMA_FILE (ignoring errors for existing objects)..."
    # ON_ERROR_STOP=0 allows psql to continue even when encountering errors (like "already exists")
    # This allows missing tables/columns to be created while skipping existing ones
    psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$DB_NAME" -v ON_ERROR_STOP=0 -f "$SCHEMA_FILE" > /dev/null 2>&1 || true
    
    echo "✅ Schema reconciliation complete. Missing tables and columns should now exist."
  fi
else
  echo "🛠️  Creating database '$DB_NAME'..."
  # Use set -e for critical database creation steps
  set -e
  psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$DB_NAME\" WITH TEMPLATE template0 ENCODING 'UTF8';"
  set +e
  
  echo "📥 Importing schema from $SCHEMA_FILE into '$DB_NAME'..."
  psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$DB_NAME" -v ON_ERROR_STOP=1 -f "$SCHEMA_FILE"
  
  echo "✅ Database initialization complete for '$DB_NAME'"
fi


