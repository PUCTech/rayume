import { copy } from "@/lib/i18n";
import { Section, Reveal, Stagger, StaggerItem } from "@/components/site";
import { plansOnSale } from "@/lib/on-sale";
import { getLang } from "../../server-lang";
import { JsonLd, faqLd } from "../../json-ld";
import { Ask } from "./faq-ask";
import { Face } from "../band";

export const faq = copy({
  en: {
    title: "Questions, answered",
    // the first answer, once the plans can be bought
    onSale: "Yes. The free plan keeps every feature, with 10 resumes tailored by Rayume's AI a month. Plus and Pro tailor more, paid once for the months you need.",
    items: [
      ["Is Rayume free?", "Yes. Rayume is in beta and free. Paid plans will come later. The free one keeps every feature, with a monthly limit on tailoring."],
      ["Do I need to know LaTeX?", "No. You edit the text right on the page or ask for changes in plain words, and Rayume handles the LaTeX. If you like LaTeX, Code mode lets you edit it directly."],
      ["Will my resume get through an ATS?", "Rayume typesets one clean column of real, selectable text, so an applicant tracking system reads it the way a recruiter does. No tool can promise an interview, but a page the parser can read is where it starts."],
      ["I don't have work experience. What goes on it?", "Class projects, hackathons, research, volunteering, a teaching assistant job, a side project people use. Describe them the way you'd tell a friend, and Rayume pulls out the facts and asks when a number is missing."],
      ["Does the AI make things up?", "No. Employers, dates and links are copied from your own profile, never written by the AI, and a skill you don't have never appears. When a number is missing, it asks instead of guessing."],
      ["How does tailoring to a job work?", "Paste a job post, or save it from its page with the Chrome extension. Rayume writes a new version that leads with the post's own terms. The facts stay the same, and your Master Resume never changes."],
      ["Can I write my resume in English if I live in Brazil?", "Yes. The site works in English and Portuguese, and each resume keeps its own language, so you can apply abroad in English and at home in Portuguese."],
      ["What happens to my data?", "We don't sell it, use it for ads or use it to train AI models. You can delete your account in Settings at any time. The privacy policy has the details."],
    ] as [string, string][],
  },
  "pt-BR": {
    title: "Perguntas frequentes",
    onSale: "Sim. O plano grátis tem todas as funções, com 10 currículos adaptados por mês pela IA do Rayume. O Plus e o Pro adaptam mais, pagos uma vez pelos meses que você precisar.",
    items: [
      ["O Rayume é gratuito?", "Sim. O Rayume está em beta e é gratuito. Os planos pagos vêm depois. O grátis mantém todas as funções, com um limite mensal de adaptações."],
      ["Preciso saber LaTeX?", "Não. Você edita o texto direto na página ou pede mudanças em palavras simples, e o Rayume cuida do LaTeX. Se você gosta de LaTeX, o modo Código deixa editar direto."],
      ["Meu currículo passa pelo ATS?", "O Rayume monta uma coluna limpa de texto de verdade, que dá para selecionar, então o sistema de triagem lê do jeito que o recrutador lê. Nenhuma ferramenta garante entrevista, mas uma página que o sistema consegue ler é o começo."],
      ["Não tenho experiência de trabalho. O\u00a0que coloco?", "Projetos da faculdade, hackathons, iniciação científica, voluntariado, monitoria, um projeto pessoal que as pessoas usam. Conte como contaria a um amigo, e o Rayume separa os fatos e pergunta quando falta um número."],
      ["A IA inventa coisas?", "Não. Empresas, datas e links são copiados do seu perfil, nunca escritos pela IA, e uma habilidade que você não tem nunca aparece. Quando falta um número, ela pergunta em vez de chutar."],
      ["Como funciona a adaptação para uma vaga?", "Cole a vaga, ou salve direto da página dela com a extensão do Chrome. O Rayume escreve uma versão nova que começa pelos termos da própria vaga. Os fatos continuam os mesmos, e o seu currículo mestre não muda."],
      ["Posso fazer o currículo em inglês morando no Brasil?", "Sim. O site funciona em português e inglês, e cada currículo mantém o próprio idioma, então você se candidata lá fora em inglês e aqui em português."],
      ["O que acontece com os meus dados?", "A gente não vende, não usa para anúncios nem para treinar modelos de IA. Você pode apagar a sua conta em Configurações quando quiser. A política de privacidade tem os detalhes."],
    ] as [string, string][],
  },
});

// The questions people ask before signing up, as native disclosures (every answer is in the HTML, for search engines
// and with JS off), ending in one more row where you type your own (faq-ask.tsx). One wide, centred column.
export async function Faq() {
  const lang = await getLang();
  const t = faq[lang];
  const items = (await plansOnSale()) ? t.items.map(([q, a], i) => [q, i ? a : t.onSale] as [string, string]) : t.items;
  return (
    <Section id="faq" labelledBy="faq-h">
      <JsonLd data={faqLd(items)} />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
      <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
      <Reveal as="h2" id="faq-h" className="max-w-[12ch] font-heading text-[clamp(2rem,3.4vw,3rem)] leading-[1.05] tracking-[-0.02em]">
        {t.title}
      </Reveal>
        <div className="group/face relative isolate mt-8 h-44 w-36 -rotate-3 overflow-hidden rounded-[32px] bg-white text-ink shadow-float transition-transform duration-300 ease-out hover:rotate-2 motion-reduce:transform-none max-lg:hidden" data-theme="light" aria-hidden>
          <div className="relative h-12 bg-accent">
            <span aria-hidden className="absolute inset-x-0 bottom-2 border-b-2 border-dashed border-white/50" />
          </div>
          <Face className="mx-auto mt-1 size-20" />
        </div>
      </div>
      <div className="lg:col-span-8">
        <Stagger as="ul" className="border-t border-ink/15" gap={0.05}>
          {/* keyed by position, not text: a row remounted after the list has shown stays hidden at opacity 0 (a language switch
              or an edit used to leave blank gaps) */}
          {items.map(([q, a], i) => (
            <StaggerItem as="li" key={i} className="border-b border-ink/15">
              <details className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-sm py-4 text-[17px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent-text [&::-webkit-details-marker]:hidden">
                  {q}
                  <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 text-ink/60 transition-transform duration-300 ease-out group-open:rotate-45 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M8 3v10M3 8h10" />
                  </svg>
                </summary>
                <p className="max-w-[62ch] pb-5 text-[16px] leading-[1.65] text-ink/75 motion-safe:animate-rise [--rise:6px]">{a}</p>
              </details>
            </StaggerItem>
          ))}
          <Ask />
        </Stagger>
      </div>
      </div>
    </Section>
  );
}
