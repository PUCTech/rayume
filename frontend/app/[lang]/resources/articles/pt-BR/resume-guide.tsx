import Link from "next/link";
import type { Article } from "../../content";
import { Checklist, Cite, Example, Note } from "../../parts";
import { article as en } from "../resume-guide";

// the pt-BR version of ../resume-guide.tsx: same slug, sections and sources; quotes from English sources in free translation
export const article: Article = {
  ...en,
  title: "Como escrever seu primeiro currículo de tecnologia",
  description: "Uma página, a ordem certa, tópicos com números e o que deixar de fora no Brasil e nos EUA. Tudo com fonte.",
  author: "Time do Rayume",
  sections: [
    {
      id: "one-page",
      title: "Uma página só",
      body: (
        <>
          <p>
            Se você é estudante ou recém-formado, a regra é essa. O Tech Interview Handbook, um guia popular escrito por um ex-engenheiro da Meta, diz sem rodeios: “Use
            só 1 página no seu currículo.”
            <Cite n={1} /> Laszlo Bock, que comandou as contratações do Google, trabalha com mais ou menos uma página para cada dez anos de experiência.
            <Cite n={2} /> O escritório de carreiras de Harvard entrega modelos de uma página para os alunos.
            <Cite n={3} />
          </p>
          <p>
            Uma segunda página não te faz parecer mais experiente. Ela obriga quem lê a escolher o que pular, e a pessoa vai pular a coisa errada. Passou de uma página? Corte
            o tópico mais fraco. Não diminua a fonte.
          </p>
          <p>
            A definição de Bock vale para tudo o que vem abaixo: “O único objetivo de um currículo é te fazer passar da primeira triagem e chegar a uma entrevista.”
            <Cite n={4} /> Não é sua biografia. É o argumento para uma conversa.
          </p>
        </>
      ),
    },
    {
      id: "order",
      title: "A ordem das seções para estudantes e recém-formados",
      body: (
        <>
          <p>
            Enquanto você estuda, a formação vem primeiro. O recrutador sabe que você é estudante; esconder não engana ninguém. O Tech Interview Handbook recomenda a
            formação no topo para quem ainda estuda ou tem menos de três anos de experiência.
            <Cite n={1} />
          </p>
          <h3>Enquanto você estuda</h3>
          <ol>
            <li>
              <strong>Cabeçalho:</strong> nome, email, telefone, cidade, GitHub, LinkedIn ou portfólio.
            </li>
            <li>
              <strong>Formação:</strong> universidade, curso, mês e ano previstos de formatura.
            </li>
            <li>
              <strong>Experiência:</strong> estágios, monitoria, trabalhos de meio período.
            </li>
            <li>
              <strong>Projetos:</strong> dois ou três, cada um com link.
            </li>
            <li>
              <strong>Habilidades.</strong>
            </li>
            <li>
              <strong>Opcional:</strong> hackathons, grupos de estudantes, liderança, se ainda não aparecem acima.
            </li>
          </ol>
          <h3>Quando você já tem experiência de verdade</h3>
          <p>
            Depois de um emprego em tempo integral ou de um estágio de peso, a Experiência sobe para cima da Formação, e a Formação encolhe para duas linhas. Tire o CR, a
            não ser que seja alto: menos de 40% dos empregadores americanos filtram pela média, um número que a NACE publica há três anos seguidos.
            <Cite n={5} />
          </p>
          <p>
            A ordem importa menos do que o que a pessoa encontra nela. Na pesquisa da NACE com 237 empregadores dos EUA, quase 90% procuram no currículo evidências de
            resolução de problemas e quase 80% de trabalho em equipe; comunicação escrita, iniciativa, ética de trabalho e habilidades técnicas passam de 70%.
            <Cite n={6} /> Repare na palavra <em>evidência</em>. Uma lista de habilidades não mostra trabalho em equipe. Um tópico sobre o projeto de quatro pessoas que você
            entregou mostra.
          </p>
        </>
      ),
    },
    {
      id: "projects",
      title: "Projetos e hackathons",
      body: (
        <>
          <p>
            Para um estudante, projeto é experiência. O Tech Interview Handbook pede pelo menos dois, com a sua parte explicada e o nome de cada um com link para onde dê para
            ver.
            <Cite n={1} />
          </p>
          <p>
            Um projeto precisa de quatro coisas: o nome, com link; uma linha sobre o que ele é; a stack; e um ou dois tópicos sobre o que <em>você</em> fez e o que saiu disso.
            Se era um time de quatro, diga qual parte foi sua. O entrevistador vai perguntar de qualquer jeito.
          </p>
          <Example
            before="Desenvolvi um app para o campus usando React Native e Firebase."
            after="Desenvolvi a tela de horários de um app de campus em React Native usado por 1.200 alunos da PUC-SP, reduzindo o carregamento de 3,1 s para 0,8 s com cache offline das grades."
            note="Quem usou, quantos, qual parte foi sua e um número de antes e depois."
          />
          <h3>Hackathons</h3>
          <p>
            Hackathon é um projeto com prazo e placar, então escreva como um: o que você construiu, quanto tempo tinha, a stack e em que lugar ficou, entre quantos times.
            “2º de 48 times” diz mais que “Finalista”, e muito mais que “Participei”.
          </p>
          <Example
            before="Participei de um hackathon da universidade."
            after="2º lugar entre 48 times em um hackathon de 36 horas com um protótipo de alerta de fraude em Pix; construí o serviço de score em FastAPI e o dashboard da demo."
          />
        </>
      ),
    },
    {
      id: "experience",
      title: "Estágios e monitoria",
      body: (
        <>
          <p>
            O estágio é o sinal mais forte que os empregadores americanos citam. No Job Outlook 2026 da NACE, quando o empregador escolhe entre dois candidatos iguais em todo o
            resto, um estágio na própria empresa e um estágio no mesmo setor são os critérios de desempate mais fortes, à frente de liderança, atividades extracurriculares e
            média 3,0 ou mais.
            <Cite n={7} />
          </p>
          <p>
            Coloque o estágio em Experiência com o seu cargo de verdade (“Estagiário de Desenvolvimento” ou “Software Engineering Intern”, no idioma do currículo), e não em uma
            caixinha separada. Um ano de estágio em uma fintech é um emprego. Escreva como um.
          </p>
          <p>
            Monitoria conta também. Ela mostra que você entende uma matéria bem o bastante para explicar, e vem com números: quantos alunos, quantas horas, qual disciplina.
          </p>
          <Example
            before="Monitor de Estruturas de Dados."
            after="Conduzi aulas práticas semanais para 60 alunos de Estruturas de Dados e escrevi 14 exercícios em Python com correção automática, reutilizados no semestre seguinte."
          />
          <p>
            Trabalho fora de tecnologia entra na página se couber. Alguns dos melhores tópicos que Bock já citou vieram de um supermercado e de um restaurante, o que nos leva à
            fórmula.
          </p>
        </>
      ),
    },
    {
      id: "xyz",
      title: "Escreva os tópicos com a fórmula XYZ",
      body: (
        <>
          <p>
            Bock publicou a fórmula no LinkedIn em 2014, quando chefiava People Operations no Google, e ela continua sendo a melhor regra para um tópico: “Conquistei [X],
            medido por [Y], fazendo [Z].”
            <Cite n={4} />
          </p>
          <blockquote>
            “Em outras palavras: comece com um verbo de ação, meça em números o que você conquistou, dê uma base de comparação e conte o que você fez para chegar lá.”
            <Cite n={4} />
          </blockquote>
          <p>
            Muito blog distorce a fórmula para “X fazendo Y, resultando em Z”. A versão acima é a original, e a parte que costuma sumir é a base de comparação. Esta é a
            reescrita do próprio Bock:
          </p>
          <Example
            before="Estudei o desempenho financeiro de empresas e fiz recomendações de investimento."
            after="Melhorei o desempenho do portfólio em 12% (US$ 1,2 milhão) em um ano, refinando o cálculo do custo de capital para mercados com pouca informação e rebalanceando o portfólio a partir das novas avaliações."
            note={
              <>
                O exemplo do Bock, traduzido. “Acrescentar ‘(US$ 1,2 milhão)’ antecipa a pergunta de quem avalia: 12% é muito ou pouco?”
                <Cite n={4} />
              </>
            }
          />
          <p>O mesmo movimento funciona no currículo de um estudante:</p>
          <Example
            before="Trabalhei no backend de um projeto em grupo."
            after="Reduzi a latência p95 da API de 900 ms para 180 ms em um projeto de disciplina com quatro pessoas, adicionando cache em Redis e índices nas duas consultas mais lentas do Postgres."
          />
          <Example
            before="Ajudei a organizar o clube de programação."
            after="Fiz o clube de programação da universidade crescer de 25 para 110 membros em dois semestres, com sessões semanais de resolução de problemas e um programa de mentoria para calouros."
          />
          <Example
            before="Responsável pelos testes."
            after="Aumentei a cobertura de testes do serviço de cobrança do meu time de estágio de 41% para 78%, escrevendo 120 casos em pytest para os fluxos de fatura e reembolso."
            note="“Responsável por” descreve um anúncio de vaga. Comece pelo que você fez."
          />
        </>
      ),
    },
    {
      id: "numbers",
      title: "Números quando você não tem métricas",
      body: (
        <>
          <p>
            “Não tenho nada para medir” é a objeção de todo mundo, e Bock respondeu no mesmo texto: “Pode parecer difícil medir o seu trabalho, mas quase sempre existe algo
            para mostrar.”
            <Cite n={4} /> Os exemplos dele nem são de tecnologia:
          </p>
          <blockquote>
            “‘Atendi 85 clientes por dia com 100% de precisão’ soa bem, mesmo que os clientes fossem pessoas que você atendeu no caixa de um supermercado. Fica ainda melhor se
            você acrescentar ‘…contra uma média de 70 clientes com 90% de precisão dos meus colegas.’”
            <Cite n={4} />
          </blockquote>
          <p>Coisas que um estudante consegue contar sem o dashboard de uma empresa:</p>
          <ul>
            <li>Usuários, downloads, estrelas ou forks no GitHub de algo que você fez.</li>
            <li>Antes e depois: tempo de carregamento, tamanho do bundle, tempo de consulta, tempo de build.</li>
            <li>Cobertura de testes, endpoints, telas.</li>
            <li>O tamanho da base de dados com que você trabalhou.</li>
            <li>Sua colocação entre quantos times, e o tempo que vocês tinham.</li>
            <li>Alunos, horas e encontros na monitoria; membros e eventos em um grupo de estudantes.</li>
          </ul>
          <p>
            Duas regras. Todo número precisa de uma base, o Y do Bock: “180 ms” diz pouco, “de 900 ms para 180 ms” diz alguma coisa. E todo número precisa sobreviver a “como
            você mediu isso?”. Uma estimativa vale, se você souber explicar na entrevista. Um número inventado não: para Bock, qualquer mentira no currículo elimina o candidato.
            <Cite n={2} />
          </p>
          <Note>
            <p>Ainda sem usuários? Meça na sua máquina. “Subi a nota de performance do Lighthouse de 54 para 92” é um número real e verificável.</p>
          </Note>
        </>
      ),
    },
    {
      id: "skills",
      title: "Uma seção de habilidades que se sustenta",
      body: (
        <>
          <p>
            Pense nela como uma tabela de consulta, não como uma vitrine. Os recrutadores buscam por habilidade no sistema de recrutamento (o{" "}
            <Link href="/resources/ats-checklist">checklist de ATS</Link> tem os números), então os nomes devem ser os da vaga, escritos do jeito que a vaga escreve.
          </p>
          <ul>
            <li>Agrupe por tipo, uma linha cada: Linguagens, Frameworks, Bancos de dados, Ferramentas.</li>
            <li>Seja preciso: “PostgreSQL”, não “bancos de dados”; “React”, não “frontend”.</li>
            <li>Liste só o que aguenta uma pergunta de entrevista. Um tutorial de fim de semana ainda não faz de Rust uma habilidade.</li>
            <li>Nada de barrinhas e estrelas. “Python ●●●●○” não diz nada para uma pessoa e vira lixo no parser.</li>
            <li>Nada de lista de soft skills. “Trabalho em equipe” numa linha de habilidades não prova nada; o tópico sobre o projeto em grupo prova.</li>
          </ul>
          <p>
            Idiomas entram aqui também, e para quem é do Brasil isso não é enfeite. Se você vai se candidatar a vagas remotas nos EUA, “Inglês: fluente, uso diário no estágio”
            vale uma linha. Mais sobre isso no <Link href="/resources/interview-prep">guia de entrevistas</Link>.
          </p>
        </>
      ),
    },
    {
      id: "links",
      title: "Links",
      body: (
        <>
          <p>
            GitHub, LinkedIn e portfólio, se tiver, no cabeçalho. O nome de cada projeto com link para o repositório ou a demo.
            <Cite n={1} />
          </p>
          <p>
            Mostre o endereço como texto: <code>github.com/lucasm</code>, e não a palavra “GitHub” com um link por trás. O hiperlink se perde quando um parser extrai o texto ou
            quando o recrutador imprime a página; o endereço sobrevive aos dois. Depois, confira para onde os links levam. Quem clica e encontra um GitHub cheio de forks vazios
            aprendeu alguma coisa, e não foi boa. O <Link href="/resources/github-profile">guia do GitHub</Link> fala do que a pessoa deveria encontrar.
          </p>
        </>
      ),
    },
    {
      id: "leave-out",
      title: "O que deixar de fora, no Brasil e nos EUA",
      body: (
        <>
          <p>
            O currículo brasileiro tradicionalmente leva foto, idade, estado civil, CPF ou RG e endereço completo. Nada disso te ajuda, e parte disso abre espaço justamente para a
            discriminação que a lei proíbe.
          </p>
          <h3>No Brasil</h3>
          <p>
            A Lei 9.029/1995, com a redação de 2015, proíbe “qualquer prática discriminatória e limitativa para efeito de acesso à relação de trabalho” por motivo de sexo,
            origem, raça, cor, estado civil, situação familiar, deficiência e idade, entre outros.
            <Cite n={8} /> Não há motivo para entregar isso na primeira página. A Vagas.com coloca o estado civil entre o que não incluir e lembra que a LGPD trata a foto como
            dado sensível, porque ela pode revelar origem racial ou étnica.
            <Cite n={9} /> A orientação da Gupy para candidatos é mais direta: “Não insira imagens nem fotos”, já que a IA deles não lê imagens e elas podem atrapalhar a
            importação.
            <Cite n={10} />
          </p>
          <ul>
            <li>
              <strong>Foto:</strong> fora. Deixe para o LinkedIn.
            </li>
            <li>
              <strong>Idade ou data de nascimento:</strong> fora.
            </li>
            <li>
              <strong>Estado civil, filhos:</strong> fora.
            </li>
            <li>
              <strong>CPF, RG:</strong> fora. A empresa pede quando for te contratar, não antes.
            </li>
            <li>
              <strong>Endereço completo:</strong> cidade e estado bastam. “São Paulo, SP.”
            </li>
          </ul>
          <h3>Nos EUA</h3>
          <p>
            O escritório de carreiras de Harvard lista foto, idade e gênero entre o que um currículo não deve ter,
            <Cite n={3} /> e a Harvard Law School manda os candidatos “deixarem a foto para o LinkedIn”.
            <Cite n={11} /> Empregadores americanos preferem nem receber informações protegidas por lei antidiscriminação.
          </p>
          <Note kind="warning">
            <p>
              Um artigo de um site brasileiro de vagas sobre fotos afirma que alguns países, “como os Estados Unidos”, costumam exigir uma.
              <Cite n={9} /> É o contrário. Nos EUA, a norma é não mandar foto.
            </p>
          </Note>
          <h3>Em qualquer lugar</h3>
          <p>
            Corte também “referências disponíveis sob solicitação” (todo mundo sabe), o objetivo profissional, o telefone ou email do seu emprego atual,
            <Cite n={1} /> e qualquer coisa confidencial de um emprego anterior. Bock contou que de 5% a 10% dos currículos que ele avaliava vazavam informação confidencial, o
            que sozinho já eliminava a contratação.
            <Cite n={2} />
          </p>
        </>
      ),
    },
    {
      id: "file",
      title: "Formato e nome do arquivo",
      body: (
        <>
          <p>
            Mande um PDF com texto de verdade, que dá para selecionar, a não ser que a vaga peça outra coisa. O Greenhouse, um ATS presente em boa parte das contratações de
            tecnologia nos EUA, aceita DOC, DOCX, PDF, RTF e TXT,
            <Cite n={12} /> e o Tech Interview Handbook recomenda PDF com texto selecionável.
            <Cite n={1} /> E mantenha o arquivo leve: “O Greenhouse Recruiting não consegue ler currículos com mais de 2,5 MB.”
            <Cite n={13} />
          </p>
          <p>
            Para testar um arquivo, abra, selecione tudo, copie e cole num editor de texto simples. Se o texto vier completo e na ordem, um parser consegue ler.
          </p>
          <h3>Gupy e DOCX</h3>
          <p>
            A Gupy é a exceção que importa no Brasil. A orientação deles diz “Prefira salvar o documento no formato doc ou docx” e afirma que PDFs são lidos como imagem.
            <Cite n={10} /> Isso vale para um PDF digitalizado, não para um com camada de texto, mas o sistema é deles. Duas coisas para saber. A Gupy transforma seu arquivo nos
            campos do perfil dela, e é esse perfil que as empresas veem, então depois de enviar leia cada campo que ela preencheu e corrija o que veio errado. E se a vaga pedir
            DOCX explicitamente, mande DOCX. O Rayume exporta só PDF, então na Gupy essa revisão fica com você.
          </p>
          <h3>O nome do arquivo</h3>
          <p>
            <code>Nome-Sobrenome-Curriculo.pdf</code>. Sem espaços, sem “final_v3”, sem “CV (2)”. Nenhuma norma exige isso; só deixa seu arquivo fácil de achar numa pasta com 200
            downloads.
          </p>
        </>
      ),
    },
    {
      id: "seconds",
      title: "Sobre os 7,4 segundos",
      body: (
        <>
          <p>
            Você já deve ter lido que recrutadores gastam seis ou sete segundos num currículo. O número vem da Ladders, uma empresa de busca de emprego, cujo estudo de
            rastreamento ocular de 2018 encontrou uma primeira olhada média de 7,4 segundos, contra uns seis na edição de 2012.
            <Cite n={14} />
          </p>
          <p>
            Leia com cuidado. O relatório nunca disse quantos recrutadores participaram, quanta experiência tinham, nem que vagas e currículos olharam, e a Ladders vende
            serviços de busca de emprego. Susan Gygax, recrutadora, escrevendo para a ERE, chamou isso de “métrica de vácuo” e lembrou que o número implica uns dez currículos por
            minuto.
            <Cite n={15} />
          </p>
          <p>
            O que o estudo disse sobre layout é mais útil que o número. Layouts simples, títulos claros, cargos em negrito e conquistas em tópicos prendiam a atenção; páginas
            poluídas, várias colunas e frases longas se saíram pior.
            <Cite n={14} /> Então entenda os 7,4 segundos como “a primeira olhada é curta”, não como um cronômetro. Tudo acima é sobre fazer essa primeira olhada valer. Depois,
            passe a página pelo <Link href="/resources/ats-checklist">checklist de ATS</Link>.
          </p>
        </>
      ),
    },
    {
      id: "checklist",
      title: "Antes de dar por pronto",
      body: (
        <>
          <Checklist
            id="resume-before-send"
            items={[
              { label: "Uma página", detail: "Se passar, corte o tópico mais fraco, não o tamanho da fonte." },
              { label: "Formação primeiro, se você ainda estuda", detail: "Universidade, curso e mês e ano previstos para a formatura." },
              { label: "Cada tópico diz o que você fez e o que mudou", detail: "Com um número, quando você tiver um de verdade." },
              { label: "Você consegue falar sobre cada habilidade da lista", detail: "Alguém vai perguntar." },
              { label: "Todos os links abrem", detail: "Clique em cada um a partir do próprio PDF." },
              { label: "O texto copia na ordem certa", detail: "Selecione tudo, copie e cole num editor de texto simples." },
              { label: "O nome do arquivo tem o seu nome", detail: "Nome-Sobrenome-Curriculo.pdf." },
            ]}
          />
          <p>
            Agora confira se os links se sustentam: o <Link href="/resources/github-profile">guia de GitHub</Link> mostra o que as pessoas encontram quando clicam.
          </p>
        </>
      ),
    },
  ],
};
