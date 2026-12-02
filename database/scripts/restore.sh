#!/usr/bin/env sh
# Restore a dump made by backup.sh. This REPLACES the current database content.
#   ./database/scripts/restore.sh database/backups/portfolio-YYYYmmdd-HHMMSS.sql.gz
set -eu
[ $# -eq 1 ] || { echo "usage: $0 <backup.sql.gz>"; exit 2; }
cd "$(dirname "$0")/../.."
printf "This will overwrite the database with %s. Continue? [y/N] " "$1"
read -r ok
[ "$ok" = "y" ] || exit 1
gunzip -c "$1" | docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" "$POSTGRES_DB"'
echo "Restored. Copy uploaded files back with: docker compose cp <uploads-dir>/. backend:/app/uploads"
