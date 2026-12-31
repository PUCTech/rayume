import { ImageResponse } from "next/og";
import { Frame, Note, Title, fonts, jpeg, served, size } from "@/app/banner";
import { langParam, langs, toLang, type Lang } from "@/lib/i18n";
import { guides } from "../../../[lang]/resources/articles";
import { posts } from "../../../[lang]/resources/posts";
import { words } from "../../../[lang]/resources/words";

const faces = await fonts();
const articles = (lang: Lang) => [...guides[lang], ...posts[lang]];

export const generateStaticParams = () => langs.flatMap((l) => articles(l).map((a) => ({ locale: langParam[l], file: `${a.slug}.jpg` })));

export async function GET(_: Request, { params }: { params: Promise<{ locale: string; file: string }> }) {
  const { locale, file } = await params;
  const lang = toLang(locale);
  const article = lang && articles(lang).find((a) => `${a.slug}.jpg` === file);
  if (!article) return new Response("Not found\n", { status: 404 });
  const picture = await jpeg(
    new ImageResponse(
      (
        <Frame>
          <Title>{article.title}</Title>
          <Note>{words[lang].minutes(article.minutes)}</Note>
        </Frame>
      ),
      { ...size, fonts: faces },
    ),
  );
  return served(picture);
}
