import type { Metadata } from "next";
import { share } from "../share";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Browser } from "./browser";
import { listTemplates } from "./api";

const serif = GeistSerifRegular.className;

export const metadata: Metadata = share("Templates · Rayume", "Every LaTeX resume template Rayume can typeset, shown filled in with a real resume.");

// the gallery reads the database live (uncached fetch), so it blocks instead of prerendering: templates
// can be added outside of a deploy and must show without a rebuild.
export const instant = false;

export default async function Templates() {
  const templates = await listTemplates();
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:pt-10">
      <Browser templates={templates}>
        <div>
          <h1 className={`${serif} text-[clamp(2.2rem,4vw,3rem)] leading-none tracking-[-0.03em]`}>Templates</h1>
          <p className="mt-2 text-ink/65">The Overleaf favorites and our own, each shown with a real resume.</p>
        </div>
      </Browser>
    </div>
  );
}
