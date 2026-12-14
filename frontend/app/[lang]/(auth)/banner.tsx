import Link from "next/link";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Mark } from "../logo";
import { Slogan } from "./slogan";
import { photos, photoSizes } from "./photos";
import { PhotoFade } from "./photo-fade";
import { copy, localize, type Lang } from "@/lib/i18n";
import { getLang } from "../server-lang";

const text = copy({
  en: { by: "Photo by", on: " on Unsplash", home: "Rayume home" },
  "pt-BR": { by: "Foto de", on: " no Unsplash", home: "Início do Rayume" },
});

const serif = GeistSerifRegular.className;

// One ray per deploy, picked by its commit, so the photo is in the static shell and the page's first HTML preloads
// it. A pick per request streamed in after the shell and only then started loading, so the photo flashed in; a
// "use cache" pick left the auth pages' prefetches hanging in a production build.
const p = photos[parseInt((process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 6) || "0", 16) % photos.length];

function Photo({ lang }: { lang: Lang }) {
  const t = text[lang];
  return (
    <>
      <PhotoFade src={p.src} alt={p.alt[lang]} sizes={photoSizes(p.src)} className={p.crop} />
      {/* darkens the bottom for the slogan and the top for the wordmark and credit, over the bright water;
          light tokens keep it navy in dark mode */}
      <div aria-hidden data-theme="light" className="absolute inset-0 bg-linear-to-t from-ink/75 via-ink/5 to-ink/40 lg:to-ink/20" />
      <p className="absolute right-4 top-7 text-xs text-white/80 lg:right-auto lg:top-auto lg:bottom-7 lg:left-10 lg:text-white/70">
        {t.by}{" "}
        <a href={p.href} className="underline underline-offset-2 transition hover:text-white focus-visible:outline-white">
          {p.by}
        </a>
        <span className="max-lg:hidden">{t.on}</span>
      </p>
    </>
  );
}

// The photo of the auth pages. Phones: a band on top that the form sheet slides over. Desktop: the left
// half, an inset frame that stays put while the form scrolls.
export async function Banner() {
  const lang = await getLang();
  return (
    <aside className="lg:w-1/2 lg:shrink-0 lg:p-3">
      <div className="relative h-[clamp(11rem,28svh,15rem)] overflow-hidden bg-accent lg:sticky lg:top-3 lg:h-[calc(100dvh-1.5rem)] lg:rounded-[36px] lg:shadow-[0_24px_60px_-28px_color-mix(in_srgb,var(--color-accent)_60%,transparent)]">
        {/* glass over the photo: there's colour behind it to bend. First in the DOM so it's first in tab order,
            z-10 to stay over the photo that follows */}
        <div className="absolute left-4 top-4 z-10 lg:left-6 lg:top-6">
          <Link href={localize(lang, "/")} aria-label={text[lang].home} className="glass glass-dark inline-flex h-11 items-center gap-2 rounded-full pl-3.5 pr-4 text-white focus-visible:outline-white lg:h-12 lg:pl-4 lg:pr-5">
            <Mark className="h-5 w-auto lg:h-6" />
            <span className={`${serif} text-[20px] leading-none lg:text-[22px]`}>Rayume</span>
          </Link>
        </div>
        <Photo lang={lang} />
        <Slogan className={`${serif} absolute bottom-14 left-4 right-4 text-[clamp(2rem,9vw,2.6rem)] leading-[1.02] tracking-[-0.03em] text-white sm:left-6 lg:bottom-16 lg:left-10 lg:right-10 lg:max-w-md lg:text-[clamp(2.6rem,3.8vw,3.8rem)]`} />
      </div>
    </aside>
  );
}
