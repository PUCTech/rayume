import { Refraction } from "../lens";
import { Nav } from "../nav";
import { Footer } from "../footer";
import { getLang } from "../server-lang";
import { doc, groups, href, mcp, overview } from "./pages";
import { Sidebar } from "./sidebar";

// rayume.com/docs: the site's nav and footer around a sidebar of pages and the page (docs/design/SYSTEM.md)
export default async function DocsLayout({ children }: LayoutProps<"/[lang]/docs">) {
  const lang = await getLang();
  const nav = groups.map((g) => ({ title: g.title[lang], items: g.slugs.map((s) => ({ href: href(s), title: s ? doc(s, lang).title : overview[lang] })) }));
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <Refraction />
      <Nav />
      <div className="mx-auto grid min-h-svh max-w-7xl grid-cols-1 content-start gap-10 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16 lg:pt-12">
        <Sidebar groups={nav} label={lang === "en" ? "Docs" : "Documentação"} mcp={mcp} address={lang === "en" ? "MCP address" : "Endereço MCP"} />
        <main id="content" tabIndex={-1} className="min-w-0 scroll-mt-20 outline-none">{children}</main>
      </div>
      <Footer />
    </div>
  );
}
