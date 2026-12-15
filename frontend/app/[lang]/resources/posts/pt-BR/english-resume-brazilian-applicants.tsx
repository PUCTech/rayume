import Link from "next/link";
import type { Article } from "../../content";
import { DoDont, Example, Note } from "../../parts";
import { post as en } from "../english-resume-brazilian-applicants";

// the pt-BR version of ../english-resume-brazilian-applicants.tsx; the examples are English resume lines, so they stay in English
export const post: Article = {
  ...en,
  title: "Como escrever um currículo em inglês quando sua língua é o português",
  description: "Falsos cognatos, nomes de curso, datas e notas: os deslizes que fazem um bom currículo brasileiro soar estranho em inglês, e como corrigir.",
  author: "Time do Rayume",
  sections: [
    {
      id: "translate-meaning",
      title: "Traduza o sentido, não as palavras",
      body: (
        <>
          <p>
            A maioria dos currículos em inglês escritos por brasileiros está boa de gramática. O que entrega são algumas palavras que parecem certas e significam outra coisa,
            mais convenções brasileiras de cursos, datas e notas que um leitor americano ou europeu não consegue decifrar. Nada disso sozinho vai te custar uma entrevista. Juntas,
            essas coisas fazem um currículo forte parecer traduzido.
          </p>
          <p>Se puder, escreva o currículo em inglês desde o começo. Quando traduzir, traduza o sentido de cada linha, não as palavras.</p>
        </>
      ),
    },
    {
      id: "false-friends",
      title: "Os falsos cognatos",
      body: (
        <>
          <table>
            <thead>
              <tr>
                <th>Você talvez escreva</th>
                <th>Significa</th>
                <th>Escreva no lugar</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Formation</td>
                <td>Uma forma, ou soldados em fila</td>
                <td>Education</td>
              </tr>
              <tr>
                <td>Acted as developer</td>
                <td>Fingiu ser um</td>
                <td>Worked as a developer, ou só o cargo</td>
              </tr>
              <tr>
                <td>I pretend to grow in the area</td>
                <td>Estou fingindo</td>
                <td>I intend to, ou I want to</td>
              </tr>
              <tr>
                <td>Realized a migration</td>
                <td>Percebeu uma migração</td>
                <td>Carried out, ran ou led a migration</td>
              </tr>
              <tr>
                <td>Attended clients</td>
                <td>Foi aos eventos dos clientes</td>
                <td>Supported, ou served, clients</td>
              </tr>
              <tr>
                <td>Experiences in Python</td>
                <td>Vários episódios separados envolvendo Python</td>
                <td>Experience with Python</td>
              </tr>
              <tr>
                <td>Actually working at</td>
                <td>Na verdade trabalhando em</td>
                <td>Currently working at</td>
              </tr>
              <tr>
                <td>Professor at a course</td>
                <td>Normalmente um cargo de docente universitário</td>
                <td>Instructor, ou teaching assistant</td>
              </tr>
            </tbody>
          </table>
          <Example
            before="Acted in the development of APIs and realized the migration of the database. Actually I am searching for opportunities in the area."
            after="Built 6 REST endpoints in FastAPI and led the migration from MySQL to PostgreSQL."
            note="Três falsos cognatos em duas frases. A segunda frase sai inteira: o currículo não diz que você está procurando. É isso que mandar o currículo significa."
          />
        </>
      ),
    },
    {
      id: "degrees",
      title: "Cursos, disciplinas e o TCC",
      body: (
        <>
          <ul>
            <li>
              <strong>Bacharelado em Ciência da Computação:</strong> “B.S. in Computer Science” ou “Bachelor of Science in Computer Science”. Não “Bachelor in Computer Science
              Course”.
            </li>
            <li>
              <strong>Tecnólogo em Análise e Desenvolvimento de Sistemas:</strong> não há equivalente exato. “Associate-level degree in Systems Analysis and Development
              (Tecnólogo, 3 years)” diz para quem lê o que é.
            </li>
            <li>
              <strong>TCC:</strong> “Capstone project” ou “Undergraduate thesis”. Se for técnico, coloque em Projects com link.
            </li>
            <li>
              <strong>Monitoria:</strong> “Teaching assistant”. <strong>Iniciação científica:</strong> “Undergraduate research assistant”, com o orientador e a agência de fomento
              (FAPESP, CNPq), se houver.
            </li>
            <li>
              <strong>Estagiário:</strong> “Intern”, com a área: “Software Engineering Intern”, “Data Intern”. Não promova o cargo. O{" "}
              <Link href="/pt-br/resources/blog/what-tailoring-should-change">post sobre adaptação</Link> explica por quê.
            </li>
            <li>
              <strong>Nomes de universidade:</strong> mantenha em português. “Pontifícia Universidade Católica de São Paulo (PUC-SP)”, não uma tradução que ninguém consegue buscar.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "dates-grades",
      title: "Datas, notas e telefones",
      body: (
        <>
          <p>
            <strong>Datas:</strong> “03/04/2025” é 3 de abril no Brasil e 4 de março nos EUA. Até “03/2025” faz a pessoa parar para pensar. Escreva o mês por extenso: “Mar 2025 –
            Present”. Para um curso em andamento, “Expected Dec 2027”.
          </p>
          <p>
            <strong>Notas:</strong> um CR ou média de 8,2 em 10 não vira GPA americano por nenhuma fórmula em que um recrutador confie. Ou deixe de fora, que é o que a maioria dos
            estudantes deveria fazer mesmo, ou escreva com a escala: “CR 8.2/10”. Nunca invente um 3.7.
          </p>
          <p>
            <strong>Telefone:</strong> coloque o código do país, “+55 11 91234-5678”, se for se candidatar fora ou para vagas remotas. Cidade: “São Paulo, Brazil”, porque “SP” não
            diz nada fora do país.
          </p>
        </>
      ),
    },
    {
      id: "english-level",
      title: "Como dizer o quanto seu inglês é bom",
      body: (
        <>
          <p>
            “English: advanced” significa coisas diferentes para pessoas diferentes. Torne isso verificável: um nível do CEFR (“C1”) se você fez uma prova, ou uma evidência (“daily
            use with a US team during a 12-month estágio”). Se a vaga é em inglês, o próprio currículo é sua primeira amostra de escrita, mais um motivo para tirar os falsos
            cognatos.
          </p>
          <DoDont
            do={[
              "Escolha a grafia americana ou a britânica e mantenha.",
              "Use o passado para cargos anteriores e o presente para o atual.",
              "Peça a um amigo que lê inglês todo dia para revisar uma vez.",
            ]}
            dont={[
              "Passar a versão em português num tradutor e mandar sem ler.",
              "Misturar “optimize” e “optimise” na mesma página.",
              "Traduzir “inglês fluente” como “fluent English” se não for.",
            ]}
          />
          <Note>
            <p>
              O Rayume está sendo feito para escrever seu currículo em inglês a partir dos fatos do seu currículo mestre, em vez de traduzir seu texto em português, então a maioria
              dos falsos cognatos nem tem chance de aparecer. Leia o resultado assim mesmo. É o seu nome no topo.
            </p>
          </Note>
        </>
      ),
    },
  ],
};
