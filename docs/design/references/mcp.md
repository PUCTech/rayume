# References: the "use it from your AI" story (MCP)

How well-made products present their MCP server, and what Rayume takes for the landing section (`AskYourAi`, `#ai-apps`), `/docs` and the `/connect` consent page. Read 2026-12-18 from the public pages below; treat them as reference, not as copy.

## Zapier MCP ([zapier.com/mcp](https://zapier.com/mcp))

- **What:** the only one of the set that *shows the product happening*. Hero "Go from AI chat to AI action", then a Claude panel labelled "Zapier MCP Connected" with a real exchange: a request, one clarifying question, the answer, then "Here's the workflow I built:".
- **How:** tool calls are drawn as small step cards (app icon, verb, object: "Create lead, owner: Priya"), and the result lands **inline** as a product object (the deployed Zap with its toggle and "3 steps · Deployed by Claude"), followed by "Recent runs". Setup is a per-agent switcher (Claude, ChatGPT, Cursor, Claude Code, Codex), each with "First time" steps and a copyable prompt; the server URL appears only where the client needs it.
- **Taste:** the chat is the demo. A request in the user's own words, the calls as quiet rows, and the *thing it made* sitting in the chat. Nothing abstract.

## Stripe ([docs.stripe.com/mcp](https://docs.stripe.com/mcp))

- **What:** one page that is both setup and reference: recommended path first, then manual setup per client, then access and sessions, then a tools table, then "Confirm actions by agents".
- **How:** each client is a short heading with one command or one JSON block, always with the endpoint (`https://mcp.stripe.com`) already inside it; "Install in Cursor/VS Code" deep links where they exist. Security is written plainly: what OAuth grants, where to revoke ("Find the client in OAuth sessions… Revoke access"), and a screenshot of the human-confirmation screen.
- **Taste:** the endpoint appears inside every snippet, never as a lone thing you must assemble. Revocation is a first-class section, not a footnote.

## Vercel ([vercel.com/docs/mcp/vercel-mcp](https://vercel.com/docs/mcp/vercel-mcp))

- **What:** "Quick setup" is one command at the very top; then "What is Vercel MCP" with the bare URL on its own line in code; then a supported-clients list that anchors into one section per client.
- **How:** the URL is stated once, plainly, and repeated in each client's block. Client sections are numbered UI steps ("Open Settings → Connectors → Add custom connector; Name: Vercel; URL: …"). A "Security best practices" list explains confused-deputy protection as "explicit user consent for each client connection".
- **Taste:** one URL, shown as an object you can copy, is the whole setup for chat apps. Consent is a security feature worth naming.

## Linear ([linear.app/docs/mcp](https://linear.app/docs/mcp))

- **What:** a hero banner "Remote MCP server", General setup (endpoint, transport, auth), then stacked client sections (ChatGPT, Claude, Claude Code, Codex, Cursor, VS Code, Zed…), then "Common use cases" as collapsible example prompts, then an FAQ.
- **How:** plain text client headings, no logo wall. Example prompts are the selling point ("turn this planning doc into a project with issues and milestones"), several asking the AI to show its plan before it writes.
- **Taste:** examples phrased as things a person would actually type. Calm, instructional tone; no hype.

## Supabase ([supabase.com/docs/guides/getting-started/mcp](https://supabase.com/docs/guides/getting-started/mcp))

- **What:** opens with a caution callout, then an interactive picker (platform, project, client) that writes the exact command and config for the chosen client, grouped as CLI agents, web clients and IDEs. Then tools grouped by area, then security risks.
- **How:** the picker removes all reading for the common case; the security section names prompt injection and recommends read-only and project scoping.
- **Taste:** group clients by *how they connect* (by URL in a chat app vs. a command in a terminal) rather than listing them flat. Rayume's two ways (address + Allow, or a token) map exactly onto that.

## Neon ([neon.com/docs/ai/neon-mcp-server](https://neon.com/docs/ai/neon-mcp-server))

- **What:** security callout, a one-command install (`npx neon@latest mcp`), a config generator, then two JSON blocks (OAuth, API key) side by side, then scoping parameters, tools table and troubleshooting.
- **Taste:** OAuth and token are presented as the same config with one line different. Troubleshooting is honest and specific.

## Notion ([notion.com/help/notion-mcp](https://www.notion.com/help/notion-mcp))

- **What:** a help-centre article for non-developers: what it is, use cases by audience, four numbered steps, best practices ("MCP acts with your full permissions"), admin controls.
- **Taste:** for a consumer audience, say what the AI *can do with your stuff* and what stays in your control, in plain words. The endpoint is hidden from people who don't need it.

## Also looked at

- **Resend MCP** ([resend.com/mcp](https://resend.com/mcp)): a landing with a grid of copyable prompts and a grid of "agentic tools" by area. Good prompts; the tool grid is a card wall we avoid.
- **Figma MCP** ([figma.com/mcp](https://www.figma.com/mcp/)): a client logo grid ("Connect Figma to top MCP clients") but no chat, no endpoint. Proof that logos without the product feel like a partner page.
- **Sentry MCP** ([mcp.sentry.dev](https://mcp.sentry.dev/)): bare docs, per-client stacked sections, `llms.txt` link in the footer, like ours.
- **Made Good Designs, "AI chat assistant, editorial" (Lumen Desk, `fa001612d2de`)**: warm paper, assistant messages as quiet cards with cited-source chips under them, a single composer with a hint line under it. The source chips are the right weight for tool calls. UI by Made Good Designs.
- Awwwards' index returned nothing for "ai assistant", "agent" or "documentation".

## What Rayume takes

1. **The chat is the demo** (Zapier). The landing shows Lucas's real request, "Tailor my resume to the Nubank backend job I saved", and the calls the model really makes, in order: *List saved jobs* (`list_jobs`), *Write tailored resume* (`create_resume`), *Show resume* (`get_resume_pdf`). Each call is a quiet row with the Rayume mark, its title and its tool name, a spinner that becomes a check. The result is **the thing itself inline**: the typeset page with Download PDF and Open in Rayume, exactly what the real MCP Apps view shows. No abstract nodes or glowing wires.
2. **One URL as an object** (Vercel, Stripe). `https://api.rayume.com/mcp` sits in a field with a Copy button that says "Copied". On the landing it's the only setup detail; the docs repeat it inside every snippet.
3. **Clients grouped by how they connect** (Supabase). "By address" (Claude, ChatGPT, Grok: paste, sign in, Allow) and "with a token" (Claude Code, Codex, Cursor). The logos sit as one quiet row, real marks at small size, not a partner wall (Figma's mistake).
4. **Three numbered steps for the common path** (Notion, Vercel): paste the address, sign in, choose Allow. A real sequence, so numbering is allowed.
5. **Docs like Stripe's:** sticky sidebar, serif title and lede, steps as a real ordered list, code blocks with the endpoint inside and Copy, "On this page" with the section being read, prev/next cards, and a phone menu that folds under the page you're on.
6. **Consent that names its limits** (Stripe, Vercel): who is asking, which account, what it will be able to do, what it can't (delete anything), where you'll be sent back, and where to revoke. Allow is the one accent; Deny is equal in size, never hidden.
