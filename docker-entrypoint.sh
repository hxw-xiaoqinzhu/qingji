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
  node -e '
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();
  (async () => {
    await prisma.$executeRawUnsafe(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "calendarToken" TEXT`);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "User_calendarToken_key" ON "User"("calendarToken")`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "shortcutToken" TEXT`);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "User_shortcutToken_key" ON "User"("shortcutToken")`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "UploadedFile" ADD COLUMN IF NOT EXISTS "userId" TEXT`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "UploadedFile_userId_idx" ON "UploadedFile"("userId")`);
    await prisma.$disconnect();
  })().catch(() => {});
  ' || true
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
