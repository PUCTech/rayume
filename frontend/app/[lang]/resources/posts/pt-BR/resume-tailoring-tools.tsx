import Link from "next/link";
import type { Article } from "../../content";
import { Cite } from "../../parts";
import { post as en } from "../resume-tailoring-tools";

export const post: Article = {
  ...en,
  title: "Sete ferramentas para adaptar o currículo à vaga",
  description: "O que Teal, Huntr, Rezi, Jobscan, Kickresume, Enhancv e Rayume fazem com uma vaga, quanto cada um custa e quando escolher qual.",
  author: "Time do Rayume",
  sections: [
    {
      id: "short-answer",
      title: "A resposta curta",
      body: (
        <>
          <p>
            Nós fazemos o Rayume, um dos sete, então leia sabendo disso. Os preços e limites vieram das páginas de cada empresa em 25 de dezembro de 2026, não de outros
            comparativos, que costumam estar desatualizados. Não testamos a qualidade da escrita dos outros seis.
          </p>
          <ul>
            <li>
              <strong>Você acompanha muitas vagas e não quer pagar:</strong> Teal.
            </li>
            <li>
              <strong>Você quer cada mudança explicada e aceita pagar por mês:</strong> Huntr.
            </li>
            <li>
              <strong>Você detesta assinatura:</strong> Rezi, pelo preço único.
            </li>
            <li>
              <strong>O currículo já está escrito e você quer conferir:</strong> Jobscan.
            </li>
            <li>
              <strong>Você estuda e quer opções de visual:</strong> Kickresume.
            </li>
            <li>
              <strong>O que mais importa para você é a aparência:</strong> Enhancv.
            </li>
            <li>
              <strong>Você estuda ou é dev em começo de carreira e quer LaTeX:</strong> Rayume.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "prices",
      title: "Quanto custa cada um",
      body: (
        <>
          <table>
            <thead>
              <tr>
                <th>Ferramenta</th>
                <th>Grátis</th>
                <th>Pago</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Teal</td>
                <td>
                  Currículos e vagas sem limite, 5 créditos de IA para tópicos
                  <Cite n={1} />
                </td>
                <td>US$ 29 por 30 dias</td>
              </tr>
              <tr>
                <td>Huntr</td>
                <td>
                  2 currículos adaptados, 100 vagas
                  <Cite n={2} />
                </td>
                <td>US$ 40 por mês</td>
              </tr>
              <tr>
                <td>Rezi</td>
                <td>
                  1 currículo, 3 downloads em PDF
                  <Cite n={3} />
                </td>
                <td>US$ 29 por mês, ou US$ 149 uma vez</td>
              </tr>
              <tr>
                <td>Jobscan</td>
                <td>
                  5 análises por mês
                  <Cite n={4} />
                </td>
                <td>US$ 49,95 por mês</td>
              </tr>
              <tr>
                <td>Kickresume</td>
                <td>
                  4 modelos, downloads sem limite
                  <Cite n={5} />
                </td>
                <td>US$ 19 por mês, ou US$ 54 por ano</td>
              </tr>
              <tr>
                <td>Enhancv</td>
                <td>
                  7 dias, com a marca deles
                  <Cite n={6} />
                </td>
                <td>R$ 149 por 3 meses</td>
              </tr>
              <tr>
                <td>Rayume</td>
                <td>Todas as funções</td>
                <td>
                  Veja os <Link href="/pricing">preços</Link>
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            Quase todos cobram menos por mês de quem paga por mais tempo. O Kickresume diz que o plano pago é grátis para estudantes e professores,
            <Cite n={5} /> então confira isso antes de pagar por qualquer um da lista.
          </p>
        </>
      ),
    },
    {
      id: "each-job",
      title: "O que cada um faz com a vaga",
      body: (
        <>
          <ul>
            <li>
              <strong>Teal</strong> destaca as palavras-chave da vaga, cinco delas no plano grátis, e escreve tópicos e resumos com créditos de IA.
              <Cite n={1} />
            </li>
            <li>
              <strong>Huntr</strong> reescreve o resumo, os tópicos e as habilidades, dá uma nota para a compatibilidade e diz o porquê de cada mudança.
              <Cite n={7} />
            </li>
            <li>
              <strong>Rezi</strong> lista as palavras-chave que faltam para você acrescentar. Também funciona dentro do Claude e do ChatGPT.
              <Cite n={8} />
            </li>
            <li>
              <strong>Jobscan</strong> compara o currículo com a vaga e dá uma porcentagem. O plano pago também reescreve.
              <Cite n={4} />
            </li>
            <li>
              <strong>Kickresume</strong> tem três intensidades, de trocar palavras-chave a refazer o currículo, e um relatório do que mudou.
              <Cite n={9} />
            </li>
            <li>
              <strong>Enhancv</strong> guarda um currículo mestre, reescreve a partir da vaga colada e corta o que não serve para ela.
              <Cite n={10} />
            </li>
            <li>
              <strong>Rayume</strong> escolhe e ordena as suas experiências, reescreve uma linha só quando a vaga dá motivo e marca cada mudança. Veja{" "}
              <Link href="/docs/tailoring">como funciona, com um exemplo de verdade</Link>.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "not-rayume",
      title: "Quando o Rayume é a escolha errada",
      body: (
        <>
          <p>
            Escolha outro se você precisa de carta de apresentação, de um arquivo do Word ou de um formulário preenchido por você. O Rayume não escreve cartas, baixa só em
            PDF e deixa a candidatura nas suas mãos. Ele também é feito para currículos de tecnologia: quem trabalha com design ou enfermagem acha modelos melhores em outro
            lugar.
          </p>
          <p>
            Escolha o Rayume se você está se candidatando às primeiras vagas em tecnologia, em português ou inglês, e quer um lugar só para o currículo mestre, os adaptados e
            qual versão foi para onde.
          </p>
        </>
      ),
    },
    {
      id: "before-you-send",
      title: "Leia antes de mandar",
      body: (
        <>
          <p>
            A própria página do Huntr mostra o motivo. No exemplo deles, em inglês, “criei serviços de backend para o produto principal” vira “projetei serviços distribuídos de
            pagamento que processam mais de 50 milhões de transações por dia em 12 microsserviços”.
            <Cite n={7} /> Tudo bem, se os números forem seus. Se uma ferramenta trouxer um número que você nunca deu, apague a linha.
          </p>
          <p>
            Teste duas delas com a mesma vaga e compare o que fizeram com um tópico que você conhece bem. Fique com a que fez mudanças que você defenderia numa entrevista.{" "}
            <Link href="/resources/blog/what-tailoring-should-change">O que adaptar o currículo deve e não deve mudar</Link> traz o teste que usamos.
          </p>
        </>
      ),
    },
  ],
};
