import Link from "next/link";
import { Table, type Section } from "../doc";
import { legal } from "../info";

// The Brazilian Cookie Policy: the same four cookies as ./page.tsx, with the LGPD's legal bases instead of the US
// state-law reasoning for having no banner.
export const title = "Política de Cookies";

export const intro = <p>O Rayume usa o mínimo de cookies de que precisa para manter você conectado e mostrar o site no seu idioma, e nada além disso.</p>;

export const summary = [
  "Usamos quatro cookies: dois mantêm você conectado com segurança, dois lembram seu idioma.",
  "Nenhum cookie de análise, de publicidade ou de rastreamento, e nenhum cookie de terceiros.",
  "Cookies estritamente necessários não dependem de consentimento, por isso não tem banner.",
  "Se isso mudar, vamos pedir antes.",
];

export const sections: Section[] = [
  {
    id: "what",
    title: "O que são cookies",
    body: (
      <p>
        Cookies são pequenos arquivos de texto que um site guarda no seu navegador para lembrar algo entre páginas ou visitas, como o fato de você estar conectado. Tecnologias
        parecidas incluem o armazenamento local (local storage). Esta política vale para todas elas.
      </p>
    ),
  },
  {
    id: "ours",
    title: "Os cookies que usamos",
    body: (
      <>
        <p>O Rayume usa quatro cookies: dois para te conectar e dois para mostrar o site no seu idioma. A lista completa é esta.</p>
        <Table
          head={["Cookie", "Para que serve", "Duração", "Tipo"]}
          rows={[
            [
              <code key="r">refresh_token</code>,
              "Mantém você conectado. Guarda um token de sessão aleatório, não pode ser lido por scripts (HttpOnly), só trafega por HTTPS e só para as rotas de login, e muda a cada uso.",
              `Até você sair, ou ${legal.sessionDays} dias depois da última vez que você usou o Rayume, e no máximo ${legal.sessionMaxDays} dias depois do login`,
              "Próprio, estritamente necessário",
            ],
            [
              <code key="o">oauth_state</code>,
              "Protege o login com GitHub, Google ou LinkedIn contra pedidos forjados, conferindo que a resposta pertence ao login que você começou.",
              "10 minutos, ou até o login terminar",
              "Próprio, estritamente necessário",
            ],
            [
              <code key="l">locale</code>,
              "Lembra o idioma que você escolheu (inglês ou português), no rodapé, na sugestão de idioma ou na sua conta, para toda página abrir nele. Guarda só essa escolha.",
              "1 ano, ou até você escolher de novo",
              "Próprio, funcional",
            ],
            [
              <code key="h">locale_hint</code>,
              "Definido quando seu navegador pede português ou sua conexão vem do Brasil, para o site oferecer a versão em português uma vez. Lemos o país a partir do seu endereço IP, como nossa hospedagem informa, só para decidir isso; não guardamos o país. O cookie guarda só o idioma oferecido.",
              "Até você fechar o navegador",
              "Próprio, funcional",
            ],
          ]}
        />
        <p>
          Não usamos cookies de análise, de publicidade, de redes sociais ou de rastreamento, e nenhum terceiro define cookies pelo Rayume. GitHub, Google e LinkedIn definem os
          próprios cookies nos próprios sites quando você entra por eles, sob as políticas deles.
        </p>
        <h3>Armazenamento no navegador</h3>
        <ul>
          <li>Escolhas de exibição (lista ou quadro, tema) e os itens que você marca nos nossos guias ficam no armazenamento local do seu navegador.</li>
          <li>Enquanto você está com a conta aberta, o armazenamento local também guarda um aviso que diz só isso, para as páginas não mostrarem os links de login enquanto carregam. Sair da conta apaga esse aviso.</li>
          <li>Quando você adiciona uma chave de acesso ou responde à nossa oferta de criar uma, o armazenamento local guarda a data, para a gente não perguntar de novo por 90 dias. Remover uma chave nas Configurações apaga essa data.</li>
          <li>O armazenamento local também guarda como você entrou da última vez neste navegador (chave de acesso, senha, GitHub, Google ou LinkedIn), para marcar na página de login. Ele não diz qual conta, não é enviado para a gente e continua lá depois que você sai.</li>
          <li>
            A galeria de modelos guarda o seu currículo em cada modelo que você já viu (o PDF e uma imagem da primeira página) no banco de dados do navegador (IndexedDB), e
            no armazenamento local de qual conta eles são, para aparecerem na hora na próxima visita. Uma página é trocada quando o seu currículo ou o modelo muda, e depois de
            30 dias. Todas são apagadas quando você sai ou exclui a conta, quando outra pessoa entra e, se a sua sessão terminou, na próxima vez que você abrir o Rayume.
          </li>
          <li>Durante o cadastro, o texto do currículo que você cola ou importa fica no armazenamento da sessão daquela aba até você terminar, para não se perder ao recarregar.</li>
          <li>
            A extensão de navegador guarda as vagas que você abre com ela (a vaga, a nota de compatibilidade e o currículo feito para ela) no armazenamento da própria extensão,
            e o token de login, de curta duração, na memória até você fechar o navegador.
          </li>
        </ul>
        <p>Nada disso é enviado a lugar nenhum além do Rayume, para fazer o que você pediu. Limpar os dados do site no navegador apaga tudo.</p>
      </>
    ),
  },
  {
    id: "consent",
    title: "Por que não tem banner de cookies",
    body: (
      <>
        <p>
          Os dois cookies de login são estritamente necessários para prestar o serviço que você pediu (execução de contrato, art. 7º, V da LGPD) e para manter sua conta segura.
          Os dois cookies de idioma só lembram um idioma, que você troca quando quiser, e se apoiam no nosso legítimo interesse em mostrar o site numa língua que você entende
          (art. 7º, IX). Nenhum deles serve para te rastrear ou montar um perfil, então nenhum depende do seu consentimento.
        </p>
        <p>
          Se algum dia acrescentarmos cookies que não sejam estritamente necessários, como os de análise, vamos atualizar esta política antes e pedir seu consentimento antes de
          usá-los.
        </p>
      </>
    ),
  },
  {
    id: "control",
    title: "Como controlar os cookies",
    body: (
      <p>
        Você pode bloquear ou apagar cookies nas configurações do navegador. Se bloquear os dois cookies de login, não vai conseguir continuar conectado, mas as páginas públicas
        do site continuam funcionando; sem os cookies de idioma, as páginas abrem em inglês, a não ser que o endereço diga outra coisa. Sair da conta apaga o cookie{" "}
        <code>refresh_token</code> e encerra aquela sessão.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contato",
    body: (
      <p>
        Dúvidas? Escreva para <a href={`mailto:${legal.email}`}>{legal.email}</a>. Para saber como tratamos dados pessoais em geral, veja a{" "}
        <Link href="/legal/privacy">Política de Privacidade</Link>.
      </p>
    ),
  },
];
