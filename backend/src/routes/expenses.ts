import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import dayjs from 'dayjs';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../lib/auth';
import { safeClientIp } from '../lib/securityUtils';
import { logSecurityEvent } from '../lib/securityLock';

const router = Router();

const VALID_CATEGORIES = ['耗材采购', '交通打车', '助理费用', '推广返点', '工作室杂费', '其他'] as const;

const shortcutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '快捷记账请求过于频繁，请稍后再试' },
});

const CATEGORY_KEYWORDS: Array<{ category: (typeof VALID_CATEGORIES)[number]; words: string[] }> = [
  {
    category: '交通打车',
    words: ['滴滴', '高德', '打车', '出行', '出租车', '曹操', 't3', '享道', '花小猪', '地铁', '公交', '12306', '铁路', '停车', '加油', '高速', 'etc', '中石化', '中石油', '航空', '机票'],
  },
  {
    category: '耗材采购',
    words: ['化妆', '美妆', '丝芙兰', '屈臣氏', '淘宝', '天猫', '拼多多', '京东', '粉底', '睫毛', '发卡', '头饰', '假发', '刷具', '美瞳', '棉签', '湿巾', '彩妆', '护肤', '药妆', '抖音商城', '唯品会', '得物'],
  },
  {
    category: '助理费用',
    words: ['助理', '跟妆', '劳务', '兼职', '工资', '补贴'],
  },
  {
    category: '推广返点',
    words: ['推广', '小红书', '薯条', '巨量', '投流', '广告', '返点', '佣金', '婚庆', '摄影', '介绍费'],
  },
  {
    category: '工作室杂费',
    words: ['物业', '水电', '房租', '电费', '水费', '宽带', '咖啡', '奶茶', '星巴克', '瑞幸', '霸王茶姬', '喜茶', '美团', '饿了么', '外卖', '超市', '便利店', '快递', '顺丰', '圆通', '中通', '打印', '鲜花', '盒马'],
  },
];

const BOILERPLATE_RE =
  /^(支付成功|付款成功|已支付|交易成功|支付完成|完成|返回商家|关闭|微信支付|支付宝|账单详情|支付方式|付款方式|零钱|零钱通|花呗|余额宝|余额|亲情卡|摇一摇|有优惠|立减|查看账单|商家小程序|收款方|付款给|商品|全部|更多|5g|4g|wifi|\d{1,2}:\d{2}|\d{1,3}%|[¥￥\-\+\d,.\s元]+)$/i;

function parseAmountFromText(rawText: string): number | null {
  const text = rawText.replace(/，/g, ',').replace(/。/g, '.');
  const patterns = [
    /[¥￥]\s*[-−–—]?\s*(\d{1,7}(?:,\d{3})*(?:\.\d{1,2})?)/,
    /RMB\s*[-−–—]?\s*(\d{1,7}(?:,\d{3})*(?:\.\d{1,2})?)/i,
    // iOS OCR occasionally misreads WeChat Pay's bold "¥" as "Y" before digits
    /(?:^|\s)[Y¥￥]\s*(\d{1,7}(?:,\d{3})*\.\d{1,2})(?:\s|$)/m,
    /(?:^|\s)[-−–—]\s*(\d{1,7}(?:,\d{3})*\.\d{1,2})(?:\s|$)/m,
    /(\d{1,7}(?:,\d{3})*(?:\.\d{1,2})?)\s*元/,
    /^\s*(\d{1,7}(?:,\d{3})*\.\d{1,2})\s*$/m,
    /(?:支付成功|付款成功|已支付|实付|合计|金额)[\s\S]{0,40}?(?:^|\s)(\d{1,6}(?:\.\d{1,2})?)(?:\s|$)/m,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) {
      const val = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val > 0 && val <= 10_000_000) {
        return Number(val.toFixed(2));
      }
    }
  }
  return null;
}

function detectPayChannel(rawText: string): string {
  const lower = rawText.toLowerCase();
  if (lower.includes('支付宝') || lower.includes('花呗') || lower.includes('余额宝') || lower.includes('alipay')) {
    return '支付宝';
  }
  if (lower.includes('微信') || lower.includes('零钱') || lower.includes('wechat')) {
    return '微信支付';
  }
  return '';
}

function extractMerchant(rawText: string): string {
  const explicit = rawText.match(/(?:付款给|收款方|商户名称|商品名称|向)[：:\s]*([^\n\r]{2,32})/);
  if (explicit?.[1]) {
    return explicit[1].trim().slice(0, 32);
  }
  const lines = rawText
    .split(/[\r\n]+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2 && l.length <= 40);

  for (const line of lines) {
    if (BOILERPLATE_RE.test(line)) continue;
    if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(line)) continue;
    if (/银行|信用卡|储蓄卡|积分|优惠券|立减金|客服|投诉/.test(line)) continue;
    return line.slice(0, 32);
  }
  return '';
}

