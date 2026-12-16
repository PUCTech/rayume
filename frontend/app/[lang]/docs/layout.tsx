import { GeistSerifRegular } from "geist/font/serif/regular";
import { Refraction } from "../lens";
import { Nav } from "../nav";
import { Footer } from "../footer";
import { getLang } from "../server-lang";
import { doc, groups, href, overview } from "./pages";
import { Sidebar } from "./sidebar";

const serif = GeistSerifRegular.className;

// rayume.com/docs: the site's nav and footer around a sidebar of pages and the page (docs/design/README.md, Docs)
export default async function DocsLayout({ children }: LayoutProps<"/[lang]/docs">) {
  const lang = await getLang();
  const nav = groups.map((g) => ({ title: g.title[lang], items: g.slugs.map((s) => ({ href: href(s), title: s ? doc(s, lang).title : overview[lang] })) }));
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-sans text-ink antialiased">
      <Refraction />
      <Nav serif={serif} />
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 pb-24 pt-10 sm:px-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12 lg:pt-16">
        <Sidebar groups={nav} label={lang === "en" ? "Docs" : "Documentação"} />
        <main className="min-w-0">{children}</main>
      </div>
      <Footer serif={serif} />
    </div>
  );
}
