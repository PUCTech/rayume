"use client";

import { Container, SectionHead } from "@/components/site";
import { copy } from "@/lib/i18n";
import { useLang } from "../lang";
import { MONTHS, money, monthly, prices, total, type Currency } from "./plans";

const text = copy({
  en: {
    title: "The whole price list.",
    lead: (plus: string, pro: string) => `What you'd pay in total for each length, once. Each extra month takes ${plus} off every month of Plus, and ${pro} off every month of Pro.`,
    length: "Length",
    months: (n: number) => (n === 1 ? "1 month" : `${n} months`),
    each: (sum: string) => `${sum} a month`,
  },
  "pt-BR": {
    title: "A lista inteira de preços.",
    lead: (plus: string, pro: string) => `Quanto você pagaria no total por cada período, uma vez só. Cada mês a mais tira ${plus} de todos os meses do Plus e ${pro} de todos os do Pro.`,
    length: "Período",
    months: (n: number) => (n === 1 ? "1 mês" : `${n} meses`),
    each: (sum: string) => `${sum} por mês`,
  },
});

export function Ladder({ months, currency }: { months: number; currency: Currency }) {
  const lang = useLang();
  const t = text[lang];
  const show = (cents: number) => money(cents, currency, lang);
  return (
    <Container className="py-20 lg:py-28">
      <section aria-labelledby="ladder" className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
        <SectionHead id="ladder" title={t.title} lead={t.lead(show(prices.plus[currency].less), show(prices.pro[currency].less))} titleWidth="max-w-[14ch]" className="lg:col-span-5" />
        <table className="w-full self-start text-left lg:col-span-7">
          <thead>
            <tr className="border-b border-ink/10 text-[14px] text-ink/70">
              <th scope="col" className="w-[30%] pb-3 pl-3 font-normal sm:pl-5">{t.length}</th>
              <th scope="col" className="w-[35%] pb-3 font-normal">Plus</th>
              <th scope="col" className="w-[35%] pb-3 font-normal">Pro</th>
            </tr>
          </thead>
          <tbody>
            {MONTHS.map((n) => (
              <tr key={n} className={`border-b border-ink/10 transition-colors duration-300 motion-reduce:transition-none ${n === months ? "bg-tint" : ""}`}>
                <th scope="row" className="py-3.5 pl-3 text-[15px] font-medium sm:pl-5 sm:text-[16px]">{t.months(n)}</th>
                {(["plus", "pro"] as const).map((plan) => (
                  <td key={plan} className="py-3.5 pr-2 tabular-nums">
                    <span className="text-[15px] font-medium sm:text-[16px]">{show(total(plan, n, currency))}</span>
                    {n > 1 && <span className="block whitespace-nowrap text-[13px] text-ink/70 sm:text-[14px] sm:max-lg:ml-2.5 sm:max-lg:inline xl:ml-2.5 xl:inline">{t.each(show(monthly(plan, n, currency)))}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </Container>
  );
}
