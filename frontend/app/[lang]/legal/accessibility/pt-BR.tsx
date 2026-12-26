import Link from "next/link";
import { type Section } from "../doc";
import { legal } from "../info";

export const title = "Acessibilidade";

export const intro = <p>Procurar emprego já é difícil. A ferramenta que você usa para isso não pode deixar você de fora. Se você enxerga, ouve, se move ou lê de outro jeito, o Rayume também é para você, e é assim que a gente o constrói.</p>;

export const summary = [
  "Ligue mais contraste, cores para daltonismo, links sublinhados, menos movimento ou o modo escuro.",
  "Use zoom de 200%, fale em vez de digitar e mova as coisas sem arrastar.",
  "Construímos seguindo o nível AA das WCAG 2.1. Os PDFs dos currículos ainda não têm marcação para leitores de tela.",
  `Se algo atrapalhar você, escreva para ${legal.contact}.`,
];

export const sections: Section[] = [
  {
    id: "options",
    title: "Deixe o Rayume do seu jeito",
    body: (
      <>
        <p>
          Ligue estas opções na sua conta, em <Link href="/settings/appearance/accessibility">Configurações, Aparência, Acessibilidade</Link>. Cada dispositivo guarda as suas escolhas.
        </p>
        <ul>
          <li><strong>Aumentar o contraste:</strong> fundos preto e branco, texto mais escuro e linhas mais nítidas. Se o seu dispositivo pede mais contraste, já vem ligado.</li>
          <li><strong>Cores para daltonismo:</strong> erros, avisos e sucessos em cores que o daltonismo vermelho-verde distingue. Eles também sempre têm um ícone ou palavras.</li>
          <li><strong>Sublinhar links:</strong> todo link em texto, não só os dos parágrafos.</li>
          <li><strong>Reduzir movimento:</strong> sem deslizes, esmaecimentos ou fundos em movimento. Se o seu dispositivo pede menos movimento, já vem ligado.</li>
          <li><strong>Modo escuro:</strong> um passo acima, em Aparência.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ways",
    title: "Use como for melhor para você",
    body: (
      <ul>
        <li><strong>Aumente o zoom.</strong> Vá até 200%, ou 400% no computador, e leia nossas páginas sem rolar para o lado. O currículo mantém a forma da página impressa e tem um zoom próprio.</li>
        <li><strong>Fale em vez de digitar.</strong> Conte sua experiência em voz alta, no chat, ao começar e na página da sua experiência, nos navegadores que aceitam ditado.</li>
        <li><strong>Use o teclado.</strong> Aperte ⌘K ou Ctrl+K para ir a qualquer lugar da sua conta. Um contorno mostra onde você está, e a Ajuda lista os atalhos.</li>
        <li><strong>Não precisa arrastar.</strong> Um menu em cada vaga muda a etapa dela, e no editor Alt ou ⌥ com as setas move uma linha para cima ou para baixo.</li>
      </ul>
    ),
  },
  {
    id: "standard",
    title: "O que exigimos de nós",
    body: (
      <>
        <p>
          Construímos seguindo o nível AA das <a href="https://www.w3.org/TR/WCAG21/">Diretrizes de Acessibilidade para Conteúdo Web (WCAG) 2.1</a>, referência internacional de
          acessibilidade na web.
        </p>
        <p>
          Quando mudamos o site, testes automáticos procuram nas páginas principais problemas como contraste baixo e botões sem nome, no modo claro e no escuro, e conferem no Chrome
          se o texto continua legível com zoom de 200% e 400%. Testes não pegam tudo, e ninguém de fora do Rayume auditou o site ainda, então o que você nos conta faz diferença.
        </p>
      </>
    ),
  },
  {
    id: "limits",
    title: "O que ainda falta",
    body: (
      <>
        <p>É bom você saber antes de contar com o Rayume:</p>
        <ul>
          <li><strong>Os PDFs dos currículos não têm marcação de acessibilidade.</strong> O leitor de tela consegue ler o texto, mas não recebe o que é título ou lista.</li>
          <li><strong>Não há um link para pular o menu.</strong> Com o teclado, você passa primeiro pelo menu no topo de cada página.</li>
          <li><strong>Não testamos o site inteiro com um leitor de tela.</strong> Se você usa um, queremos saber como foi.</li>
        </ul>
      </>
    ),
  },
  {
    id: "report",
    title: "Se algo atrapalhar você, conte para a gente",
    body: (
      <p>
        Se o Rayume não funciona para você, cabe a nós consertar. Escreva para <a href={`mailto:${legal.contact}`}>{legal.contact}</a> com a página, o que você estava tentando fazer
        e o navegador ou a tecnologia assistiva que você usa. Se isso está impedindo você de se candidatar a uma vaga, diga, e vamos procurar com você outro jeito de resolver.
      </p>
    ),
  },
];