function inferCategory(text: string): (typeof VALID_CATEGORIES)[number] {
  const lower = text.toLowerCase();
  for (const rule of CATEGORY_KEYWORDS) {
    if (rule.words.some((w) => lower.includes(w))) {
      return rule.category;
    }
  }
  return '其他';
}

/**
 * iPhone Shortcuts (快捷指令) one-tap / back-tap expense reporting endpoint.
 * Authenticates via dedicated `X-Shortcut-Token` header (never JWT or public shareToken).
 * Supports both:
 *  - Mode A (Auto OCR): { rawText: "<iOS Extract Text from Screenshot>", category?, note?, incurredAt? }
 *  - Mode B (Direct):   { amount: 36.8, category: "交通打车", note: "滴滴出行", incurredAt? }
 */
router.post('/shortcut', shortcutLimiter, async (req: Request, res: Response) => {
  try {
    const token = String(req.headers['x-shortcut-token'] || req.body?.token || '').trim();
    if (!token || token.length < 20) {
      const msg = '❌ 缺少快捷指令密钥，请检查请求头 X-Shortcut-Token';
      res.status(401).json({ ok: false, error: msg, message: msg });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { shortcutToken: token },
      select: { id: true, disabled: true },
    });
    if (!user || user.disabled) {
      if (!user) {
        void logSecurityEvent({
          scope: 'USER_LOGIN',
          account: 'shortcut_token',
          eventType: 'LOGIN_FAILED',
          ip: safeClientIp(req),
          detail: '快捷记账使用无效 X-Shortcut-Token',
        });
      }
      const msg = user?.disabled
        ? '❌ 该账号已被管理员禁用，请联系管理员'
        : '❌ 快捷指令密钥无效，请在「晴记 → 工作室」重新复制';
      res.status(user?.disabled ? 403 : 401).json({ ok: false, error: msg, message: msg });
      return;
    }

    const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.slice(0, 4000) : '';
    const explicitAmount = req.body?.amount !== undefined && req.body?.amount !== '' ? Number(req.body.amount) : NaN;
    const amount = Number.isFinite(explicitAmount) && explicitAmount > 0 ? Number(explicitAmount.toFixed(2)) : parseAmountFromText(rawText);

    if (!amount || amount <= 0 || amount > 10_000_000) {
      console.warn(`Shortcut OCR miss: rawTextLen=${rawText.length}, keys=${Object.keys(req.body || {}).join(',')}`);
      const msg = !rawText.trim()
        ? '❌ 未收到截屏文字，请检查请求体 JSON 字段 rawText 是否绑定「图像中的文本」'
        : '❌ 未识别到有效金额，请确保截图包含微信/支付宝支付金额';
      res.status(400).json({ ok: false, error: msg, message: msg });
      return;
    }

    const channel = detectPayChannel(rawText);
    const merchant = extractMerchant(rawText);
    const explicitNote = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

    let note = explicitNote;
    if (!note) {
      if (merchant && channel) note = `${merchant}（${channel}）`;
      else if (merchant) note = merchant;
      else if (channel) note = `${channel}快捷记账`;
      else note = '快捷指令记账';
    }
    note = note.slice(0, 200);

    const rawCategory = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const category = (VALID_CATEGORIES as readonly string[]).includes(rawCategory)
      ? rawCategory
      : inferCategory(`${note} ${rawText}`);

    const parsedShortcutDate = req.body?.incurredAt
      ? /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.incurredAt))
        ? dayjs(`${req.body.incurredAt}T12:00:00`)
        : dayjs(req.body.incurredAt)
      : dayjs();
    const incurredAt = parsedShortcutDate.isValid() ? parsedShortcutDate.toDate() : new Date();

    // 60-second deduplication guard (prevents accidental double back-tap duplicate entries)
    const recentDup = await prisma.expense.findFirst({
      where: {
        userId: user.id,
        amount,
        note,
        incurredAt: { gte: new Date(Date.now() - 60 * 1000) },
      },
      orderBy: { incurredAt: 'desc' },
    });

    if (recentDup) {
      res.json({
        ok: true,
        deduplicated: true,
        expense: recentDup,
        message: `⚠️ 刚刚已记过这笔 ¥${amount.toFixed(2)}（${recentDup.category}），已自动防重`,
      });
      return;
    }

    const expense = await prisma.expense.create({
      data: {
        userId: user.id,
        category,
        amount,
        incurredAt,
        note,
      },
    });

    res.status(201).json({
      ok: true,
      deduplicated: false,
      expense,
      message: `✅ 已记账：${category} ¥${amount.toFixed(2)}（${note}）`,
    });
  } catch (err) {
    console.error('Shortcut expense error:', err);
    const msg = '❌ 快捷记账上报失败，请稍后重试';
    res.status(500).json({ ok: false, error: msg, message: msg });
  }
});

