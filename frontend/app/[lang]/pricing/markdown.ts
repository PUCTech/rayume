import type { Lang } from "@/lib/i18n";
import { plansOnSale } from "@/lib/on-sale";
import { MONTHS, brl, monthly, plans, total, type Plan } from "./plans";
import { ownAi, pricing, questions } from "./words";

// The pricing page as Markdown, for AI tools (app/md)
export async function pricingMarkdown(lang: Lang) {
  const [t, ai, q, onSale] = [pricing[lang], ownAi[lang], questions[lang], await plansOnSale()];
  const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
  const plan = (p: Plan) => {
    const c = t.cards[p];
    const price = p === "free" ? t.zero : `${brl(monthly(p, 1))} ${t.perMonth}`;
    return [
      `## ${c.name}`,
      `${c.who} **${price}**${p === "free" || onSale ? "" : ` (${t.soon})`}`,
      list([...(c.base ? [c.base] : []), `${plans[p].resumes} ${t.resumes}`, `${plans[p].chat} ${t.chat}`, ...c.has, ...c.planned.map((x) => `${x} (${t.planned})`)]),
    ].join("\n\n");
  };
  const cell = (p: Plan, n: number) => `${brl(monthly(p, n))} ${t.perMonth} (${t.once(brl(total(p, n)))})`;
  const qs = onSale ? [q.qs[0], ...q.onSale] : q.qs;
  return [
    `# ${t.title}`,
    onSale ? t.leadOnSale : t.lead,
    ...(["free", "plus", "pro"] as const).map(plan),
    `## ${t.legend}`,
    [`| | ${t.cards.plus.name} | ${t.cards.pro.name} |`, "| --- | --- | --- |", ...MONTHS.map((n) => `| ${n} ${t.month(n)} | ${cell("plus", n)} | ${cell("pro", n)} |`)].join("\n"),
    ...(onSale ? [t.fine] : []),
    `## ${t.campus.name}`,
    `${t.campus.who} ${t.campus.price}.`,
    list(t.campus.has),
    `## ${ai.title}`,
    ai.lead,
    `## ${q.qTitle}`,
    ...qs.map(([ask, answer]) => `### ${ask}\n\n${answer}`),
  ].join("\n\n").replaceAll("\u00a0", " ") + "\n";
}
