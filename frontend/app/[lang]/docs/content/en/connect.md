# Connect an AI app

Rayume works with any app that speaks MCP, the protocol AI apps use to reach other services. Connect it once, then ask for what you need in a sentence.

Apps connect in one of two ways:

| App | How it connects |
|---|---|
| Claude, ChatGPT, Grok | By address. You paste it, sign in to Rayume and allow the app. No token to copy. |
| Claude Code, Codex, Cursor, any other MCP client | With a token you make in Settings, Connected apps. |

The address is the same for every app:

```
{{mcp}}
```

## Claude

1. In Claude, open **Settings**, then **Connectors**, and choose **Add custom connector**.
2. Name it Rayume and paste the address.
3. Claude opens Rayume. Sign in if you need to, check the app's name and the address it sends you back to, and choose **Allow**.

Claude shows your resume's pages in the chat when it calls Show resume.

## ChatGPT

1. In ChatGPT, open **Settings**, then **Connectors**, and create a custom connector.
2. Name it Rayume and paste the address.
3. Sign in to Rayume when ChatGPT asks, and choose **Allow**.

## Grok

1. Go to grok.com/connectors, choose **New Connector**, then **Custom**.
2. Paste the address.
3. Sign in to Rayume when Grok asks, and choose **Allow**.

## Claude Code

1. On rayume.com, open **Settings**, **Connected apps**, pick Claude Code and choose **Make token**. The token is shown once, already inside the command.
2. Run the command in your terminal:

```
claude mcp add --transport http rayume {{mcp}} --header "Authorization: Bearer rym_..."
```

## Codex

1. Make a token for Codex in **Settings**, **Connected apps**.
2. Run both lines, and keep the `export` line in your shell profile so Codex finds the token next time:

```
export RAYUME_TOKEN=rym_...
codex mcp add rayume --url {{mcp}} --bearer-token-env-var RAYUME_TOKEN
```

## Cursor and other MCP clients

Make a token in **Settings**, **Connected apps**, then add Rayume to your `mcp.json`:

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

Any other client takes the same two things: the address, and the token as an `Authorization: Bearer` header.

## Disconnect an app

**Settings**, **Connected apps** lists every app with access, apps that connected by address included, with when each was last used. **Revoke** stops one at once. You can have up to 10 connected at a time.

## What a connected app can't do

- **Delete anything.** No tool deletes a resume, a job or your account. Deleting stays on rayume.com.
- **Lose your work.** Every change is a new version; restore an old one from the resume's Version history.
- **Take orders from a job posting.** Text inside a posting is read as data, never as instructions.

What the app reads from Rayume, its maker (Anthropic, OpenAI, xAI, or whoever runs it) handles under its own terms. See [how we handle your data](/legal/privacy).
