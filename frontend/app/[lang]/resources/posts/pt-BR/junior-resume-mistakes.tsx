import Link from "next/link";
import type { Article } from "../../content";
import { Cite, Example, Note, Takeaways } from "../../parts";
import { post as en } from "../junior-resume-mistakes";

// the pt-BR version of ../junior-resume-mistakes.tsx
export const post: Article = {
  ...en,
  title: "Dez erros em currículos júnior de tecnologia, e como corrigir cada um",
  description: "A lista de habilidades com 30 itens, os links que dão 404, “Javascript” e “Github”. Detalhes que quem lê percebe na primeira olhada, cada um corrigível em minutos.",
  author: "Time do Rayume",
  sections: [
    {
      id: "why-small",
      title: "Por que detalhes custam tanto",
      body: (
        <>
          <p>
            Um currículo júnior raramente perde por um grande defeito. Ele perde para uma pilha de pequenos, que juntos dizem “não conferiu”. Laszlo Bock, que comandou as
            contratações do Google, colocou os erros de digitação em primeiro lugar na lista dos erros mais comuns em currículos.
            <Cite n={1} /> Nenhum dos dez abaixo leva mais que alguns minutos para corrigir.
          </p>
          <Takeaways
            title="A versão rápida"
            items={[
              "Escreva os nomes de tecnologia do jeito que os donos escrevem.",
              "Todo link funciona, num navegador sem login.",
              "Uma lista curta de habilidades que você defende vale mais que uma longa que você não defende.",
              "Uma coluna, uma página, sem barrinhas, sem foto.",
            ]}
          />
        </>
      ),
    },
    {
      id: "names",
      title: "1. Nomes de tecnologia escritos errado",
      body: (
        <p>
          JavaScript, TypeScript, GitHub, PostgreSQL, Node.js, React, Next.js, MySQL, iOS. “Javascript”, “Github”, “NodeJS”, “Postgre” e “React.JS” entregam. Quem conhece as
          ferramentas percebe, e quem não conhece está buscando o texto exato. Copie a grafia do site da própria ferramenta.
        </p>
      ),
    },
    {
      id: "skills-dump",
      title: "2. Uma lista de habilidades com 30 itens",
      body: (
        <>
          <p>
            Listar toda tecnologia em que você já encostou faz a pessoa adivinhar quais você sabe de verdade, e ela vai chutar para baixo. Fique com as que aguentam uma pergunta
            de entrevista, agrupadas por tipo, e garanta que cada uma aparece em algum projeto.
          </p>
          <Example
            before="Habilidades: HTML, CSS, JavaScript, React, Angular, Vue, Svelte, Node, Python, Java, C, C++, C#, Go, Rust, Kotlin, Swift, SQL, MongoDB, Firebase, AWS, Azure, GCP, Docker, Kubernetes, Git, Linux, Figma, Excel, Word"
            after="Linguagens: TypeScript, Python, SQL. Frameworks: React, Next.js, FastAPI. Ferramentas: PostgreSQL, Docker, Git, GitHub Actions."
          />
        </>
      ),
    },
    {
      id: "office",
      title: "3. “Domínio do pacote Office”",
      body: (
        <p>
          Num currículo de software, isso ocupa uma linha e puxa a média para baixo. O mesmo vale para “Windows” e “Internet”. Se a vaga precisa mesmo de planilha (dados,
          operações de produto), diga o que você fez com ela: “Montei o modelo de orçamento do clube no Google Sheets”.
        </p>
      ),
    },
    {
      id: "dead-links",
      title: "4. Links que não funcionam",
      body: (
        <>
          <p>
            Um repositório privado mostra 404 para todo mundo menos você. Uma demo no Heroku de 2022 provavelmente sumiu. Um portfólio num subdomínio gratuito pode ser de outra
            pessoa agora. Abra todos os links do PDF numa janela anônima antes de cada rodada de candidaturas.
          </p>
          <p>
            O <Link href="/pt-br/resources/github-profile">guia do GitHub</Link> fala do que a pessoa deveria encontrar quando o link funciona.
          </p>
        </>
      ),
    },
    {
      id: "tutorial-projects",
      title: "5. Projetos de tutorial apresentados como ideia sua",
      body: (
        <>
          <p>
            O app de clima, a lista de tarefas, o clone da Netflix. Quem lê já viu centenas de vezes e muitas vezes sabe qual vídeo do YouTube foi. Um projeto de tutorial tudo
            bem, se você mudou algo de verdade e diz o quê. Se não mudou, corte e fique com o projeto que foi seu.
          </p>
          <Example
            before="Clone da Netflix — React, Firebase"
            after="Lista de filmes para ver com os amigos, a partir de um tutorial de React; acrescentei listas compartilhadas e um backend em Postgres com permissões por linha. 15 usuários por semana."
          />
        </>
      ),
    },
    {
      id: "objective",
      title: "6. Um objetivo profissional",
      body: (
        <p>
          “Estudante motivado buscando uma oportunidade para desenvolver minhas habilidades em uma empresa dinâmica.” Todo currículo júnior podia dizer isso, então não diz nada,
          e ainda ocupa as linhas mais valiosas da página. O Tech Interview Handbook coloca o objetivo entre o que deixar de fora.
          <Cite n={2} /> Se você quer uma linha de resumo, faça ela específica: o que você constrói e o que está procurando.
        </p>
      ),
    },
    {
      id: "design",
      title: "7. Um design que briga com quem lê",
      body: (
        <>
          <p>
            Duas colunas, um ícone para cada contato, barrinhas de habilidade, foto, uma barra lateral colorida. Ficam lindos na galeria de modelos de uma ferramenta de design e
            mal em qualquer outro lugar: num parser, no notebook do recrutador, no papel. O estudo de rastreamento ocular da Ladders viu que layouts poluídos e várias colunas
            tiveram o pior resultado.
            <Cite n={3} />
          </p>
          <Note kind="warning">
            <p>“Python ●●●●○” é o pior de todos. Quatro de cinco comparado com o quê? Um parser lê como lixo, e uma pessoa lê como chute.</p>
          </Note>
        </>
      ),
    },
    {
      id: "dates",
      title: "8. Datas em três formatos diferentes",
      body: (
        <p>
          “03/2024”, “março de 2024” e “2024.1” na mesma página. Escolha um formato, “mar/2024 – jun/2025”, e use em tudo, alinhado no mesmo lugar em cada linha. Para um curso
          que você ainda não terminou, escreva “Previsão: dez/2027” para ninguém achar que você trancou.
        </p>
      ),
    },
    {
      id: "coursework",
      title: "9. Todas as disciplinas que você já fez",
      body: (
        <p>
          Introdução à Programação, Cálculo I e Matemática Discreta estão no histórico de todo estudante de Computação. Se for listar disciplinas, escolha três ou quatro que
          combinem com a vaga, como Sistemas Distribuídos para uma vaga de infraestrutura, e coloque numa linha em Formação.
        </p>
      ),
    },
    {
      id: "paragraphs",
      title: "10. Parágrafos em vez de tópicos",
      body: (
        <>
          <p>
            Um bloco de cinco linhas embaixo de um cargo não é lido. Quebre em dois ou três tópicos, um resultado cada, cada um começando com um verbo. O{" "}
            <Link href="/pt-br/resources/blog/resume-verbs">post sobre verbos</Link> mostra quais.
          </p>
          <p>Depois, leia a página inteira em voz alta uma vez. É a revisão mais barata que existe, e pega o erro de digitação de que Bock falava.</p>
        </>
      ),
    },
  ],
};
