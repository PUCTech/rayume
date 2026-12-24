# Connect an AI app

Connect once, then ask for what you need in a sentence. It takes about a minute, and works on every plan, Free included.

This is the address, the same for every app:

```
{{mcp}}
```

| App | How it connects |
|---|---|
| Claude, ChatGPT, Grok | Paste the address, sign in to Rayume and choose **Allow**. |
| Claude Code, Codex, Cursor, any other MCP client | With a token you make in [Settings, Connected apps](/settings/apps). |

## Claude

1. Open [claude.ai/customize/connectors](https://claude.ai/customize/connectors), choose **Add**, then **Add custom connector**.
2. Name it Rayume, paste the address and choose **Add**, then **Connect**.
3. Rayume opens. Sign in if you need to, check the app's name, and choose **Allow**.

Connect it on the web once and it's in the desktop and phone apps too. Claude's Free plan takes one custom connector.

## ChatGPT

1. On the web, open **Settings**, **Apps**, **Advanced settings**, and turn on **Developer mode**.
2. Choose **Create app**, name it Rayume and paste the address.
3. Sign in to Rayume when ChatGPT asks, and choose **Allow**.

ChatGPT keeps custom apps to its paid plans. If you don't see Developer mode, yours doesn't have it yet.

## Grok

1. Go to grok.com/connectors, choose **New Connector**, then **Custom**.
2. Paste the address.
3. Sign in to Rayume when Grok asks, and choose **Allow**.

## Claude Code

1. In [Settings, Connected apps](/settings/apps), pick Claude Code and choose **Make token**. The token is shown once, already inside the command.
2. Run the command in your terminal:

```
claude mcp add --transport http rayume {{mcp}} --header "Authorization: Bearer rym_..."
```

## Codex

1. In [Settings, Connected apps](/settings/apps), pick Codex and choose **Make token**.
2. Run both lines, and keep the `export` line in your shell profile so Codex finds the token next time:

```
export RAYUME_TOKEN=rym_...
codex mcp add rayume --url {{mcp}} --bearer-token-env-var RAYUME_TOKEN
```

## Cursor and other MCP clients

Make a token in [Settings, Connected apps](/settings/apps), then add Rayume to your `mcp.json`:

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

## Your first five minutes

Start a new chat, since an app lists its tools when a chat starts, and ask:

1. "Bring my CV into Rayume", with the file attached or the text pasted. Skip this if you already have a Master Resume.
2. "Tailor my resume to this job", with the posting pasted in. The resume opens [in the chat](/docs/chat).
3. "I sent it." The job moves to applied, with the version you sent.

Connect your email in the same app and it can [find the replies too](/docs/email).

## If something goes wrong

**The app doesn't use Rayume.** Say its name: "Use Rayume to...". In Claude, check that Rayume is on in the chat's connectors menu.

**It asks before every step.** Your app decides that. Rayume marks which tools only read, so you can let those run without asking.

**New tools don't show.** Start a new chat. If they still don't, disconnect Rayume in the app and connect it again.

**It says you have too many apps.** Ten can be connected at a time. Revoke one in [Settings, Connected apps](/settings/apps).

## Disconnect an app

[Settings, Connected apps](/settings/apps) lists every app with access and when it was last used. **Revoke** stops one at once.

## What a connected app can't do

- **Delete your work.** No tool deletes a resume, a job, an experience or your account. It can take a date off your calendar, like an interview that was called off.
- **Lose a version.** Every change to a resume is a new version, and you can bring an old one back.
- **Apply or write to anyone.** Rayume sends no applications, emails or invitations.
- **Take orders from a job posting or an email.** Their text is read as data, never as instructions.

What the app reads from Rayume, its maker (Anthropic, OpenAI, xAI, or whoever runs it) handles under its own terms. See [how we handle your data](/legal/privacy).
