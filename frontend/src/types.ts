import type { AppThemeId } from '@/theme/themes';
export type { AppThemeId };

export interface ScriptTemplate {
  id: string;
  title: string;
  category: string;
  content: string;
}

export interface ChannelRoiItem {
  source: string;
  orderCount: number;
  clientCount: number;
  revenue: number;
  received: number;
  commission: number;
  netRevenue: number;
  avgOrderValue: number;
  sharePct: number;
}

export interface BridePrepItem {
  id: string;
  text: string;
  done: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  phone?: string | null;
  studioName: string;
  avatarUrl?: string | null;
  bio?: string | null;
  monthlyTarget: number;
  noticeTemplate: string;
  checklistTemplate: string[];
  scriptTemplates?: ScriptTemplate[];
  shareToken: string;
  calendarToken?: string | null;
  shortcutToken?: string | null;
  allowBookingInquiry?: boolean;
  theme?: AppThemeId;
  snowEnabled?: boolean;
  createdAt: string;
}

export interface UserSession {
  id: string;
  deviceId?: string | null;
  deviceInfo: string;
  deviceLabel?: string;
  ip: string;
  ipLocation?: string;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface OrderExtraItem {
  id?: string;
  name: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  type: 'DEPOSIT' | 'BALANCE' | 'REFERRAL';
  amount: number;
  channel: 'WECHAT' | 'ALIPAY' | 'BANK' | 'CASH';
  paidAt: string;
  note: string;
}

export type OrderStatus = 'RESERVED' | 'LOCKED' | 'COMPLETED' | 'SETTLED' | 'CANCELLED';

export interface Order {
  id: string;
  clientId?: string | null;
  clientName: string;
  clientPhone?: string | null;
  clientSource?: string | null;
  title: string;
  serviceType: string;
  serviceDate: string; // YYYY-MM-DD
  endDate?: string | null; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  commuteMinutes: number;
  location: string;
  status: OrderStatus;
  basePrice: number;
  extraTotal: number;
  discount: number;
  totalAmount: number;
  depositPaid: number;
  balanceDue: number;
  assistantName?: string | null;
  assistantFee: number;
  assistantPaid: boolean;
  channelCommission: number;
  notes: string;
  skinType?: string | null;
  allergyNote?: string | null;
  referenceImages: string[];
  checklist: ChecklistItem[];
  extraItems: OrderExtraItem[];
  payments?: PaymentRecord[];
  portalToken?: string | null;
  statusManuallySet?: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlockedDate {
  id: string;
  date: string;
  reason: string;
}

export interface CalendarReminder {
  id: string;
  type: 'TASK' | 'BIRTHDAY' | 'ANNIVERSARY';
  title: string;
  calendarType: 'SOLAR' | 'LUNAR';
  solarDate: string; // YYYY-MM-DD
  lunarMonth?: number | null;
  lunarDay?: number | null;
  repeatType: 'NONE' | 'YEARLY' | 'MONTHLY';
  remindTime?: string | null;
  note: string;
  deletedAt?: string | null;
  createdAt?: string;
}

export interface PackageAddon {
  id: string;
  name: string;
  price: number;
}

export interface PackageTemplate {
  id: string;
  name: string;
  category: 'MAIN' | 'EXTRA';
  price: number;
  defaultDurationMin: number;
  description: string;
  addons?: PackageAddon[];
}

export interface ClientItem {
  id: string;
  name: string;
  phone?: string | null;
  wechat?: string | null;
  source?: string | null;
  skinType?: string | null;
  allergyNote?: string | null;
  hairNote?: string | null;
  orderCount?: number;
  totalSpent?: number;
  receivedAmount?: number;
  pendingBalance?: number;
  lastServiceDate?: string | null;
  orders?: Order[];
  gallery?: Array<{
    url: string;
    orderId: string;
    serviceDate: string;
    serviceType: string;
  }>;
}

export interface AnnualRecapData {
  year: number;
  studioName: string;
  avatarUrl?: string | null;
  bio?: string;
  totalOrders: number;
  uniqueClients: number;
  workDays: number;
  totalRevenue: number;
  receivedAmount: number;
  netProfit: number;
  expenseTotal: number;
  busiestMonth: { month: number; count: number; revenue: number } | null;
  highestSingleOrder: { amount: number; serviceType: string; date: string } | null;
  earliestStartTime: string | null;
  topServiceType: { name: string; count: number } | null;
  topLocation: string | null;
  monthlyBreakdown: Array<{ month: number; count: number; revenue: number }>;
  personaTag: string;
  personaDesc: string;
}

export interface StatsOverview {
  year: number;
  month: number;
  mode: 'service_date' | 'cash_date';
  summary: {
    totalRevenue: number;
    monthlyTarget: number;
    targetProgress: number;
    receivedAmount: number;
    pendingBalance: number;
    expenseTotal: number;
    assistantAndCommission: number;
    netProfit: number;
    orderCount: number;
  };
  trend: Array<{
    month: string;
    label: string;
    revenue: number;
    received: number;
    count: number;
  }>;
  breakdown: Array<{
    name: string;
    value: number;
  }>;
  channelRoi?: ChannelRoiItem[];
  ledger: Array<{
    id: string;
    rawId: string;
    kind: 'INCOME' | 'EXPENSE';
    title: string;
    subtitle: string;
    amount: number;
    date: string;
    orderId?: string | null;
  }>;
}
