import { Section, SectionHead } from "@/components/site";
import { copy } from "@/lib/i18n";
import { plansOnSale } from "@/lib/on-sale";
import { legal } from "../legal/info";
import { shareIn } from "../share";
import { getLang } from "../server-lang";
import { Questions } from "../(home)/sections/questions";
import { OwnAi } from "./own-ai";
import { Pricing } from "./picker";

const soon = shareIn({
  en: ["Pricing · Rayume", "Rayume is free. See what Plus and Pro will cost, by the month and with no subscription."],
  "pt-BR": ["Preços · Rayume", "O Rayume é grátis. Veja quanto vão custar o Plus e o Pro, por mês e sem assinatura."],
});
const open = shareIn({
  en: ["Pricing · Rayume", "Every feature is free. Plus and Pro tailor more resumes a month, paid once for the months you need, with no subscription."],
  "pt-BR": ["Preços · Rayume", "Todas as funções são grátis. O Plus e o Pro adaptam mais currículos por mês, pagos uma vez pelos meses que você precisar, sem assinatura."],
});
export const generateMetadata = async () => ((await plansOnSale()) ? open() : soon());

const text = copy({
  en: {
    qTitle: "No subscription to forget about.",
    qRest: "What people ask before they pay.",
    qs: [
      ["Does it renew by itself?", "No. You pay once for the months you chose. When they end you're back on Free, with everything you made still there."],
      ["What do I lose on Free?", "No feature goes away. When the paid plans open, two things get a monthly limit: resumes tailored by Rayume's AI and messages in the home chat. Saving jobs, editing and downloading don't count."],
      ["When can I buy Plus or Pro?", "There's no date yet. Prices and limits can still change before then, and you'll see the final ones before paying anything."],
    ],
    // in place of the last two, once they can be bought
    onSale: [
      ["What do I lose on Free?", "No feature goes away. Two things have a monthly limit: resumes tailored by Rayume's AI and messages in the home chat. Saving jobs, editing and downloading don't count."],
      ["When does the month start again?", "On the 1st, Brasília time. What you didn't use doesn't carry over, and a resume you delete doesn't come back to the count."],
      ["Can I add months, or move from Plus to Pro?", "Yes, at any time. More months go after the ones you have. Pro starts the moment you pay, and your Plus days wait until it ends."],
      ["Can I cancel?", "Within 7 days of paying, yes, and you get all of it back. The Plan page in Settings says how."],
    ],
  },
  "pt-BR": {
    qTitle: "Nenhuma assinatura para esquecer.",
    qRest: "O que perguntam antes de pagar.",
    qs: [
      ["Renova sozinho?", "Não. Você paga uma vez pelos meses que escolheu. Quando acabam, você volta para o Grátis, com tudo o que fez ainda lá."],
      ["O que eu perco no Grátis?", "Nenhuma função sai. Quando os planos pagos abrirem, duas coisas passam a ter limite mensal: os currículos adaptados pela IA do Rayume e as mensagens no chat da página inicial. Salvar vagas, editar e baixar não contam."],
      ["Quando posso comprar o Plus ou o Pro?", "Ainda não há data. Preços e limites podem mudar até lá, e você verá os definitivos antes de pagar qualquer coisa."],
    ],
    onSale: [
      ["O que eu perco no Grátis?", "Nenhuma função sai. Duas coisas têm limite mensal: os currículos adaptados pela IA do Rayume e as mensagens no chat da página inicial. Salvar vagas, editar e baixar não contam."],
      ["Quando o mês recomeça?", "No dia 1º, no horário de Brasília. O que você não usou não acumula, e um currículo que você exclui não volta para a conta."],
      ["Posso somar meses ou passar do Plus para o Pro?", "Sim, quando quiser. Os meses novos entram depois dos que você já tem. O Pro começa na hora do pagamento, e os seus dias de Plus esperam ele acabar."],
      ["Posso cancelar?", "Até 7 dias depois de pagar, sim, e você recebe tudo de volta. A página Plano, em Configurações, diz como."],
    ],
  },
});

export default async function Page() {
  const t = text[await getLang()];
  const onSale = await plansOnSale();
  return (
    <>
      <Pricing onSale={onSale} seller={legal.owner} />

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
