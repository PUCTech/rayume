import Link from "next/link";
import type { Article } from "../../content";
import { Cite, Example } from "../../parts";
import { post as en } from "../first-resume-no-experience";

// the pt-BR version of ../first-resume-no-experience.tsx
export const post: Article = {
  ...en,
  title: "Seu primeiro currículo sem experiência profissional",
  description: "Ainda não ter estágio é um ponto de partida normal. Projetos, disciplinas, monitoria e até um emprego no supermercado enchem uma página de provas de verdade.",
  author: "Time do Rayume",
  sections: [
    {
      id: "more-than-you-think",
      title: "Você tem mais do que imagina",
      body: (
        <>
          <p>Quando Laszlo Bock, então chefe de contratações do Google, explicou como medir um trabalho que parece impossível de medir, ele foi buscar um supermercado:</p>
          <blockquote>
            “‘Atendi 85 clientes por dia com 100% de precisão’ soa bem, mesmo que os clientes fossem pessoas que você atendeu no caixa de um supermercado.”
            <Cite n={1} />
          </blockquote>
          <p>
            E um restaurante: “atingi 120% da meta de vendas de sobremesas (contra uma média de 98%)”.
            <Cite n={1} /> A questão não é que servir mesas seja experiência em tecnologia. É que algo medido vence algo impressionante.
          </p>
          <p>
            E os empregadores não estão só procurando cargos. Na pesquisa da NACE com 237 empregadores dos EUA, quase 90% procuram no currículo evidências de resolução de
            problemas e quase 80% de trabalho em equipe.
            <Cite n={2} /> Dá para mostrar as duas coisas sem nunca ter tido um emprego em tecnologia.
          </p>
        </>
      ),
    },
    {
      id: "where",
      title: "O que vai onde",
      body: (
        <>
          <p>
            <strong>A formação vem primeiro.</strong> Você é estudante, e quem lê sabe disso. O Tech Interview Handbook coloca a formação no topo para quem ainda estuda.
            <Cite n={3} /> Acrescente três ou quatro disciplinas só se elas combinarem com a vaga (Banco de Dados para backend, Computação Gráfica para um estúdio de jogos).
            Ninguém precisa ver Introdução à Programação. Deixe o CR de fora, a não ser que seja alto: menos de 40% dos empregadores dos EUA filtram pela média.
            <Cite n={4} />
          </p>
          <p>
            <strong>Os projetos são a sua experiência.</strong> Pelo menos dois, cada nome com link para o repositório ou uma demo, com a sua parte explicada.
            <Cite n={3} /> Projeto de disciplina conta. Um bot que você fez para o Discord dos amigos conta. Algo que você nunca terminou conta, se você souber dizer o que
            aprendeu e o que faria depois. Antes de colocar os links, deixe os repositórios apresentáveis: o <Link href="/pt-br/resources/github-profile">guia do GitHub</Link> tem
            o checklist.
          </p>
          <p>
            <strong>Experiência é qualquer coisa em que alguém contou com você.</strong> Um trabalho de meio período, monitoria, freela, o negócio da família, organizar um evento.
          </p>
          <p>
            <strong>As habilidades vêm por último, e os projetos sustentam.</strong> Se Docker está na linha de habilidades, algum projeto deveria citar Docker. Quem lê e não
            encontra uma habilidade usada em lugar nenhum da página vai supor que ela veio de um tutorial, e muitas vezes vai acertar.
          </p>
        </>
      ),
    },
    {
      id: "lines",
      title: "Linhas que você podia escrever hoje",
      body: (
        <>
          <p>Cada uma segue a fórmula do Bock: o que você conquistou, medido contra alguma coisa, e como.</p>
          <Example
            before="Operador de caixa em supermercado."
            after="Atendi cerca de 80 clientes por turno no caixa de um supermercado, com a menor diferença de caixa de um time de 9 pessoas por seis meses."
          />
          <Example
            before="Fiz um bot de Discord."
            after="Construí em TypeScript um bot de Discord que agenda sessões de estudo para 3 servidores da universidade (900 membros); 40 estrelas no GitHub."
          />
          <Example
            before="Projeto final da disciplina de Banco de Dados."
            after="Modelei o schema de um sistema de empréstimos de biblioteca na disciplina de Banco de Dados; dois índices reduziram o relatório mais lento de 12 s para 0,4 s."
          />
          <Example
            before="Ajudei a organizar um hackathon."
            after="Co-organizei um hackathon de estudantes com 200 pessoas: captei R$ 15.000 com quatro patrocinadores e coordenei 12 voluntários no dia."
            note="Mostra trabalho em equipe e iniciativa sem a expressão “trabalho em equipe” em lugar nenhum."
          />
          <p>
            Todo número precisa ser verdadeiro e explicável. Se você contou os clientes de cabeça, diga “cerca de”. O <Link href="/pt-br/resources/resume-guide">guia de currículo</Link>{" "}
            tem mais sobre achar números quando você acha que não tem nenhum.
          </p>
        </>
      ),
    },
    {
      id: "internship",
      title: "Depois, vá atrás do estágio",
      body: (
        <>
          <p>
            Este currículo tem uma tarefa: conseguir o primeiro estágio. Depois disso, o estágio faz a maior parte do trabalho. No Job Outlook 2026 da NACE, um estágio na própria
            empresa ou no mesmo setor lidera a lista de critérios de desempate entre dois candidatos iguais.
            <Cite n={5} /> No Brasil, isso é o estágio, e ele vai em Experiência.
          </p>
          <p>
            Uma limpeza brasileira, já que você está aqui. Modelos antigos ainda pedem foto, data de nascimento, estado civil e CPF. Deixe tudo de fora. A Lei 9.029/1995 proíbe
            discriminação na contratação por motivos que incluem sexo, raça, estado civil, situação familiar e idade,
            <Cite n={6} /> e a Gupy diz aos candidatos sem rodeio: “Não insira imagens nem fotos.”
            <Cite n={7} /> Cidade e estado é todo o endereço de que alguém precisa.
          </p>
        </>
      ),
    },
  ],
};
