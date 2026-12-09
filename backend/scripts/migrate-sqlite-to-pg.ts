import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

/**
 * One-time idempotent migration script:
 * Copies ALL data from a local SQLite database file (`qingji.db`) + optional `uploads/` directory
 * into the target PostgreSQL database specified by `DATABASE_URL`.
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." npx tsx scripts/migrate-sqlite-to-pg.ts /path/to/qingji.db [/path/to/uploads]
 */

const sqlitePath = process.argv[2];
const uploadsDir = process.argv[3];

if (!sqlitePath || !fs.existsSync(sqlitePath)) {
  console.error('❌ Usage: DATABASE_URL="postgresql://..." npx tsx scripts/migrate-sqlite-to-pg.ts <path-to-qingji.db> [path-to-uploads-dir]');
  process.exit(1);
}

if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith('postgres')) {
  console.error('❌ DATABASE_URL must be a valid PostgreSQL connection string.');
  process.exit(1);
}

const prisma = new PrismaClient();

function readSqliteTable<T = Record<string, any>>(tableName: string): T[] {
  try {
    const out = execFileSync('sqlite3', ['-json', sqlitePath, `SELECT * FROM "${tableName}";`], {
      encoding: 'utf8',
      maxBuffer: 100 * 1024 * 1024,
    }).trim();
    if (!out) return [];
    return JSON.parse(out) as T[];
  } catch (err: any) {
    if (String(err?.stderr || err?.message).includes('no such table')) {
      console.warn(`⚠️  Table "${tableName}" not found in SQLite, skipping.`);
      return [];
    }
    throw err;
  }
}

function toDate(val: any): Date {
  if (val instanceof Date) return val;
  if (typeof val === 'number') return new Date(val);
  if (typeof val === 'string') {
    const num = Number(val);
    if (!Number.isNaN(num) && /^\d{10,13}$/.test(val.trim())) {
      return new Date(num);
    }
    return new Date(val);
  }
  return new Date();
}

function toNullableDate(val: any): Date | null {
  if (val === null || val === undefined || val === '') return null;
  return toDate(val);
}

function toBool(val: any): boolean {
  return val === true || val === 1 || val === '1' || val === 'true';
}

function guessMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.heic') return 'image/heic';
  return 'image/jpeg';
}

