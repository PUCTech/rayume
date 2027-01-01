import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Stagger, StaggerItem } from "@/components/site";
import { copy, type Lang } from "@/lib/i18n";
import { listTemplates, type Template } from "./api";
import { templateOf } from "./data";
import { label } from "./labels";
import { neighbours } from "./neighbours";

const text = copy({
  en: { fillable: "Similar templates that take your resume", others: "More LaTeX to edit yourself", alt: (name: string) => `The ${name} template, filled in` },
  "pt-BR": { fillable: "Modelos parecidos que recebem o seu currículo", others: "Mais LaTeX para você editar", alt: (name: string) => `O modelo ${name}, preenchido` },
});

const grid = "mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-7";

const Title = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="max-w-[30ch] font-heading text-[22px] leading-tight tracking-[-0.01em] sm:max-w-none">
    {children}
  </h2>
);

export function Similar({ params, lang }: { params: Promise<{ id: string }>; lang: Lang }) {
  return (
    <Suspense fallback={<Bones />}>
      <Loaded params={params} lang={lang} />
    </Suspense>
  );
}

async function Loaded({ params, lang }: { params: Promise<{ id: string }>; lang: Lang }) {
  const w = text[lang];
  const { fillable, others } = neighbours(await listTemplates(), (await params).id, (slug) => !!templateOf(slug));
  const shape = (t: Template) => [t.layout, t.color, t.density].flatMap((v) => (v ? [label(lang, v)] : [])).join(", ");
  return (
    <div className="mt-14 space-y-14 lg:mt-20 lg:space-y-16">
      {fillable.length > 0 && (
        <section aria-labelledby="similar">
          <Title id="similar">{w.fillable}</Title>
          <Stagger as="ul" className={grid}>
            {fillable.map((t) => (
              <StaggerItem as="li" key={t.slug}>
                <Link href={`/templates/${t.slug}`} className="group block rounded-xl">
                  <span className="relative block aspect-[8.5/11] overflow-hidden rounded-xl bg-mist shadow-card transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:shadow-float motion-reduce:group-hover:translate-y-0">
                    {t.preview_url && <Image src={t.preview_url} alt={w.alt(t.name)} fill sizes="(min-width: 1024px) 18rem, 45vw" className="object-cover object-top" />}
                  </span>
                  <span className="mt-3.5 line-clamp-2 break-words px-0.5 text-[15px] font-medium leading-snug">{t.name}</span>
                  <span className="mt-1 block px-0.5 text-[13px] leading-5 text-ink/70">{shape(t)}</span>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}
      {others.length > 0 && (
        <section aria-labelledby="more-latex">
          <Title id="more-latex">{w.others}</Title>
          <ul className="mt-4 grid grid-cols-1 border-t border-ink/10 md:grid-cols-2 md:gap-x-7">
            {others.map((t) => (
              <li key={t.slug} className="border-b border-ink/10">
                <Link href={`/templates/${t.slug}`} className="group flex min-h-14 flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-4">
                  <span className="min-w-0 break-words text-[15px] font-medium leading-snug underline-offset-4 group-hover:underline">{t.name}</span>
                  <span className="text-[13px] leading-5 text-ink/70">{shape(t)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Bones() {
  return (
    <div aria-hidden className="mt-14 lg:mt-20">
      <div className="bone h-6 w-72 max-w-full rounded-full bg-mist" />
      <div className={grid}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <div className="bone aspect-[8.5/11] rounded-xl bg-mist" />
            <div className="bone mt-3.5 h-4 w-3/4 rounded-full bg-mist" />
          </div>
        ))}
      </div>
    </div>
  );
}
