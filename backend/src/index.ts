import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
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
import { prisma } from './lib/prisma';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(
  morgan('dev', {
    skip: (req) =>
      req.originalUrl.includes('/auth/ping') || req.originalUrl.includes('/auth/session-stream'),
  })
);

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
      res.setHeader('Content-Type', file.mimeType || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(Buffer.from(file.data));
      return;
    }
  } catch (err) {
    console.error('Failed to read uploaded file from DB:', err);
  }
  next();
});
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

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

// Unified Production Static SPA Hosting (serves compiled Vue frontend on same origin)
const staticDir = process.env.STATIC_DIR || path.join(__dirname, '../../frontend/dist');
const indexHtml = path.join(staticDir, 'index.html');
if (fs.existsSync(indexHtml)) {
  app.use(express.static(staticDir, { maxAge: '7d', index: false }));
  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(indexHtml);
  });
}

// Global error handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    error: err.message || '服务器内部错误',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✨ Makeup Studio API running at http://0.0.0.0:${PORT}`);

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