async function main() {
  console.log(`🚀 Migrating SQLite (${sqlitePath}) -> PostgreSQL...`);

  // 1. User
  const users = readSqliteTable('User');
  if (users.length > 0) {
    await prisma.user.createMany({
      data: users.map((u) => ({
        id: u.id,
        username: u.username,
        phone: u.phone ?? null,
        passwordHash: u.passwordHash,
        studioName: u.studioName ?? '嘻嘻化妆室',
        avatarUrl: u.avatarUrl ?? null,
        bio: u.bio ?? '',
        monthlyTarget: Number(u.monthlyTarget ?? 20000),
        noticeTemplate: u.noticeTemplate ?? '',
        checklistTemplate: u.checklistTemplate ?? '[]',
        shareToken: u.shareToken,
        createdAt: toDate(u.createdAt),
        updatedAt: toDate(u.updatedAt),
      })),
      skipDuplicates: true,
    });
  }

  // 2. UserSession
  const sessions = readSqliteTable('UserSession');
  if (sessions.length > 0) {
    await prisma.userSession.createMany({
      data: sessions.map((s) => ({
        id: s.id,
        userId: s.userId,
        refreshTokenHash: s.refreshTokenHash,
        deviceInfo: s.deviceInfo ?? 'Unknown Device',
        ip: s.ip ?? '127.0.0.1',
        lastActiveAt: toDate(s.lastActiveAt),
        expiresAt: toDate(s.expiresAt),
        createdAt: toDate(s.createdAt),
      })),
      skipDuplicates: true,
    });
  }

  // 3. Client
  const clients = readSqliteTable('Client');
  if (clients.length > 0) {
    await prisma.client.createMany({
      data: clients.map((c) => ({
        id: c.id,
        userId: c.userId,
        name: c.name,
        phone: c.phone ?? null,
        wechat: c.wechat ?? null,
        source: c.source ?? null,
        skinType: c.skinType ?? null,
        allergyNote: c.allergyNote ?? null,
        hairNote: c.hairNote ?? null,
        createdAt: toDate(c.createdAt),
        updatedAt: toDate(c.updatedAt),
      })),
      skipDuplicates: true,
    });
  }

  // 4. Order
  const orders = readSqliteTable('Order');
  if (orders.length > 0) {
    await prisma.order.createMany({
      data: orders.map((o) => ({
        id: o.id,
        userId: o.userId,
        clientId: o.clientId ?? null,
        clientName: o.clientName,
        clientPhone: o.clientPhone ?? null,
        title: o.title,
        serviceType: o.serviceType ?? '新娘全天跟妆',
        serviceDate: o.serviceDate,
        endDate: o.endDate ?? null,
        startTime: o.startTime,
        endTime: o.endTime,
        commuteMinutes: Number(o.commuteMinutes ?? 45),
        location: o.location ?? '',
        status: o.status ?? 'RESERVED',
        basePrice: Number(o.basePrice ?? 0),
        extraTotal: Number(o.extraTotal ?? 0),
        discount: Number(o.discount ?? 0),
        totalAmount: Number(o.totalAmount ?? 0),
        depositPaid: Number(o.depositPaid ?? 0),
        balanceDue: Number(o.balanceDue ?? 0),
        assistantName: o.assistantName ?? null,
        assistantFee: Number(o.assistantFee ?? 0),
        assistantPaid: toBool(o.assistantPaid),
        channelCommission: Number(o.channelCommission ?? 0),
        notes: o.notes ?? '',
        skinType: o.skinType ?? null,
        allergyNote: o.allergyNote ?? null,
        referenceImages: o.referenceImages ?? '[]',
        checklistJson: o.checklistJson ?? '[]',
        deletedAt: toNullableDate(o.deletedAt),
        createdAt: toDate(o.createdAt),
        updatedAt: toDate(o.updatedAt),
      })),
      skipDuplicates: true,
    });
  }

  // 5. OrderExtraItem
  const extraItems = readSqliteTable('OrderExtraItem');
  if (extraItems.length > 0) {
    await prisma.orderExtraItem.createMany({
      data: extraItems.map((e) => ({
        id: e.id,
        orderId: e.orderId,
        name: e.name,
        unitPrice: Number(e.unitPrice ?? 0),
        quantity: Number(e.quantity ?? 1),
        subtotal: Number(e.subtotal ?? 0),
      })),
      skipDuplicates: true,
    });
  }

  // 6. PaymentRecord
  const payments = readSqliteTable('PaymentRecord');
  if (payments.length > 0) {
    await prisma.paymentRecord.createMany({
      data: payments.map((p) => ({
        id: p.id,
        userId: p.userId,
        orderId: p.orderId,
        type: p.type,
        amount: Number(p.amount ?? 0),
        channel: p.channel ?? 'WECHAT',
        paidAt: toDate(p.paidAt),
        note: p.note ?? '',
      })),
      skipDuplicates: true,
    });
  }

  // 7. Expense
  const expenses = readSqliteTable('Expense');
  if (expenses.length > 0) {
    await prisma.expense.createMany({
      data: expenses.map((ex) => ({
        id: ex.id,
        userId: ex.userId,
        orderId: ex.orderId ?? null,
        category: ex.category,
        amount: Number(ex.amount ?? 0),
        incurredAt: toDate(ex.incurredAt),
        note: ex.note ?? '',
      })),
      skipDuplicates: true,
    });
  }

  // 8. BlockedDate
  const blockedDates = readSqliteTable('BlockedDate');
  if (blockedDates.length > 0) {
    await prisma.blockedDate.createMany({
      data: blockedDates.map((b) => ({
        id: b.id,
        userId: b.userId,
        date: b.date,
        reason: b.reason ?? '休息日',
        createdAt: toDate(b.createdAt),
      })),
      skipDuplicates: true,
    });
  }

  // 9. PackageTemplate
  const packages = readSqliteTable('PackageTemplate');
  if (packages.length > 0) {
    await prisma.packageTemplate.createMany({
      data: packages.map((pkg) => ({
        id: pkg.id,
        userId: pkg.userId,
        name: pkg.name,
        category: pkg.category ?? 'MAIN',
        price: Number(pkg.price ?? 0),
        defaultDurationMin: Number(pkg.defaultDurationMin ?? 360),
        description: pkg.description ?? '',
        addonsJson: pkg.addonsJson ?? '[]',
        createdAt: toDate(pkg.createdAt),
      })),
      skipDuplicates: true,
    });
  }

  // 10. CalendarReminder
  const reminders = readSqliteTable('CalendarReminder');
  if (reminders.length > 0) {
    await prisma.calendarReminder.createMany({
      data: reminders.map((r) => ({
        id: r.id,
        userId: r.userId,
        type: r.type ?? 'TASK',
        title: r.title,
        calendarType: r.calendarType ?? 'SOLAR',
        solarDate: r.solarDate,
        lunarMonth: r.lunarMonth !== null && r.lunarMonth !== undefined ? Number(r.lunarMonth) : null,
        lunarDay: r.lunarDay !== null && r.lunarDay !== undefined ? Number(r.lunarDay) : null,
        repeatType: r.repeatType ?? 'NONE',
        remindTime: r.remindTime ?? null,
        note: r.note ?? '',
        deletedAt: toNullableDate(r.deletedAt),
        createdAt: toDate(r.createdAt),
        updatedAt: toDate(r.updatedAt),
      })),
      skipDuplicates: true,
    });
  }

  // 11. Optional uploaded images directory -> UploadedFile table
  let uploadedCount = 0;
  if (uploadsDir && fs.existsSync(uploadsDir)) {
    const entries = fs.readdirSync(uploadsDir).filter((f) => !f.startsWith('.'));
    for (const filename of entries) {
      const fullPath = path.join(uploadsDir, filename);
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) continue;
      const data = fs.readFileSync(fullPath);
      await prisma.uploadedFile.upsert({
        where: { filename },
        update: {},
        create: {
          filename,
          mimeType: guessMimeType(filename),
          data,
          size: stat.size,
        },
      });
      uploadedCount++;
    }
  }

  // Verification summary
  const summary = [
    ['User', users.length, await prisma.user.count()],
    ['UserSession', sessions.length, await prisma.userSession.count()],
    ['Client', clients.length, await prisma.client.count()],
    ['Order', orders.length, await prisma.order.count()],
    ['OrderExtraItem', extraItems.length, await prisma.orderExtraItem.count()],
    ['PaymentRecord', payments.length, await prisma.paymentRecord.count()],
    ['Expense', expenses.length, await prisma.expense.count()],
    ['BlockedDate', blockedDates.length, await prisma.blockedDate.count()],
    ['PackageTemplate', packages.length, await prisma.packageTemplate.count()],
    ['CalendarReminder', reminders.length, await prisma.calendarReminder.count()],
    ['UploadedFile', uploadedCount, await prisma.uploadedFile.count()],
  ];

  console.log('\n✅ Migration Verification Summary (Table | SQLite | PostgreSQL):');
  for (const [name, src, dst] of summary) {
    const ok = Number(dst) >= Number(src) ? '✅' : '⚠️';
    console.log(`  ${ok} ${String(name).padEnd(18)} SQLite=${String(src).padStart(4)}  ->  PG=${String(dst).padStart(4)}`);
  }
}

main()
  .catch((err) => {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
