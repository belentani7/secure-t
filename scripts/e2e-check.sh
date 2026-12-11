#!/usr/bin/env bash
# End-to-end check against the built client and the real API.
set -u
cd "$(dirname "$0")/.." || exit 1

DB=/tmp/st-e2e.db
JAR=/tmp/st-e2e-cookies
LOG=/tmp/st-e2e-server.log
rm -f "$DB" "$DB-wal" "$DB-shm" "$JAR" "$LOG"

SECURE_T_DB="$DB" PORT=3210 NODE_ENV=development \
  SECURE_T_ADMIN_EMAIL=admin@e2e.test SECURE_T_ADMIN_PASSWORD=admin-password-123 \
  node index.ts >"$LOG" 2>&1 &
SRV=$!

cleanup() { kill "$SRV" 2>/dev/null; wait "$SRV" 2>/dev/null; }
trap cleanup EXIT

for _ in $(seq 1 60); do
  curl -sf http://127.0.0.1:3210/api/health >/dev/null 2>&1 && break
  sleep 0.5
done

BASE=http://127.0.0.1:3210
status() { printf '%-46s %s\n' "$1" "$2"; }

status "GET /api/health" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/health")"

REG=$(curl -s -c "$JAR" -X POST -H 'content-type: application/json' \
  -d '{"email":"e2e@test.dev","name":"E2E","password":"e2e-password-123"}' \
  "$BASE/api/auth/register")
status "POST /api/auth/register" "$(printf '%s' "$REG" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);console.log(j.user?j.user.email:JSON.stringify(j))}catch{console.log("bad json")}})')"

status "GET /api/auth/me" "$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' "$BASE/api/auth/me")"

curl -s -b "$JAR" -X POST -H 'content-type: application/json' \
  -d '{"items":{"ciber-defensiva/semana-01":true,"ciber-defensiva/semana-02":true}}' \
  "$BASE/api/me/progress" >/dev/null
status "POST /api/me/progress" "$(curl -s -b "$JAR" "$BASE/api/me/progress" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(Object.keys(JSON.parse(s).items).length+" items"))')"

CRED=$(curl -s -b "$JAR" -X POST -H 'content-type: application/json' \
  -d '{"programSlug":"ciber-defensiva","programTitle":"Ciberdefensiva","requiredItems":["ciber-defensiva/semana-01","ciber-defensiva/semana-02"]}' \
  "$BASE/api/me/credentials")
CODE=$(printf '%s' "$CRED" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).credential.code)}catch{console.log("")}})')
status "POST /api/me/credentials" "$CODE"

status "GET /api/credentials/$CODE" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/credentials/$CODE")"

status "GET /api/admin/stats (student)" "$(curl -s -b "$JAR" -o /dev/null -w '%{http_code}' "$BASE/api/admin/stats")"

status "GET / (SPA)" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/")"
status "GET /login (SPA fallback)" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/login")"
status "GET /verify/$CODE (SPA fallback)" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/verify/$CODE")"
status "GET /api/unknown (JSON 404)" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/unknown")"

echo "--- server log ---"
tail -5 "$LOG"
