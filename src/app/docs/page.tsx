import { DocsArticle } from "@/features/docs/components/docs-article";
import { getDocArticle } from "@/features/docs/content";

export default function DocsPage() {
  const article = getDocArticle("welcome");

  if (!article) return null;

  return <DocsArticle article={article} />;
}
