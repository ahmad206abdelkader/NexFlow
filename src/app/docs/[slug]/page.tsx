import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsArticle } from "@/features/docs/components/docs-article";
import { docsArticles, getDocArticle } from "@/features/docs/content";

type DocsArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export const generateStaticParams = () =>
  docsArticles
    .filter((article) => article.slug !== "welcome")
    .map((article) => ({ slug: article.slug }));

export async function generateMetadata({
  params,
}: DocsArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getDocArticle(slug);
  return article
    ? { title: article.title, description: article.description }
    : { title: "Article not found" };
}

export default async function DocsArticlePage({
  params,
}: DocsArticlePageProps) {
  const { slug } = await params;
  const article = getDocArticle(slug);

  if (!article || article.slug === "welcome") notFound();

  return <DocsArticle article={article} />;
}
