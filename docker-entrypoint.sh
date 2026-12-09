#!/usr/bin/env sh
set -e

mkdir -p "${UPLOADS_DIR:-/app/data/uploads}" || true
cd /app/backend

if [ -z "${DATABASE_URL:-}" ]; then
  echo "❌ ERROR: DATABASE_URL environment variable is required (PostgreSQL connection string)."
  exit 1
fi

if [ "${SKIP_DB_PUSH:-false}" != "true" ]; then
  echo "📦 Syncing PostgreSQL schema..."
  npx prisma db push --skip-generate
fi

echo "🌱 Checking initial seed..."
node -e '
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
(async () => {
  const count = await prisma.user.count();
  await prisma.$disconnect();
  if (count === 0) {
    process.exit(42);
  }
})().catch((err) => {
  console.error("Seed check error:", err.message);
  process.exit(0);
});
' || {
  if [ "$?" -eq 42 ]; then
    echo "✨ Empty database detected, seeding demo account luna / 123456..."
    npx tsx prisma/seed.ts || true
  fi
}

echo "🚀 Starting QingJi unified server on port ${PORT:-3001}..."
exec node dist/index.js
