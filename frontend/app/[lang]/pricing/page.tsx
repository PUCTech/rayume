import { Section, SectionHead } from "@/components/site";
import { plansOnSale } from "@/lib/on-sale";
import { legal } from "../legal/info";
import { shareIn } from "../share";
import { getLang } from "../server-lang";
import { Questions } from "../(home)/sections/questions";
import { OwnAi } from "./own-ai";
import { Pricing } from "./picker";
import { regionCurrency } from "./region";
import { questions as text } from "./words";

const soon = shareIn({
  en: ["Pricing · Rayume", "Rayume is free. See what Plus and Pro will cost, by the month and with no subscription."],
  "pt-BR": ["Preços · Rayume", "O Rayume é grátis. Veja quanto vão custar o Plus e o Pro, por mês e sem assinatura."],
});
const open = shareIn({
  en: ["Pricing · Rayume", "Every feature is free. Plus and Pro tailor more resumes a month, paid once for the months you need, with no subscription."],
  "pt-BR": ["Preços · Rayume", "Todas as funções são grátis. O Plus e o Pro adaptam mais currículos por mês, pagos uma vez pelos meses que você precisar, sem assinatura."],
});
export const generateMetadata = async () => ((await plansOnSale()) ? open() : soon());


export default async function Page() {
  const t = text[await getLang()];
  const onSale = await plansOnSale();
  return (
    <>
      <Pricing onSale={onSale} seller={legal.owner} region={regionCurrency()} />

      <OwnAi />

      <Section labelledBy="pricing-q" className="!pt-0">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          <SectionHead id="pricing-q" title={t.qTitle} lead={t.qRest} titleWidth="max-w-[16ch]" className="lg:col-span-5" />
          <ul className="lg:col-span-7">
            <Questions items={(onSale ? [t.qs[0], ...t.onSale] : t.qs) as [string, string][]} />
          </ul>
        </div>
      </Section>
    </>
  );
}
