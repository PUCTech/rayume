import Link from "next/link";
import { Table, type Section } from "../doc";
import { legal } from "../info";

// The Brazilian Privacy Policy, written for the LGPD (Lei 13.709/2018), not a translation of ./page.tsx's US one: the
// same facts (what we collect, who processes it, how long), with the LGPD's controller, legal bases, data subject
// rights, international transfers and the ANPD. Facts change in both, from info.ts.
const mail = <a href={`mailto:${legal.email}`}>{legal.email}</a>;

export const title = "Política de Privacidade";

export const intro = (
  <p>
    O Rayume transforma sua experiência em currículos, então guarda algumas das informações mais pessoais que você tem: sua carreira. Esta política explica, nos termos da
    Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018), o que coletamos, por quê, com base em quê, com quem compartilhamos e como você controla seus dados.
  </p>
);

export const summary = [
  "Coletamos seus dados de conta, o conteúdo de carreira que você escreve, as vagas que você salva e os currículos que fazemos a partir deles.",
  "Modelos de IA, acessados pelo OpenRouter, processam seu texto para escrever e adaptar currículos, e não podem treinar com ele.",
  "Não vendemos seus dados, não mostramos anúncios e não usamos cookies de rastreamento.",
  "Seus dados são guardados fora do Brasil, principalmente nos EUA. A política lista cada fornecedor, o que ele faz e em que país.",
  `Registramos quais recursos você usa, nunca o que você escreve, por ${legal.usageRetentionMonths} meses. Um botão em Configurações desliga e apaga.`,
  `Os registros de segurança são apagados depois de ${legal.logRetentionDays} dias. Exclua sua conta e tudo nela é apagado depois de ${legal.eraseDays} dias.`,
  `Escreva para ${legal.email} para exercer qualquer direito da LGPD: acesso, correção, portabilidade, eliminação e outros.`,
];

