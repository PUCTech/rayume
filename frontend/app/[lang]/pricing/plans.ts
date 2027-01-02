import type { Lang } from "@/lib/i18n";

// The prices (docs/direction.md, Money): one payment for the months chosen, and each extra month takes `less` off the
// price of every month. Only for show: the API charges its own (backend/src/backend/billing.py), and a test there
// fails when the two differ. In cents, so the maths stays exact.
export const MONTHS = [1, 2, 3, 4, 5, 6] as const;
export const plans = {
  free: { resumes: 10, chat: 50 },
  plus: { resumes: 100, chat: 400 },
  pro: { resumes: 300, chat: 1000 },
} as const;
export type Currency = "brl" | "eur" | "usd";
export const prices = {
  free: { brl: { base: 0, less: 0 }, eur: { base: 0, less: 0 }, usd: { base: 0, less: 0 } },
  plus: { brl: { base: 2490, less: 100 }, eur: { base: 999, less: 40 }, usd: { base: 999, less: 40 } },
  pro: { brl: { base: 4990, less: 200 }, eur: { base: 1999, less: 80 }, usd: { base: 1999, less: 80 } },
} as const;
// what a Pro costs at the least, however much Plus is left to take off it
export const LEAST = 100;
export type Plan = keyof typeof plans;

export const monthly = (plan: Plan, months: number, currency: Currency) => prices[plan][currency].base - prices[plan][currency].less * (months - 1);
// months added to the `had` someone already has cost what they would have if all were bought together
const whole = (plan: Plan, n: number, currency: Currency) => monthly(plan, Math.min(n, MONTHS.length), currency) * n;
export const total = (plan: Plan, months: number, currency: Currency, had = 0) => whole(plan, had + months, currency) - whole(plan, had, currency);
export const saved = (plan: Plan, months: number, currency: Currency, had = 0) => prices[plan][currency].base * months - total(plan, months, currency, had);

export const money = (cents: number, currency: Currency, lang: Lang) =>
  new Intl.NumberFormat(currency === "brl" || lang === "pt-BR" ? "pt-BR" : "en-CA", { style: "currency", currency, minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
