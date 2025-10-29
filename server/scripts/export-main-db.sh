#!/usr/bin/env bash
set -euo pipefail

# Export the full schema (tables, columns, indexes, functions, triggers, metadata)
# from a PostgreSQL database named "main-db" to server/database/schema/main-db.sql.
# The export is non-destructive and does not modify the source database.

# Resolve paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SCHEMA_DIR="$SERVER_DIR/database/schema"
OUT_FILE="$SCHEMA_DIR/main-db.sql"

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

mkdir -p "$SCHEMA_DIR"

echo "📦 Exporting schema from database '$DB_NAME' to: $OUT_FILE"

# Perform a schema-only dump including all definitions (tables, indexes, views, functions, triggers, etc.)
# Use plain SQL for portability; exclude ownership/privileges to ease imports across environments.
pg_dump \
  -h "$PGHOST" \
  -p "$PGPORT" \
  -U "$PGUSER" \
  --dbname="$DB_NAME" \
  --format=plain \
  --encoding=UTF8 \
  --schema-only \
  --no-owner \
  --no-privileges \
  --quote-all-identifiers \
  --file="$OUT_FILE"

echo "✅ Schema export complete: $OUT_FILE"


