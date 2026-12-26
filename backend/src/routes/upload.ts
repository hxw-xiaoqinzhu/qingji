import { Router, Response } from 'express';
import multer from 'multer';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { AuthRequest, requireAuth } from '../lib/auth';
import { prisma } from '../lib/prisma';
import { getSystemConfig } from '../lib/systemConfig';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

function detectImageType(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // GIF: GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return { mime: 'image/gif', ext: '.gif' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '上传图片过于频繁，请稍后再试' },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      const err: any = new Error('仅支持上传 JPG、PNG、WEBP 或 GIF 图片');
      err.status = 400;
      cb(err);
    }
  },
});

const router = Router();
router.use(requireAuth);

router.post('/', uploadLimiter, upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: '请选择要上传的图片' });
    return;
  }

  try {
    // Strictly verify actual file magic bytes (blocks disguised SVG/HTML/JS XSS uploads)
    const detected = detectImageType(req.file.buffer);
    if (!detected) {
      res.status(400).json({ error: '图片格式校验失败，仅支持 JPG、PNG、WEBP 或 GIF' });
      return;
    }

    const userId = req.user!.userId;
    const sysConfig = await getSystemConfig();
    const maxFiles = sysConfig.maxUploadFilesPerUser;
    const maxBytes = sysConfig.maxUploadMbPerUser * 1024 * 1024;

    const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${detected.ext}`;

    // Atomic per-user quota check + insert (prevents parallel upload TOCTOU quota bypass)
    const quotaExceeded = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
      const usage = await tx.uploadedFile.aggregate({
        where: { userId },
        _count: { id: true },
        _sum: { size: true },
      });
      if ((usage._count.id || 0) >= maxFiles || (usage._sum.size || 0) + req.file!.size > maxBytes) {
        return true;
      }
      await tx.uploadedFile.create({
        data: {
          userId,
          filename,
          mimeType: detected.mime,
          data: req.file!.buffer,
          size: req.file!.size,
        },
      });
      return false;
    });

    if (quotaExceeded) {
      res.status(413).json({ error: `图片存储配额已满（单账号上限 ${sysConfig.maxUploadMbPerUser}MB / ${maxFiles}张）` });
      return;
    }

    res.json({
      url: `/uploads/${filename}`,
      filename,
      size: req.file.size,
    });
  } catch (err) {
    console.error('Upload save error:', err);
    res.status(500).json({ error: '图片保存失败，请重试' });
  }
});

export default router;
