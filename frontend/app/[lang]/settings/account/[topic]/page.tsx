import { notFound } from "next/navigation";
import { AccountTopic } from "../account";
import { isTopic, topics } from "../topics";
import { privateTitle } from "../../../share";

export const generateStaticParams = () => topics.map((topic) => ({ topic }));
// the account's title for every topic: reading params here would block the page's prefetch (cacheComponents)
export const generateMetadata = privateTitle({ en: "Account and data", "pt-BR": "Conta e dados" });

export default async function AccountTopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  if (!isTopic(topic)) notFound();
  return <AccountTopic topic={topic} />;
}
