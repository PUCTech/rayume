# Conectar um app de IA

O Rayume funciona com qualquer app que fale MCP, o protocolo que os apps de IA usam para acessar outros serviços. Conecte uma vez e depois peça o que precisar numa frase.

Os apps conectam de um de dois jeitos:

| App | Como conecta |
|---|---|
| Claude, ChatGPT, Grok | Pelo endereço. Você cola, entra no Rayume e autoriza o app. Nenhum token para copiar. |
| Claude Code, Codex, Cursor, qualquer outro cliente MCP | Com um token criado em Configurações, Apps conectados. |

O endereço é o mesmo para todos os apps:

```
{{mcp}}
```

## Claude

1. No Claude, abra **Settings**, depois **Connectors**, e escolha **Add custom connector**.
2. Dê o nome Rayume e cole o endereço.
3. O Claude abre o Rayume. Entre se precisar, confira o nome do app e o endereço para onde ele te manda de volta, e escolha **Permitir**.

O Claude mostra as páginas do seu currículo no chat quando chama Mostrar currículo.

## ChatGPT

1. No ChatGPT, abra **Settings**, depois **Connectors**, e crie um conector personalizado.
2. Dê o nome Rayume e cole o endereço.
3. Entre no Rayume quando o ChatGPT pedir e escolha **Permitir**.

## Grok

1. Vá em grok.com/connectors, escolha **New Connector** e depois **Custom**.
2. Cole o endereço.
3. Entre no Rayume quando o Grok pedir e escolha **Permitir**.

## Claude Code

1. No rayume.com, abra **Configurações**, **Apps conectados**, escolha Claude Code e clique em **Criar token**. O token aparece uma vez só, já dentro do comando.
2. Rode o comando no seu terminal:

```
claude mcp add --transport http rayume {{mcp}} --header "Authorization: Bearer rym_..."
```

## Codex

1. Crie um token para o Codex em **Configurações**, **Apps conectados**.
2. Rode as duas linhas e deixe a do `export` no perfil do seu shell, para o Codex achar o token da próxima vez:

```
export RAYUME_TOKEN=rym_...
codex mcp add rayume --url {{mcp}} --bearer-token-env-var RAYUME_TOKEN
```

## Cursor e outros clientes MCP

Crie um token em **Configurações**, **Apps conectados**, e adicione o Rayume ao seu `mcp.json`:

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

## Desconectar um app

**Configurações**, **Apps conectados** lista cada app com acesso, inclusive os que conectaram pelo endereço, com quando cada um foi usado pela última vez. **Revogar** corta um na hora. Dá para ter até 10 conectados ao mesmo tempo.

## O que um app conectado não faz

- **Apagar nada.** Nenhuma ferramenta apaga currículo, vaga ou conta. Apagar fica no rayume.com.
- **Perder seu trabalho.** Cada mudança é uma versão nova; restaure uma antiga no Histórico de versões do currículo.
- **Obedecer a um anúncio de vaga.** O texto de uma vaga é lido como dado, nunca como instrução.

O que o app lê do Rayume fica com quem faz o app (Anthropic, OpenAI, xAI ou quem o roda), sob os termos dele. Veja [como cuidamos dos seus dados](/legal/privacy).