export const sections: Section[] = [
  {
    id: "who",
    title: "Quem somos",
    body: (
      <>
        <p>
          O Rayume é operado por {legal.controllerPt} (&ldquo;Rayume&rdquo;, &ldquo;nós&rdquo;). Somos o <strong>controlador</strong> dos dados pessoais descritos aqui: decidimos
          por que e como eles são tratados.
        </p>
        <p>
          <strong>Contato de privacidade.</strong> Para saber o que guardamos sobre você, corrigir, receber uma cópia, apagar ou reclamar, escreva para {mail}. Quem lê e responde
          é {legal.owner}. É por esse canal que você exerce os direitos que a LGPD te dá, e é por ele que a ANPD, a autoridade brasileira de proteção de dados, fala com a gente.
        </p>
        <p>
          Esta política vale para o site, o app, a API e a extensão de navegador do Rayume (o &ldquo;Serviço&rdquo;). Ela não vale para sites de terceiros que você visita,
          incluindo os sites de vagas em que você usa a extensão, nem para o GitHub, o Google ou o LinkedIn quando você os usa para entrar, nem para
          os apps de IA que você conecta ao Rayume.
        </p>
      </>
    ),
  },
  {
    id: "collect",
    title: "Quais dados coletamos",
    body: (
      <>
        <p>Coletamos só o necessário para criar, adaptar e exportar seus currículos, manter sua conta segura e operar o Serviço.</p>
        <Table
          head={["Categoria", "O que inclui", "De onde vem"]}
          rows={[
            ["Conta", "Nome, email, nome de usuário, senha (guardada só como hash irreversível), idioma preferido", "Você"],
            ["Chaves de acesso (passkeys), se você criar uma", "A chave pública, que confere uma entrada mas não consegue fazer uma, o navegador em que ela foi criada e quando foi usada pela última vez. Nunca recebemos sua digital, seu rosto ou seu bloqueio de tela", "Seu dispositivo, quando você cria a chave"],
            [
              "Login com GitHub, Google ou LinkedIn",
              "O identificador da sua conta nesse provedor, e o nome, email e foto que ele compartilha com a gente",
              "O provedor, quando você escolhe entrar por ele",
            ],
            [
              "Perfil",
              "Profissão, resumo, habilidades e os idiomas que você fala, telefone, cidade, links (por exemplo LinkedIn ou portfólio), foto, seu momento de carreira e a vaga que você quer, todos opcionais",
              "Você",
            ],
            [
              "Conteúdo de carreira",
              "O que você escreve sobre sua experiência, formação, projetos e habilidades; o texto de um currículo ou Lattes que você importa (o arquivo é lido no seu navegador, e só o texto é enviado; o CPF, o nome dos pais e as listas de colegas de um arquivo do Lattes ficam no seu aparelho); a versão estruturada que nossa IA produz a partir disso; seus currículos e cada versão salva; suas conversas com a IA do Rayume, na página inicial e no editor (as da página inicial você pode apagar); os PDFs e prévias que compilamos",
              "Você, e o nosso tratamento do que você fornece",
            ],
            [
              "Projetos do GitHub",
              "Quando você pede para importar: os repositórios públicos do usuário que você digita e os de outras pessoas que têm commits dele (nome, descrição, datas, linguagens, README), esses commits (mensagens, datas e as linhas alteradas), alguns dos arquivos de código e quantos commits cada pessoa fez. Lemos para escrever os itens que mostramos a você, e só guardamos os que você adiciona",
              "GitHub",
            ],
            [
              "Vagas",
              "Cargo, empresa, link e descrição das vagas que você salva, o que elas pedem e se o seu currículo mostra isso, em que pé está cada candidatura, e o preparo para a entrevista que você pede. O cargo, a empresa e a descrição da vaga que você abre são enviados para medir o quanto o seu currículo combina com ela, quando você abre a extensão nessa vaga ou, com o botão da extensão nas páginas de vaga ligado, quando você abre uma vaga do LinkedIn; essa nota fica no seu navegador, e a vaga não é guardada nos nossos servidores, a não ser que você a salve",
              "Você, ou a extensão de navegador quando você escolhe capturar uma página",
            ],
            [
              "Calendário",
              "As entrevistas, os acompanhamentos e as datas que você adiciona a uma vaga salva: tipo, dia e horário, local ou link e a sua nota. Se você ativar o seu endereço privado de calendário, guardamos só o hash dele",
              "Você",
            ],
            [
              "Notícias das suas candidaturas",
              "O que um app de IA que você conecta nos conta que aconteceu com uma vaga salva, como uma resposta, uma entrevista ou uma recusa: o tipo, o dia, a frase ou duas que o app escreveu e a data que veio junto; quando ele procurou pela última vez; e um hash do id do e-mail, para o mesmo não contar duas vezes. Não temos acesso ao seu e-mail, e pedimos ao app que nunca nos mande uma mensagem",
              "O app de IA que você conecta, quando você pede",
            ],
            [
              "Registros de segurança e de uso",
              "Eventos de login e de conta, o endereço IP de origem, o navegador, o sistema operacional e o país de cada dispositivo conectado (que você vê em Conta e dados), um registro de cada pedido à IA (modelo, tamanho, horário, sucesso) e erros",
              "Coletados automaticamente quando você usa o Serviço",
            ],
            [
              "Uso dos recursos",
              "Quais recursos do Serviço você usa e quando, como salvar uma vaga, adicionar uma linha que a nossa IA sugeriu ou baixar um currículo, se foi pelo site, pela extensão de navegador ou por um app conectado, e o site de onde você veio quando criou a conta. Nunca o que você escreve, nem o cargo ou a empresa de uma vaga",
              "Coletado quando você usa o Serviço, a não ser que você desligue em Configurações, Conta e dados. Em contas criadas antes de esta política tratar disso, perguntamos primeiro",
            ],
            [
              "Apps conectados",
              "Os apps de IA que você conecta à sua conta (como Claude ou ChatGPT) ou os tokens de API que você cria: o nome, quando foram usados pela última vez e o próprio token, guardado só como hash",
              "Você, quando conecta um app em Configurações ou pelo próprio app",
            ],
            [
              "Pagamentos",
              "Se você comprar um plano pago: qual plano e por quantos meses, o valor e a moeda, a data, se foi pago, devolvido ou contestado, e a referência dele na Stripe. Os dados do cartão ou do Pix você informa na página da própria Stripe, e eles nunca chegam até nós. Informamos à Stripe o seu email e o que você está comprando",
              "Você, quando compra um plano, e a Stripe",
            ],
            [
              "Perguntas no FAQ do site",
              "A pergunta que você digita na caixa no fim do FAQ, enviada ao nosso provedor de IA para ser respondida e não guardada, e o seu endereço IP, guardado por até dois dias para limitar quantas perguntas cada visitante faz",
              "Você, quando pergunta; não precisa de conta",
            ],
            ["Cookies", "Um token de sessão, uma verificação de login de curta duração e o seu idioma, todos descritos na Política de Cookies", "Definidos pelo Serviço"],
            [
              "Visitas ao site",
              "As páginas vistas, de onde veio a visita, o navegador, o sistema operacional, o tipo de dispositivo e o país, e o tempo de carregamento de cada página, contados de forma agregada pelo Vercel Web Analytics e pelo Speed Insights, sem cookies",
              "Coletados automaticamente quando você visita o site",
            ],
          ]}
        />
        <h3>O que não coletamos</h3>
        <ul>
          <li>Não usamos cookies de publicidade, de análise ou de rastreamento, e não montamos perfis de publicidade.</li>
          <li>Nunca vemos nem guardamos número de cartão ou dados bancários, e não pedimos CPF. Quem recebe os pagamentos dos planos pagos é a Stripe.</li>
          <li>
            Não pedimos <strong>dados pessoais sensíveis</strong> (art. 5º, II da LGPD), como origem racial ou étnica, religião, opinião política, filiação sindical, saúde, vida
            sexual, dados genéticos ou biométricos. Currículos quase nunca precisam deles, então pedimos que você não os inclua. Também recomendamos não colocar foto, data de
            nascimento, estado civil nem CPF no currículo. Se você incluir algum dado sensível mesmo assim, ele é tratado só para produzir o currículo que você pediu.
          </li>
          <li>Nunca lemos o seu e-mail. Um app de IA que você conecta pode ler, com o acesso que você deu a esse app, não por nós.</li>
          <li>Nossos registros de segurança nunca contêm suas senhas, tokens ou o conteúdo dos seus currículos e vagas.</li>
        </ul>
      </>
    ),
  },
  {
    id: "use",
    title: "Para que usamos, e com base em quê",
    body: (
      <>
        <p>Todo tratamento precisa de uma base legal (art. 7º da LGPD). Estas são as finalidades e as bases de cada uma:</p>
        <Table
          head={["Finalidade", "Dados usados", "Base legal"]}
          rows={[
            ["Criar e manter sua conta, incluindo o login com GitHub, Google ou LinkedIn", "Conta, login, cookies", "Execução de contrato (art. 7º, V)"],
            [
              "Escrever, estruturar e adaptar o conteúdo do seu currículo com IA, compilar em LaTeX e guardar o histórico de versões",
              "Perfil, conteúdo de carreira, vagas",
              "Execução de contrato (art. 7º, V)",
            ],
            ["Manter seu calendário de entrevistas e datas, e enviá-lo ao app de calendário que você escolher", "Calendário, vagas", "Execução de contrato (art. 7º, V)"],
            ["Lembrar você do que há para fazer: no site para todos, e por email em um plano pago, até você desligar os emails", "Calendário, vagas, seu email", "Execução de contrato (art. 7º, V)"],
            ["Fazer o que você pede por um app de IA que você conecta", "Perfil, conteúdo de carreira, vagas, calendário, notícias das suas candidaturas, apps conectados", "Execução de contrato (art. 7º, V)"],
            ["Receber o pagamento de um plano que você compra, liberar esse plano e devolver o dinheiro quando for o caso", "Pagamentos, seu email", "Execução de contrato (art. 7º, V)"],
            ["Guardar os registros de pagamento que a lei tributária exige", "Pagamentos", "Cumprimento de obrigação legal (art. 7º, II)"],
            ["Escolher a moeda e os preços que você vê", "O país de onde você visita, obtido do seu endereço IP a cada visita e não guardado", "Legítimo interesse (art. 7º, IX)"],
            ["Responder perguntas feitas no FAQ do site, e limitar quantas cada visitante faz", "Perguntas no FAQ do site", "Legítimo interesse (art. 7º, IX)"],
            ["Mostrar seu perfil público, se você preenchê-lo", "Nome de usuário, nome, profissão, resumo, foto, links", "Execução de contrato (art. 7º, V)"],
            [
              "Manter o Serviço e sua conta seguros: detectar sessões roubadas, abuso e tentativas de login falhas",
              "Registros de segurança e de uso, cookies",
              "Legítimo interesse (art. 7º, IX)",
            ],
            ["Corrigir bugs e controlar custo e qualidade da IA", "Registros de segurança e de uso (nunca o seu conteúdo)", "Legítimo interesse (art. 7º, IX)"],
            ["Ver quais páginas as pessoas usam e quão rápido elas carregam, para melhorar o site", "Visitas ao site", "Legítimo interesse (art. 7º, IX)"],
            [
              "Ver quais recursos ajudam, quantas sugestões da IA são aproveitadas e se as candidaturas têm resposta, para melhorar o Serviço",
              "Uso dos recursos, em que pé está cada candidatura, as habilidades que suas vagas salvas pedem, seu momento de carreira, registros de segurança e de uso. Olhamos totais, não pessoas",
              "Legítimo interesse (art. 7º, IX), com a opção de desligar em Configurações; consentimento (art. 7º, I) nas contas criadas antes de esta política tratar disso",
            ],
            ["Responder quando você fala com a gente", "Sua mensagem e seus contatos", "Execução de contrato e legítimo interesse"],
            ["Cumprir a lei e responder a pedidos legais válidos", "O que o pedido exigir legalmente", "Cumprimento de obrigação legal (art. 7º, II)"],
          ]}
        />
        <p>
          Usamos o mínimo de dados que cada finalidade precisa. Não usamos seu conteúdo de carreira para fazer marketing, não vendemos e não usamos para treinar modelos de IA.
          Quando o legítimo interesse é a base, ele nunca se sobrepõe aos seus direitos, e você pode se opor ao tratamento escrevendo para {mail}.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "Como a IA é usada",
    body: (
      <>
        <p>
          O Rayume usa modelos de linguagem, acessados pelo OpenRouter, para ler um currículo que você importa, reescrever sua experiência, adaptar seu currículo a uma vaga,
          escrever linhas de currículo a partir do que você conta no chat da página inicial, fazer as mudanças que você pede no chat do editor, traduzir seu currículo e sua experiência entre inglês e português, responder perguntas no FAQ do site, medir o quanto seu currículo combina com uma vaga salva e escrever o preparo para a entrevista que você pede, a partir da vaga e dos seus itens, nunca das suas anotações. Quando você pede uma
          dessas coisas, mandamos o texto necessário para aquele pedido (por exemplo um item da sua experiência, ou seus itens mais a descrição de uma vaga) ao OpenRouter, que o
          repassa à empresa que roda o modelo, como a Anthropic. O resultado volta estruturado, e nós o validamos antes de guardar na sua conta.
        </p>
        <p>
          Para o chat da página inicial responder sobre o seu caso, cada mensagem vai com as últimas 30 mensagens daquela conversa, seu primeiro nome, perfil e experiência, e
          suas vagas salvas: título, empresa, etapa, o quanto seu currículo combina, as habilidades que ele ainda não mostra, as datas do seu calendário e o anúncio da vaga de
          que vocês estão falando. Nunca suas anotações, nem o e-mail e o telefone do seu perfil.
        </p>
        <p>
          Para responder você, o modelo pode buscar na web. É ele que escolhe as palavras, e só elas, sem mais nada sobre você, vão para o OpenRouter e para o provedor de busca que ele
          usa, a Exa. Pedimos ao modelo que nunca coloque nelas seu nome, seus contatos ou algo particular. A Exa trata essas palavras segundo a política de privacidade dela. Nós as guardamos, com o que foi encontrado, na sua conversa até você apagá-la.
        </p>
        <p>
          Quando você coloca um link em uma mensagem ali, mandamos o endereço dele, e nada sobre você, ao OpenRouter, que abre a página para o modelo copiar o que ela diz. O
          site recebe essa visita do OpenRouter, não de você. Um link do GitHub é lido no próprio GitHub, como explicado abaixo, e o LinkedIn nunca é aberto. Quando você anexa um PDF, seu
          navegador lê o arquivo e nos manda o texto; uma imagem, ou um PDF que é só imagem, vai como imagem. O modelo recebe tudo isso junto com a sua mensagem. Não guardamos os arquivos: o
          que eles dizem, e o que a página dizia, fica na sua conversa até você apagá-la.
        </p>
        <p>
          Quando você dita pelo microfone, é o navegador que transforma sua voz em texto, e alguns mandam o áudio para a empresa que os faz (o Chrome manda para o Google).
          Nós recebemos só o texto, quando você envia, e nunca o áudio.
        </p>
        <ul>
          <li>
            O OpenRouter e os provedores dos modelos atuam como nossos <strong>operadores</strong> nesses pedidos. Todo pedido exige que o OpenRouter use só provedores que não
            guardam o pedido nem treinam com ele, então o conteúdo dos seus pedidos não é usado para treinar ou melhorar nenhum modelo.
          </li>
          <li>
            Nada do que a IA do Rayume faz é uma decisão automatizada que afete seus interesses (art. 20 da LGPD): ela escreve rascunhos que você revisa, edita ou descarta. Você
            sempre pode mudar ou apagar o que ela escreveu, e pode nos perguntar como qualquer resultado foi produzido.
          </li>
          <li>A IA pode errar. Confira cada linha antes de mandar um currículo para um empregador.</li>
        </ul>
      </>
    ),
  },
  {
    id: "share",
    title: "Com quem compartilhamos",
    body: (
      <>
        <p>Não vendemos seus dados pessoais. Compartilhamos só:</p>
        <ul>
          <li>
            <strong>Com operadores</strong> que executam partes do Serviço por nós e só podem usar seus dados para isso: Vercel e Render (hospedagem), Microsoft Azure (o servidor que transforma seu currículo em PDF), Supabase (banco de
            dados), Cloudflare (armazenamento dos seus PDFs e fotos, e o nosso domínio), Resend (emails de login e de lembrete, que citam a empresa, a vaga e a data), Google (a caixa de entrada que recebe o que você nos escreve) e o OpenRouter com os provedores de modelos para onde ele
            encaminha os pedidos (IA) e a Exa (buscas na web no chat). Eles são obrigados por contrato a proteger os dados.
          </li>
          <li>
            <strong>Com a Stripe</strong>, quando você compra um plano pago: seu email e o que você está comprando. A Stripe também coleta ela mesma os seus dados de pagamento,
            para receber o pagamento, evitar fraudes e cumprir as próprias obrigações legais, conforme a{" "}
            <a href="https://stripe.com/br/privacy">Política de Privacidade da Stripe</a>.
          </li>
          <li>
            <strong>Com GitHub, Google ou LinkedIn</strong>, só no necessário para te conectar, quando você escolhe entrar por eles. Quando você importa seus projetos do GitHub, ou
            coloca um link do GitHub no chat, pedimos ao GitHub os do usuário ou repositório indicado, sem dizer quem está pedindo. Se o link é de um repositório de outra pessoa e você conectou sua conta do GitHub, pedimos os commits dessa conta nele.
          </li>
          <li>
            <strong>Com apps de IA que você conecta</strong>, como Claude ou ChatGPT: os dados que você pede para eles lerem ou mudarem pelo Rayume, sob as políticas de
            privacidade desses apps. Você pode desconectar um app quando quiser em Configurações, Apps conectados.
          </li>
          <li>
            <strong>Com o app de calendário que você escolher</strong>, como o Google Agenda, só se você ativar o seu endereço privado de calendário e der o endereço a esse app:
            a empresa, o cargo, o tipo, o horário e o local de cada evento, nunca as suas notas. Quem tiver o endereço consegue ler esses dados. Você pode trocar ou desativar o endereço quando quiser em Calendário.
          </li>
          <li>
            <strong>Publicamente</strong>, no seu perfil público, que qualquer pessoa que saiba seu nome de usuário pode consultar, e que mostra seu nome de usuário, nome, profissão, resumo, foto e links. Seu email, telefone, cidade e currículos
            nunca aparecem lá. Deixe esses campos vazios se você não quiser que fiquem públicos.
          </li>
          <li>
            <strong>Quando a lei exigir</strong>, em resposta a uma ordem válida de um juiz ou de uma autoridade, ou para proteger direitos, propriedade ou segurança dos nossos
            usuários, do público ou nossos.
          </li>
          <li>
            <strong>Se o projeto mudar de mãos</strong>, por exemplo se virar uma empresa, com o novo operador, que precisa cumprir esta política ou pedir seu consentimento para
            mudanças.
          </li>
        </ul>
        <p>Os currículos e PDFs que você baixa e manda para empregadores são compartilhados por você, sob as políticas de privacidade desses empregadores.</p>
        <p>
          O uso de informações pela extensão de navegador segue a{" "}
          <a href="https://developer.chrome.com/docs/webstore/program-policies/limited-use">Chrome Web Store User Data Policy</a>, incluindo os
          requisitos de Limited Use.
        </p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "Transferência internacional",
    body: (
      <>
        <p>
          O Rayume é operado do Brasil, mas quase tudo o que você guarda nele fica nos Estados Unidos, porque é lá que estão os fornecedores que usamos. Essa transferência é
          necessária para executar o serviço que você pediu (art. 33, IX da LGPD). Os dados vão criptografados, cada vez que você usa a parte do Serviço que precisa deles, e
          ficam lá pelos prazos de <a href="#retention">Por quanto tempo guardamos</a>.
        </p>
        <Table
          head={["Fornecedor", "O que faz com seus dados", "Onde"]}
          rows={[
            ["Supabase", "Guarda o banco de dados: conta, conteúdo de carreira, vagas e currículos", "Estados Unidos (Oregon)"],
            ["Render", "Roda a nossa API, por onde passa cada pedido", "Estados Unidos (Oregon)"],
            ["Microsoft Azure", "Roda o servidor que transforma seu currículo em PDF", "Estados Unidos (Virgínia)"],
            ["Cloudflare", "Guarda seus PDFs e fotos, e transporta o nosso tráfego", "Estados Unidos e a rede global dela"],
            ["Vercel", "Entrega o site e conta as visitas", "Estados Unidos e a rede global dela"],
            ["OpenRouter e os provedores de modelos que ele usa", "Processam o texto de cada pedido à IA", "Estados Unidos e outros países onde esses provedores operam"],
            ["Exa", "Faz as buscas na web do chat", "Estados Unidos"],
            ["Resend", "Envia os emails de login e de lembrete", "Brasil (São Paulo) e Estados Unidos"],
            ["Google", "Guarda a caixa de entrada que recebe o que você nos escreve", "Estados Unidos e outros países onde o Google opera"],
            ["Stripe", "Recebe o pagamento, se você comprar um plano", "Estados Unidos e outros países onde a Stripe opera"],
          ]}
        />
        <p>
          Nós respondemos a você pelo que é feito com seus dados, e cada fornecedor precisa protegê-los como esta política descreve. As medidas estão em{" "}
          <a href="#security">Segurança</a>. Seus direitos valem do mesmo jeito para os dados que estão fora do Brasil: escreva para {mail} ou reclame à ANPD, como explicado em{" "}
          <a href="#rights">Seus direitos</a>.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "Por quanto tempo guardamos",
    body: (
      <>
        <Table
          head={["Dados", "Por quanto tempo"]}
          rows={[
            ["Conta, perfil, conteúdo de carreira, currículos, vagas, notícias das suas candidaturas e calendário", `Enquanto sua conta estiver ativa. Um currículo que você apaga é eliminado depois de ${legal.eraseDays} dias, exceto a versão que você registrou como enviada para uma vaga, que fica guardada com essa vaga até você excluir a vaga. Tudo é eliminado ${legal.eraseDays} dias depois que você exclui a conta`],
            ["PDFs e prévias compilados", "Enquanto existir a versão do currículo a que pertencem"],
            [
              "Sessões de login",
              `Até ${legal.sessionDays} dias depois do último uso, e no máximo ${legal.sessionMaxDays} dias depois do login; as que você encerra são apagadas até esse mesmo prazo`,
            ],
            ["Registros de segurança e de uso", `${legal.logRetentionDays} dias, depois são apagados automaticamente`],
            ["Uso dos recursos", `${legal.usageRetentionMonths} meses, depois é apagado automaticamente; desligar em Configurações apaga na hora`],
            ["Pagamentos", `${legal.paymentYears} anos, para os registros fiscais, mesmo que você exclua a conta: aí eles deixam de ter ligação com ela. A Stripe guarda os próprios registros pelo tempo que a lei exigir dela`],
            ["Mensagens que você manda", "O tempo necessário para responder e manter o registro do pedido"],
          ]}
        />
        <p>
          <strong>Excluir a conta.</strong> Quando você exclui a conta no app, ela é fechada na hora: você sai de todos os lugares e ninguém consegue vê-la, incluindo o perfil
          público. Por {legal.eraseDays} dias você pode mudar de ideia entrando de novo. Depois disso, apagamos a conta dos nossos sistemas com tudo o que há nela, incluindo os
          arquivos, exceto o que a lei nos obriga a guardar, e ela também sai dos backups dos fornecedores conforme eles são renovados. Os registros de segurança e de uso ficam
          pelos prazos acima, sem ligação com você. Para apagar antes, ou se você excluiu a conta antes de 22 de dezembro de 2026, escreva para {mail}.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Segurança",
    body: (
      <>
        <ul>
          <li>Você pode entrar com uma chave de acesso (passkey) em vez de senha. Ela só funciona em rayume.com, então um site falso não consegue roubar, e guardamos só a chave pública, então não há segredo seu para um vazamento expor.</li>
          <li>As senhas passam por um algoritmo moderno de hash de senhas; nunca guardamos nem vemos a senha em texto.</li>
          <li>Os tokens de sessão são guardados só como hash, mudam a cada uso, e um token roubado reutilizado encerra a sessão inteira.</li>
          <li>Todo o tráfego é criptografado em trânsito (HTTPS). Seus PDFs ficam num armazenamento privado e são entregues por links de curta duração.</li>
          <li>Cada pedido só lê os dados do usuário conectado, e o acesso aos sistemas de produção é restrito ao time.</li>
        </ul>
        <p>
          Nenhum sistema é perfeitamente seguro. Se um incidente de segurança puder causar risco ou dano relevante a você, vamos avisar você e a Autoridade Nacional de
          Proteção de Dados (ANPD) em até três dias úteis depois de saber, como exigem o art. 48 da LGPD e a Resolução CD/ANPD nº 15/2024. O aviso diz o que aconteceu, quais dados
          foram afetados, os riscos para você, o que estamos fazendo e com quem falar.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Seus direitos",
    body: (
      <>
        <p>Pelo art. 18 da LGPD, você pode pedir a qualquer momento:</p>
        <ul>
          <li>a confirmação de que tratamos seus dados, e o acesso a eles;</li>
          <li>a correção de dados incompletos, inexatos ou desatualizados;</li>
          <li>a anonimização, o bloqueio ou a eliminação de dados desnecessários, excessivos ou tratados em desacordo com a lei;</li>
          <li>a portabilidade dos seus dados (no app, em Conta e dados, você baixa tudo num arquivo JSON);</li>
          <li>a eliminação dos seus dados;</li>
          <li>a informação sobre com quem compartilhamos seus dados;</li>
          <li>a informação sobre a possibilidade de não consentir, e a revogação do consentimento, quando ele for a base do tratamento;</li>
          <li>a oposição a um tratamento feito com base em legítimo interesse, se ele descumprir a lei.</li>
        </ul>
        <p>
          Você mesmo edita ou apaga a maior parte dos seus dados no app. Para o resto, escreva para {mail}. Podemos pedir que você confirme sua identidade, normalmente
          respondendo do email da sua conta. Respondemos em até 15 dias, sem custo, e exercer seus direitos não muda em nada a forma como tratamos sua conta.
        </p>
        <p>
          Se a nossa resposta não resolver, você pode apresentar uma reclamação à{" "}
          <a href="https://www.gov.br/anpd" rel="noopener noreferrer">
            ANPD
          </a>{" "}
          ou aos órgãos de defesa do consumidor.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Crianças e adolescentes",
    body: (
      <p>
        O Rayume é para pessoas a partir de {legal.minimumAge} anos e não é voltado a crianças. Dados de adolescentes são tratados sempre no melhor interesse deles (art. 14 da
        LGPD). Se você tem menos de 18 anos, pode precisar da autorização de um responsável. Se descobrirmos que guardamos dados de alguém com menos de {legal.minimumAge} anos,
        apagamos. Pais ou responsáveis podem falar com a gente em {mail}.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Mudanças nesta política",
    body: (
      <p>
        Vamos atualizar esta política quando o Serviço ou a lei mudarem, e trocar a data no topo. Se uma mudança afetar de forma relevante o uso de dados que já guardamos, vamos
        avisar no app ou por email antes de ela valer, e pedir seu consentimento quando a lei exigir.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contato",
    body: (
      <>
        <p>Para qualquer dúvida ou pedido sobre privacidade, escreva para {mail}.</p>
        <p>
          Veja também nossos <Link href="/legal/terms">Termos de Uso</Link> e nossa <Link href="/legal/cookies">Política de Cookies</Link>.
        </p>
      </>
    ),
  },
];
