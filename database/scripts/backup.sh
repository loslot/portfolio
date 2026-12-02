#!/usr/bin/env sh
# Dump the portfolio database to database/backups/portfolio-<timestamp>.sql.gz
#   ./database/scripts/backup.sh
set -eu
cd "$(dirname "$0")/../.."
mkdir -p database/backups
stamp=$(date +%Y%m%d-%H%M%S)
out="database/backups/portfolio-$stamp.sql.gz"
docker compose exec -T db sh -c 'pg_dump --clean --if-exists -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$out"
echo "Saved $out"
docker compose cp backend:/app/uploads "database/backups/uploads-$stamp"
echo "Saved uploaded files to database/backups/uploads-$stamp"
