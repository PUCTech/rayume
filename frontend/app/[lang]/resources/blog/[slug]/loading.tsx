import { ArticleSkeleton } from "../../skeleton";

// a guide or post loads as an article; the index has its own skeleton (../loading.tsx)
export default function Loading() {
  return <ArticleSkeleton art={false} />;
}
