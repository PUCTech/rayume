import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { share } from "../../../share";
import { preview, tabTitle } from "../../content";
import { posts } from "../../posts";
import { ArticlePage } from "../../article";
import { ArticleSkeleton } from "../../skeleton";
import { getLang } from "../../../server-lang";
import { words } from "../../words";

type Params = PageProps<"/[lang]/resources/blog/[slug]">["params"];

// Cache Components needs at least one param to validate the route, so with no posts yet a placeholder 404s
export function generateStaticParams() {
  return posts.en.length ? posts.en.map((p) => ({ slug: p.slug })) : [{ slug: "none" }];
}

const find = async (params: Params) => {
  const { slug } = await params;
  const i = posts.en.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  return i;
};

export async function generateMetadata({ params }: PageProps<"/[lang]/resources/blog/[slug]">): Promise<Metadata> {
  const lang = await getLang();
  const p = posts[lang][await find(params)];
  return share(tabTitle(p.title, "Rayume blog"), p.description, preview(p, lang), lang);
}

// reading params outside <Suspense> would block the navigation; the posts are prerendered, so the fallback barely shows
export default function PostPage({ params }: PageProps<"/[lang]/resources/blog/[slug]">) {
  return (
    <Suspense fallback={<ArticleSkeleton art={false} />}>
      <Post params={params} />
    </Suspense>
  );
}

async function Post({ params }: { params: Params }) {
  const i = await find(params);
  // newest first, so the previous entry in the list is the newer post
  const lang = await getLang();
  const list = posts[lang];
  const newer = list[i - 1];
  const older = list[i + 1];
  const w = words[lang];
  return (
    <ArticlePage
      article={list[i]}
      trail={[
        { href: "/resources", label: w.resources },
        { href: "/resources/blog", label: w.blog },
      ]}
      prev={older && { href: `/resources/blog/${older.slug}`, title: older.title, label: w.olderPost }}
      next={newer && { href: `/resources/blog/${newer.slug}`, title: newer.title, label: w.newerPost }}
    />
  );
}