// All standard routes below require JWT authentication
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const expenses = await prisma.expense.findMany({
      where: {
        userId: req.user!.userId,
        OR: [{ orderId: null }, { order: { deletedAt: null } }],
      },
      orderBy: { incurredAt: 'desc' },
    });
    res.json({ expenses });
  } catch (err) {
    console.error('List expenses error:', err);
    res.status(500).json({ error: '获取支出记录失败' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { category, amount, incurredAt, note = '', orderId } = req.body;
    const numAmount = Number(amount);
    if (!category || !Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 10_000_000) {
      res.status(400).json({ error: '请填写有效的支出分类与金额' });
      return;
    }

    // Prevent cross-tenant IDOR & soft-deleted order links
    let verifiedOrderId: string | null = null;
    if (orderId) {
      const ownOrder = await prisma.order.findFirst({
        where: { id: String(orderId), userId: req.user!.userId, deletedAt: null },
        select: { id: true },
      });
      if (!ownOrder) {
        res.status(404).json({ error: '关联订单不存在' });
        return;
      }
      verifiedOrderId = ownOrder.id;
    }

    const parsedDate = incurredAt
      ? /^\d{4}-\d{2}-\d{2}$/.test(String(incurredAt))
        ? dayjs(`${incurredAt}T12:00:00`)
        : dayjs(incurredAt)
      : dayjs();
    if (!parsedDate.isValid()) {
      res.status(400).json({ error: '支出日期格式无效' });
      return;
    }

    const expense = await prisma.expense.create({
      data: {
        userId: req.user!.userId,
        orderId: verifiedOrderId,
        category: String(category).trim().slice(0, 40),
        amount: Number(numAmount.toFixed(2)),
        incurredAt: parsedDate.toDate(),
        note: String(note || '').trim().slice(0, 500),
      },
    });
    res.status(201).json({ expense });
  } catch {
    res.status(500).json({ error: '记录支出失败' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const existing = await prisma.expense.findFirst({
      where: { id: String(req.params.id), userId },
    });
    if (!existing) {
      res.status(404).json({ error: '支出记录不存在' });
      return;
    }

    const { category, amount, incurredAt, note } = req.body || {};
    const data: Record<string, any> = {};
    if (category !== undefined) {
      const c = String(category).trim().slice(0, 40);
      if (!c) {
        res.status(400).json({ error: '支出分类不能为空' });
        return;
      }
      data.category = c;
    }
    if (amount !== undefined) {
      const numAmount = Number(amount);
      if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 10_000_000) {
        res.status(400).json({ error: '支出金额必须大于 0' });
        return;
      }
      data.amount = Number(numAmount.toFixed(2));
    }
    if (incurredAt !== undefined) {
      const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(incurredAt))
        ? dayjs(`${incurredAt}T12:00:00`)
        : dayjs(incurredAt);
      if (!parsedDate.isValid()) {
        res.status(400).json({ error: '支出日期格式无效' });
        return;
      }
      data.incurredAt = parsedDate.toDate();
    }
    if (note !== undefined) {
      data.note = String(note || '').trim().slice(0, 500);
    }

    const expense = await prisma.expense.update({
      where: { id: existing.id },
      data,
    });
    res.json({ expense });
  } catch (err) {
    console.error('Update expense error:', err);
    res.status(500).json({ error: '更新支出记录失败' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const id = String(req.params.id);
    await prisma.$transaction(async (tx) => {
      const existing = await tx.expense.findFirst({ where: { id, userId } });
      if (!existing) return;
      await tx.expense.delete({ where: { id: existing.id } });
      // If deleting a settled assistant-fee expense linked to an order, restore assistantPaid=false so cost isn't lost
      if (existing.orderId && existing.category === '助理费用') {
        const remaining = await tx.expense.count({
          where: { userId, orderId: existing.orderId, category: '助理费用' },
        });
        if (remaining === 0) {
          await tx.order.updateMany({
            where: { id: existing.orderId, userId },
            data: { assistantPaid: false },
          });
        }
      }
    });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete expense error:', err);
    res.status(500).json({ error: '删除支出记录失败' });
  }
});

export default router;
