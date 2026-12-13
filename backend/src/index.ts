import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';

import authRoutes from './routes/auth';
import calendarRoutes from './routes/calendar';
import orderRoutes from './routes/orders';
import statsRoutes from './routes/stats';
import expenseRoutes from './routes/expenses';
import packageRoutes from './routes/packages';
import clientRoutes from './routes/clients';
import publicRoutes from './routes/public';
import uploadRoutes from './routes/upload';
import reminderRoutes from './routes/reminders';
import inquiryRoutes from './routes/inquiries';
import adminRoutes from './routes/admin';
import { ensureInitialAdmin } from './lib/adminAuth';
import { prisma } from './lib/prisma';

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const IS_PROD = process.env.NODE_ENV === 'production';

// Trust reverse proxy (Render / Sealos / Nginx) so rate limits key on real client IP
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Restrictive CORS allowlist in production (never reflect arbitrary origins with credentials)
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server / native mobile requests with no Origin header
      if (!origin) return callback(null, true);
      if (!IS_PROD && allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(
  morgan('dev', {
    skip: (req) => req.originalUrl.includes('/auth/ping') || req.originalUrl.includes('/health'),
  })
);

const SAFE_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

// Uploaded images: serve from shared PostgreSQL first (syncs across Sealos + Cloud Run/HF), fallback to local disk
const uploadsDir = process.env.UPLOADS_DIR || path.join(__dirname, '../uploads');
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch {
  // Read-only / non-root container FS is fine because uploads are persisted in PostgreSQL
}
app.get('/uploads/:filename', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filename = path.basename(String(req.params.filename));
    const file = await prisma.uploadedFile.findUnique({ where: { filename } });
    if (file) {
      const safeMime = SAFE_IMAGE_MIMES.has(file.mimeType) ? file.mimeType : 'application/octet-stream';
      res.setHeader('Content-Type', safeMime);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(Buffer.from(file.data));
      return;
    }
  } catch (err) {
    console.error('Failed to read uploaded file from DB:', err);
  }
  next();
});
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    next();
  },
  express.static(uploadsDir)
);

// Health check (exempt from API rate limit for keep-alive monitors)
app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

// Global API rate limit (240 requests / min per IP)
app.use(
  '/api/v1',
  rateLimit({
    windowMs: 60 * 1000,
    max: 240,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: '请求过于频繁，请稍后再试' },
  })
);

// API v1 routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/calendar', calendarRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/stats', statsRoutes);
app.use('/api/v1/expenses', expenseRoutes);
app.use('/api/v1/packages', packageRoutes);
app.use('/api/v1/clients', clientRoutes);
app.use('/api/v1/public', publicRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/reminders', reminderRoutes);
app.use('/api/v1/inquiries', inquiryRoutes);
app.use('/api/v1/admin', adminRoutes);

// Standalone Super Admin Console SPA Hosting (/admin/* -> admin-frontend/dist)
const adminStaticDir = process.env.ADMIN_STATIC_DIR || path.join(__dirname, '../../admin-frontend/dist');
const adminIndexHtml = path.join(adminStaticDir, 'index.html');
if (fs.existsSync(adminIndexHtml)) {
  app.get('/admin/version.json', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    const vFile = path.join(adminStaticDir, 'version.json');
    if (fs.existsSync(vFile)) {
      res.sendFile(vFile);
    } else {
      res.status(404).json({ error: 'version not found' });
    }
  });
  app.use('/admin', express.static(adminStaticDir, { maxAge: '7d', index: false }));
  app.get(['/admin', '/admin/*'], (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(adminIndexHtml, { etag: false, lastModified: false });
  });
}

// Unified Production Static SPA Hosting (serves compiled Mobile Vue frontend on same origin)
const staticDir = process.env.STATIC_DIR || path.join(__dirname, '../../frontend/dist');
const indexHtml = path.join(staticDir, 'index.html');
if (fs.existsSync(indexHtml)) {
  app.get('/version.json', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    const vFile = path.join(staticDir, 'version.json');
    if (fs.existsSync(vFile)) {
      res.sendFile(vFile, { etag: false, lastModified: false });
    } else {
      res.status(404).json({ error: 'version not found' });
    }
  });
  app.get(['/', '/index.html'], (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(indexHtml, { etag: false, lastModified: false });
  });
  app.use(express.static(staticDir, { maxAge: '7d', index: false }));
  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/admin')) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(indexHtml, { etag: false, lastModified: false });
  });
}

// Global error handler (never leak raw DB/internal error messages in production)
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
  const safeMessage =
    err.code === 'LIMIT_FILE_SIZE'
      ? '图片大小不能超过 5MB'
      : status < 500 && err.message
        ? err.message
        : IS_PROD
          ? '服务器内部错误'
          : err.message || '服务器内部错误';
  res.status(status).json({ error: safeMessage });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✨ Makeup Studio API running at http://0.0.0.0:${PORT}`);
  ensureInitialAdmin().catch(() => {});

  // Optional built-in keep-alive pinger (e.g. Sealos Hangzhou pings Render every 10 min so Render never sleeps)
  const keepAliveUrl = process.env.KEEP_ALIVE_URL?.trim();
  if (keepAliveUrl) {
    const intervalMs = Math.max(60_000, Number(process.env.KEEP_ALIVE_INTERVAL_MS) || 10 * 60 * 1000);
    const pingPeer = async () => {
      try {
        const res = await fetch(keepAliveUrl, { signal: AbortSignal.timeout(30_000) });
        console.log(`💓 Keep-alive ping ${keepAliveUrl} -> ${res.status}`);
      } catch (err: any) {
        console.warn(`⚠️ Keep-alive ping failed (${keepAliveUrl}):`, err?.message || err);
      }
    };
    setTimeout(pingPeer, 15_000);
    setInterval(pingPeer, intervalMs);
  }
});
