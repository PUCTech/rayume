import Link from "next/link";
import type { Section } from "../doc";
import { legal } from "../info";

// The Brazilian Terms of Use, for people in Brazil: the same service rules as ./page.tsx's US Terms, under Brazilian law.
// What the Consumer Defense Code (CDC, Lei 8.078/1990) rules out is left out: no compulsory arbitration (art. 51, VII),
// no clause waiving our liability (arts. 25 and 51, I), and disputes in the consumer's own courts (art. 101, I).
const mail = <a href={`mailto:${legal.email}`}>{legal.email}</a>;

export const title = "Termos de Uso";

export const intro = (
  <p>
    As regras para usar o Rayume, escritas para serem lidas. Estes Termos valem para quem usa o Rayume no Brasil, seguem a lei brasileira e nunca tiram os direitos que o
    Código de Defesa do Consumidor te dá. Para quem está fora do Brasil, valem os <Link href="/legal/terms">Terms of Service</Link> em inglês.
  </p>
);

export const summary = (onSale: boolean) => [
  `Você precisa ter ${legal.minimumAge} anos ou mais, e é responsável pela sua conta.`,
  "Seu conteúdo e os currículos feitos com ele são seus. Só usamos para operar o Serviço para você.",
  "A IA escreve rascunhos; você confere. Só afirme o que é verdade, e não prometemos entrevistas nem propostas.",
  ...(onSale ? ["Um plano pago é um pagamento só, que nunca renova, e você pode cancelar em até 7 dias e receber tudo de volta."] : []),
  `O Rayume é um beta${onSale ? "" : " gratuito"}, e seus direitos de consumidor vêm sempre primeiro.`,
  "Vale a lei brasileira, e qualquer disputa vai para o foro do seu domicílio. Não há arbitragem obrigatória.",
];

