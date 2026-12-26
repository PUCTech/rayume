import Link from "next/link";
import { type Section } from "../doc";
import { legal } from "../info";

export const title = "Acessibilidade";

export const intro = <p>Todo mundo que procura emprego deveria conseguir usar o Rayume. Aqui está como ele está hoje, incluindo o que ainda não é bom o bastante.</p>;

export const summary = [
  "Buscamos o nível AA das WCAG 2.1, e não afirmamos que cumprimos tudo.",
  "Você pode ligar mais contraste, cores para daltonismo, links sublinhados e menos movimento.",
  "Os PDFs dos currículos ainda não têm marcação para leitores de tela.",
  `Se algo atrapalhar você, escreva para ${legal.contact}.`,
];

export const sections: Section[] = [
  {
    id: "standard",
    title: "O padrão que buscamos",
    body: (
      <>
        <p>
          Construímos o Rayume para cumprir o nível AA das <a href="https://www.w3.org/TR/WCAG21/">Diretrizes de Acessibilidade para Conteúdo Web (WCAG) 2.1</a>. Não afirmamos
          que cumprimos tudo: ninguém de fora do Rayume auditou o site.
        </p>
        <p>
          Um verificador automático (axe) passa pelas páginas principais, com e sem a conta aberta, no modo claro e no escuro, quando mudamos o site. Ele encontra problemas como
          contraste baixo e botões sem nome, mas só uma parte do que pode atrapalhar alguém.
        </p>
        <p>
          Você pode usar zoom de 200%, ou de 400% no computador, e ler nossas páginas sem rolar para o lado. O currículo é a exceção: ele mantém a forma da página impressa e tem um
          zoom próprio. Conferimos isso no Chrome, nos dois idiomas, quando mudamos o site.
        </p>
      </>
    ),
  },
  {
    id: "options",
    title: "Opções que você pode ligar",
    body: (
      <>
        <p>
          Na sua conta, em <Link href="/settings/appearance/accessibility">Configurações, Aparência, Acessibilidade</Link>. Elas valem para o dispositivo em que você as liga.
        </p>
        <ul>
          <li><strong>Aumentar o contraste:</strong> fundos preto e branco, texto mais escuro e linhas mais nítidas.</li>
          <li><strong>Cores para daltonismo:</strong> erros, avisos e sucessos em cores que o daltonismo vermelho-verde distingue.</li>
          <li><strong>Sublinhar links:</strong> todo link em texto, não só os dos parágrafos.</li>
          <li><strong>Reduzir movimento:</strong> sem deslizes, esmaecimentos ou fundos em movimento. Se o seu dispositivo já pede menos movimento, o Rayume respeita.</li>
        </ul>
        <p>O modo escuro fica um passo acima, em Aparência. No quadro de vagas, o menu de cada vaga muda a etapa dela, então você nunca precisa arrastar.</p>
      </>
    ),
  },
  {
    id: "limits",
    title: "O que ainda não funciona bem",
    body: (
      <ul>
        <li><strong>Os PDFs dos currículos não têm marcação de acessibilidade.</strong> O texto é texto de verdade, mas o leitor de tela não recebe o que é título ou lista.</li>
        <li><strong>Não há um link para pular o menu.</strong> Com o teclado, você passa primeiro pelo menu no topo de cada página.</li>
        <li><strong>Não testamos o site inteiro com um leitor de tela.</strong></li>
      </ul>
    ),
  },
  {
    id: "report",
    title: "Conte o que atrapalhou você",
    body: (
      <p>
        Escreva para <a href={`mailto:${legal.contact}`}>{legal.contact}</a> com a página, o que você estava tentando fazer e o navegador ou a tecnologia assistiva que você usa. Se
        algo impede você de usar o Rayume, diga, e vamos procurar com você outro jeito de resolver.
      </p>
    ),
  },
];
