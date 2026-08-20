import ArticleContent from "./article-content";
import { stripFormatting } from "@/utils/textFormatter";

const getApiBase = () => {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
  return base.endsWith("/api") ? base : `${base}/api`;
};

const API_BASE_URL = getApiBase();

async function getArticle(slug) {
  try {
    const res = await fetch(`${API_BASE_URL}/articles/${slug}`, {
      next: { revalidate: 3600 },
      headers: { Accept: "application/json" },
    });

    if (!res.ok) return null;
    return res.json();
  } catch (error) {
    console.error("Fetch error:", error);
    return null;
  }
}

export async function generateMetadata({ params }) {
  const article = await getArticle(params.slug);

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://aeigirimedia.com";
  const articleUrl = `${siteUrl}/article/${params.slug}`;

  if (!article) {
    return {
      title: "Article Not Found | Aeigiri Media",
    };
  }

  const title = stripFormatting(article.title || "");
  const description =
    stripFormatting(article.summary || article.content || "").substring(0, 160) ||
    "Read the latest news on Aeigiri Media";

  // Get image URL and ensure it's absolute
  // Prefer thumbnail for better performance in rich link previews
  let imageUrl = article.thumbnail || article.image || article.images?.[0];

  // Default fallback image if no article image exists
  const defaultImage = `${siteUrl}/og-default.jpg`;

  // Make image URL absolute if it's relative
  if (imageUrl && !imageUrl.startsWith("http")) {
    imageUrl = `${siteUrl}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
  }

  // Use default image if no image is available
  const finalImageUrl = imageUrl || defaultImage;

  // Try to get actual image dimensions
  let imageWidth = 1200;
  let imageHeight = 630;


  return {
    title: `${title} | Aeigiri Media`,
    description,
    alternates: {
      canonical: articleUrl,
    },
    openGraph: {
      title,
      description,
      url: articleUrl,
      images: [
        {
          url: finalImageUrl,
          width: imageWidth,
          height: imageHeight,
          alt: title,
        },
      ],
      type: "article",
      siteName: "Aeigiri Media",
      locale: "en_US",
      publishedTime: article.publishedAt || article.createdAt,
      authors: article.author ? [article.author] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [finalImageUrl],
      site: "@aeigirimedia",
      creator: article.author ? `@${article.author}` : undefined,
    },
  };
}

export default async function ArticlePage({ params }) {
  const article = await getArticle(params.slug);

  return <ArticleContent initialArticle={article} slug={params.slug} />;
}
