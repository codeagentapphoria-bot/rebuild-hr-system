#!/usr/bin/env bash
set -euo pipefail

# Initialize a fresh PostgreSQL database named "main-db" and import schema
# from server/database/schema/main-db.sql. This script creates the DB if absent.
# If the DB exists, it aborts unless FORCE_RECREATE=true is set (then drops & recreates).

# Resolve paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SCHEMA_FILE="$SERVER_DIR/database/schema/main-db.sql"

# Load environment variables if a .env file exists in the server directory
if [[ -f "$SERVER_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$SERVER_DIR/.env"
  set +a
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
  echo "   Please ensure server/scripts/export-main-db.sh has been run or place your schema at this path."
  exit 1
fi

echo "🧰 Checking if database '$DB_NAME' exists on $PGUSER@$PGHOST:$PGPORT ..."
DB_EXISTS=$(psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'") || true

if [[ "$DB_EXISTS" == "1" ]]; then
  if [[ "${FORCE_RECREATE:-false}" == "true" ]]; then
    echo "⚠️  Database '$DB_NAME' exists. FORCE_RECREATE=true set; dropping and recreating..."
    psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -v ON_ERROR_STOP=1 -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DB_NAME' AND pid <> pg_backend_pid();"
    psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$DB_NAME\";"
  else
    echo "❌ Database '$DB_NAME' already exists. Set FORCE_RECREATE=true to drop and recreate. Aborting."
    exit 1
  fi
fi

echo "🛠️  Creating database '$DB_NAME'..."
psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$DB_NAME\" WITH TEMPLATE template0 ENCODING 'UTF8';"

echo "📥 Importing schema from $SCHEMA_FILE into '$DB_NAME'..."
psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$DB_NAME" -v ON_ERROR_STOP=1 -f "$SCHEMA_FILE"

echo "✅ Database initialization complete for '$DB_NAME'"


