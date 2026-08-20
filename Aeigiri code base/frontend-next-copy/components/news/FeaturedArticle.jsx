"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, Eye, ArrowRight } from "lucide-react";
import { formatArticleDate } from "@/utils/formatDate";
import { formatReadTime } from "@/utils/readTime";
import Badge from "@/components/common/Badge";
import { cn } from "@/utils/cn";
import { getCategoryLabel } from "@/utils/categoryLabel";
import { handleImageError } from "@/utils/imageFallback";
import { FormattedText, stripFormatting } from "@/utils/textFormatter";

const FeaturedArticle = ({
  article,
  variant = "default",
  className,
  ...props
}) => {
  if (!article) return null;
  const coverImage = article.images?.[0] || article.image;

  const variants = {
    default: "article-card bg-white rounded-lg shadow-sm border border-neutral-200",
    grid: "article-card h-full p-0 overflow-hidden bg-white rounded-lg shadow-sm border border-neutral-200",
    large: "article-card row-span-2 p-0 overflow-hidden bg-white rounded-lg shadow-sm border border-neutral-200",
    horizontal: "article-card flex flex-row p-0 overflow-hidden bg-white rounded-lg shadow-sm border border-neutral-200",
  };

  const imageVariants = {
    default: "w-full h-48 object-cover",
    grid: "w-full h-56 sm:h-44 md:h-40 object-cover",
    large: "w-full h-64 sm:h-72 object-cover",
    horizontal: "w-1/3 h-32 object-cover",
  };

  const contentVariants = {
    default: "p-4 flex-1",
    grid: "p-3 flex-1 flex flex-col justify-between min-w-0",
    large: "p-4 sm:p-6 flex-1",
    horizontal: "p-4 w-2/3 flex-1",
  };

  return (
    <motion.article
      className={cn(variants[variant], "transition-all duration-300", className)}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -2 }}
      {...props}
    >
      <Link href={`/article/${article.slug}`} className="block h-full group">
        <div className={cn(
          "h-full flex flex-col",
          variant === "horizontal" ? "flex-row items-center" : ""
        )}>
          {/* Article Image */}
          {coverImage && (
            <div data-image-wrapper className="relative overflow-hidden flex-shrink-0">
              <img
                src={coverImage}
                alt={article.title}
                className={cn(
                  imageVariants[variant],
                  "transition-transform duration-300 group-hover:scale-105",
                )}
                loading="lazy"
                onError={handleImageError}
              />

            {/* Image Overlay with badges */}
              <div className="absolute top-3 left-3 flex gap-2">
                <Badge
                  variant="primary"
                  size="xs"
                  className="bg-neutral-900/80 text-white backdrop-blur-sm border-transparent"
                >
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
            </div>
          )}

          {/* Article Content */}
          <div className={cn(contentVariants[variant])}>
            <div className="flex-1">
              {/* Article Title */}
              <h3
                className={cn(
                  "font-semibold text-neutral-800 group-hover:text-primary-600 transition-colors duration-200",
                  variant === "large" ? "text-lg mb-3" : "text-base mb-2",
                  variant === "horizontal" ? "text-sm mb-1" : "",
                  variant === "grid" ? "text-sm sm:text-base mb-1 sm:mb-2 leading-tight" : ""
                )}
              >
                <FormattedText text={article.title} />
              </h3>

              {/* Article Summary */}
              {variant !== "horizontal" && (
                <p
                  className={cn(
                    "text-neutral-600",
                    variant === "large"
                      ? "text-sm line-clamp-3 mb-4"
                      : "text-xs line-clamp-2 mb-3",
                    variant === "grid" ? "mb-2" : ""
                  )}
                >
                  <FormattedText text={article.summary} />
                </p>
              )}
            </div>

            {/* Article Meta */}
            <div
              className={cn(
                "flex items-center justify-between text-xs text-neutral-500",
                variant === "horizontal" ? "mt-auto pt-0 border-none" : "mt-2 pt-2 border-t border-neutral-100",
              )}
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <Clock size={12} className="text-primary-500" />
                  <span>{formatArticleDate(article.date)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Eye size={12} />
                  <span>{article.views > 9999 ? "10K+" : article.views}</span>
                </div>
              </div>

              <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <ArrowRight size={14} className="text-primary-600" />
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.article>
  );
};

export default FeaturedArticle;
