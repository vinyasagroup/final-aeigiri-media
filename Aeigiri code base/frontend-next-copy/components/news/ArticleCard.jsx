"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, Eye, Share2, Bookmark } from "lucide-react";
import { formatArticleDate } from "@/utils/formatDate";
import { formatReadTime, calculateReadTime } from "@/utils/readTime";
import Badge from "@/components/common/Badge";
import { cn } from "@/utils/cn";
import { getCategoryLabel } from "@/utils/categoryLabel";
import { useCategories } from "@/hooks/useCategories";
import { handleImageError } from "@/utils/imageFallback";
import { isBookmarked as isSlugBookmarked, toggleBookmarkSlug } from "@/utils/bookmarks";
import { FormattedText, stripFormatting } from "@/utils/textFormatter";

const ArticleCard = ({
  article,
  variant = "default",
  showImage = true,
  showSummary = true,
  className,
  ...props
}) => {
  if (!article) return null;
  const coverImage = article.images?.[0] || article.image;
  const [isBookmarked, setIsBookmarked] = useState(false);
  const { categories } = useCategories();
  const categoryData = categories[article.category] || {};
  const categoryColor = categoryData.color;

  useEffect(() => {
    setIsBookmarked(isSlugBookmarked(article.slug));
  }, [article.slug]);

  const handleBookmark = () => {
    const next = toggleBookmarkSlug(article.slug);
    setIsBookmarked(next.isBookmarked);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/article/${article.slug}`;
    const sharePayload = {
      title: article.title,
      text: article.summary || article.title,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(sharePayload);
        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        window.alert("Article link copied to clipboard.");
        return;
      }
    } catch {
      return;
    }

    window.prompt("Copy this link", shareUrl);
  };

  const variants = {
    default: "article-card h-full",
    compact: "article-card h-full flex flex-row sm:flex-col p-0 overflow-hidden",
    horizontal: "article-card flex flex-row p-0 overflow-hidden",
    minimal:
      "flex flex-row space-x-3 sm:block sm:space-x-0 border-b border-neutral-200 pb-4 mb-4 last:border-b-0 hover:bg-neutral-50 transition-colors p-3 rounded",
    };

    const imageVariants = {
      default: "w-full h-48 object-cover",
      compact: "w-40 h-28 sm:w-full sm:h-40 object-cover flex-shrink-0 sm:flex-none",
      horizontal: "w-24 h-24 object-cover flex-shrink-0",
      minimal: "w-28 h-20 object-cover flex-shrink-0 sm:hidden rounded",
    };    const contentVariants = {
    default: "p-4 flex flex-col justify-between flex-1",
    compact: "p-3 flex flex-col justify-between flex-1 min-w-0",
    horizontal: "p-3 flex-1 min-w-0",
    minimal: "flex-1 min-w-0",
    };

    const dynamicReadTime = calculateReadTime(article.blocks || article.content || article.summary);

    return (
    <motion.article
      className={cn(variants[variant], className)}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: variant === "minimal" ? 0 : -2 }}
      {...props}
    >
      <div className={cn(
        "h-full",
        variant === "horizontal" ? "flex items-center space-x-3" : "",
        variant === "compact" ? "flex flex-row sm:flex-col items-center sm:items-stretch space-x-3 sm:space-x-0" : "",
        variant === "minimal" ? "flex flex-row sm:block items-center sm:items-stretch space-x-3 sm:space-x-0" : ""
      )}>
        {/* Article Image */}
        {showImage && coverImage && (
          <div data-image-wrapper className={cn(
            "relative overflow-hidden group flex-shrink-0",
            variant === "minimal" ? "block" : ""
          )}>
            <Link href={`/article/${article.slug}`}>
              <img
                src={coverImage}
                alt={article.title}
                className={cn(
                  imageVariants[variant],
                  "transition-transform duration-300 group-hover:scale-105",
                )}
                loading="lazy"
                decoding="async"
                onError={handleImageError}
              />
            </Link>

            {/* Image Overlay with badges */}
            <div className={cn(
              "absolute top-2 left-2 flex items-center space-x-1",
              variant === "compact" ? "sm:flex" : "",
              variant === "minimal" ? "hidden" : ""
            )}>
              <Badge color={categoryColor} size="xs">
                {getCategoryLabel(article.category)}
              </Badge>
              {article.isBreaking && (
                <Badge
                  variant="breaking"
                  size="xs"
                  className="uppercase tracking-wide text-[10px]"
                >
                  Breaking
                </Badge>
              )}
            </div>

            {/* Read time overlay */}
            {(variant !== "horizontal" && variant !== "compact" && variant !== "minimal") && (
              <div className="absolute top-2 right-2 bg-black/60 text-white px-2 py-1 rounded text-xs backdrop-blur-sm hidden sm:block">
                {formatReadTime(dynamicReadTime)}
              </div>
            )}
            {variant === "compact" && (
              <div className="absolute top-2 right-2 bg-black/60 text-white px-2 py-1 rounded text-xs backdrop-blur-sm hidden sm:block">
                {formatReadTime(dynamicReadTime)}
              </div>
            )}
          </div>
        )}
        {/* Article Content */}
        <div className={cn(contentVariants[variant])}>
          <div className="flex-1">
            {/* Category Badge for minimal variant */}
            {variant === "minimal" && (
              <div className="mb-2">
                <Badge color={categoryColor} size="xs">
                  {getCategoryLabel(article.category)}
                </Badge>
                {article.isBreaking && (
                  <Badge
                    variant="breaking"
                    size="xs"
                    className="ml-1 uppercase tracking-wide text-[10px]"
                  >
                    Breaking
                  </Badge>
                )}
              </div>
            )}

            {/* Article Title */}
            <h3
              className={cn(
                "font-semibold text-neutral-800 transition-colors duration-200 leading-normal py-0.5",
                {
                  "text-lg mb-3 hover:text-primary-600": variant === "default",
                  "text-base mb-2 sm:mb-2 hover:text-primary-600":
                    variant === "compact",
                  "text-sm mb-1 hover:text-primary-600":
                    variant === "horizontal",
                  "text-sm mb-1 hover:text-primary-500": variant === "minimal",
                },
                variant === "compact" ? "text-sm sm:text-base mb-1 sm:mb-2" : ""
              )}
            >
              <Link
                href={`/article/${article.slug}`}
                className="hover:text-primary-600"
              >
                <FormattedText text={article.title} />
              </Link>
            </h3>

            {/* Article Summary */}
            {showSummary &&
              variant !== "minimal" &&
              variant !== "horizontal" && (
                <p
                  className={cn(
                    "text-neutral-600 mb-3",
                    variant === "default"
                      ? "text-sm line-clamp-3"
                      : "text-xs line-clamp-2",
                    variant === "compact" ? "hidden sm:block" : ""
                  )}
                >
                  <FormattedText text={article.summary} />
                </p>
              )}

            {/* Article Author */}
            {variant === "default" && (
              <div className="text-xs text-neutral-500 mb-2">
                Author: {article.author}
              </div>
            )}
          </div>

          {/* Article Meta */}
          <div
            className={cn(
              "flex flex-col space-y-2",
              variant === "minimal" ? "mt-2" : "",
            )}
          >
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-1">
                  <Clock size={12} />
                  <span>{formatArticleDate(article.date)}</span>
                </div>
                {variant !== "minimal" && (
                  <>
                    {(variant === "horizontal" || (variant === "compact")) && (
                      <div className="flex items-center space-x-1">
                        <span className={cn(variant === "compact" ? "sm:hidden" : "")}>{formatReadTime(dynamicReadTime)}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-1">
                      <Eye size={12} />
                      <span>
                        {article.views > 9999
                          ? `${Math.floor(article.views / 1000)}K`
                          : article.views}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Action button for article */}
              <Link
                href={`/article/${article.slug}`}
                className={cn(
                  "text-primary-600 hover:text-primary-700 font-medium hover:underline inline-flex items-center min-h-[44px]",
                  variant === "compact" ? "hidden sm:inline-flex" : ""
                )}
              >
                Read More
              </Link>
            </div>

            {/* Share and Bookmark buttons at bottom */}
            {variant === "default" && (
              <div className="flex items-center gap-2 pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-neutral-600 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors"
                  title="Share article"
                >
                  <Share2 size={14} />
                  Share
                </button>
                <button
                  type="button"
                  onClick={handleBookmark}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-neutral-600 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors"
                  title={isBookmarked ? "Remove bookmark" : "Bookmark article"}
                >
                  <Bookmark size={14} fill={isBookmarked ? "currentColor" : "none"} />
                  {isBookmarked ? "Saved" : "Save"}
                </button>
              </div>
            )}
          </div>

          {/* Tags (only for default variant) */}
          {variant === "default" && article.tags && (
            <div className="mt-3 pt-3 border-t border-neutral-200">
              <div className="flex flex-wrap gap-1">
                {article.tags.slice(0, 3).map((tag) => (
                  <Badge key={tag} variant="default" size="xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.article>
  );
};

export default ArticleCard;
