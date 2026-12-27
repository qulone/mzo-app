#!/usr/bin/env bash
# Only the disposable container is used. It has no network and no host port.
set -euo pipefail
name="flight-db-$BASHPID"
docker run --name "$name" --rm --detach --network none \
  -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine
trap 'docker rm -f "$name" >/dev/null' EXIT
for n in {1..60}; do
  docker exec "$name" pg_isready -U postgres -h 127.0.0.1 && break
  sleep 1
done
psql_test(){
  docker exec -i "$name" psql -X -q -v ON_ERROR_STOP=1 -U postgres
}
psql_test < supabase/test-setup/base.sql
for file in supabase/migrations/*.sql; do
  echo "Testing $file"
  if [[ $file == *cutover* ]]; then psql_test < supabase/test-setup/owner.sql; fi
  sed -E '/^create extension if not exists pg_(net|cron)/Id' "$file" | psql_test
done
for file in supabase/tests/*.sql; do
  echo "Testing $file"
  psql_test < "$file"
done
echo 'Rollback handlers and verify access'
psql_test < supabase/test-setup/revert-first-class.sql
psql_test < supabase/test-setup/revert-sync.sql
psql_test < supabase/tests/access.sql
