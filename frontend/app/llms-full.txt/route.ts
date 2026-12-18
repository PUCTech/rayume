import { doc, href, slugs } from "../[lang]/docs/pages";

// /llms-full.txt (llmstxt.org): every docs page in English, in one Markdown file, from the same files as /docs
export function GET() {
  const pages = slugs.map((s) => doc(s, "en")).map((d) => `# ${d.title}\n\nSource: https://rayume.com${href(d.slug)}\n\n${d.body.trim().replaceAll("](/", "](https://rayume.com/")}`);
  return new Response(pages.join("\n\n---\n\n") + "\n", { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
