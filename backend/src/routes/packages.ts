import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../lib/auth';
import { safeMoney, safeShortStr } from '../lib/securityUtils';

const router = Router();
router.use(requireAuth);

interface PackageAddon {
  id: string;
  name: string;
  price: number;
}

function normalizeAddons(raw: unknown): PackageAddon[] {
  if (!Array.isArray(raw)) return [];
  const out: PackageAddon[] = [];
  for (let idx = 0; idx < raw.length && out.length < 40; idx++) {
    const item = raw[idx];
    if (!item || typeof item !== 'object') continue;
    const name = safeShortStr((item as any).name, 80);
    if (!name) continue;
    const id = safeShortStr((item as any).id, 64) || `addon-${Date.now()}-${idx}`;
    out.push({ id, name, price: safeMoney((item as any).price, 0, 10_000_000) });
  }
  return out;
}

function parseAddonsJson(raw?: string | null): PackageAddon[] {
  if (!raw) return [];
  try {
    return normalizeAddons(JSON.parse(raw));
  } catch {
    return [];
  }
}

function serializePackage(pkg: any) {
  return {
    id: pkg.id,
    name: pkg.name,
    category: pkg.category,
    price: pkg.price,
    defaultDurationMin: pkg.defaultDurationMin,
    description: pkg.description,
    addons: parseAddonsJson(pkg.addonsJson),
    createdAt: pkg.createdAt,
  };
}

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const packages = await prisma.packageTemplate.findMany({
      where: { userId: req.user!.userId },
      orderBy: [{ createdAt: 'desc' }],
    });
    res.json({ packages: packages.map(serializePackage) });
  } catch (err) {
    console.error('List packages error:', err);
    res.status(500).json({ error: '加载套餐列表失败' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, category = 'MAIN', price, defaultDurationMin = 360, description = '', addons } = req.body || {};
    const cleanName = safeShortStr(name, 80);
    if (!cleanName || price === undefined || !Number.isFinite(Number(price)) || Number(price) < 0) {
      res.status(400).json({ error: '请填写有效的套餐名称与非负价格' });
      return;
    }
    const durRaw = Number(defaultDurationMin);
    const safeDur = Number.isFinite(durRaw) && durRaw >= 0 ? Math.min(1440 * 7, Math.trunc(durRaw)) : 360;
    const cleanAddons = normalizeAddons(addons);
    const pkg = await prisma.packageTemplate.create({
      data: {
        userId: req.user!.userId,
        name: cleanName,
        category: category === 'EXTRA' ? 'EXTRA' : 'MAIN',
        price: safeMoney(price, 0, 10_000_000),
        defaultDurationMin: safeDur,
        description: safeShortStr(description, 600),
        addonsJson: JSON.stringify(cleanAddons),
      },
    });
    res.status(201).json({ package: serializePackage(pkg) });
  } catch (err) {
    console.error('Create package error:', err);
    res.status(500).json({ error: '创建套餐失败' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.packageTemplate.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    if (!existing) {
      res.status(404).json({ error: '套餐不存在' });
      return;
    }
    const { name, category, price, defaultDurationMin, description, addons } = req.body || {};
    const data: Record<string, any> = {};
    if (name !== undefined) {
      const cleanName = safeShortStr(name, 80);
      if (!cleanName) {
        res.status(400).json({ error: '套餐名称不能为空' });
        return;
      }
      data.name = cleanName;
    }
    if (category !== undefined) data.category = category === 'EXTRA' ? 'EXTRA' : 'MAIN';
    if (price !== undefined) {
      if (!Number.isFinite(Number(price)) || Number(price) < 0) {
        res.status(400).json({ error: '套餐价格不能为负数' });
        return;
      }
      data.price = safeMoney(price, 0, 10_000_000);
    }
    if (defaultDurationMin !== undefined) {
      const durRaw = Number(defaultDurationMin);
      data.defaultDurationMin = Number.isFinite(durRaw) && durRaw >= 0 ? Math.min(1440 * 7, Math.trunc(durRaw)) : existing.defaultDurationMin;
    }
    if (description !== undefined) data.description = safeShortStr(description, 600);
    if (addons !== undefined) data.addonsJson = JSON.stringify(normalizeAddons(addons));

    const pkg = await prisma.packageTemplate.update({
      where: { id: existing.id },
      data,
    });
    res.json({ package: serializePackage(pkg) });
  } catch (err) {
    console.error('Update package error:', err);
    res.status(500).json({ error: '更新套餐失败' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.packageTemplate.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete package error:', err);
    res.status(500).json({ error: '删除套餐失败' });
  }
});

export default router;
