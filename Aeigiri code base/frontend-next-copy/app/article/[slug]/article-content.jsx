"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Bookmark, Clock, Eye, X } from "lucide-react";
import { useArticle, useRelatedArticles } from "@/hooks/useArticles";
import { useAdminAds } from "@/hooks/useAdvertisements";
import { useCategories } from "@/hooks/useCategories";
import { formatDate } from "@/utils/formatDate";
import Badge from "@/components/common/Badge";
import ArticleCard from "@/components/news/ArticleCard";
import Loader from "@/components/common/Loader";
import ShareButtons from "@/components/news/ShareButtons";
import FixedAdSlot from "@/components/ads/FixedAdSlot";
import { getCategoryLabel } from "@/utils/categoryLabel";
import { handleImageError } from "@/utils/imageFallback";
import { isBookmarked as checkBookmarked, toggleBookmarkSlug } from "@/utils/bookmarks";
import { calculateReadTime, formatReadTime } from "@/utils/readTime";
import { FormattedText, stripFormatting, formatInlineTextToHtml } from "@/utils/textFormatter";

const normalizeText = (value = "") => value.trim().replace(/\s+/g, " ").toLowerCase();

const getAlignClass = (align, fallback = "left") => {
  const normalized = ["left", "center", "right", "justify"].includes(align)
    ? align
    : fallback;

  if (normalized === "center") return "text-center";
  if (normalized === "right") return "text-right";
  if (normalized === "justify") return "text-justify";
  return "text-left";
};

