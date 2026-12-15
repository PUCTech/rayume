import Link from "next/link";
import type { Article } from "../../content";
import { Cite, Example, Note } from "../../parts";
import { post as en } from "../resume-verbs";

// the pt-BR version of ../resume-verbs.tsx, with the verbs a Portuguese resume uses (first person, past tense)
export const post: Article = {
  ...en,
  title: "Verbos que dizem o que você fez",
  description: "“Responsável por”, “auxiliei em” e “trabalhei com” escondem o seu trabalho. “Capitaneei” e “alavanquei” escondem de outro jeito. Como escolher o verbo simples que é verdade.",
  author: "Time do Rayume",
  sections: [
    {
      id: "first-word",
      title: "A primeira palavra faz quase todo o trabalho",
      body: (
        <>
          <p>
            Quem passa os olhos no seu currículo lê o começo de cada tópico e decide se lê o resto. Essa primeira palavra é um verbo, e ele deve dizer o que <em>você</em> fez. O
            escritório de carreiras de Harvard coloca “usar linguagem passiva em vez de verbos de ação” entre os principais erros de currículo.
            <Cite n={1} /> A fórmula de Laszlo Bock começa do mesmo jeito: “comece com um verbo de ação”.
            <Cite n={2} />
          </p>
          <p>Dois tipos de verbo falham nesse teste, e falham em direções opostas.</p>
        </>
      ),
    },
    {
      id: "too-weak",
      title: "Fracos demais: verbos que te escondem",
      body: (
        <>
          <p>
            “Responsável por”, “trabalhei com”, “auxiliei em”, “participei de”, “colaborei com”, “envolvido em”. Eles descrevem estar perto do trabalho. Quem lê não sabe se você
            escreveu o código ou viu alguém escrever, e vai supor a segunda opção.
          </p>
          <Example
            before="Responsável pelo backend do aplicativo."
            after="Escrevi o backend em FastAPI de um app de eventos do campus: 14 endpoints, autenticação JWT e um schema Postgres com 9 tabelas."
          />
          <Example
            before="Auxiliei na migração para TypeScript."
            after="Migrei para TypeScript 40 dos 120 componentes React do app, corrigindo 23 erros de tipo que o código antigo escondia."
            note="Se você fez uma parte de algo, a solução não é “auxiliei”. É dizer qual parte, com um número."
          />
        </>
      ),
    },
    {
      id: "too-loud",
      title: "Barulhentos demais: verbos de dicionário de sinônimos",
      body: (
        <>
          <p>
            “Capitaneei”, “orquestrei”, “alavanquei”, “potencializei”, “revolucionei”. Eles vêm das listas de verbos dos geradores de currículo e, cada vez mais, de rascunhos de
            IA. No currículo de um estudante, soam como exagero, e o entrevistador vai adorar perguntar o que exatamente você capitaneou num projeto de disciplina com três pessoas.
          </p>
          <Example
            before="Capitaneei a orquestração ponta a ponta de um pipeline de dados de ponta alavancando Python."
            after="Construí um pipeline em Python que leva 50.000 linhas por dia dos dados abertos de ônibus da cidade para o Postgres, substituindo um download manual semanal de CSV."
          />
        </>
      ),
    },
    {
      id: "plain-verbs",
      title: "Verbos simples, separados pelo que você fez",
      body: (
        <>
          <table>
            <thead>
              <tr>
                <th>O que você fez</th>
                <th>Verbos</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Criou algo novo</td>
                <td>Construí, escrevi, projetei, criei, entreguei, lancei</td>
              </tr>
              <tr>
                <td>Melhorou algo</td>
                <td>Reduzi, cortei, acelerei, aumentei, melhorei, simplifiquei</td>
              </tr>
              <tr>
                <td>Substituiu algo</td>
                <td>Migrei, reescrevi, substituí, movi, atualizei</td>
              </tr>
              <tr>
                <td>Economizou tempo das pessoas</td>
                <td>Automatizei, eliminei, unifiquei</td>
              </tr>
              <tr>
                <td>Achou ou corrigiu problemas</td>
                <td>Corrigi, depurei, diagnostiquei, testei, medi</td>
              </tr>
              <tr>
                <td>Trabalhou com pessoas</td>
                <td>Liderei, ensinei, orientei, coordenei, organizei, apresentei</td>
              </tr>
              <tr>
                <td>Trabalhou com dados</td>
                <td>Analisei, modelei, medi, limpei, visualizei</td>
              </tr>
            </tbody>
          </table>
          <p>“Liderei” é o que pede cuidado. Use se as pessoas faziam o que você dizia, não porque foi você quem criou o grupo no WhatsApp.</p>
        </>
      ),
    },
    {
      id: "tense",
      title: "Tempo verbal, e o verbo que se repete",
      body: (
        <>
          <p>
            Passado para o que já terminou, presente para o cargo em que você está agora. Não misture os dois dentro de um item. E não comece todo tópico com “Desenvolvi”. Repetir
            um verbo três vezes numa página tudo bem; sete vezes quer dizer que os tópicos soam todos iguais, e provavelmente são.
          </p>
          <Note>
            <p>
              O verbo precisa combinar com o resto do tópico. “Reduzi o tempo de carregamento” pede um número de antes e depois na sequência. O{" "}
              <Link href="/pt-br/resources/resume-guide#numbers">guia de currículo</Link> mostra como achar números quando você acha que não tem nenhum.
            </p>
          </Note>
        </>
      ),
    },
  ],
};
