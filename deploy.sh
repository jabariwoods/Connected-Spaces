#!/bin/bash
set -e

echo "=== Deploying T Connect WiFi ==="

cd "$(dirname "$0")"

git pull origin main
docker compose up --build -d

# Seed venues and packages if they're empty (first deploy / fresh DB)
echo "=== Checking DB seed ==="
VENUE_COUNT=$(docker compose exec -T postgres psql -U connectedspaces -d connectedspaces -t -c "SELECT count(*) FROM venues;" | tr -d ' ')
if [ "$VENUE_COUNT" = "0" ]; then
  echo "Seeding venues..."
  docker compose exec -T postgres psql -U connectedspaces -d connectedspaces <<'EOSQL'
    INSERT INTO venues (id, name, slug, location, router_ip, router_username, router_password, branding, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'T Connect Office', 't-connect-office', 'Maseru, Lesotho', '192.168.88.1', 'admin', '', '{}'::jsonb, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM venues WHERE slug = 't-connect-office');
    INSERT INTO venues (id, name, slug, location, router_ip, router_username, router_password, branding, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Makoanyane Square', 'makoanyane-square', 'Maseru, Lesotho', '192.168.88.2', 'admin', '', '{}'::jsonb, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM venues WHERE slug = 'makoanyane-square');
    INSERT INTO venues (id, name, slug, location, router_ip, router_username, router_password, branding, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Cafe Basi', 'cafe-basi', 'Maseru, Lesotho', '192.168.88.3', 'admin', '', '{}'::jsonb, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM venues WHERE slug = 'cafe-basi');
    INSERT INTO venues (id, name, slug, location, router_ip, router_username, router_password, branding, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Pioneer Mall', 'pioneer-mall', 'Maseru West', '192.168.88.4', 'admin', '', '{}'::jsonb, true, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM venues WHERE slug = 'pioneer-mall');
    INSERT INTO venues (id, name, slug, location, router_ip, router_username, router_password, branding, is_active, created_at, updated_at)
    SELECT gen_random_uuid(), 'Library Hub', 'library-hub', 'Maseru, Lesotho', '192.168.88.5', 'admin', '', '{}'::jsonb, false, now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM venues WHERE slug = 'library-hub');
EOSQL
  echo "Venues seeded."
fi

PACKAGE_COUNT=$(docker compose exec -T postgres psql -U connectedspaces -d connectedspaces -t -c "SELECT count(*) FROM packages;" | tr -d ' ')
if [ "$PACKAGE_COUNT" = "0" ]; then
  echo "Seeding Free Trial packages..."
  docker compose exec -T postgres psql -U connectedspaces -d connectedspaces <<'EOSQL'
    INSERT INTO packages (id, venue_id, name, duration_hours, price, speed_limit, is_active, created_at)
    SELECT gen_random_uuid(), id, 'Free Trial', 0.5, 0, '5 Mbps', true, now()
    FROM venues WHERE is_active = true
    AND NOT EXISTS (SELECT 1 FROM packages WHERE name = 'Free Trial' AND venue_id = venues.id);
EOSQL
  echo "Packages seeded."
fi

echo "=== Deploy complete ==="
