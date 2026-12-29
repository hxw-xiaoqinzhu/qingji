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
  node <<'EOF' || true
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();
  (async () => {
    const stmts = [
      `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "calendarToken" TEXT`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "User_calendarToken_key" ON "User"("calendarToken")`,
      `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "shortcutToken" TEXT`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "User_shortcutToken_key" ON "User"("shortcutToken")`,
      `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "disabled" BOOLEAN NOT NULL DEFAULT false`,
      `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "allowBookingInquiry" BOOLEAN NOT NULL DEFAULT true`,
      `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "scriptTemplatesJson" TEXT NOT NULL DEFAULT '[]'`,
      `UPDATE "User" SET "theme" = 'sakura' WHERE "theme" = 'persimmon'`,
      `ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "portalToken" TEXT`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "Order_portalToken_key" ON "Order"("portalToken")`,
      `ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "bridePrepJson" TEXT NOT NULL DEFAULT '[]'`,
      `ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "statusManuallySet" BOOLEAN NOT NULL DEFAULT false`,
      `ALTER TABLE "UserSession" ADD COLUMN IF NOT EXISTS "deviceId" TEXT`,
      `ALTER TABLE "UserSession" ADD COLUMN IF NOT EXISTS "deviceLabel" TEXT NOT NULL DEFAULT ''`,
      `ALTER TABLE "UserSession" ADD COLUMN IF NOT EXISTS "ipLocation" TEXT NOT NULL DEFAULT ''`,
      `CREATE INDEX IF NOT EXISTS "UserSession_userId_deviceId_idx" ON "UserSession"("userId", "deviceId")`,
      `ALTER TABLE "AdminAccount" ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 1`,
      `CREATE TABLE IF NOT EXISTS "BookingInquiry" (
        "id" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "clientName" TEXT NOT NULL,
        "clientPhone" TEXT,
        "clientWechat" TEXT,
        "serviceDate" TEXT NOT NULL,
        "serviceType" TEXT NOT NULL DEFAULT '新娘全天跟妆',
        "notes" TEXT NOT NULL DEFAULT '',
        "status" TEXT NOT NULL DEFAULT 'PENDING',
        "convertedOrderId" TEXT,
        "ip" TEXT NOT NULL DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "BookingInquiry_pkey" PRIMARY KEY ("id")
      )`,
      `CREATE INDEX IF NOT EXISTS "BookingInquiry_userId_status_idx" ON "BookingInquiry"("userId", "status")`,
      `CREATE TABLE IF NOT EXISTS "SecurityEvent" (
        "id" TEXT NOT NULL,
        "scope" TEXT NOT NULL,
        "account" TEXT NOT NULL,
        "eventType" TEXT NOT NULL,
        "ip" TEXT NOT NULL DEFAULT '',
        "location" TEXT NOT NULL DEFAULT '',
        "detail" TEXT NOT NULL DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id")
      )`,
      `CREATE INDEX IF NOT EXISTS "SecurityEvent_scope_account_createdAt_idx" ON "SecurityEvent"("scope", "account", "createdAt")`,
      `CREATE INDEX IF NOT EXISTS "SecurityEvent_createdAt_idx" ON "SecurityEvent"("createdAt")`,
      `ALTER TABLE "UploadedFile" ADD COLUMN IF NOT EXISTS "userId" TEXT`,
      `CREATE INDEX IF NOT EXISTS "UploadedFile_userId_idx" ON "UploadedFile"("userId")`,
      `CREATE TABLE IF NOT EXISTS "AdminAccount" (
        "id" TEXT NOT NULL,
        "username" TEXT NOT NULL,
        "passwordHash" TEXT NOT NULL,
        "mustChangePassword" BOOLEAN NOT NULL DEFAULT true,
        "lastLoginAt" TIMESTAMP(3),
        "lastLoginIp" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "AdminAccount_pkey" PRIMARY KEY ("id")
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "AdminAccount_username_key" ON "AdminAccount"("username")`,
      `CREATE TABLE IF NOT EXISTS "AdminAuditLog" (
        "id" TEXT NOT NULL,
        "adminId" TEXT NOT NULL,
        "action" TEXT NOT NULL,
        "targetType" TEXT NOT NULL DEFAULT '',
        "targetId" TEXT NOT NULL DEFAULT '',
        "summary" TEXT NOT NULL DEFAULT '',
        "ip" TEXT NOT NULL DEFAULT '127.0.0.1',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
      )`,
      `CREATE INDEX IF NOT EXISTS "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt")`,
      `CREATE INDEX IF NOT EXISTS "AdminAuditLog_adminId_idx" ON "AdminAuditLog"("adminId")`,
      `CREATE TABLE IF NOT EXISTS "SystemConfig" (
        "key" TEXT NOT NULL,
        "value" TEXT NOT NULL,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "SystemConfig_pkey" PRIMARY KEY ("key")
      )`,
      `UPDATE "SystemConfig" SET "value" = 'sakura' WHERE "key" = 'defaultTheme' AND "value" = 'persimmon'`,
    ];
    for (const sql of stmts) {
      await prisma.$executeRawUnsafe(sql).catch((err) => {
        console.warn("Schema step skipped:", err.message);
      });
    }
    await prisma.$disconnect();
  })().catch((err) => {
    console.warn("Schema sync warning:", err.message);
  });
EOF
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
