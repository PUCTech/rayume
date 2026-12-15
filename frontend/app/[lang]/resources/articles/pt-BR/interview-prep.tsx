import Link from "next/link";
import type { Article } from "../../content";
import { Checklist, Cite, Example, Note } from "../../parts";
import { article as en } from "../interview-prep";

// the pt-BR version of ../interview-prep.tsx
export const article: Article = {
  ...en,
  title: "Como se preparar para uma entrevista de tecnologia",
  description: "As etapas de uma entrevista de tecnologia em início de carreira, o que cada uma avalia e como responder com histórias do seu próprio currículo.",
  author: "Time do Rayume",
  sections: [
    {
      id: "pipeline",
      title: "O caminho de sempre",
      body: (
        <>
          <p>A maioria dos processos para início de carreira é feita das mesmas quatro partes, em alguma ordem e com outros nomes.</p>
          <ol>
            <li>
              <strong>Conversa com o recrutador.</strong> Uma ligação curta sobre sua trajetória, a vaga, a logística e, muitas vezes, a autorização de trabalho. O handbook da
              GitLab descreve o processo deles como candidatura, conversa de triagem, uma avaliação para algumas vagas, uma entrevista técnica para algumas vagas e depois as
              entrevistas com o time.
              <Cite n={1} />
            </li>
            <li>
              <strong>Teste online ou desafio para casa.</strong> Problemas de código com tempo, ou um projeto pequeno. O desafio do Nubank dura umas duas semanas, e “o que
              importa é mostrar um raciocínio estruturado”; você não precisa terminar.
              <Cite n={2} />
            </li>
            <li>
              <strong>Entrevistas técnicas.</strong> Código ao vivo com um engenheiro. Na triagem por telefone do Google: “Esteja preparado para escrever de 20 a 30 linhas de
              código na linguagem que você mais domina.”
              <Cite n={3} /> A Amazon descreve “uma possível combinação de exercícios verbais e de código”.
              <Cite n={4} />
            </li>
            <li>
              <strong>Comportamental.</strong> Perguntas sobre o que você já fez. Na Amazon, “cada entrevistador costuma fazer duas ou três perguntas sobre sucessos ou desafios”,
              ligadas aos Leadership Principles deles.
              <Cite n={4} />
            </li>
          </ol>
          <p>
            Design de sistemas é leve ou nem aparece para estagiários e recém-formados. O Nubank deixa a entrevista de arquitetura para candidatos seniores,
            <Cite n={2} /> e o guia do Google coloca design nos níveis em que ele se aplica.
            <Cite n={3} /> Se alguém pedir a um júnior para desenhar um encurtador de URL, o que a pessoa quer é te ver raciocinar em voz alta.
          </p>
        </>
      ),
    },
    {
      id: "nubank",
      title: "Um processo em detalhe: Nubank",
      body: (
        <>
          <p>O Nubank publica o processo para engenheiros de software, e ele é um bom mapa do estilo prático que muitas empresas adotaram:</p>
          <ol>
            <li>Formulário de candidatura, cerca de uma semana.</li>
            <li>Desafio para casa, cerca de duas semanas.</li>
            <li>Pair programming com uma pessoa engenheira do Nubank: “explicar seu raciocínio, receber feedback e adaptar as soluções em tempo real”.</li>
            <li>Arquitetura, só para candidatos seniores.</li>
            <li>Entrevista de engenharia: algoritmos, lógica, design de sistemas.</li>
            <li>Uma entrevista de cultura com o time de aquisição de talentos, pedindo “experiências passadas que mostrem colaboração e adaptabilidade”.</li>
          </ol>
          <blockquote>
            “Curiosidade, fazer perguntas e abertura valem mais do que perfeição.”
            <Cite n={2} />
          </blockquote>
          <p>
            As big techs americanas ainda testam estruturas de dados e algoritmos diretamente; os guias do Google e da Amazon dizem isso.
            <Cite n={3} />
            <Cite n={4} /> Processos como o do Nubank se apoiam em desafios para casa e pareamento. Prepare-se para os dois: os temas de algoritmos abaixo, mais ler código que
            não foi você que escreveu e falar enquanto muda esse código.
          </p>
        </>
      ),
    },
    {
      id: "technical",
      title: "Etapas técnicas, segundo o próprio Google",
      body: (
        <>
          <p>
            O guia de preparação para engenheiros de software do Google é antigo o bastante para dizer que não há IDE e para mandar treinar no quadro branco (a maioria dos
            processos hoje usa um editor compartilhado), mas os conselhos sobre como se comportar continuam valendo:
            <Cite n={3} />
          </p>
          <ul>
            <li>“Queremos entender como você pensa, então explique seu raciocínio e suas decisões ao longo de toda a entrevista.”</li>
            <li>“Muitas perguntas serão abertas de propósito… fique à vontade para fazer perguntas específicas se precisar de esclarecimento.”</li>
            <li>“Se precisar, comece pela solução de força bruta e melhore a partir dela — só avise o entrevistador que é isso que você está fazendo, e por quê.”</li>
            <li>“Não se preocupe com pequenos erros de sintaxe.”</li>
          </ul>
          <p>
            A sequência dele: esclarecer o problema, explicar a abordagem, escrever o código e, por fim: “Otimize o código, faça casos de teste e encontre os bugs.” Os temas que
            ele lista são arrays, listas ligadas, pilhas, filas, hash maps, árvores, heaps, grafos (BFS e DFS), ordenação, recursão, programação dinâmica e Big-O, e ele recomenda o
            <em> Cracking the Coding Interview</em>.
            <Cite n={3} />
          </p>
          <p>Treine em voz alta. Resolver um problema em silêncio e resolver narrando são habilidades diferentes, e só a segunda está sendo avaliada.</p>
          <h3>Desafios para casa e pareamento</h3>
          <p>
            Um desafio para casa é avaliado por alguém que lê seu código depois, então facilite a leitura. Coloque um README dizendo como rodar, o que você escolheu e por quê, e o
            que faria com mais tempo. Inacabado com um plano claro vale mais que terminado e confuso; o Nubank diz com todas as letras que você não precisa terminar.
            <Cite n={2} />
          </p>
          <p>
            As etapas de pareamento parecem mais um dia normal de trabalho. Leia o código existente antes de mudar, diga o que você vai tentar e trate as dicas do entrevistador como
            dicas. Ele está olhando como você recebe feedback tanto quanto o que você digita.
          </p>
        </>
      ),
    },
    {
      id: "star",
      title: "Respostas comportamentais com STAR",
      body: (
        <>
          <p>
            A Amazon define STAR como “um método estruturado de responder a uma pergunta falando da situação, da tarefa, da ação e do resultado específicos”.
            <Cite n={4} /> A ideia por trás da entrevista comportamental é que o que você fez antes prevê o que vai fazer depois, então eles querem uma história real, não sua
            filosofia sobre trabalho em equipe.
          </p>
          <h3>Um exemplo completo</h3>
          <p>
            Pegue uma linha do <Link href="/pt-br/resources/resume-guide">guia de currículo</Link>: “Desenvolvi a tela de horários de um app de campus em React Native usado por
            1.200 alunos da PUC-SP, reduzindo o carregamento de 3,1 s para 0,8 s com cache offline das grades.” A pergunta: <em>me conte de uma vez em que algo deu errado perto do prazo.</em>
          </p>
          <ul>
            <li>
              <strong>Situação.</strong> Duas semanas antes da matrícula, a tela de horários do nosso app levava mais de três segundos para carregar no Wi-Fi da universidade, e
              os 40 testadores do beta estavam reclamando.
            </li>
            <li>
              <strong>Tarefa.</strong> A tela era minha. Ela precisava estar utilizável antes de 1.200 alunos abrirem na mesma manhã.
            </li>
            <li>
              <strong>Ação.</strong> Fiz o profiling e vi que a gente buscava a grade inteira de novo toda vez que a tela abria. Guardei em cache no aparelho, atualizei em segundo
              plano e avisei o time que ia largar o modo escuro, que era meu, para entregar a tempo.
            </li>
            <li>
              <strong>Resultado.</strong> O carregamento caiu de 3,1 s para 0,8 s, lançamos no prazo e o time reaproveitou o cache na tela de notas.
            </li>
          </ul>
          <p>
            Repare no “eu” da ação: o entrevistador está contratando você, não o seu grupo. O resultado tem números, e são os mesmos números do currículo. Em voz alta, isso dá uns
            90 segundos. Pare aí e deixe a pessoa perguntar.
          </p>
          <h3>Tenha cinco ou seis prontas</h3>
          <p>
            Um conflito num projeto em grupo. Um bug que você perseguiu por tempo demais. Um prazo. Um fracasso, e o que mudou depois. Algo que você teve que aprender rápido. Algo
            que você liderou. Ligue cada uma a uma linha do currículo, e uma história responde a várias perguntas.
          </p>
        </>
      ),
    },
    {
      id: "your-resume",
      title: "Percorra seu currículo linha por linha",
      body: (
        <>
          <p>
            Todo tópico é uma pergunta esperando para acontecer. Antes de cada entrevista, abra a versão do currículo que você mandou para aquela vaga e, para cada linha,
            responda: o que eu fiz, e não o time? Por que essa stack? Como eu medi esse número? O que eu faria diferente?
          </p>
          <p>
            Se não souber responder, reescreva ou corte a linha antes da entrevista, não durante. A Gupy avisa que descrições infladas atrapalham “quando chegar à análise
            humana”,
            <Cite n={5} /> e para Bock qualquer mentira no currículo eliminava o candidato.
            <Cite n={6} /> A entrevista é onde essa análise humana acontece.
          </p>
          <Example
            before="Arquitetei uma infraestrutura escalável de microsserviços."
            after="Separei o monólito de um projeto de disciplina em dois serviços FastAPI, para o scraper poder cair e reiniciar sem derrubar a API."
            note="A primeira convida a um interrogatório de design de sistemas que você não vai ganhar. A segunda abre uma conversa que você consegue conduzir."
          />
        </>
      ),
    },
    {
      id: "questions",
      title: "Perguntas para fazer a eles",
      body: (
        <>
          <p>Você vai ter cinco minutos no final. Use; “sem perguntas” parece falta de interesse. Estas são sugestões nossas, não uma lista oficial de ninguém:</p>
          <ul>
            <li>Como são os primeiros 90 dias de alguém nesta vaga?</li>
            <li>Como funciona o code review, e em quanto tempo os juniores recebem feedback?</li>
            <li>O que o time entregou recentemente?</li>
            <li>O que diferencia os estagiários ou recém-formados que se dão muito bem aqui?</li>
            <li>Como é o resto do processo, e quando devo ter retorno?</li>
          </ul>
          <p>
            Pule o que a página de carreiras já responde. Eles percebem. Deixe as perguntas de salário para depois da proposta; o{" "}
            <Link href="/pt-br/resources/first-offer">guia da primeira proposta</Link> mostra como lidar com elas.
          </p>
        </>
      ),
    },
    {
      id: "brazil",
      title: "No Brasil: processos seletivos e inglês",
      body: (
        <>
          <p>
            Os programas de estágio e trainee das grandes empresas brasileiras funcionam como processos seletivos com etapas próprias: inscrição, testes online (lógica e
            técnico), uma dinâmica de grupo ou case ao vivo e as entrevistas finais. O formato muda a cada edição, então leia a página do programa deste ano, não o post de blog do
            ano passado.
          </p>
          <p>
            A dinâmica de grupo não tem equivalente nos EUA. Ela premia quem constrói em cima das ideias dos outros e mantém o grupo no tempo, mais do que quem ganha a discussão.
          </p>
          <h3>Entrevistas em inglês</h3>
          <p>
            Vagas remotas nos EUA entrevistam em inglês, e o currículo deve acompanhar: a orientação da Gupy é escrever no idioma da vaga.
            <Cite n={7} /> A fluência é um diferencial de verdade aqui. O Brasil ficou em 75º de 123 países no EF English Proficiency Index 2025, uma nota de “baixa proficiência”
            de 482, com fala (464) e escrita (442) abaixo de leitura (516).
            <Cite n={8} /> Quem faz o teste se seleciona sozinho, então leia com cautela, mas o padrão é conhecido: muita gente lê documentação em inglês o dia todo e quase nunca
            fala.
          </p>
          <p>
            Feche essa distância de propósito. Resolva problemas de treino narrando em inglês. Grave suas histórias STAR em inglês e ouça. Na conversa com o recrutador, pergunte
            quais etapas serão em inglês; não achamos nenhuma empresa que documente isso para candidatos brasileiros, então pergunte em vez de supor.
          </p>
        </>
      ),
    },
    {
      id: "night-before",
      title: "Na noite anterior",
      body: (
        <>
          <Checklist
            id="interview-night-before"
            items={[
              { label: "Releia a vaga", detail: "Marque os três requisitos que mais importam e escolha uma história para cada." },
              { label: "Releia o currículo que você mandou", detail: "A versão adaptada para esta vaga, não o seu currículo mestre." },
              { label: "Saiba o formato", detail: "Qual etapa, quanto tempo, com quem, em qual ferramenta. Pergunte ao recrutador se ninguém disse." },
              { label: "Teste seu equipamento", detail: "Câmera, microfone, o link do editor compartilhado, um carregador por perto." },
              { label: "Escolha sua linguagem", detail: "A linguagem de programação que você mais domina, do começo ao fim." },
              { label: "Anote suas perguntas", detail: "Duas ou três, num papel ao seu lado." },
              { label: "Vá dormir", detail: "Mais um problema à 1 da manhã não muda o resultado. Descanso muda." },
            ]}
          />
          <Note>
            <p>Se você escorregar no meio da entrevista, diga e corrija. A frase do Nubank sobre curiosidade valer mais que perfeição vale para todo mundo.</p>
          </Note>
        </>
      ),
    },
  ],
};
