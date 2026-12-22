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
| `resume_not_found`, `job_posting_not_found`, `experience_not_found`, `event_not_found` | Chame a ferramenta de lista correspondente para ter ids reais. O id de outra pessoa responde igual |
| `template_not_found` | Chame Listar modelos para ter os slugs |
| `not_saved: ...` | O rascunho diz algo que os dados da pessoa não dizem, ou alguns cortes o deixariam em uma página. Cada problema vem em uma linha; corrija esses e mande a chamada inteira de novo |
| `version_conflict` | O currículo mudou desde que você leu. Leia de novo e depois salve |
| `not_applied` | A vaga ainda não tem o dia da candidatura. Pergunte à pessoa e mande `applied_on` |
| `rate_limited` | Espere um minuto. Uma chamada da IA do Rayume por vez em cada conta |
| `latex_error: ...` | O LaTeX não compilou; as linhas de erro do compilador vêm em seguida |
| `invalid_arguments: ...` | Um argumento não passou na validação; o campo e o motivo vêm em seguida |

Cada ferramenta publica um schema de saída, então os resultados também chegam como conteúdo estruturado. As de leitura são marcadas como só leitura. As que substituem algo que nenhuma versão antiga guarda (o perfil, uma experiência, a ordem delas, a etapa de uma vaga, um evento, o título de um currículo) são marcadas como destrutivas, para o app poder perguntar antes. Listas que crescem aceitam `limit` e `offset` e respondem com `total`.

## Escrever um currículo com o seu próprio modelo

1. `get_tailoring_brief` com um `job_id` responde com a vaga, as entradas da pessoa com os itens numerados, e as regras.
2. Escreva o rascunho: em cada entrada, o número de um item mantém as palavras da pessoa, e um texto é uma reescrita.
3. `save_tailored_resume` confere e salva, ou responde `not_saved` com o que corrigir. Ele lista cada mudança em relação ao currículo mestre.
4. `edit_resume` muda linhas soltas depois. Para desfazer uma, mande o `before` que `get_resume_changes` dá.

Três prompts cobrem os fluxos principais: `tailor_my_resume`, `what_did_i_send` e `bring_my_cv`.

## A view do currículo

Mostrar currículo (`get_resume_pdf`) traz uma view MCP Apps em `ui://rayume/resume-v6.html`, que o Claude e o ChatGPT desenham no chat. O conteúdo estruturado do resultado é o cartão do currículo (título, versão, modelo, um link assinado, o endereço dele no rayume.com), e o `_meta["rayume/pdf"]` é o próprio PDF, que os apps passam para a view e nunca para o modelo. O cartão também traz o `setup` do currículo (fonte, tamanho, margens), o número de páginas (`pages`) e `current`, falso para uma versão antiga, que a view mostra sem Estilo. A view carrega só o pdf.js, do cdn.jsdelivr.net. O painel Estilo chama `set_template`, `set_resume_style` e `get_resume_pdf` pelo app (`tools/call`) e avisa o modelo com `ui/update-model-context`; o texto selecionado vai para o chat com `ui/message`.

## O que o Rayume registra

Cada chamada grava uma linha de log: a ferramenta, o id do token do app e o resultado. Nunca os argumentos, os resultados ou o token.
