import Link from "next/link";
import type { Article } from "../../content";
import { Checklist, Cite, DoDont, Example, Note, Steps, Takeaways } from "../../parts";
import { article as en } from "../first-offer";

// the pt-BR version of ../first-offer.tsx
export const article: Article = {
  ...en,
  title: "Sua primeira proposta: leia antes, negocie depois",
  description: "O que vem numa primeira proposta no Brasil e nos EUA, o que a lei do estágio garante, CLT ou PJ, e como pedir mais sem colocar a proposta em risco.",
  author: "Time do Rayume",
  sections: [
    {
      id: "in-writing",
      title: "Primeiro, por escrito",
      body: (
        <>
          <p>
            Uma ligação dizendo “queremos te fazer uma proposta” é uma boa notícia, não uma proposta. Agradeça, diga que gostou muito da notícia e peça os detalhes por escrito antes de
            reagir a qualquer número. “Tenha tudo por escrito” é a primeira das dez regras de Haseeb Qureshi para negociar uma proposta de emprego, e as outras se apoiam nela.
            <Cite n={1} />
          </p>
          <Takeaways
            items={[
              "Não reaja a um número antes de ter a proposta inteira por escrito.",
              "Compare a remuneração total, não a linha do salário.",
              "No Brasil, saiba o que a lei do estágio e a CLT garantem antes de comparar propostas.",
              "Pedir mais com educação quase nunca faz a proposta sumir. Peça uma vez, com um motivo.",
            ]}
          />
        </>
      ),
    },
    {
      id: "whats-in-it",
      title: "O que vem numa proposta",
      body: (
        <>
          <p>
            O salário é uma linha. O ensaio clássico de Patrick McKenzie sobre negociação diz sem rodeio: “o salário é só um dos componentes do pacote total de remuneração”.
            <Cite n={2} /> Leia cada linha do que te mandaram, e pergunte sobre o que estiver faltando.
          </p>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>O que conferir</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Remuneração</td>
                <td>Mensal ou anual, bruta, e com que frequência é paga. Para estagiários, a bolsa.</td>
              </tr>
              <tr>
                <td>Tipo de contrato</td>
                <td>Estágio, CLT ou PJ no Brasil; funcionário em tempo integral ou contractor nos EUA.</td>
              </tr>
              <tr>
                <td>Benefícios</td>
                <td>Plano de saúde (e para dependentes), vale-refeição e vale-alimentação, transporte, academia, verba de educação.</td>
              </tr>
              <tr>
                <td>Ações ou bônus</td>
                <td>Quanto, o cronograma de vesting, o cliff, e se o bônus é garantido ou uma meta.</td>
              </tr>
              <tr>
                <td>Horário e local</td>
                <td>Horas por semana, remoto, híbrido ou presencial, e em qual cidade.</td>
              </tr>
              <tr>
                <td>Início e prazo</td>
                <td>Quando você começa, e até quando eles precisam da sua resposta.</td>
              </tr>
              <tr>
                <td>Efetivação</td>
                <td>Para estágios: existe caminho para uma vaga efetiva, e quando isso é decidido?</td>
              </tr>
            </tbody>
          </table>
        </>
      ),
    },
    {
      id: "estagio",
      title: "No Brasil: o que a lei do estágio garante",
      body: (
        <>
          <p>
            Estágio não é contrato de trabalho pela CLT. Ele é regido pela Lei 11.788/2008, e algumas regras não estão em negociação, o que facilita comparar propostas. Para um
            estudante de ensino superior em estágio não obrigatório, a lei diz:
          </p>
          <ul>
            <li>
              <strong>Jornada:</strong> no máximo 6 horas por dia e 30 por semana.
              <Cite n={3} />
            </li>
            <li>
              <strong>Remuneração:</strong> a bolsa e o auxílio-transporte são obrigatórios.
              <Cite n={3} />
            </li>
            <li>
              <strong>Seguro:</strong> a empresa tem que contratar um seguro contra acidentes pessoais para você.
              <Cite n={3} />
            </li>
            <li>
              <strong>Descanso:</strong> depois de um ano, 30 dias de recesso, de preferência nas férias escolares.
              <Cite n={3} />
            </li>
            <li>
              <strong>Duração:</strong> no máximo 2 anos na mesma empresa.
              <Cite n={3} />
            </li>
          </ul>
          <p>
            Então, entre duas propostas de estágio, compare a bolsa, os benefícios por cima (plano de saúde, vale-refeição), o que você vai aprender e a chance de efetivação no
            fim. Uma proposta de estágio com 40 horas por semana não é um negócio melhor. É contra a lei.
          </p>
        </>
      ),
    },
    {
      id: "clt-pj",
      title: "CLT ou PJ: compare o ano inteiro",
      body: (
        <>
          <p>
            Numa vaga júnior no Brasil você pode receber um contrato CLT ou ser chamado para trabalhar como PJ, emitindo nota pela sua própria empresa. O número mensal de uma
            proposta PJ costuma ser maior, e ele não dá para comparar com o da CLT sem fazer umas contas.
          </p>
          <p>
            Pela Constituição, quem é CLT tem 13º salário, férias remuneradas com um terço a mais e FGTS,
            <Cite n={4} /> que o empregador deposita todo mês, 8% do seu salário.
            <Cite n={5} /> Como PJ, nada disso é automático, e você paga seus impostos e seu contador.
          </p>
          <table>
            <thead>
              <tr>
                <th>Em um ano</th>
                <th>CLT a R$ 5.000/mês</th>
                <th>PJ a R$ 5.000/mês</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>12 salários mensais</td>
                <td>R$ 60.000</td>
                <td>R$ 60.000</td>
              </tr>
              <tr>
                <td>13º salário</td>
                <td>R$ 5.000</td>
                <td>Nada</td>
              </tr>
              <tr>
                <td>Um terço a mais nas férias</td>
                <td>R$ 1.667</td>
                <td>Nada, e sem pagamento se você parar de emitir nota</td>
              </tr>
              <tr>
                <td>FGTS (8%, sobre salários, 13º e férias)</td>
                <td>cerca de R$ 5.330</td>
                <td>Nada</td>
              </tr>
              <tr>
                <td>Bruto antes dos impostos</td>
                <td>cerca de R$ 72.000</td>
                <td>R$ 60.000, menos impostos e contador</td>
              </tr>
            </tbody>
          </table>
          <p>
            O mesmo número mensal vale uns 20% a mais na CLT antes mesmo de contar impostos, benefícios ou estabilidade. Faça essa conta antes de comparar, e pergunte se a
            proposta PJ inclui folga remunerada e plano de saúde. Os impostos mudam de pessoa para pessoa, então trate a tabela como o formato da comparação, não como a sua
            declaração de imposto de renda.
          </p>
          <Note kind="warning">
            <p>
              Um arranjo “PJ” em que você tem chefe, horário fixo e nenhum outro cliente pode ser visto como vínculo de emprego disfarçado. É uma questão jurídica além deste guia,
              mas vale conhecer o termo <em>pejotização</em> antes de assinar.
            </p>
          </Note>
        </>
      ),
    },
    {
      id: "negotiate",
      title: "Vale negociar a primeira proposta?",
      body: (
        <>
          <p>
            Normalmente sim, com educação. O Tech Interview Handbook diz que “a proposta inicial nunca é o melhor pacote que a empresa pode oferecer” e que “os recrutadores
            esperam que os candidatos negociem”.
            <Cite n={6} /> McKenzie vai além: “por princípio, negocie sempre todas as propostas”.
            <Cite n={2} />
          </p>
          <p>Mas seja realista sobre onde existe espaço:</p>
          <ul>
            <li>
              <strong>Estágios</strong> em grandes empresas costumam pagar o mesmo valor para a turma inteira. Pergunte assim mesmo, mas espere que a flexibilidade esteja na data
              de início, no local ou na ajuda de mudança, e não na bolsa.
            </li>
            <li>
              <strong>Vagas júnior efetivas</strong> normalmente têm uma faixa. Costuma haver espaço dentro dela, e um bônus de contratação é mais fácil para a empresa dar do que
              salário.
            </li>
            <li>
              <strong>Startups</strong> podem ter menos caixa e mais flexibilidade em ações, cargo, trabalho remoto ou uma revisão antecipada.
            </li>
          </ul>
          <p>
            Pedir uma vez, com um motivo e um tom positivo, quase nunca faz uma empresa retirar a proposta. Se fizer, você aprendeu algo sobre o lugar em que estava prestes a
            entrar.
          </p>
        </>
      ),
    },
    {
      id: "how-to-ask",
      title: "Como pedir",
      body: (
        <>
          <Steps
            items={[
              {
                title: "Faça a lição de casa",
                detail: "Pesquise quanto a vaga paga: Glassdoor, levels.fyi para empresas maiores, o escritório de carreiras da sua universidade, amigos um ano à sua frente.",
              },
              {
                title: "Diga sim à empresa antes de falar de dinheiro",
                detail: (
                  <>
                    Deixe claro que você quer entrar. As regras de Qureshi são diretas nisso: “Seja sempre positivo” e “Deixe que eles possam te conquistar”.
                    <Cite n={1} />
                  </>
                ),
              },
              {
                title: "Peça algo específico, com um motivo",
                detail: "Um número ou uma mudança, e por quê: outra proposta, os dados de mercado que você achou, o custo da mudança.",
              },
              {
                title: "Depois, pare de falar",
                detail: "Deixe eles voltarem para você. Muitas vezes eles precisam de um dia para consultar alguém.",
              },
              { title: "Pegue a versão final por escrito", detail: "Leia de novo antes de assinar." },
            ]}
          />
          <Example
            before="Isso é o melhor que vocês podem fazer? Eu esperava mais."
            after="Agradeço muito, gostei demais do time e quero que isso dê certo. Pelo que vi para vagas de backend júnior em São Paulo, eu esperava algo mais perto de R$ 6.500. Existe flexibilidade no salário base, ou num bônus de contratação?"
            beforeLabel="Vago"
            afterLabel="Específico"
            note="Entusiasmo primeiro, um número com motivo e dois jeitos de eles dizerem sim."
          />
          <DoDont
            do={[
              "Negocie por email se ligação te dá nervoso. É normal e te dá tempo para pensar.",
              "Cite outra proposta só se ela for real, e esteja pronto para mostrar.",
              "Pergunte sobre o pacote inteiro: data de início, dias remotos, verba de educação, equipamento.",
            ]}
            dont={[
              "Inventar uma proposta concorrente. Recrutadores conversam, e alguns vão pedir a carta.",
              "Aceitar de boca e depois tentar negociar.",
              "Pedir desculpas por perguntar. É uma conversa de negócios normal.",
            ]}
          />
        </>
      ),
    },
    {
      id: "expectation",
      title: "O campo de “pretensão salarial”",
      body: (
        <>
          <p>
            A regra de McKenzie é “Nunca diga um número”.
            <Cite n={2} /> Ela funciona numa conversa, em que você consegue voltar para aderência e valor. Não funciona num formulário brasileiro com um campo obrigatório de{" "}
            <em>pretensão salarial</em> que não deixa enviar sem preencher.
          </p>
          <p>Quando não der para fugir:</p>
          <ul>
            <li>Pesquise antes e dê uma faixa cujo mínimo seja um número com que você ficaria feliz.</li>
            <li>Diga se é mensal ou anual, bruto, e se é CLT ou PJ, porque isso muda completamente o sentido.</li>
            <li>Numa conversa, acrescente “dependendo do pacote completo”, o que mantém os benefícios na mesa.</li>
          </ul>
          <Note>
            <p>No estágio, a bolsa muitas vezes vem publicada na vaga. Se vier, esse campo é uma formalidade. Coloque o número publicado.</p>
          </Note>
        </>
      ),
    },
    {
      id: "deadlines",
      title: "Prazos, várias propostas e dizer não",
      body: (
        <>
          <p>
            Propostas vêm com prazo. Se você está esperando outra empresa, peça mais tempo: uma semana é um pedido normal. Conte à outra empresa que você tem uma proposta e
            pergunte se ela consegue acelerar. Muitas conseguem.
          </p>
          <p>
            Uma proposta que expira em 24 horas, às vezes chamada de proposta explosiva, é pressão, não necessidade. O conselho de McKenzie é recusar;
            <Cite n={2} /> a versão prática é pedir uma extensão razoável e ver como eles reagem.
          </p>
          <p>
            Recusar tudo bem, e fazer isso direito importa, porque tecnologia é um mundo pequeno. Responda rápido, agradeça pelo nome às pessoas que te entrevistaram e deixe a
            porta aberta. A segunda regra de Qureshi é “Deixe sempre a porta aberta”.
            <Cite n={1} /> O recrutador para quem você diz não este ano pode estar contratando para o seu próximo emprego.
          </p>
          <Note kind="warning">
            <p>
              Depois de aceitar uma proposta por escrito, pare de fazer entrevistas em outros lugares. Voltar atrás numa proposta aceita queima a ponte com aquela empresa, e muitos
              escritórios de carreira das universidades têm regras contra isso.
            </p>
          </Note>
        </>
      ),
    },
    {
      id: "checklist",
      title: "Antes de assinar",
      body: (
        <>
          <Checklist
            id="offer-before-sign"
            items={[
              { label: "A proposta inteira por escrito", detail: "Remuneração, tipo de contrato, benefícios, horário, local, data de início." },
              { label: "Comparado em um ano", detail: "13º, férias e FGTS contados na CLT; impostos e folgas não remuneradas no PJ." },
              { label: "Regras do estágio conferidas", detail: "No máximo 30 horas por semana, bolsa e auxílio-transporte, seguro, recesso." },
              { label: "Faixa de mercado pesquisada", detail: "Pelo menos duas fontes para a vaga e a cidade." },
              { label: "Pediu uma vez o que queria", detail: "Específico, com motivo, em tom positivo." },
              { label: "Versão final relida", detail: "Toda mudança combinada aparece no documento que você assina." },
              { label: "Outros processos encerrados com educação", detail: "Um agradecimento curto a cada empresa a quem você diz não." },
            ]}
          />
          <p>
            Assinou? Atualize seu currículo mestre com o novo cargo no primeiro dia, enquanto você ainda lembra no que o time estava trabalhando. Você do futuro, escrevendo os
            tópicos do ano que vem, vai agradecer. O <Link href="/pt-br/resources/resume-guide">guia de currículo</Link> mostra como escrever.
          </p>
        </>
      ),
    },
  ],
};
