#!/usr/bin/env bash
# Pasang commit semasa di server. Kalau versi baru tak sihat, versi lama dihidupkan semula.
# Perlukan deploy/.env (tidak di-commit): SERVER=<nama ssh>, IP_TAILSCALE=<ip>
set -euo pipefail
cd "$(dirname "$0")/.."
source deploy/.env
[ -z "$(git status --porcelain)" ] || { echo "Ada perubahan belum di-commit."; exit 1; }
VERSI=$(git rev-parse --short HEAD)

npm test
npm run build
npm run e2e -- --reporter=line

tar czf - dist deploy/Dockerfile deploy/nginx.conf deploy/compose.yml |
  ssh "$SERVER" "mkdir -p ~/kalendarku/$VERSI && tar xzf - -C ~/kalendarku/$VERSI"
ssh "$SERVER" VERSI="$VERSI" IP_TAILSCALE="$IP_TAILSCALE" bash -s <<'JAUH'
set -euo pipefail
export VERSI IP_TAILSCALE
cd ~/kalendarku/"$VERSI"
LAMA=$(docker inspect kalendarku --format '{{.Config.Image}}' 2>/dev/null | cut -d: -f2 || true)
docker build -q -t "kalendarku:$VERSI" -f deploy/Dockerfile .
if ! docker compose -f deploy/compose.yml up -d --wait --wait-timeout 60; then
  docker logs --tail 20 kalendarku || true
  [ -n "$LAMA" ] && VERSI=$LAMA docker compose -f deploy/compose.yml up -d --wait --wait-timeout 60 && echo "Gagal. Versi $LAMA dihidupkan semula."
  exit 1
fi
curl -fsS http://127.0.0.1:3030/healthz && echo " versi $VERSI hidup"
JAUH
