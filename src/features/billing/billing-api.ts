import { api } from '@/lib/api';

/** Same limits as the server, which checks them again. */
export const MIN_TOP_UP = 10;
export const MAX_TOP_UP = 999999.99;
export const CREDITS_PER_USD = 50;

export type BillingRecord = {
  _id?: string;
  invoiceId?: string;
  providerId?: string;
  invoiceNumber?: string;
  description?: string;
  type?: string;
  status?: string;
  amount?: number;
  billingPeriodStart?: string;
  createdAt?: string;
  invoicePdfUrl?: string;
};

export type CreditTransaction = {
  _id: string;
  amount: number;
  settledAmount?: number;
  direction?: 'debit' | 'credit';
  reason: string;
  status?: string;
  balanceAfter?: number;
  createdAt: string;
};

export type CreditRange = '30' | '90' | 'all';

export const billingKeys = {
  all: ['billing'] as const,
  history: (range: CreditRange) => ['billing', 'history', range] as const,
};

/** Billing records plus the latest 50 credit transactions in the range. */
export function getBillingHistory(range: CreditRange) {
  const query =
    range === 'all' ? {} : { creditFrom: new Date(Date.now() - Number(range) * 86_400_000).toISOString(), creditTo: new Date().toISOString() };
  return api<{ billingHistory: BillingRecord[]; creditTransactions: CreditTransaction[] }>('payment/billing-history', { query });
}

export const creditsFor = (amount: number) => Math.floor((Math.round(amount * 100) * CREDITS_PER_USD) / 100);

export function isValidTopUp(amount: number) {
  const cents = Math.round(amount * 100);
  return Number.isFinite(amount) && amount >= MIN_TOP_UP && amount <= MAX_TOP_UP && Math.abs(amount * 100 - cents) < 0.001;
}

export const createTopUpCheckout = (amount: number) =>
  api<{ checkoutUrl: string }>('payment/top-up/create', { body: { amount } }).then((result) => result.checkoutUrl);

export const getCustomerPortalUrl = () =>
  api<{ customerPortalUrl: string }>('payment/portal').then((result) => result.customerPortalUrl);

export type BillingCycle = 'monthly' | 'yearly';

export type Plan = {
  id: string;
  /** Matches user.userPlan once subscribed. */
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  productIds: Record<BillingCycle, string>;
  /** `label` so npm run i18n collects them for translation. */
  features: { label: string }[];
  popular?: boolean;
};

/**
 * The live server's Polar products, as on the web pricing page
 * (gennit-app/components/pricing/page.tsx, plansProd). Keep them in step.
 */
export const PLANS: Plan[] = [
  {
    id: 'studio',
    name: 'Studio',
    monthlyPrice: 19,
    yearlyPrice: 190,
    productIds: { monthly: 'efd95591-37f9-4759-9664-332df51a2723', yearly: '881b3661-dcdf-4f7c-802d-5d1d67792b65' },
    features: [{ label: '1,200 credits per month' }, { label: '25 GB organization media storage' }, { label: 'HD & 4K image generation' }, { label: 'Video & ad creation' }],
  },
  {
    id: 'pro-studio',
    name: 'Pro Studio',
    monthlyPrice: 39,
    yearlyPrice: 390,
    productIds: { monthly: 'e6020f20-000e-4ca4-b9f2-69e1168cf5aa', yearly: 'ade34b2b-4e67-4d93-bd15-ef0ca62d7f8d' },
    features: [{ label: '2,000 credits per month' }, { label: '100 GB organization media storage' }, { label: 'Commercial video creation' }, { label: 'Priority support' }],
    popular: true,
  },
  {
    id: 'agency',
    name: 'Agency',
    monthlyPrice: 79,
    yearlyPrice: 790,
    productIds: { monthly: 'b70d97f1-7633-4139-abb3-e1d19abd8729', yearly: 'b4c7e616-e50e-4b34-9c07-55be1a485f53' },
    features: [{ label: '5,000 credits per month' }, { label: '500 GB organization media storage' }, { label: '4K ultra exports' }, { label: 'Team collaboration' }],
  },
];

export const SALES_EMAIL = 'sales@genit.com';

export const createSubscriptionCheckout = (productId: string) =>
  api<{ checkoutUrl: string }>('payment/sub/create', { body: { productId } }).then((result) => result.checkoutUrl);
