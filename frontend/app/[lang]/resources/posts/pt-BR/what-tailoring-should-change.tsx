import Link from "next/link";
import type { Article } from "../../content";
import { Cite, Example } from "../../parts";
import { post as en } from "../what-tailoring-should-change";

// the pt-BR version of ../what-tailoring-should-change.tsx
export const post: Article = {
  ...en,
  title: "O que a adaptação deve mudar, e o que não deve",
  description: "Adaptar um currículo a uma vaga é mudar palavras e ordem. Nunca é mudar fatos. Aqui fica o limite.",
  author: "Time do Rayume",
  sections: [
    {
      id: "why",
      title: "Por que o mesmo currículo rende menos",
      body: (
        <>
          <p>
            Recrutadores buscam. A Jobscan, que vende ferramentas de comparação de palavras-chave, ouviu 384 recrutadores em 2025: 76,4% filtram os candidatos primeiro por
            palavras-chave de habilidades, 59,7% por formação, 55,3% por cargo.
            <Cite n={1} /> Pese como dado de empresa do setor, mas bate com o jeito como esses sistemas são feitos.
          </p>
          <p>
            A versão independente é mais sombria. No estudo <em>Hidden Workers</em> da Harvard Business School e da Accenture, 88% dos empregadores concordaram que candidatos
            qualificados ficam de fora “porque não batem exatamente com os critérios definidos na descrição da vaga”.
            <Cite n={2} /> No Brasil, a IA da Gupy compara “o texto da descrição da vaga e do seu currículo” e não traduz entre os dois,
            <Cite n={3} /> e a ordenação dela sobe conforme sua aderência ao perfil.
            <Cite n={4} />
          </p>
          <p>Critérios exatos, comparados como texto. Mande o mesmo currículo para cinquenta vagas e você mandou um currículo meio errado cinquenta vezes.</p>
        </>
      ),
    },
    {
      id: "should",
      title: "O que a adaptação deve mudar",
      body: (
        <>
          <ul>
            <li>
              <strong>As palavras para a mesma coisa.</strong> A vaga diz PostgreSQL e você escreveu Postgres. A vaga diz CI/CD e você escreveu “pipeline de deploy”. Use as
              palavras deles.
            </li>
            <li>
              <strong>A ordem.</strong> Para uma vaga de dados, o pipeline em pandas vem antes do app em React. Para uma de frontend, o contrário.
            </li>
            <li>
              <strong>Quais projetos aparecem.</strong> Você tem cinco e espaço para três. Escolha os três que importam para esta vaga.
            </li>
            <li>
              <strong>O destaque de um tópico.</strong> Os mesmos fatos, outro detalhe na frente: o número de latência para uma vaga de backend, o trabalho de acessibilidade para
              uma de frontend.
            </li>
            <li>
              <strong>O idioma.</strong> Vaga em inglês, currículo em inglês. A Gupy diz isso com todas as letras.
              <Cite n={3} />
            </li>
          </ul>
          <Example
            before="Construí uma API REST em Python num projeto de disciplina."
            after="Construí uma API REST em Python (FastAPI, PostgreSQL) num projeto de disciplina, com testes rodando em CI no GitHub Actions."
            note="Adaptado para uma vaga de backend que lista FastAPI, PostgreSQL e CI. Toda palavra acrescentada já era verdade; só não estava na página."
          />
          <h3>Uma versão de dez minutos</h3>
          <p>
            Cole a vaga num lugar onde você possa marcar. Destaque toda ferramenta, linguagem e habilidade que ela cita. Para cada uma, faça duas perguntas: isso é verdade sobre
            mim, e meu currículo diz isso com estas palavras exatas? As verdadeiras que estão faltando são as suas edições. As falsas ficam de fora, por mais que a vaga repita.
          </p>
          <p>
            Mantenha uma cópia mestre com tudo o que você já fez, e tire dela uma versão adaptada para cada candidatura. Cortar é rápido. Reescrever do zero toda vez é como as
            pessoas acabam com um erro de digitação no nome da empresa.
          </p>
        </>
      ),
    },
    {
      id: "never",
      title: "O que ela nunca deve mudar",
      body: (
        <>
          <p>
            Datas, empregadores, cargos, notas e habilidades que você não tem. Kubernetes não entra no currículo porque a vaga cita e você viu um vídeo. Cargos são onde as
            pessoas mais escorregam: traduzir “Estagiário de TI” para “IT Intern” num currículo em inglês tudo bem. Transformar em “Software Engineer” porque a vaga pede um não.
          </p>
          <p>
            O motivo prático é a entrevista. Cada linha é uma pergunta que alguém pode fazer, e uma habilidade inventada desmorona na primeira pergunta de acompanhamento. A Gupy
            avisa que “descrições infladas ou irreais podem prejudicar sua candidatura quando chegar à análise humana”,
            <Cite n={5} /> e Laszlo Bock, que comandou as contratações do Google, tratava qualquer mentira no currículo como eliminatória.
            <Cite n={6} />
          </p>
          <p>
            E tem os truques. Na pesquisa de 2025 do Greenhouse, 41% dos candidatos dos EUA admitiram usar prompt injections para passar pela triagem por IA, e 22% dos gestores
            disseram ter pegado prompt injections escondidas em currículos; 65% pegaram candidatos usando IA de forma enganosa.
            <Cite n={7} /> Texto branco numa página branca só fica escondido até alguém apertar selecionar tudo.
          </p>
        </>
      ),
    },
    {
      id: "rayume",
      title: "Onde traçamos o limite no Rayume",
      body: (
        <>
          <p>
            Desenhamos a adaptação do Rayume em torno dessa divisão. A IA pode reordenar, escolher quais projetos aparecem e reescrever seus itens com os termos da vaga. Fatos
            como empregadores, datas, contatos e links são copiados do seu currículo mestre em vez de escritos pelo modelo, e ela não consegue apontar para uma experiência que
            você nunca cadastrou.
          </p>
          <p>
            Adaptar é editar. Se uma mudança faria seu currículo dizer algo que você não conseguiria explicar numa entrevista, isso já não é adaptação. Para o resto das regras
            do parser, veja o <Link href="/pt-br/resources/ats-checklist">checklist de ATS</Link>; para a entrevista em si, o{" "}
            <Link href="/pt-br/resources/interview-prep">guia de entrevistas</Link>.
          </p>
        </>
      ),
    },
  ],
};
