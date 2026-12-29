import type { Order, ScriptTemplate } from '@/types';

export const SCRIPT_CATEGORIES = ['全部', '询价', '试妆', '锁档', '出妆', '尾款', '售后'] as const;

export const DEFAULT_WECHAT_SCRIPTS: ScriptTemplate[] = [
  {
    id: 'sys-inquiry',
    category: '询价',
    title: '档期询价 · 空档回复',
    content:
      '小仙女你好呀 ✨ 查了一下 {{服务日期}} 目前还有空档哦～\n我是「{{工作室}}」，主打清透高级感新娘妆造，可以根据你的礼服与五官量身定制造型。\n方便发一下婚礼酒店和大概需要的造型套数吗？我发详细套餐报价单给你参考 💐',
  },
  {
    id: 'sys-trial',
    category: '试妆',
    title: '试妆邀约 · 到店贴士',
    content:
      '亲爱的 {{新娘姓名}}，期待和你的试妆见面 ✨\n📅 试妆时间：{{服务日期}} {{开始时间}}\n📍 地点：{{地点}}\n💡 小贴士：当天可以素颜做好基础保湿，带几张你心仪的妆造参考图和礼服照片过来，我们现场一起沟通最适合你的风格呀～',
  },
  {
    id: 'sys-lock',
    category: '锁档',
    title: '定金锁档 · 确认回执',
    content:
      '亲爱的 {{新娘姓名}}，定金 ¥{{已付}} 已收到，已为您专属锁定档期 ✨\n📅 服务日期：{{服务日期}}\n⏰ 到场时间：{{开始时间}} - {{结束时间}}\n💄 定制项目：{{妆型}}\n📍 出妆地点：{{地点}}\n💰 订单总额 ¥{{总额}}（待付尾款 ¥{{尾款}}）\n🔗 你的专属婚礼档期追踪页：{{追踪链接}}\n点开可随时查看倒计时、收款明细与妆前准备清单哦 💐',
  },
  {
    id: 'sys-eve',
    category: '出妆',
    title: '出妆前晚 · 温馨叮嘱',
    content:
      '亲爱的 {{新娘姓名}}，明天就是大喜的日子啦 ✨\n「{{工作室}}」提醒你今晚早点休息：\n1. 22:00 前敷一片补水面膜，睡前少喝水防浮肿；\n2. 头发洗净吹干，发根不要抹护发素或精油；\n3. 明天穿前开扣/宽领口上衣方便换装不蹭妆。\n明天 {{开始时间}} 我会准时到达「{{地点}}」，祝你拥有最闪耀的一天 🌷',
  },
  {
    id: 'sys-balance',
    category: '尾款',
    title: '温柔尾款 · 结算提醒',
    content:
      '亲爱的 {{新娘姓名}}，辛苦啦！今天的新娘造型真的太美啦 ✨\n这边核对一下本次「{{妆型}}」订单总额 ¥{{总额}}，此前已付 ¥{{已付}}，尚余尾款 ¥{{尾款}}。\n你方便的时候直接微信转账就好，新婚快乐、百年好合呀 💐',
  },
  {
    id: 'sys-review',
    category: '售后',
    title: '婚后返图 · 好评邀约',
    content:
      '亲爱的 {{新娘姓名}}，新婚快乐呀 🎉\n回顾 {{服务日期}} 那天你的妆容状态真的超绝！等摄影师出精修图后，方便的话可以发我几张留作纪念吗？如果觉得服务满意，也欢迎顺手帮「{{工作室}}」分享给身边备婚的闺蜜呀，比心 💖',
  },
];

export interface ScriptRenderContext {
  studioName?: string;
  order?: Partial<Order> | null;
  portalUrl?: string;
}

export function mergeUserScripts(stored?: ScriptTemplate[] | null): ScriptTemplate[] {
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  return DEFAULT_WECHAT_SCRIPTS.map((s) => ({ ...s }));
}

export function resolveWechatScript(content: string, ctx: ScriptRenderContext): string {
  const o = ctx.order;
  const studio = ctx.studioName || '晴记化妆室';
  const map: Record<string, string> = {
    '{{工作室}}': studio,
    '{{新娘姓名}}': o?.clientName || '亲爱的',
    '{{服务日期}}': o?.serviceDate
      ? `${o.serviceDate}${o.endDate && o.endDate !== o.serviceDate ? ` 至 ${o.endDate}` : ''}`
      : '预约日期',
    '{{开始时间}}': o?.startTime || '05:30',
    '{{结束时间}}': o?.endTime || '13:30',
    '{{妆型}}': o?.serviceType || o?.title || '新娘全天跟妆',
    '{{地点}}': o?.location || '待确认酒店地址',
    '{{总额}}': o?.totalAmount !== undefined ? String(Number(o.totalAmount).toFixed(0)) : '0',
    '{{已付}}': o?.depositPaid !== undefined ? String(Number(o.depositPaid).toFixed(0)) : '0',
    '{{尾款}}': o?.balanceDue !== undefined ? String(Number(o.balanceDue).toFixed(0)) : '0',
    '{{追踪链接}}': ctx.portalUrl || '（在订单详情中自动生成）',
  };
  let out = content;
  for (const [k, v] of Object.entries(map)) {
    out = out.split(k).join(v);
  }
  return out;
}
