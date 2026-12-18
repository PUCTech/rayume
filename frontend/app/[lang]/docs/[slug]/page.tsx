import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DocPage, docMeta } from "../article";
import { slugs } from "../pages";

type Params = PageProps<"/[lang]/docs/[slug]">["params"];

export function generateStaticParams() {
  return slugs.filter(Boolean).map((slug) => ({ slug }));
}

const find = async (params: Params) => {
  const { slug } = await params;
  if (!slug || !slugs.includes(slug)) notFound();
  return slug;
};

export async function generateMetadata({ params }: PageProps<"/[lang]/docs/[slug]">) {
  return docMeta(await find(params));
}

// reading params outside <Suspense> would block the navigation; the pages are prerendered, so the fallback barely shows
export default function Page({ params }: PageProps<"/[lang]/docs/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Doc params={params} />
    </Suspense>
  );
}

async function Doc({ params }: { params: Params }) {
  return <DocPage slug={await find(params)} />;
}
