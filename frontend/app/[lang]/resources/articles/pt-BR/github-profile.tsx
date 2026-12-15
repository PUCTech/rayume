import Link from "next/link";
import type { Article } from "../../content";
import { Checklist, Cite, DoDont, Example, Note, Steps, Takeaways } from "../../parts";
import { article as en } from "../github-profile";

// the pt-BR version of ../github-profile.tsx
export const article: Article = {
  ...en,
  title: "Seu perfil e seus projetos no GitHub, do jeito que quem lê vê",
  description: "Os links do seu currículo recebem cliques. O que um recrutador ou engenheiro encontra no primeiro minuto no seu GitHub, e como fazer ele sustentar cada linha.",
  author: "Time do Rayume",
  sections: [
    {
      id: "who-clicks",
      title: "Quem clica, e o que olha",
      body: (
        <>
          <p>
            Um recrutador triando cinquenta currículos não vai ler seu código. Um engenheiro decidindo se te chama para entrevista pode ler, e quem vai te entrevistar também, na
            noite anterior. O Tech Interview Handbook coloca o link do GitHub entre os contatos que vale ter e pede o nome de cada projeto com link “para o GitHub ou para onde o
            gestor da vaga consiga ver o projeto”.
            <Cite n={1} />
          </p>
          <p>Ninguém lê sua conta inteira. No primeiro minuto, a pessoa vê mais ou menos isto, nesta ordem:</p>
          <ol>
            <li>Seu nome, foto ou avatar e a bio de uma linha.</li>
            <li>O README do perfil, se você tiver um.</li>
            <li>Os repositórios fixados.</li>
            <li>O repositório fixado que corresponde à linha do currículo que despertou a curiosidade, e o README dele.</li>
          </ol>
          <Takeaways
            items={[
              "As pessoas olham a bio, o README do perfil e os fixados. Quase ninguém rola além disso.",
              "Fixe todo projeto que está no currículo, para o clique no PDF cair em um lugar conhecido.",
              "Cada README fixado diz o que é, por que existe, a stack, como rodar e o que você fez.",
              "Tire o ruído e os segredos vazados antes de colocar o link no currículo.",
            ]}
          />
          <p>
            O gráfico de contribuições é o que menos importa e o que mais preocupa. Uma parede de quadradinhos verdes é fácil de forjar e não diz nada sobre qualidade. Três
            projetos sólidos e documentados valem mais que um ano de commits diários num repositório de dotfiles.
          </p>
        </>
      ),
    },
    {
      id: "profile-readme",
      title: "Um README de perfil em cinco linhas",
      body: (
        <>
          <p>
            O GitHub mostra um README no topo do seu perfil quando você cria um repositório público com o mesmo nome do seu usuário e um <code>README.md</code> na raiz.
            <Cite n={2} /> Use. É o único lugar do GitHub em que você escolhe a primeira coisa que um desconhecido lê.
          </p>
          <p>Seja breve. É um cartão de visitas, não um site:</p>
          <ul>
            <li>Quem você é, em uma linha: “Estudante de Computação na PUC-SP, formatura em dez/2027. Backend e dados.”</li>
            <li>O que você está construindo agora, com link.</li>
            <li>Duas ou três coisas que você entregou, cada uma com um número.</li>
            <li>Como falar com você: email ou LinkedIn.</li>
          </ul>
          <Example
            before="Olá, sou um desenvolvedor apaixonado por programar. (Depois um emoji acenando, 40 badges de tecnologia, um GIF e um contador de visitas.)"
            after="Estudante de Computação na PUC-SP, formatura em dez/2027. Faço backends em Python e Go. Agora: um serviço em FastAPI que transforma o GPS dos ônibus em previsão de chegada para 3 linhas de São Paulo."
            note="Badges e cards de estatística enchem a tela sem dizer nada que dê para conferir. Um projeto específico diz mais que quarenta logos."
          />
          <Note kind="warning">
            <p>
              O card automático de “linguagens mais usadas” conta bytes, então um bundle de JavaScript copiado para dentro do repositório pode fazer um dev Python parecer dev
              frontend. Deixe de fora.
            </p>
          </Note>
        </>
      ),
    },
    {
      id: "pins",
      title: "Fixe aquilo sobre o que você quer falar",
      body: (
        <>
          <p>
            Dá para fixar até seis repositórios e gists, somados.
            <Cite n={3} /> Sem fixados, o GitHub mostra os repositórios populares, o que para a maioria dos estudantes significa um template de disciplina copiado e o clone de um
            tutorial.
          </p>
          <p>Escolha os fixados como você escolhe os projetos do currículo:</p>
          <ul>
            <li>Todo projeto do currículo fica fixado, para o clique no PDF cair num lugar conhecido.</li>
            <li>O trabalho sobre o qual você mais quer ser perguntado vem primeiro.</li>
            <li>Variedade vence repetição: uma API, um frontend e um notebook de dados dizem mais que três apps de tarefas.</li>
            <li>Quatro bons fixados valem mais que seis com dois de enfeite. Você não precisa usar todos os espaços.</li>
          </ul>
          <p>
            Dê a cada repositório fixado uma descrição de uma linha e alguns tópicos na caixa About. Essa linha é o que aparece no card, e “No description provided” é a versão do
            GitHub de uma página em branco.
          </p>
        </>
      ),
    },
    {
      id: "project-readme",
      title: "O README do projeto é a entrevista antes da entrevista",
      body: (
        <>
          <p>Um engenheiro que chega pelo seu currículo dá uns trinta segundos ao README. Responda às perguntas dele na ordem em que ele vai fazer:</p>
          <Steps
            items={[
              { title: "O que é?", detail: "Uma frase, em palavras simples. Depois um print, um GIF ou o link de uma demo." },
              { title: "Por que existe?", detail: "O problema, em duas linhas. “O site de horários da minha universidade leva 9 segundos para carregar no celular” vence “Um app de horários.”" },
              { title: "Com o que foi feito?", detail: "A stack, com as mesmas palavras do seu currículo." },
              {
                title: "Como eu rodo?",
                detail: (
                  <>
                    Comandos para copiar e colar. Se precisar de uma chave de API, diga qual e inclua um <code>.env.example</code>.
                  </>
                ),
              },
              { title: "O que você fez?", detail: "Num projeto em grupo, diga quais partes foram suas. O entrevistador vai perguntar de qualquer jeito." },
              { title: "O que vem depois, ou o que você mudaria", detail: "Opcional, e subestimado. Mostra critério, e é por critério que juniores são contratados." },
            ]}
          />
          <Example
            before="# meu-app — Projeto final. Feito com React."
            after="# Bandejão — Mostra o cardápio do dia dos 4 bandejões da PUC-SP e deixa os alunos avaliarem os pratos. 300 usuários por semana no primeiro semestre de 2026. Next.js, PostgreSQL, no ar na Vercel. Online: bandejao.example.com"
            note="Antes de rolar a página, a pessoa sabe o que é, que alguém usa e qual é a stack."
          />
        </>
      ),
    },
    {
      id: "clean-up",
      title: "Arrume a casa antes de colocar o link no currículo",
      body: (
        <>
          <p>Um link é um convite para olhar em volta. Gaste uma hora nisso, uma vez.</p>
          <DoDont
            do={[
              "Arquive ou deixe privados os experimentos pela metade, os repositórios vazios e os templates de disciplina que você nunca mexeu.",
              "Mantenha o clone de um tutorial só se você mudou algo de verdade, e diga o quê no README.",
              "Escreva mensagens de commit de verdade daqui para frente. Não precisa reescrever o passado.",
              "Use nos commits o mesmo nome e email do currículo, para a pessoa saber que o trabalho é seu.",
            ]}
            dont={[
              "Deixar no perfil forks em que você nunca fez commit. É ruído.",
              "Fixar uma cópia exata de um app de tarefas do YouTube.",
              "Deixar “asdf”, “fix” e “aaaaa” como histórico do seu melhor projeto.",
              "Colocar o link de um repositório privado. Todo mundo, menos você, vê um 404.",
            ]}
          />
          <Note kind="warning">
            <p>
              Procure segredos commitados nos seus repositórios: arquivos <code>.env</code>, chaves de API, URLs de banco de dados. Apagar o arquivo num commit novo não tira ele do
              histórico. Revogue e troque a chave primeiro, depois limpe. Uma chave vazada num repositório de portfólio é a única coisa pior que não ter portfólio.
            </p>
          </Note>
          <p>
            Se a maior parte do seu trabalho de verdade está em repositórios privados (um estágio, um cliente, uma disciplina que proíbe publicar as soluções), diga isso no README
            do perfil. O GitHub também tem uma configuração para contar contribuições privadas no gráfico sem mostrar quais foram.
          </p>
        </>
      ),
    },
    {
      id: "portfolio",
      title: "Você precisa de um site de portfólio?",
      body: (
        <>
          <p>
            Para vagas de backend, dados e infraestrutura, normalmente não. Um GitHub arrumado resolve, e um portfólio que é um template com três cards apontando de volta para o
            GitHub só acrescenta um clique.
          </p>
          <p>
            Para frontend e vagas próximas de design, sim, porque o site é o projeto. Aí ele precisa ser rápido, acessível e funcionar no celular, porque é exatamente isso que a
            pessoa vai conferir. Coloque a nota do Lighthouse no README se ela for boa.
          </p>
          <p>De qualquer jeito, a demo de um projeto vale mais que um portfólio sobre o projeto. Publique as coisas. Os planos gratuitos existem exatamente para isso.</p>
        </>
      ),
    },
    {
      id: "repo-to-resume",
      title: "Do repositório para a linha do currículo",
      body: (
        <>
          <p>
            O repositório e o currículo devem contar a mesma história em dois níveis de zoom. A linha do currículo faz uma afirmação; o repositório deixa qualquer um conferir.
            Escreva a linha com a <Link href="/pt-br/resources/resume-guide#xyz">fórmula XYZ</Link> e garanta que o número dela possa ser encontrado ou reproduzido a partir do
            README.
          </p>
          <Example
            before="App de clima — React, API"
            after="Construí um PWA de clima em React que guarda a previsão offline; performance do Lighthouse de 54 para 96 depois de dividir o código e comprimir as imagens. github.com/anasouza/tempo"
            note="O README do repositório mostra as duas medições do Lighthouse. A afirmação e a prova ficam a um clique de distância."
          />
          <Example
            before="Contribuí com open source."
            after="Corrigi um bug de leitura de datas numa biblioteca open source de feriados brasileiros (2 PRs aceitos, 1.400 estrelas); adicionei testes para 12 feriados estaduais."
            note="Cite o projeto se ele for conhecido, coloque o link dos PRs e conte o que foi aceito, não o que você abriu."
          />
          <p>
            O Rayume está sendo feito para escrever as linhas de projeto a partir do que você coloca no seu currículo mestre, então esta também é a hora de colar os números de
            verdade. A IA consegue reescrever uma afirmação. Ela não consegue inventar a nota do Lighthouse.
          </p>
        </>
      ),
    },
    {
      id: "checklist",
      title: "Antes de colocar o link",
      body: (
        <>
          <Checklist
            id="github-before-link"
            items={[
              { label: "Tem README de perfil", detail: "Quem você é, o que está construindo, como falar com você. Sem parede de badges." },
              { label: "Os projetos do currículo estão fixados", detail: "Todo projeto do PDF está a um clique do seu perfil." },
              { label: "Todo fixado tem descrição", detail: "Uma linha na caixa About, mais os tópicos." },
              { label: "Cada README fixado responde às cinco perguntas", detail: "O quê, por quê, stack, como rodar, o que você fez." },
              { label: "Uma demo ou print perto do topo", detail: "Link ao vivo se estiver publicado, uma imagem se não estiver." },
              { label: "Nenhum segredo no histórico", detail: "Chaves revogadas e trocadas se algo já vazou." },
              { label: "Ruído arquivado", detail: "Repositórios vazios, forks intocados e templates de disciplina fora de vista." },
              { label: "Os links do currículo funcionam", detail: "Abra cada um numa janela anônima. Repositórios privados mostram 404 para todo mundo." },
            ]}
          />
        </>
      ),
    },
  ],
};
