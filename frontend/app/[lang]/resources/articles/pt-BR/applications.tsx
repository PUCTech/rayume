import Link from "next/link";
import type { Article } from "../../content";
import { Checklist, Cite, DoDont, Example, Note, Steps, Takeaways } from "../../parts";
import { article as en } from "../applications";

// the pt-BR version of ../applications.tsx
export const article: Article = {
  ...en,
  title: "Candidatura para estágio: indicações, cartas de apresentação e mensagens a frio",
  description: "De onde vêm de verdade as contratações de início de carreira, quando vale escrever uma carta de apresentação e como mandar mensagem para um engenheiro sem parecer um modelo pronto.",
  author: "Time do Rayume",
  sections: [
    {
      id: "where-hires-come-from",
      title: "De onde vêm as contratações",
      body: (
        <>
          <p>
            Clicar em candidatar numa vaga pública é o jeito menos eficiente de entrar numa empresa, e continua sendo o jeito como a maioria consegue o primeiro emprego,
            porque é o único que não depende da ajuda de ninguém. Faça. Só não faça só isso.
          </p>
          <p>
            A Lever, uma empresa de ATS, analisou mais de 4 milhões de candidatos nos sistemas dos clientes e viu que as empresas contratavam cerca de um a cada 100. Por
            indicação de funcionários, a taxa era de 1 em 16; pelo site de carreiras e pelas vagas publicadas, 1 em 152.
            <Cite n={1} /> Os dados são de 2016 e dos clientes de uma única empresa, então leia como uma direção, não como lei. A direção é difícil de ignorar.
          </p>
          <p>
            O mesmo estudo viu que 30% dos candidatos indicados foram considerados pouco qualificados.
            <Cite n={1} /> Uma indicação faz uma pessoa ler o seu currículo. Ela não te dá a vaga, e é por isso que o currículo ainda precisa se sustentar.
          </p>
          <Takeaways
            items={[
              "Candidate-se nas vagas públicas e peça indicações. Faça os dois.",
              "Escreva uma carta de apresentação quando pedirem, ou quando ela explicar algo que o currículo não explica.",
              "Mensagens a frio funcionam quando são curtas, específicas e pedem pouco.",
              "Anote cada candidatura. É nos follow-ups que as pessoas se perdem.",
            ]}
          />
        </>
      ),
    },
    {
      id: "timing",
      title: "Candidate-se cedo, e conheça o calendário",
      body: (
        <>
          <p>
            A contratação de estagiários segue um calendário, e ele começa mais cedo do que os estudantes imaginam. Grandes empresas de tecnologia dos EUA costumam abrir as
            vagas de estágio de verão no outono anterior e preencher conforme os candidatos chegam, então uma vaga aberta em março pode já estar praticamente decidida. Se uma
            empresa que você quer tem temporada certa, marque na agenda com um ano de antecedência.
          </p>
          <p>
            No Brasil, as grandes empresas fazem <em>programas de estágio</em> com período fixo de inscrição, normalmente várias etapas de testes e dinâmicas, e início ligado ao
            semestre letivo. Empresas menores e startups contratam estagiários quando precisam, e por isso vale manter seus perfis na Gupy e no LinkedIn atualizados o ano todo.
          </p>
          <Note>
            <p>
              Antes de se candidatar a qualquer vaga no Brasil, confira o que o seu curso exige. A lei do estágio limita o estagiário do ensino superior a 6 horas por dia e 30
              por semana,
              <Cite n={2} /> e algumas universidades têm papelada própria. O <Link href="/pt-br/resources/first-offer">guia da primeira proposta</Link> fala do resto das regras.
            </p>
          </Note>
        </>
      ),
    },
    {
      id: "referrals",
      title: "Como pedir uma indicação",
      body: (
        <>
          <p>
            Você não precisa de uma rede de contatos para conseguir uma indicação. Precisa de uma pessoa disposta a dizer que vale a pena olhar para você, e as mais fáceis de
            pedir são as que já têm algo em comum com você: ex-alunos da sua universidade, ex-colegas de turma, gente do seu clube de programação, hackathon ou projeto open
            source.
          </p>
          <Steps
            items={[
              { title: "Encontre a pessoa", detail: "Busque no LinkedIn engenheiros da empresa que estudaram na sua universidade ou que têm algo específico em comum com você." },
              { title: "Escolha uma vaga de verdade antes", detail: "Uma indicação é para uma vaga específica. Tenha o link em mãos." },
              { title: "Peça pouco", detail: "Pergunte se a pessoa toparia te indicar, e ofereça mandar tudo o que ela precisar. Não peça um emprego." },
              {
                title: "Faça disso dois minutos de trabalho para ela",
                detail: "Mande o link da vaga, o currículo em PDF e duas linhas sobre por que você combina, que ela pode colar no formulário de indicação.",
              },
              { title: "Agradeça de qualquer jeito", detail: "E conte o que aconteceu. Quem indica gosta de saber." },
            ]}
          />
          <Example
            before="Oi, você pode me indicar na sua empresa? Segue meu CV."
            after="Oi, Marina! Também sou do 3º ano de Computação na PUC-SP (vi que você era do clube de programação). Estou me candidatando ao estágio de backend 2027 no seu time (link). Você toparia me indicar? Mando em anexo o currículo e um resumo de duas linhas para você colar. Sem problema nenhum se não der."
            note="Contexto em comum, uma vaga específica, um sim fácil e um não fácil."
          />
        </>
      ),
    },
    {
      id: "cover-letters",
      title: "Cartas de apresentação: quando vale escrever",
      body: (
        <>
          <p>
            Pergunte se carta de apresentação importa e você vai ouvir todas as respostas. As pesquisas que você encontra se contradizem, e quase todas vêm de empresas que vendem
            ferramentas de currículo ou de carta. A Jobscan, por exemplo, juntou números que vão de recrutadores dizendo que a carta não importa até dados próprios dizendo que ela
            aumenta a taxa de entrevistas.
            <Cite n={3} /> No mesmo artigo, uma especialista em carreira diz que “em vagas de nível inicial em áreas de exatas, a carta de apresentação pesa menos”.
            <Cite n={3} />
          </p>
          <p>Isso bate com o que vemos. Para um estágio em tecnologia, escreva uma quando:</p>
          <ul>
            <li>
              <strong>A vaga pede.</strong> Aí não é opcional, e a falta dela parece que você não seguiu as instruções.
            </li>
            <li>
              <strong>É uma empresa pequena ou uma startup.</strong> Quem pode ler é a fundadora ou o engenheiro que vai ser seu gestor.
            </li>
            <li>
              <strong>Você tem algo para explicar</strong> que não cabe no currículo: está mudando de área, vai se mudar para a cidade, precisa de visto, seu inglês é melhor do que
              o currículo consegue mostrar.
            </li>
          </ul>
          <p>
            Pule quando o formulário não tiver campo para ela, ou quando você for escrever uma genérica. Uma carta modelo com o nome da empresa trocado é pior que nenhuma, porque
            prova justamente o que você não queria provar.
          </p>
        </>
      ),
    },
    {
      id: "cover-letter-shape",
      title: "Uma carta de apresentação em três parágrafos",
      body: (
        <>
          <p>
            O escritório de carreiras de Harvard diz para manter as cartas “concisas e objetivas, com no máximo uma página”.
            <Cite n={4} /> Para um estágio, meia página basta. Três parágrafos:
          </p>
          <Steps
            items={[
              {
                title: "Por que esta empresa, especificamente",
                detail: "Uma coisa que você sabe sobre o produto ou a engenharia deles e que te fez se candidatar. Não a missão deles copiada de volta.",
              },
              {
                title: "Uma prova",
                detail: "O projeto ou trabalho que mais combina com a vaga, em três ou quatro frases com um número. Não repita o currículo inteiro.",
              },
              { title: "O fechamento", detail: "O que você quer que aconteça depois e o que eles precisam saber: data de início, cidade, visto." },
            ]}
          />
          <Example
            before="Venho por meio desta manifestar meu interesse na vaga de Estágio em Engenharia de Software desta conceituada empresa. Sou um estudante esforçado e apaixonado."
            after="Usei o SDK open source de vocês em dois projetos, e o jeito como ele lida com novas tentativas é o motivo de eu me candidatar ao estágio de backend. No semestre passado construí em Go um serviço de lembrete de pagamento num projeto de disciplina com quatro pessoas, que hoje manda 2.000 mensagens por semana para uma academia do bairro."
            note="A primeira abertura serve para qualquer empresa do planeta. A segunda só podia ter sido mandada para esta."
          />
          <DoDont
            do={[
              "Escreva para uma pessoa se conseguir achar o nome. “Olá, time de recrutamento” serve se não conseguir.",
              "Use as palavras da vaga para as habilidades que você tem de verdade, como no currículo.",
              "Mande em PDF, com o mesmo cabeçalho do currículo.",
            ]}
            dont={[
              "Começar com “Venho por meio desta…”. Eles já sabem.",
              "Recontar o currículo em parágrafos.",
              "Colar um rascunho de IA sem reescrever. Quem lê já viu “estou animado para aplicar minhas habilidades” mil vezes este ano.",
            ]}
          />
        </>
      ),
    },
    {
      id: "cold-messages",
      title: "Mensagens a frio que recebem resposta",
      body: (
        <>
          <p>
            A maioria das pessoas para quem você escrever não vai responder. É normal, e não é pessoal: engenheiros recebem muita mensagem. Você aumenta as chances sendo breve,
            específico e fácil de responder com um sim.
          </p>
          <ul>
            <li>
              <strong>Breve:</strong> quatro frases ou menos. A nota de conexão do LinkedIn tem limite de caracteres de qualquer jeito.
            </li>
            <li>
              <strong>Específico:</strong> cite uma coisa real: uma palestra, um post, um repositório, uma funcionalidade que a pessoa entregou.
            </li>
            <li>
              <strong>Pedido pequeno:</strong> uma pergunta, ou quinze minutos. “Você consegue um emprego para mim?” não é pequeno.
            </li>
          </ul>
          <Example
            before="Olá, sou estudante e estou buscando oportunidades. Vocês estão contratando? Adoraria me conectar."
            after="Oi, Tiago! Li seu post sobre a migração do serviço de checkout para Kotlin. Sou estudante de Computação e estou fazendo algo parecido num projeto de disciplina. Posso te fazer uma pergunta sobre como vocês migraram o banco de dados? Pode ser por email."
          />
          <Note kind="warning">
            <p>Um follow-up depois de uma semana tudo bem. Uma terceira mensagem, não. E nunca escreva para a mesma pessoa no LinkedIn, no email e no Instagram no mesmo dia.</p>
          </Note>
        </>
      ),
    },
    {
      id: "tracking",
      title: "Anote o que você manda",
      body: (
        <>
          <p>
            Passou de dez candidaturas, você vai esquecer qual currículo foi para onde. Uma planilha resolve: empresa, cargo, link da vaga, data da candidatura, qual versão do
            currículo, quem te indicou e o próximo passo com data.
          </p>
          <p>
            Salve o texto da vaga, não só o link. Vagas saem do ar, e você vai querer reler na noite antes da entrevista. Estamos desenhando o Rayume para guardar a vaga junto de
            cada currículo adaptado por esse motivo. Depois, faça o follow-up: se passarem duas semanas sem resposta, um email educado para o recrutador é normal.
          </p>
        </>
      ),
    },
    {
      id: "checklist",
      title: "Antes de enviar",
      body: (
        <>
          <Checklist
            id="applications-before-send"
            items={[
              {
                label: "Currículo adaptado a esta vaga",
                detail: (
                  <>
                    Veja <Link href="/pt-br/resources/blog/what-tailoring-should-change">o que a adaptação deve mudar</Link>.
                  </>
                ),
              },
              {
                label: "Passou no checklist de ATS",
                detail: (
                  <>
                    Camada de texto, layout simples, nome do arquivo. O <Link href="/pt-br/resources/ats-checklist">checklist de ATS</Link> tem tudo.
                  </>
                ),
              },
              { label: "Pediu indicação se conhece alguém lá", detail: "Até um contato de segundo grau vale uma mensagem educada." },
              { label: "Carta de apresentação só se pedirem ou se ela acrescentar algo", detail: "Específica para esta empresa, meia página, PDF." },
              { label: "Nome da empresa escrito certo em todo lugar", detail: "Na carta, no nome do arquivo e no assunto do email." },
              { label: "Vaga salva e anotada na sua planilha", detail: "Com a data e a versão do currículo que você mandou." },
              { label: "Uma data de follow-up na agenda", detail: "Daqui a duas semanas." },
            ]}
          />
          <p>
            Conseguiu a entrevista? O próximo é o <Link href="/pt-br/resources/interview-prep">guia de entrevistas</Link>.
          </p>
        </>
      ),
    },
  ],
};
