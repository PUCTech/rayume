# O servidor MCP

Para devs, e para ligar o Rayume a um cliente MCP que não está em [Conectar um app de IA](/docs/connect). Cada ferramenta está em [O que a sua IA pode fazer](/docs/tools).

## Endereço e transporte

```
{{mcp}}
```

HTTP streamable, sem estado, com respostas em JSON: qualquer requisição pode ir para qualquer servidor. O endereço funciona com ou sem a barra no fim, sem redirecionar.

## Entrar com um token

Mande `Authorization: Bearer rym_...` em cada requisição. Quem usa o Rayume cria tokens em Configurações, Apps conectados, e vê cada um uma vez só. São até 10 ativos por conta; revogar um corta na hora. Um token abre só o servidor MCP, nunca o resto da API do Rayume.

## Entrar com OAuth

Apps que conectam pelo endereço usam OAuth 2.1 para clientes públicos, com PKCE:

1. Uma requisição sem token recebe `401` e um header `WWW-Authenticate` cujo `resource_metadata` aponta para `/.well-known/oauth-protected-resource/mcp`.
2. Ali está o servidor de autorização, com os metadados em `/.well-known/oauth-authorization-server`: só o fluxo `code`, só `S256`, sem segredo de cliente.
3. Registre com `POST /oauth/register`, um `client_name` e até 5 `redirect_uris`. Um redirecionamento é `https`, `http` para localhost (em qualquer porta quando você manda a pessoa), ou o esquema do próprio app.
4. Mande a pessoa para `/oauth/authorize` com o code challenge, o `state` e `resource` igual ao endereço do servidor. Ela entra no rayume.com e autoriza o app pelo nome.
5. Troque o código em `POST /oauth/token`. A resposta é um token como os que as pessoas criam, com o nome do app e listado em Apps conectados. Não expira; a pessoa revoga ali.

O registro aceita 20 apps por IP por hora, e o endpoint de token 60 chamadas por IP a cada 10 minutos.

## Erros

Uma ferramenta que falha responde com um código de erro, e uma dica quando o agente pode fazer algo:

| Erro | O que fazer |
|---|---|
| `resume_not_found`, `job_posting_not_found`, `experience_not_found`, `event_not_found`, `news_not_found` | Chame a ferramenta de lista correspondente para ter ids reais. O id de outra pessoa responde igual |
| `template_not_found` | Chame Listar modelos para ter os slugs |
| `not_saved: ...` | O rascunho diz algo que os dados da pessoa não dizem, ou alguns cortes o deixariam em uma página. Cada problema vem em uma linha; corrija esses e mande a chamada inteira de novo |
| `version_conflict` | O currículo mudou desde que você leu. Leia de novo e depois salve |
| `not_applied` | A vaga ainda não tem o dia da candidatura. Pergunte à pessoa e mande `applied_on` |
| `news_in_the_future` | `happened_on` é o dia em que a mensagem chegou. A data da entrevista vai em `day` ou `starts_at` |
| `rate_limited` | Espere um minuto. Uma chamada da IA do Rayume por vez em cada conta |
| `daily_limit` | A IA do Rayume acabou por hoje. Escrever o texto você mesmo não usa nenhuma |
| `latex_error: ...` | O LaTeX não compilou; as linhas de erro do compilador vêm em seguida |
| `invalid_arguments: ...` | Um argumento não passou na validação; o campo e o motivo vêm em seguida |

Cada ferramenta publica um schema de saída, então os resultados também chegam como conteúdo estruturado. As de leitura são marcadas como só leitura. As que substituem algo que nenhuma versão antiga guarda (o perfil, uma experiência, a ordem delas, uma tradução, a etapa de uma vaga, um evento, o título de um currículo) são marcadas como destrutivas, para o app poder perguntar antes. Listas que crescem aceitam `limit` e `offset` e respondem com `total`.

## Escrever um currículo com o seu próprio modelo

1. `get_tailoring_brief` com um `job_id` responde com a vaga, as entradas da pessoa com os itens numerados, e as regras.
2. Escreva o rascunho: em cada entrada, o número de um item mantém as palavras da pessoa, e um texto é uma reescrita.
3. `save_tailored_resume` confere e salva, ou responde `not_saved` com o que corrigir. Ele lista cada mudança em relação ao currículo mestre.
4. `edit_resume` muda linhas soltas depois. Para desfazer uma, mande o `before` que `get_resume_changes` dá.

## Registrar notícias do e-mail

1. `get_email_brief` responde com as candidaturas abertas, o dia a partir do qual procurar e o que conta como notícia.
2. Leia o e-mail da pessoa com o acesso que ela te deu. O Rayume não tem nenhum.
3. `record_news` recebe um item por mensagem. Mande o id da mensagem em `email_id`, para a mesma nunca ser registrada duas vezes, e `checked_email: true` quando terminar, mesmo sem nada novo.
4. Cada item responde com a etapa para onde moveu a vaga, a data que adicionou e um `news_id` para o `undo_news`. Um item errado não para os outros: `problems` diz qual e por quê.

## Prompts

`tailor_my_resume`, `what_did_i_send`, `bring_my_cv`, `check_my_email`, `whats_next` e `get_me_ready`.

## Views

Quatro ferramentas trazem uma view [MCP Apps](https://github.com/modelcontextprotocol/ext-apps), que o Claude e o ChatGPT desenham no chat:

| Ferramenta | View |
|---|---|
| `get_resume_pdf`, `compare_with_master` | `ui://rayume/resume-v7.html` |
| `show_job_search`, `show_job` | `ui://rayume/search-v1.html` |

- O conteúdo estruturado é o que o modelo lê. O que só a view precisa, como o PDF, vai em `_meta`, que os apps não dão ao modelo.
- Uma view carrega o pdf.js e as fontes do cdn.jsdelivr.net, e imagens do rayume.com e da API dele. Ela não se conecta a nada: o que a pessoa faz nela passa pelo seu app como `tools/call`.
- Depois de uma mudança, ela avisa o modelo com `ui/update-model-context`. As palavras que a pessoa seleciona vão para o chat com `ui/message`.
- `preview_resume_look`, `save_resume_look`, `undo_resume_change` e `get_event_file` existem para as views, e são marcadas para o app não mostrá-las ao modelo.

Um app que não desenha views recebe a mesma resposta em texto, com links.

## O que o Rayume registra

Cada chamada grava uma linha de log: a ferramenta, o id do token do app e o resultado. Nunca os argumentos, os resultados ou o token.
