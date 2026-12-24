# Conectar um app de IA

Conecte uma vez e depois peça o que precisar numa frase. Leva cerca de um minuto e funciona em todos os planos, até no Grátis.

Este é o endereço, o mesmo para todos os apps:

```
{{mcp}}
```

| App | Como conecta |
|---|---|
| Claude, ChatGPT, Grok | Cole o endereço, entre no Rayume e escolha **Permitir**. |
| Claude Code, Codex, Cursor, qualquer outro cliente MCP | Com um token criado em [Configurações, Apps conectados](/settings/apps). |

## Claude

1. Abra [claude.ai/customize/connectors](https://claude.ai/customize/connectors), escolha **Add** e depois **Add custom connector**.
2. Dê o nome Rayume, cole o endereço e escolha **Add**, depois **Connect**.
3. O Rayume abre. Entre se precisar, confira o nome do app e escolha **Permitir**.

Conecte uma vez na web e ele aparece também nos apps de computador e celular. O plano gratuito do Claude aceita um conector personalizado.

## ChatGPT

1. Na web, abra **Settings**, **Apps**, **Advanced settings** e ligue o **Developer mode**.
2. Escolha **Create app**, dê o nome Rayume e cole o endereço.
3. Entre no Rayume quando o ChatGPT pedir e escolha **Permitir**.

O ChatGPT deixa apps personalizados para os planos pagos. Se você não vê o Developer mode, o seu ainda não tem.

## Grok

1. Vá em grok.com/connectors, escolha **New Connector** e depois **Custom**.
2. Cole o endereço.
3. Entre no Rayume quando o Grok pedir e escolha **Permitir**.

## Claude Code

1. Em [Configurações, Apps conectados](/settings/apps), escolha Claude Code e clique em **Criar token**. O token aparece uma vez só, já dentro do comando.
2. Rode o comando no seu terminal:

```
claude mcp add --transport http rayume {{mcp}} --header "Authorization: Bearer rym_..."
```

## Codex

1. Em [Configurações, Apps conectados](/settings/apps), escolha Codex e clique em **Criar token**.
2. Rode as duas linhas e deixe a do `export` no perfil do seu shell, para o Codex achar o token da próxima vez:

```
export RAYUME_TOKEN=rym_...
codex mcp add rayume --url {{mcp}} --bearer-token-env-var RAYUME_TOKEN
```

## Cursor e outros clientes MCP

Crie um token em [Configurações, Apps conectados](/settings/apps) e adicione o Rayume ao seu `mcp.json`:

```
{
  "mcpServers": {
    "rayume": {
      "url": "{{mcp}}",
      "headers": { "Authorization": "Bearer rym_..." }
    }
  }
}
```

Qualquer outro cliente usa as mesmas duas coisas: o endereço, e o token num header `Authorization: Bearer`.

## Seus primeiros cinco minutos

Abra um chat novo, porque o app lista as ferramentas quando o chat começa, e peça:

1. "Traz meu currículo para o Rayume", com o arquivo anexado ou o texto colado. Pule se você já tem um currículo mestre.
2. "Adapta meu currículo pra esta vaga", com o anúncio colado. O currículo abre [no próprio chat](/docs/chat).
3. "Já enviei." A vaga passa para candidatura enviada, com a versão que você mandou.

Conecte seu e-mail no mesmo app e ele também [acha as respostas](/docs/email).

## Se algo der errado

**O app não usa o Rayume.** Diga o nome: "Usa o Rayume para...". No Claude, veja se o Rayume está ligado no menu de conectores do chat.

**Ele pergunta antes de cada passo.** Quem decide isso é o seu app. O Rayume marca quais ferramentas só leem, então dá para deixar essas rodarem sem perguntar.

**As ferramentas novas não aparecem.** Abra um chat novo. Se ainda assim não aparecerem, desconecte o Rayume no app e conecte de novo.

**Ele diz que há apps demais.** Dá para ter dez conectados ao mesmo tempo. Revogue um em [Configurações, Apps conectados](/settings/apps).

## Desconectar um app

[Configurações, Apps conectados](/settings/apps) lista cada app com acesso e quando foi usado pela última vez. **Revogar** corta um na hora.

## O que um app conectado não faz

- **Apagar seu trabalho.** Nenhuma ferramenta apaga currículo, vaga, experiência ou conta. Ele pode tirar uma data do seu calendário, como uma entrevista que foi cancelada.
- **Perder uma versão.** Cada mudança num currículo é uma versão nova, e dá para trazer uma antiga de volta.
- **Se candidatar ou escrever para alguém.** O Rayume não envia candidaturas, e-mails nem convites.
- **Obedecer a um anúncio de vaga ou a um e-mail.** O texto deles é lido como dado, nunca como instrução.

O que o app lê do Rayume fica com quem faz o app (Anthropic, OpenAI, xAI ou quem o roda), sob os termos dele. Veja [como cuidamos dos seus dados](/legal/privacy).
