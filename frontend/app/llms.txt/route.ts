import { markdownOf } from "@/lib/i18n";
import { plansOnSale } from "@/lib/on-sale";
import { guides } from "../[lang]/resources/articles";
import { posts } from "../[lang]/resources/posts";
import { doc, href, slugs } from "../[lang]/docs/pages";

// /llms.txt (llmstxt.org): what Rayume is and how an AI tool works with it, in plain Markdown, for AI tools that
// read the site. Outside app/[lang] (proxy.ts skips addresses with a dot), English only; it reads nothing per
// request, so the build prerenders it (and again within minutes of the plans going on sale).

const site = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "rayume.com"}`;
const server = `${process.env.NEXT_PUBLIC_API_URL}/mcp`;

const link = (title: string, path: string, about: string) => `- [${title}](${site}${markdownOf(path, "en") ?? path}): ${about}`;

export async function GET() {
  const pricing = (await plansOnSale()) ? "every feature free, with 10 AI-tailored resumes and 50 chat messages a month; Plus and Pro give more of both, paid once by the month, with no subscription" : "free today; what the paid plans will cost, by the month, with no subscription";
  const body = `# Rayume

> Rayume is an AI resume builder and job tracker that tailors a LaTeX resume to each job posting, for tech students and early-career developers. It never adds facts the user did not give, shows every change, and remembers which resume went to which company; the user never touches LaTeX. Available in English and Brazilian Portuguese.

What a user can do on rayume.com: keep a Master Resume (profile and experiences), save job postings (on the site or with the browser extension), have a resume written and tailored to a saved job, edit it on the typeset PDF or by asking in a chat, pick from the template gallery, and download the PDF. Every change is a new version that can be restored.

Rayume does not list jobs, give an ATS score, apply to jobs or offer recruiter tools.

## Use Rayume from an AI app (MCP)

Rayume is an MCP server: ${server} (streamable HTTP). Apps that connect by address (Claude, ChatGPT, Grok) sign in with OAuth 2.1 and dynamic client registration, starting from the 401's \`resource_metadata\`. Other clients (Claude Code, Codex, Cursor, any MCP client) send \`Authorization: Bearer <token>\`, with a token the user makes in Settings, Connected apps.

Once connected, an assistant can read and correct the user's profile and experience; save jobs, check the fit and track each application; write, edit, translate and restyle resumes, with every change a new version; keep interviews, deadlines and follow-ups on the calendar; and record what companies answered, found in the user's email with the assistant's own access (Rayume never reads email). In Claude and ChatGPT the typeset resume and the whole job search open as interactive views in the chat. No tool deletes a resume, a job, an experience or the account, applies to a job or contacts anyone.

Every page below but the home page and the policies links to its Markdown copy: the page's address plus \`.md\`, and \`?lang=pt-br\` after it for Portuguese.

## Docs

${slugs.map((s) => doc(s, "en")).map((d) => link(d.title, href(d.slug), d.description)).join("\n")}
- [All the docs in one file](${site}/llms-full.txt): every docs page above, in Markdown

## Product

${link("Templates", "/templates", "the resume template gallery, with ATS-friendly ones marked, each with a real PDF; every template's page has a Markdown copy too")}
${link("Pricing", "/pricing", pricing)}
${link("Home", "/", "what Rayume does and how it compares")}

## Guides

${guides.en.map((g) => link(g.title, `/resources/${g.slug}`, g.description)).join("\n")}

## Optional

${posts.en.map((p) => link(p.title, `/resources/blog/${p.slug}`, p.description)).join("\n")}
${link("Privacy Policy", "/legal/privacy", "what Rayume collects, who processes it and your rights")}
${link("Terms of Service", "/legal/terms", "accounts, content and AI-written text")}
`;
  return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
