import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { AuthRequest, requireAuth } from '../lib/auth';
import { prisma } from '../lib/prisma';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('仅支持上传图片文件'));
    }
  },
});

const router = Router();
router.use(requireAuth);

router.post('/', upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: '请选择要上传的图片' });
    return;
  }

  try {
    const ext = path.extname(req.file.originalname) || '.jpg';
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

    await prisma.uploadedFile.create({
      data: {
        filename,
        mimeType: req.file.mimetype || 'image/jpeg',
        data: req.file.buffer,
        size: req.file.size,
      },
    });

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
