import { copy } from "@/lib/i18n";
import { plansOnSale } from "@/lib/on-sale";
import { getLang } from "../../server-lang";
import { JsonLd, faqLd } from "../../json-ld";
import { Ask } from "./faq-ask";
import { Chapter, Statement } from "../kit";
import { Questions } from "./questions";

export const faq = copy({
  en: {
    title: "Free, private, and no LaTeX required.",
    rest: "The rest of what people ask before they start.",
    // the first answer, once the plans can be bought
    onSale: "Yes. The free plan keeps every feature, with 10 resumes tailored by Rayume's AI and 50 chat messages a month. Plus and Pro give more of both, paid once for the months you need.",
    items: [
      ["Is Rayume free?", "Yes. Rayume is in beta and free. Paid plans will come later. The free one keeps every feature, with a monthly limit on tailoring and chat."],
      ["Do I need to know LaTeX?", "No. You edit the text right on the page or ask for changes in plain words, and Rayume handles the LaTeX. If you like LaTeX, Code mode lets you edit it directly."],
      ["Will my resume get through an ATS?", "An ATS will be able to read it. We extract the text of every template Rayume fills and check that names, dates, sections and bullets come out whole. All are one column except AltaCV, and the gallery marks the ones that suit an ATS. No tool can promise an interview."],
      ["I don't have work experience. What goes on it?", "Class projects, hackathons, research, volunteering, a teaching assistant job, a side project people use. Describe them the way you'd tell a friend, and Rayume pulls out the facts and asks when a number is missing."],
      ["Does the AI make things up?", "No. Employers, dates and links are copied from your own profile, never written by the AI, and a skill you don't have never appears. When a number is missing, it asks instead of guessing."],
      ["How does tailoring to a job work?", "Paste a job post, or save it from its page with the Chrome extension. Rayume writes a new version that leads with the post's own terms. The facts stay the same, and your Master Resume never changes."],
      ["Can I write my resume in English if I live in Brazil?", "Yes. The site works in English and Portuguese, and each resume keeps its own language, so you can apply abroad in English and at home in Portuguese."],
      ["Do I need another password?", "No. Create a passkey and your fingerprint, face or screen lock signs you in. A fake site can't steal it, and we never see your fingerprint or face. GitHub, Google and LinkedIn work too, and if you prefer a password, you can add a code sent by email."],
      ["What happens to my data?", "We don't sell it, use it for ads or use it to train AI models. You can delete your account in Settings at any time. The privacy policy has the details."],
    ] as [string, string][],
  },
  "pt-BR": {
    title: "Grátis, privado e sem precisar de LaTeX.",
    rest: "O resto do que perguntam antes de começar.",
    onSale: "Sim. O plano grátis tem todas as funções, com 10 currículos adaptados pela IA do Rayume e 50 mensagens no chat por mês. O Plus e o Pro dão mais dos dois, pagos uma vez pelos meses que você precisar.",
    items: [
      ["O Rayume é gratuito?", "Sim. O Rayume está em beta e é gratuito. Os planos pagos vêm depois. O grátis mantém todas as funções, com um limite mensal de adaptações e de mensagens no chat."],
      ["Preciso saber LaTeX?", "Não. Você edita o texto direto na página ou pede mudanças em palavras simples, e o Rayume cuida do LaTeX. Se você gosta de LaTeX, o modo Código deixa editar direto."],
      ["Meu currículo passa pelo ATS?", "O sistema vai conseguir ler. A gente extrai o texto de cada modelo que o Rayume preenche e confere se nomes, datas, seções e tópicos saem inteiros. Todos têm uma coluna, menos o AltaCV, e a galeria marca os que são bons para ATS. Nenhuma ferramenta garante entrevista."],
      ["Não tenho experiência de trabalho. O\u00a0que coloco?", "Projetos da faculdade, hackathons, iniciação científica, voluntariado, monitoria, um projeto pessoal que as pessoas usam. Conte como contaria a um amigo, e o Rayume separa os fatos e pergunta quando falta um número."],
      ["A IA inventa coisas?", "Não. Empresas, datas e links são copiados do seu perfil, nunca escritos pela IA, e uma habilidade que você não tem nunca aparece. Quando falta um número, ela pergunta em vez de chutar."],
      ["Como funciona a adaptação para uma vaga?", "Cole a vaga, ou salve direto da página dela com a extensão do Chrome. O Rayume escreve uma versão nova que começa pelos termos da própria vaga. Os fatos continuam os mesmos, e o seu currículo mestre não muda."],
      ["Posso fazer o currículo em inglês morando no Brasil?", "Sim. O site funciona em português e inglês, e cada currículo mantém o próprio idioma, então você se candidata lá fora em inglês e aqui em português."],
      ["Preciso de mais uma senha?", "Não. Crie uma chave de acesso (passkey) e sua digital, seu rosto ou o bloqueio de tela abre sua conta. Um site falso não consegue roubar, e a gente nunca vê sua digital nem seu rosto. GitHub, Google e LinkedIn também funcionam, e se você prefere senha, dá para somar um código enviado por email."],
      ["O que acontece com os meus dados?", "A gente não vende, não usa para anúncios nem para treinar modelos de IA. Você pode apagar a sua conta em Configurações quando quiser. A política de privacidade tem os detalhes."],
    ] as [string, string][],
  },
});

export async function Faq() {
  const lang = await getLang();
  const t = faq[lang];
  const items = (await plansOnSale()) ? t.items.map(([q, a], i) => [q, i ? a : t.onSale] as [string, string]) : t.items;
  return (
    <Chapter ground="left" id="faq" labelledBy="faq-title">
      <JsonLd data={faqLd(items)} />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
      <Statement id="faq-title" rest={t.rest} className="lg:col-span-5 lg:max-w-[16ch]!">
        {t.title}
      </Statement>
      <ul className="lg:col-span-7">
        <Questions items={items} />
        <Ask />
      </ul>
      </div>
    </Chapter>
  );
}
