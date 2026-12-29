import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import compression from 'compression';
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
import { getSystemConfig } from './lib/systemConfig';

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const IS_PROD = process.env.NODE_ENV === 'production';

// Trust reverse proxy (Render / Sealos / Nginx) so rate limits key on real client IP
app.set('trust proxy', 1);

app.use(compression());
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'no-referrer' },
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

// Prevent any stray unhandled promise rejection from crashing Node 20 runtime
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

app.use(express.json({ limit: '1mb' }));
morgan.token('safe-url', (req: Request) =>
  req.originalUrl.replace(/(\/api\/v1\/public\/calendar\/)[^/?\s]+/i, '$1[REDACTED]')
);
app.use(
  morgan(':method :safe-url :status :response-time ms - :res[content-length]', {
    skip: (req) => req.originalUrl.includes('/auth/ping') || req.originalUrl.includes('/health'),
  })
);

const SAFE_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const uploadsReadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '图片访问过于频繁，请稍后再试' },
});

// Uploaded images: serve from shared PostgreSQL first (syncs across Sealos + Cloud Run/HF), fallback to local disk
const uploadsDir = process.env.UPLOADS_DIR || path.join(__dirname, '../uploads');
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch {
  // Read-only / non-root container FS is fine because uploads are persisted in PostgreSQL
}
app.head('/uploads/:filename', uploadsReadLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filename = path.basename(String(req.params.filename));
    const meta = await prisma.uploadedFile.findUnique({
      where: { filename },
      select: { mimeType: true, size: true },
    });
    if (meta) {
      const safeMime = SAFE_IMAGE_MIMES.has(meta.mimeType) ? meta.mimeType : 'application/octet-stream';
      res.setHeader('Content-Type', safeMime);
      res.setHeader('Content-Length', String(meta.size));
      res.setHeader('ETag', `"${filename}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.status(200).end();
      return;
    }
  } catch (err) {
    console.error('Failed to stat uploaded file from DB:', err);
  }
  next();
});
app.get('/uploads/:filename', uploadsReadLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filename = path.basename(String(req.params.filename));
    const etag = `"${filename}"`;
    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }
    const file = await prisma.uploadedFile.findUnique({ where: { filename } });
    if (file) {
      const safeMime = SAFE_IMAGE_MIMES.has(file.mimeType) ? file.mimeType : 'application/octet-stream';
      res.setHeader('Content-Type', safeMime);
      res.setHeader('ETag', etag);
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
  uploadsReadLimiter,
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

// iOS Web Clip Configuration Profile (.mobileconfig) for native Home Screen App install
// Direct access triggers iOS system "已下载描述文件" prompt -> Settings -> Install Profile
let cachedAppIconBase64: string | null = null;
function getAppIconBase64(): string {
  if (cachedAppIconBase64 !== null) return cachedAppIconBase64;
  const candidates = [
    path.join(process.env.STATIC_DIR || path.join(__dirname, '../../frontend/dist'), 'apple-touch-icon.png'),
    path.join(__dirname, '../../frontend/public/apple-touch-icon.png'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const b64 = fs.readFileSync(p).toString('base64');
        cachedAppIconBase64 = b64.replace(/(.{76})/g, '$1\n');
        return cachedAppIconBase64;
      }
    } catch {
      // try next candidate
    }
  }
  cachedAppIconBase64 = '';
  return '';
}

function escapeXml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const mobileconfigLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '下载过于频繁，请稍后再试' },
});

app.get('/profile.mobileconfig', mobileconfigLimiter, (req: Request, res: Response) => {
  const configuredOrigin = (process.env.PUBLIC_APP_ORIGIN || '').trim().replace(/\/+$/, '');
  let appUrl = 'https://qingji.onrender.com/';
  if (configuredOrigin && /^https?:\/\/[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(configuredOrigin)) {
    appUrl = `${configuredOrigin}/`;
  } else {
    const rawHost = String(req.get('host') || '').split(',')[0].trim().toLowerCase();
    const hostNoPort = rawHost.replace(/:\d{1,5}$/, '');
    const isExactLocal = hostNoPort === 'localhost' || hostNoPort === '127.0.0.1';
    const isTrustedHost =
      isExactLocal ||
      hostNoPort === 'qingji.onrender.com' ||
      hostNoPort.endsWith('.onrender.com') ||
      hostNoPort.endsWith('.sealosgzg.site') ||
      hostNoPort.endsWith('.cloud.sealos.io') ||
      allowedOrigins.some((o) => {
        try {
          return new URL(o).hostname.toLowerCase() === hostNoPort;
        } catch {
          return false;
        }
      });
    const safeHost = isTrustedHost && /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : 'qingji.onrender.com';
    const rawProto = String(req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim().toLowerCase();
    const proto = rawProto === 'http' && isExactLocal ? 'http' : 'https';
    appUrl = `${proto}://${safeHost}/`;
  }
  const iconB64 = getAppIconBase64();
  const iconBlock = iconB64
    ? `      <key>Icon</key>\n      <data>\n${iconB64}\n      </data>\n`
    : '';

  const mobileconfigXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
${iconBlock}      <key>IgnoreManifestScope</key>
      <true/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>晴记</string>
      <key>PayloadDescription</key>
      <string>将「晴记」美妆档期手账添加至主屏幕，点击图标即可全屏独立运行。</string>
      <key>PayloadDisplayName</key>
      <string>晴记</string>
      <key>PayloadIdentifier</key>
      <string>com.qingji.studio.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>9E4B2F10-6C8A-4D73-B9F5-2A7E18C4D601</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${escapeXml(appUrl)}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>安装此描述文件后，将在主屏幕生成「晴记」美妆档期手账应用图标，享受全屏原生体验。</string>
  <key>PayloadDisplayName</key>
  <string>晴记 APP</string>
  <key>PayloadIdentifier</key>
  <string>com.qingji.studio.profile</string>
  <key>PayloadOrganization</key>
  <string>晴记 Studio</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>4C8F1A22-91D4-47E0-8B53-7F6E3D29A102</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;

  res.setHeader('Content-Type', 'application/x-apple-aspen-config');
  res.setHeader('Content-Disposition', 'attachment; filename="qingji.mobileconfig"');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.send(Buffer.from(mobileconfigXml, 'utf8'));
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

// Prevent browsers/proxies from caching private API responses & enforce backend maintenance mode
app.use('/api/v1', async (req: Request, res: Response, next: NextFunction) => {
  if (!req.path.startsWith('/public/') && req.path !== '/auth/site-status' && req.path !== '/admin/appearance') {
    res.setHeader('Cache-Control', 'no-store');
  }
  if (
    req.path === '/health' ||
    req.path === '/auth/site-status' ||
    req.path.startsWith('/admin')
  ) {
    next();
    return;
  }
  try {
    const cfg = await getSystemConfig();
    if (cfg.maintenanceMode) {
      res.status(503).json({
        code: 'MAINTENANCE_MODE',
        error: cfg.maintenanceMessage || '系统正在例行升级维护中，请稍后再试',
      });
      return;
    }
  } catch {
    // non-fatal
  }
  next();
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
  app.get('/sw.js', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    const swFile = path.join(staticDir, 'sw.js');
    if (fs.existsSync(swFile)) {
      res.sendFile(swFile, { etag: false, lastModified: false });
    } else {
      res.status(404).end();
    }
  });
  app.get(['/', '/index.html'], (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(indexHtml, { etag: false, lastModified: false });
  });
  // Unhashed theme illustrations & collector badges must revalidate immediately
  app.use(
    '/themes',
    express.static(path.join(staticDir, 'themes'), {
      maxAge: 0,
      etag: true,
      lastModified: true,
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      },
    })
  );
  app.use(
    '/badges',
    express.static(path.join(staticDir, 'badges'), {
      maxAge: 0,
      etag: true,
      lastModified: true,
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      },
    })
  );
  // Content-hashed Vite JS/CSS chunks can be cached aggressively
  app.use(
    '/assets',
    express.static(path.join(staticDir, 'assets'), {
      maxAge: '30d',
      immutable: true,
    })
  );
  app.use(express.static(staticDir, { maxAge: '1h', index: false }));
  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (
      req.path.startsWith('/api/') ||
      req.path.startsWith('/uploads/') ||
      req.path.startsWith('/admin') ||
      req.path === '/profile.mobileconfig'
    ) {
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
  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && (err as any).status === 400)) {
    res.status(400).json({ error: '请求体 JSON 格式错误' });
    return;
  }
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
