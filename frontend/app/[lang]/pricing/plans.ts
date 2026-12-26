// The prices (docs/direction.md, Money): one payment for the months chosen, and each extra month takes `less` off the
// price of every month. Only for show: the API charges its own (backend/src/backend/billing.py), and a test there
// fails when the two differ. In cents, so the maths stays exact.
export const MONTHS = [1, 2, 3, 4, 5, 6] as const;
export const plans = {
  free: { resumes: 10, chat: 50, base: 0, less: 0 },
  plus: { resumes: 100, chat: 400, base: 2490, less: 100 },
  pro: { resumes: 300, chat: 1000, base: 4990, less: 200 },
} as const;
// what a Pro costs at the least, however much Plus is left to take off it
export const LEAST = 100;
export type Plan = keyof typeof plans;

export const monthly = (plan: Plan, months: number) => plans[plan].base - plans[plan].less * (months - 1);
// months added to the `had` someone already has cost what they would have if all were bought together
const whole = (plan: Plan, n: number) => monthly(plan, Math.min(n, MONTHS.length)) * n;
export const total = (plan: Plan, months: number, had = 0) => whole(plan, had + months) - whole(plan, had);
export const saved = (plan: Plan, months: number, had = 0) => plans[plan].base * months - total(plan, months, had);

// reais in both languages: the plans are priced in Brazil
export const brl = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
