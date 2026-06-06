#!/bin/bash
set -e

echo "=== Deploying T Connect WiFi ==="

cd "$(dirname "$0")"

git pull origin main
docker compose up --build -d

echo "=== Deploy complete ==="
