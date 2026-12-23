import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "../../(home)/landing";
import { LookArt, LookHero, Switcher, type Look } from "../hero";

export const metadata: Metadata = { robots: { index: false, follow: false } };
const looks: Look[] = ["peel", "dots", "ring"];

export const generateStaticParams = () => looks.map((look) => ({ look }));

export default async function Page({ params }: { params: Promise<{ look: string }> }) {
  const look = (await params).look as Look;
  if (!looks.includes(look)) notFound();
  return (
    <LookArt look={look}>
      <Landing night={look === "ring"} hero={(onSale) => <LookHero look={look} onSale={onSale} />} />
      <Switcher look={look} />
    </LookArt>
  );
}