const renderBuilderBlocks = (
  blocks = [],
  articleTitle = "",
  articleSummary = "",
  adminAds = [],
  coverImage = "",
  onImageClick = () => {}
) => {
  if (!Array.isArray(blocks) || blocks.length === 0) return null;

  const normalizedTitle = normalizeText(articleTitle);
  const normalizedSummary = normalizeText(articleSummary);
  const normalizedCoverUrl = String(coverImage || "").trim().toLowerCase();
  let skippedTitleHeading = false;
  let skippedSummarySubheading = false;
  let skippedDuplicateCoverImage = false;

  return blocks.map((block) => {
    if (!block?.id && !block?.type) return null;
    const key = block.id || `${block.type}-${Math.random().toString(36).slice(2, 7)}`;
    const normalizedContent = normalizeText(block.content || "");

    if (block.type === "heading") {
      if (!skippedTitleHeading && normalizedTitle && normalizedContent === normalizedTitle) {
        skippedTitleHeading = true;
        return null;
      }

      return (
        <h2
          key={key}
          className={`text-2xl sm:text-3xl font-extrabold text-neutral-900 mt-6 mb-3 ${getAlignClass(block.align, "left")}`}
          dangerouslySetInnerHTML={{ __html: formatInlineTextToHtml(block.content || "") }}
        />
      );
    }

    if (block.type === "subheading") {
      if (!skippedSummarySubheading && normalizedSummary && normalizedContent === normalizedSummary) {
        skippedSummarySubheading = true;
        return null;
      }

      return (
        <h3
          key={key}
          className={`text-xl sm:text-2xl font-bold text-neutral-800 mt-5 mb-2 ${getAlignClass(block.align, "left")}`}
          dangerouslySetInnerHTML={{ __html: formatInlineTextToHtml(block.content || "") }}
        />
      );
    }

    if (block.type === "paragraph") {
      return (
        <p
          key={key}
          className={`text-neutral-700 mb-4 leading-relaxed ${getAlignClass(block.align, "justify")}`}
          dangerouslySetInnerHTML={{
            __html: formatInlineTextToHtml(block.content || "").replace(/\n+/g, "<br/>")
          }}
        />
      );
    }

    if (block.type === "image") {
      const normalizedUrl = String(block.url || "").trim().toLowerCase();
      if (!skippedDuplicateCoverImage && normalizedCoverUrl && normalizedUrl === normalizedCoverUrl) {
        skippedDuplicateCoverImage = true;
        return null;
      }

      return (
        <figure key={key} className="my-6">
          <img
            src={block.url}
            alt={block.caption || "Article content"}
            className="w-full rounded-lg border border-neutral-100 shadow-sm cursor-pointer hover:opacity-95 transition-opacity"
            loading="lazy"
            decoding="async"
            onError={handleImageError}
            onClick={() => onImageClick(block.url)}
          />
          {block.caption && (
            <figcaption className="mt-2 text-sm text-neutral-500 text-center">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    }

    if (block.type === "video") {
      const url = block.url?.trim() || "";
      const ytMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/) || url.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);

      if (ytMatch && ytMatch[1]) {
        return (
          <figure key={key} className="my-6">
            <div className="relative pb-[56.25%] h-0 overflow-hidden rounded-lg shadow-sm bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${ytMatch[1]}`}
                className="absolute top-0 left-0 w-full h-full border-0"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            </div>
            {block.caption && (
              <figcaption className="mt-2 text-sm text-neutral-500 text-center">
                {block.caption}
              </figcaption>
            )}
          </figure>
        );
      }

      return (
        <figure key={key} className="my-6">
          <video
            src={url}
            controls
            playsInline
            preload="metadata"
            className="w-full rounded-lg border border-neutral-200 shadow-sm max-h-[500px] bg-black"
          >
            <source src={url} />
            Your browser does not support playing this video.
          </video>
          {block.caption && (
            <figcaption className="mt-2 text-sm text-neutral-500 text-center">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    }

    if (block.type === "youtube") {
      return (
        <div key={key} className="my-6 aspect-video">
          <iframe
            src={block.url}
            className="w-full h-full rounded-lg shadow-sm"
            allowFullScreen
            loading="lazy"
          />
        </div>
      );
    }

    if (block.type === "ad") {
      const matched = adminAds.find((a) => String(a.id) === String(block.adId));
      if (matched && matched.type === "html" && matched.htmlContent) {
        return (
          <div key={key} className="my-6">
            <div dangerouslySetInnerHTML={{ __html: matched.htmlContent }} />
          </div>
        );
      }
      return (
        <div key={key} className="my-6">
          <FixedAdSlot
            slot="inline"
            position="content"
            adId={block.adId}
            adIndex={0}
          />
        </div>
      );
    }

    return null;
  });
};

export default function ArticleContent({ initialArticle, slug }) {
  const { article: hookArticle, isLoading, error } = useArticle(slug);
  const article = hookArticle || initialArticle;
  
  const { articles: relatedArticles, isLoading: relatedLoading } =
    useRelatedArticles(article);
  const safeDate = article?.date || new Date().toISOString();
  const coverImage = article?.image || article?.images?.[0];
  const adCategory = article?.category;
  
  const dynamicReadTime = calculateReadTime(article?.blocks || article?.content || article?.summary);
  
  const [bookmarked, setBookmarked] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const { ads: adminAds } = useAdminAds();
  const { categories } = useCategories();
  const categoryData = categories[article?.category] || {};
  const categoryColor = categoryData.color;

  useEffect(() => {
    if (article?.slug) {
      setBookmarked(checkBookmarked(article.slug));
    }
    if (article?.title) {
      const cleanTitle = stripFormatting(article.title);
      document.title = `${cleanTitle} | Aeigiri Media`;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [article]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setPreviewImage(null);
      }
    };
    if (previewImage) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewImage]);

  if (isLoading && !article) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader size="lg" text="Loading article..." />
      </div>
    );
  }

  if ((error || !article) && !isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <h2 className="text-2xl font-bold text-neutral-800 mb-2 text-center">
          Article Not Found
        </h2>
        <p className="text-neutral-600 mb-6 text-center">
          The story you are looking for may have been moved or removed.
        </p>
        <Link
          href="/"
          className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium shadow-sm"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-background"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3">
            {/* Breadcrumb */}
            <nav className="mb-5 sm:mb-8">
              <div className="flex items-center space-x-2 text-sm text-neutral-600">
                <Link href="/" className="hover:text-primary-600 transition-colors">
                  Home
                </Link>
                <span>/</span>
                <Link
                  href={`/category/${article.category}`}
                  className="hover:text-primary-600 transition-colors"
                >
                  <Badge color={categoryColor} size="xs">
                    {getCategoryLabel(article.category)}
                  </Badge>
                </Link>
                <span>/</span>
                <span className="text-neutral-400 truncate"><FormattedText text={article.title} /></span>
              </div>
            </nav>

            <article className="bg-white rounded-lg shadow-sm border border-neutral-200 overflow-hidden">
              {/* Article Header */}
              <div className="p-4 sm:p-8 pb-5 sm:pb-6">
                {/* Categories and Breaking News */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-4">
                  <Badge color={categoryColor}>
                    {getCategoryLabel(article.category)}
                  </Badge>
                  {article.isBreaking && (
                    <Badge variant="breaking" className="">
                      Breaking News
                    </Badge>
                  )}
                </div>

                <div className="my-8">
                  <FixedAdSlot
                    slot="inline"
                    position="article-header"
                    category={adCategory}
                    sizes={["medium", "banner"]}
                    adIndex={0}
                  />
                </div>

                {/* Article Title */}
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-neutral-800 leading-tight mb-4 sm:mb-6">
                  <FormattedText text={article.title} />
                </h1>

                {/* Article Meta */}
                <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-neutral-200">
                  <div className="flex items-center">
                    <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold mr-3">
                      {article.author?.[0] || "A"}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-neutral-800">
                        {article.author || "Editorial Team"}
                      </div>
                      <div className="text-xs text-neutral-500 flex items-center gap-2">
                        <Clock size={12} className="inline" />
                        {formatReadTime(dynamicReadTime)} • <Eye size={12} className="inline" /> {article.views || 0} views
                      </div>
                    </div>
                  </div>

                  {/* Share and Save Actions */}
                  <div className="flex items-center space-x-3 min-h-[44px]">
                    <ShareButtons article={article} />
                    <button
                      type="button"
                      onClick={() => {
                        const next = toggleBookmarkSlug(article.slug);
                        setBookmarked(next.isBookmarked);
                      }}
                      className="p-2.5 text-neutral-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    >
                      <Bookmark size={18} fill={bookmarked ? "currentColor" : "none"} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Featured Image */}
              {coverImage && (
                <div
                  data-image-wrapper
                  className="relative cursor-pointer group overflow-hidden"
                  onClick={() => setPreviewImage(coverImage)}
                  title="Click to view image"
                >
                  <img
                    src={coverImage}
                    alt={article.title}
                    className="w-full h-56 sm:h-96 object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                    loading="lazy"
                    decoding="async"
                    onError={handleImageError}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                </div>
              )}

              {/* Article Content */}
              <div className="p-4 sm:p-8">
                {/* Article Body */}
                <div className="prose prose-sm sm:prose-lg max-w-none break-words text-neutral-800 leading-relaxed">
                  {Array.isArray(article.blocks) && article.blocks.length > 0 ? (
                    <div>
                      {renderBuilderBlocks(
                        article.blocks,
                        article.title,
                        article.summary,
                        adminAds,
                        coverImage,
                        (url) => setPreviewImage(url)
                      )}
                    </div>
                  ) : (
                    <div
                      dangerouslySetInnerHTML={{
                        __html: article.content || article.summary,
                      }}
                    />
                  )}
                </div>

                {/* Article Tags */}
                {article.tags && article.tags.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-neutral-200">
                    <h3 className="text-sm font-semibold text-neutral-600 mb-3">
                      Related Tags:
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {article.tags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="default"
                          className="hover:bg-primary-100 cursor-pointer"
                        >
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Social Share Footer */}
                <div className="mt-8 pt-6 border-t border-neutral-200">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
                    <div className="flex-1">
                      <h3 className="text-sm font-semibold text-neutral-600 mb-3">
                        Share this article:
                      </h3>
                      <ShareButtons article={article} showLabels />
                    </div>
                    <div className="sm:text-right flex-shrink-0">
                      <div className="text-xs text-neutral-500 bg-neutral-50 px-3 py-2 rounded-lg border border-neutral-100 sm:border-none sm:bg-transparent sm:p-0">
                        <span className="font-medium sm:font-normal">Last updated:</span>
                        <br className="hidden sm:block" /> {formatDate(safeDate, "full")}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8">
                  <FixedAdSlot
                    slot="footer"
                    position="article-footer"
                    category={adCategory}
                    adIndex={1}
                  />
                </div>
              </div>
            </article>

            {/* Related Articles */}
            {!relatedLoading && relatedArticles.length > 0 && (
              <motion.section
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-12"
              >
                <h2 className="text-2xl font-bold text-neutral-800 mb-6">
                  Related News
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {relatedArticles.slice(0, 3).map((relatedArticle) => (
                    <ArticleCard
                      key={relatedArticle.id}
                      article={relatedArticle}
                      variant="compact"
                    />
                  ))}
                </div>
              </motion.section>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="space-y-8 sticky top-[104px]">
              <FixedAdSlot
                slot="sidebar"
                position="sidebar"
                category={adCategory}
                adIndex={0}
                label="Sponsored"
              />

              <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-sm">
                <h3 className="font-bold text-neutral-900 mb-4 border-b pb-2">Trending in {getCategoryLabel(adCategory)}</h3>
                  <div className="space-y-4">
                  {relatedArticles.slice(3, 8).map(rel => {
                    const relCategoryColor = categories[rel.category]?.color;
                    return (
                      <Link key={rel.id} href={`/article/${rel.slug}`} className="group block">
                        <h4 className="text-sm font-semibold text-neutral-800 group-hover:text-primary-600 transition-colors line-clamp-2 leading-snug">
                          <FormattedText text={rel.title} />
                        </h4>
                        <div className="flex items-center text-[10px] text-neutral-500 mt-2 uppercase tracking-wide gap-2">
                          <Badge color={relCategoryColor} size="xs" className="scale-75 origin-left">
                            {getCategoryLabel(rel.category)}
                          </Badge>
                          <span>{formatDate(rel.date, 'short')}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <FixedAdSlot
                slot="square"
                position="sidebar-sticky"
                category={adCategory}
                adIndex={1}
                label="Advertisement"
              />

              <FixedAdSlot
                slot="sidebar"
                position="sidebar-sticky"
                adIndex={2}
                label="Recommended"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Image Preview Modal */}
      {previewImage && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-3 sm:p-6"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative group max-w-[95vw] max-h-[92vh] flex items-center justify-center rounded-xl overflow-hidden shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewImage}
              alt="Full view"
              className="w-full max-w-[92vw] md:max-w-6xl max-h-[88vh] sm:max-h-[90vh] object-contain rounded-xl select-none"
              onError={handleImageError}
            />

            {/* X exit symbol inside top-right corner of image on mouse over */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewImage(null);
              }}
              className="absolute top-3 right-3 z-30 bg-black/75 hover:bg-black text-white rounded-full p-2.5 shadow-xl backdrop-blur-md border border-white/20 transition-all duration-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 hover:scale-110 cursor-pointer"
              aria-label="Close image view"
              title="Close (Exit)"
            >
              <X size={24} />
            </button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