export const sections = (onSale: boolean): Section[] => [
  {
    id: "agreement",
    title: "Acordo",
    body: (
      <p>
        Estes Termos de Uso (&ldquo;Termos&rdquo;) são um acordo entre você e {legal.controllerPt} (&ldquo;Rayume&rdquo;, &ldquo;nós&rdquo;) sobre o uso do site, do app, da API e
        da extensão de navegador do Rayume (o &ldquo;Serviço&rdquo;). Ao criar uma conta ou usar o Serviço, você aceita estes Termos e a nossa{" "}
        <Link href="/legal/privacy">Política de Privacidade</Link>. Se não concordar, não use o Serviço.
      </p>
    ),
  },
  {
    id: "service",
    title: "O Serviço",
    body: (
      <>
        <p>
          O Rayume te ajuda a escrever sua experiência profissional uma vez, adaptá-la a vagas com ajuda de IA e exportá-la como currículos diagramados em LaTeX. O Rayume é uma
          ferramenta para candidatos: não é um site de vagas, um recrutador nem uma agência de empregos, e não se candidata a vagas por você.
        </p>
        <p>
          O Serviço está em <strong>beta</strong>{onSale ? ", com um plano grátis e planos pagos" : " e hoje é gratuito"}. Funcionalidades podem mudar, entrar ou sair, e o Serviço pode ficar fora do ar às vezes. Vamos avisar com
          antecedência antes de cobrar por qualquer coisa que você já usa.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "Sua conta",
    body: (
      <ul>
        <li>Você precisa ter pelo menos {legal.minimumAge} anos e, se tiver menos de 18, a autorização de um responsável legal.</li>
        <li>Informe dados verdadeiros e guarde seus dados de acesso com segurança. Você é responsável pelo que acontece na sua conta.</li>
        <li>Seu nome de usuário não pode se passar por outra pessoa nem violar direitos de terceiros. Podemos recuperar nomes de usuário que façam isso.</li>
        <li>Avise em {mail} se achar que outra pessoa acessou sua conta.</li>
      </ul>
    ),
  },
    // planos pagos: só quando estiverem à venda, já que antes disso ninguém pode comprar um
    ...(onSale
      ? [
          {
            id: "plans",
            title: "Planos pagos",
            body: (
              <>
                <p>
                  O plano grátis tem todas as funções. Um plano pago aumenta dois limites mensais: quantos currículos a IA do Rayume escreve ou adapta para você, e quantas mensagens ela responde no chat da página inicial. A{" "}
                  <Link href="/pricing">página de preços</Link> mostra os limites de cada plano e o preço total, na moeda em que você paga, antes do pagamento.
                </p>
                <p>Os planos pagos são vendidos por {legal.owner}.</p>
                <ul>
                  <li>
                    <strong>Um pagamento, sem renovação.</strong> Você paga uma vez pelos meses que escolher. Um mês pago dura 31 dias. Quando eles acabam, sua conta volta para o
                    plano grátis com tudo o que há nela.
                  </li>
                  <li>
                    <strong>Quando começa.</strong> Quando a Stripe, que recebe o pagamento, o confirma. Mais meses de um plano entram depois dos que você já tem, na moeda em que você pagou esses. Se você comprar
                    o Pro durante o Plus, o Pro começa na hora. Os dias inteiros que restam do seu Plus viram desconto no preço, pelo valor que você pagou por eles, e deixam de valer. Você
                    sempre paga pelo menos 1 (R$ 1, € 1 ou US$ 1), e o Plus que valer mais do que isso espera o Pro acabar. Se esse Plus for devolvido depois, a parte do Pro que ele pagou termina junto.
                  </li>
                  <li>
                    <strong>Os limites.</strong> Contam por mês do calendário, no horário de Brasília. Um currículo conta quando a IA o termina, inclusive quando você pede para ela
                    escrever de novo. Uma mensagem conta quando a IA a responde, não importa quantas buscas faça, inclusive quando você pede outra resposta. O que você não usa não acumula.
                  </li>
                  <li>
                    <strong>Direito de arrependimento.</strong> Até 7 dias depois do pagamento, escreva para <a href={`mailto:${legal.contact}`}>{legal.contact}</a> e devolvemos o valor inteiro, não importa
                    quanto você usou, pelo mesmo meio de pagamento (art. 49 do CDC). O plano termina com a devolução. Depois disso, devolvemos quando a lei exigir ou quando o
                    Serviço não funcionar como prometido.
                  </li>
                  <li>
                    <strong>Abuso de reembolsos.</strong> Pedir o dinheiro de volta é um direito seu e, sozinho, nunca conta contra você. Se alguém comprar e pedir reembolso várias vezes
                    para pagar menos do que os preços mostrados ou usar um plano pago de graça, podemos deixar de vender planos a essa pessoa. Explicamos o motivo, e os meses que ela pagou
                    e manteve continuam até acabar.
                  </li>
                  <li>
                    <strong>Pagamento contestado.</strong> Se você contestar um pagamento no seu banco, os meses que ele pagou param até o banco decidir. Se o pagamento for mantido, eles voltam,
                    menos os dias que passaram.
                  </li>
                  <li>
                    <strong>Mudanças.</strong> Uma mudança de preço ou de limite nunca atinge os meses que você já pagou. Se deixarmos de oferecer o seu plano ou encerrarmos o Serviço,
                    devolvemos o valor dos meses que ainda faltam.
                  </li>
                </ul>
              </>
            ),
          },
        ]
      : []),
  {
    id: "content",
    title: "Seu conteúdo",
    body: (
      <>
        <p>
          <strong>Ele continua seu.</strong> Tudo o que você escreve ou envia (suas experiências, perfil, vagas, fotos) e os currículos feitos com isso (&ldquo;Seu
          Conteúdo&rdquo;) pertencem a você. Você pode exportar ou apagar quando quiser.
        </p>
        <p>
          <strong>A licença que você nos dá.</strong> Você nos concede uma licença mundial, não exclusiva e gratuita para hospedar, guardar, copiar, processar, adaptar e exibir
          Seu Conteúdo apenas no necessário para operar o Serviço para você: por exemplo, mandar seu texto ao nosso fornecedor de IA, compilar seus PDFs e mostrar seu perfil
          público. A licença acaba quando você apaga Seu Conteúdo, exceto pelas cópias que a lei nos obriga a guardar ou que ficam por pouco tempo em backups.
        </p>
        <p>
          <strong>Sua responsabilidade.</strong> Você confirma que Seu Conteúdo é verdadeiro, que tem o direito de usá-lo e que ele não inclui dados pessoais de outras pessoas
          sem uma base legal. As descrições de vagas que você salva são para uso próprio.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "Texto escrito por IA",
    body: (
      <>
        <p>O Rayume usa IA para sugerir textos, extrair habilidades e adaptar seu currículo. A IA pode errar, inventar detalhes ou exagerar o que você fez.</p>
        <ul>
          <li>
            <strong>O currículo é responsabilidade sua.</strong> Revise cada linha antes de usar, e só afirme experiências, resultados e habilidades verdadeiros. Mentir para um
            empregador pode ter consequências sérias.
          </li>
          <li>
            Na medida em que a lei permitir, o texto que o Serviço gera para você é seu, e você pode usá-lo como quiser, inclusive comercialmente. Textos parecidos podem ser
            gerados para outros usuários.
          </li>
          <li>Não usamos Seu Conteúdo para treinar modelos de IA, e nosso fornecedor de IA também não pode usar.</li>
          <li>
            <strong>Sem garantia de resultado.</strong> Fazemos currículos para serem lidos por sistemas de recrutamento (ATS), mas cada empregador e cada sistema é diferente.
            Não prometemos entrevistas, propostas nem qualquer resultado específico.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "rules",
    title: "Uso aceitável",
    body: (
      <>
        <p>Não use o Serviço para:</p>
        <ul>
          <li>criar currículos para outras pessoas sem autorização delas, ou se passar por alguém;</li>
          <li>enviar conteúdo ilegal, que viole direitos, difamatório ou com software malicioso;</li>
          <li>descumprir a lei, incluindo as leis contra discriminação, de proteção de dados e de propriedade intelectual;</li>
          <li>acessar dados de outros usuários, testar ou quebrar nossa segurança, ou contornar limites de uso;</li>
          <li>fazer scraping, sobrecarregar ou fazer engenharia reversa do Serviço, ou usá-lo para construir um produto concorrente; ou</li>
          <li>usar a extensão de navegador em páginas ou de formas que violem os termos desses sites.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ours",
    title: "Nossos direitos e modelos de terceiros",
    body: (
      <>
        <p>
          O Serviço, incluindo o software, o design, a marca e os nossos modelos, pertence a nós e aos nossos licenciantes. Estes Termos te dão um direito pessoal, revogável e
          intransferível de usá-lo para a sua busca de emprego, e nada além disso.
        </p>
        <p>
          <strong>O código-fonte é aberto.</strong> Também publicamos o código do Rayume <a href="https://github.com/PUCTech/rayume">no GitHub</a>, sob a GNU Affero General
          Public License, versão 3. Nada nestes Termos limita o que essa licença permite fazer com o código. Ela não cobre o nome e o logo do Rayume, nem o acesso ao Serviço que
          operamos.
        </p>
        <p>
          Alguns modelos de currículo são obras open source de terceiros (por exemplo o Jake&apos;s Resume, sob a MIT License, e o Awesome CV, o AltaCV e o moderncv, sob a LaTeX
          Project Public License). Eles continuam sujeitos às próprias licenças, e seus autores recebem crédito no nosso código.
        </p>
        <p>
          Se você nos mandar sugestões ou ideias, podemos usá-las sem obrigação com você. Se achar que algum conteúdo do Serviço viola seus direitos, escreva para {mail} com os
          detalhes.
        </p>
      </>
    ),
  },
  {
    id: "ending",
    title: "Encerramento da conta",
    body: (
      <>
        <p>
          Você pode excluir sua conta a qualquer momento no app. Eliminamos seus dados {legal.eraseDays} dias depois, como descrito na{" "}
          <Link href="/legal/privacy#retention">Política de Privacidade</Link>.
        </p>
        <p>
          Podemos suspender ou encerrar sua conta se você descumprir estes Termos de forma grave ou repetida, se a lei exigir, ou para proteger outros usuários ou o Serviço. A
          menos que isso seja ilegal ou crie um risco, vamos dizer o motivo e te dar a chance de exportar Seu Conteúdo antes. Se encerrarmos o Serviço, vamos avisar com
          antecedência razoável para você exportar.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Responsabilidade",
    body: (
      <>
        <p>
          Trabalhamos para manter o Serviço confiável e seus dados seguros. Como ele é um beta{onSale ? "" : " gratuito"}, funcionalidades podem falhar ou ficar indisponíveis, e você deve guardar
          uma cópia dos currículos que importam para você (o app baixa tudo em Conta e dados).
        </p>
        <p>
          Respondemos pelos danos que causarmos nos termos da lei brasileira, incluindo o Código de Defesa do Consumidor. Nada nestes Termos exclui ou limita direitos que você tem
          como consumidor e que não podem ser afastados por contrato.
        </p>
      </>
    ),
  },
  {
    id: "disputes",
    title: "Lei aplicável e disputas",
    body: (
      <>
        <p>
          <strong>Fale com a gente primeiro.</strong> Se algo der errado, escreva para {mail} com seu nome, seu nome de usuário, o que aconteceu e o que você quer. Vamos responder e
          tentar resolver de boa-fé. Isso não é condição para você buscar seus direitos: você também pode procurar o Procon, a plataforma{" "}
          <a href="https://www.consumidor.gov.br" rel="noopener noreferrer">
            consumidor.gov.br
          </a>{" "}
          ou o Judiciário quando quiser.
        </p>
        <p>
          <strong>Lei e foro.</strong> Estes Termos seguem a lei brasileira. Qualquer disputa sobre o Serviço ou estes Termos pode ser levada ao foro do seu domicílio, incluindo
          os Juizados Especiais. Não há arbitragem obrigatória.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Mudanças nestes Termos",
    body: (
      <p>
        Podemos atualizar estes Termos conforme o Serviço evolui. Vamos trocar a data no topo e, em mudanças relevantes, avisar no app ou por email pelo menos 30 dias antes de
        valerem. Se você continuar usando o Serviço depois disso, os novos Termos passam a valer; se não concordar, pode excluir sua conta.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contato",
    body: (
      <p>
        Dúvidas sobre estes Termos? Escreva para {mail}. Se alguma parte destes Termos for considerada inválida, o resto continua valendo. Estes Termos e as nossas políticas são o
        acordo completo entre você e nós sobre o Serviço.
      </p>
    ),
  },
];
