#!/usr/bin/env bash
# Pasang commit semasa di server. Kalau versi baru tak sihat, versi lama dihidupkan semula.
# Perlukan deploy/.env (tidak di-commit): SERVER=<nama ssh>
set -euo pipefail
cd "$(dirname "$0")/.."
source deploy/.env
[ -z "$(git status --porcelain)" ] || { echo "Ada perubahan belum di-commit."; exit 1; }
VERSI=$(git rev-parse --short HEAD)

npm test & UJIAN=$!
npm run build
wait $UJIAN
npm run e2e -- --reporter=line

tar czf - dist server deploy/Dockerfile deploy/Dockerfile.pautan deploy/Dockerfile.bola deploy/nginx.conf deploy/compose.yml |
  ssh "$SERVER" "mkdir -p ~/kalendarku/$VERSI && tar xzf - -C ~/kalendarku/$VERSI"
ssh "$SERVER" VERSI="$VERSI" bash -s <<'JAUH'
set -euo pipefail
export VERSI
cd ~/kalendarku/"$VERSI"
LAMA=$(docker inspect kalendarku --format '{{.Config.Image}}' 2>/dev/null | cut -d: -f2 || true)
docker build -q -t "kalendarku:$VERSI" -f deploy/Dockerfile .
docker build -q -t "kalendarku-pautan:$VERSI" -f deploy/Dockerfile.pautan .
docker build -q -t "kalendarku-bola:$VERSI" -f deploy/Dockerfile.bola .
if ! docker compose -f deploy/compose.yml up -d --wait --wait-timeout 60; then
  docker logs --tail 20 kalendarku || true
  [ -n "$LAMA" ] && VERSI=$LAMA docker compose -f ~/kalendarku/"$LAMA"/deploy/compose.yml up -d --remove-orphans --wait --wait-timeout 60 && echo "Gagal. Versi $LAMA dihidupkan semula."
  exit 1
fi
[ "$(curl -s -m 10 -H 'content-type: application/json' -d '{"url":"http://127.0.0.1/"}' http://127.0.0.1:3030/api/pautan)" = '{"ralat":"alamat"}' ] || echo "Amaran: pembuka link tak menjawab."
[ "$(curl -s -m 10 -H 'content-type: application/json' -d '{}' http://127.0.0.1:3030/api/keluarga/segerak)" = '{"ralat":"ahli"}' ] || echo "Amaran: servis keluarga tak menjawab."
curl -s -m 10 -H 'content-type: application/json' -H 'x-kalendar: 0' -d '{}' http://127.0.0.1:3030/api/keluarga/senarai | grep -q '"boleh":false' || echo "Amaran: orang luar boleh buat kalendar."
PASUKAN=$(grep -o '"nama": *"[^"]*"' server/pasukan.json | cut -d'"' -f4) # volume mungkin masih ada jadual pasukan lama
for _ in $(seq 20); do curl -fs -m 5 http://127.0.0.1:3030/bola.json | grep -qF "\"pasukan\": \"$PASUKAN\"" && BOLA=1 && break; sleep 3; done
[ -n "${BOLA:-}" ] || { echo "Amaran: jadual $PASUKAN belum siap."; docker logs --tail 10 kalendarku-bola; }
curl -fsS http://127.0.0.1:3030/healthz && echo " versi $VERSI hidup"
JAUH
