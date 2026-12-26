#!/usr/bin/env bash
set -euo pipefail

REMOTE_HOST="${DEPLOY_HOST:-root@84.247.133.76}"
REMOTE_DIR="${DEPLOY_DIR:-/var/www/aa-indonesia}"

echo "1. Backing up remote SQLite database..."
ssh "$REMOTE_HOST" "mkdir -p $REMOTE_DIR/prisma/backups && if [ -f $REMOTE_DIR/prisma/dev.db ]; then cp $REMOTE_DIR/prisma/dev.db $REMOTE_DIR/prisma/backups/dev.db.\$(date +%Y%m%d-%H%M%S); fi"

echo "2. Syncing application files (preserving .env, prisma/dev.db*, kademlia-data)..."
rsync -avz --delete \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='.env' \
  --exclude='kademlia-data' \
  --exclude='test-results' \
  --exclude='prisma/dev.db*' \
  --exclude='prisma/backups' \
  --exclude='.secrets-vault.json' \
  ./ "$REMOTE_HOST:$REMOTE_DIR/"

echo "3. Installing dependencies, pushing schema, building, and restarting PM2..."
ssh "$REMOTE_HOST" "cd $REMOTE_DIR && npm install && npx prisma db push && npm run build && pm2 restart aa-indonesia --update-env"

echo "Deploy complete!"
