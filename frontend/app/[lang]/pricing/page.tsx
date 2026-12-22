import { ButtonLink, Reveal, Section, SectionHead, keepLast } from "@/components/site";
import { copy } from "@/lib/i18n";
import { plansOnSale } from "@/lib/on-sale";
import { shareIn } from "../share";
import { getLang } from "../server-lang";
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
    ai: {
      title: "Already pay for an AI? Bring it.",
      lead: "Connect Claude, ChatGPT, Cursor or another app on any plan, Free included. A resume your own AI writes doesn't count toward your month.",
      cta: "Connect an app",
    },
    qTitle: "Before you ask",
    qs: [
      ["Does it renew by itself?", "No. You pay once for the months you chose. When they end you're back on Free, with everything you made still there."],
      ["What do I lose on Free?", "No feature goes away. When the paid plans open, one thing gets a monthly limit: resumes tailored by Rayume's AI. Saving jobs, editing and downloading don't count."],
      ["When can I buy Plus or Pro?", "There's no date yet. Prices and limits can still change before then, and you'll see the final ones before paying anything."],
    ],
    // in place of the last two, once they can be bought
    onSale: [
      ["What do I lose on Free?", "No feature goes away. One thing has a monthly limit: resumes tailored by Rayume's AI. Saving jobs, editing and downloading don't count."],
      ["When does the month start again?", "On the 1st, Brasília time. What you didn't use doesn't carry over, and a resume you delete doesn't come back to the count."],
      ["Can I add months, or move from Plus to Pro?", "Yes, at any time. More months go after the ones you have. Pro starts the moment you pay, and your Plus days wait until it ends."],
      ["Can I cancel?", "Within 7 days of paying, yes, and you get all of it back. The Plan page in Settings says how."],
    ],
  },
  "pt-BR": {
    ai: {
      title: "Já assina uma IA? Traga a sua.",
      lead: "Conecte o Claude, o ChatGPT, o Cursor ou outro app em qualquer plano, até no Grátis. Um currículo que a sua própria IA escreve não conta no seu mês.",
      cta: "Conectar um app",
    },
    qTitle: "Antes que você pergunte",
    qs: [
      ["Renova sozinho?", "Não. Você paga uma vez pelos meses que escolheu. Quando acabam, você volta para o Grátis, com tudo o que fez ainda lá."],
      ["O que eu perco no Grátis?", "Nenhuma função sai. Quando os planos pagos abrirem, só uma coisa passa a ter limite mensal: os currículos adaptados pela IA do Rayume. Salvar vagas, editar e baixar não contam."],
      ["Quando posso comprar o Plus ou o Pro?", "Ainda não há data. Preços e limites podem mudar até lá, e você verá os definitivos antes de pagar qualquer coisa."],
    ],
    onSale: [
      ["O que eu perco no Grátis?", "Nenhuma função sai. Só uma coisa tem limite mensal: os currículos adaptados pela IA do Rayume. Salvar vagas, editar e baixar não contam."],
      ["Quando o mês recomeça?", "No dia 1º, no horário de Brasília. O que você não usou não acumula, e um currículo que você exclui não volta para a conta."],
      ["Posso somar meses ou passar do Plus para o Pro?", "Sim, quando quiser. Os meses novos entram depois dos que você já tem. O Pro começa na hora do pagamento, e os seus dias de Plus esperam ele acabar."],
      ["Posso cancelar?", "Até 7 dias depois de pagar, sim, e você recebe tudo de volta. A página Plano, em Configurações, diz como."],
    ],
  },
});

const apps = [["claude", "Claude"], ["openai", "ChatGPT"], ["grok", "Grok"], ["codex", "Codex"], ["cursor", "Cursor"]];

export default async function Page() {
  const t = text[await getLang()];
  const onSale = await plansOnSale();
  return (
    <>
      <Pricing onSale={onSale} />

      <Section labelledBy="own-ai">
        <SectionHead id="own-ai" title={keepLast(t.ai.title)} titleWidth="max-w-[16ch]" lead={t.ai.lead} />
        <Reveal className="mt-10 flex flex-wrap items-center gap-3">
          {apps.map(([file, name]) => (
            <span key={file} title={name} data-theme="light" className="grid size-14 place-items-center rounded-2xl bg-white shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
              <img src={`/logos/apps/${file}.svg`} alt={name} className="size-7" />
            </span>
          ))}
          <ButtonLink href="/docs/connect" size="lg" variant="secondary" className="sm:ml-3">
            {t.ai.cta}
          </ButtonLink>
        </Reveal>
      </Section>

      <Section labelledBy="pricing-q" className="!pt-0">
        <SectionHead id="pricing-q" title={keepLast(t.qTitle)} />
        <dl className="mt-10 divide-y divide-ink/15 border-y border-ink/15">
          {(onSale ? [t.qs[0], ...t.onSale] : t.qs).map(([q, a]) => (
            <div key={q} className="grid grid-cols-1 gap-2 py-6 lg:grid-cols-12 lg:gap-8">
              <dt className="text-[17px] font-medium lg:col-span-5">{q}</dt>
              <dd className="max-w-[62ch] text-[16px] leading-[1.65] text-ink/75 lg:col-span-7">{a}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  );
}
