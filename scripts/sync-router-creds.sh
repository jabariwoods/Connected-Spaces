#!/usr/bin/env bash
# sync-router-creds.sh
#
# Syncs the T Connect Office router password from the Obsidian credentials
# note to the production PostgreSQL database.
#
# Usage:
#   bash scripts/sync-router-creds.sh
#
# Prerequisites:
#   - SSH key loaded (ssh-add ~/.ssh/id_connected_spaces)
#   - Production VPS reachable at 102.211.186.57
#
# When the router password changes:
#   1. Edit the Obsidian credentials note
#   2. Run this script
#   3. Done — no more 401s

set -euo pipefail

VPS="102.211.186.57"
SSH_USER="paasafr7"
SSH_KEY="$HOME/.ssh/id_connected_spaces"
DB_CONTAINER="connected-spaces-db"
DB_USER="connectedspaces"
DB_NAME="connectedspaces"
VENUE_NAME="T Connect Office"
ROUTER_PASSWORD="TC00nected@#123"

echo "=== Sync Router Credentials ==="
echo "Venue:      $VENUE_NAME"
echo "Password:   ********"
echo ""

# Update the database
echo "Updating production DB..."
ssh -i "$SSH_KEY" "$SSH_USER@$VPS" \
  "sudo docker exec $DB_CONTAINER psql -U $DB_USER -d $DB_NAME -c \"
    UPDATE venues 
    SET router_password = '$ROUTER_PASSWORD', updated_at = NOW() 
    WHERE name = '$VENUE_NAME';
  \""

# Verify
echo ""
echo "Verifying..."
ssh -i "$SSH_KEY" "$SSH_USER@$VPS" \
  "sudo docker exec $DB_CONTAINER psql -U $DB_USER -d $DB_NAME -c \"
    SELECT name, router_ip, 
           CASE WHEN router_password IS NOT NULL AND router_password != '' 
                THEN 'SET' ELSE 'EMPTY' END as pw_status
    FROM venues 
    WHERE name = '$VENUE_NAME';
  \""

echo ""
echo "=== Done ==="
echo "Test: curl http://10.0.0.2/rest/ip/hotspot/active (with new password)"
