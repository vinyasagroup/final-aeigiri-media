"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, TrendingUp } from "lucide-react";
import ArticleCard from "@/components/news/ArticleCard";
import { ArticleCardSkeleton } from "@/components/common/Loader";
import { cn } from "@/utils/cn";
import { useState, useMemo } from "react";
import Pagination from "@/components/common/Pagination";

const CategorySection = ({
  title,
  categorySlug,
  articles = [],
  isLoading = false,
  variant = "default",
  className,
  pageSize = 6,
}) => {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(articles.length / pageSize)), [articles.length, pageSize]);
  const paginatedArticles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return articles.slice(start, start + pageSize);
  }, [articles, currentPage, pageSize]);
  const variantStyles = {
    default: "border-primary-600",
    state: "border-primary-600",
    national: "border-primary-600",
    world: "border-primary-600",
    sports: "border-primary-600",
    business: "border-primary-600",
    tech: "border-primary-600",
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.3 },
    },
  };

  if (!isLoading && articles.length === 0) {
    return null;
  }

  return (
    <motion.section
      className={cn("mb-6", className)}
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Section Header */}
      <motion.div
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5 sm:mb-6"
        variants={itemVariants}
      >
        <div className="flex items-center space-x-3">
          <h2
            className={cn(
              "text-2xl md:text-3xl font-bold text-neutral-800 pb-2 border-b-4",
              variantStyles[variant] || variantStyles.default,
            )}
          >
            {title}
          </h2>
          {variant === "state" && (
            <motion.div
              className="bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs font-medium"
              animate={{
                scale: [1, 1.05, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <TrendingUp size={12} className="inline mr-1" />
              Trending
            </motion.div>
          )}
        </div>

        <Link
          href={`/category/${categorySlug}`}
          className="flex items-center space-x-2 text-primary-600 hover:text-primary-700 font-medium transition-colors group min-h-[44px]"
        >
          <span>All News</span>
          <motion.div
            whileHover={{ x: 3 }}
            transition={{ type: "spring", stiffness: 400 }}
          >
            <ArrowRight size={18} />
          </motion.div>
        </Link>
      </motion.div>

      {/* Articles Grid */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        variants={containerVariants}
      >
          {isLoading ? (
          // Loading skeletons
          Array.from({ length: 6 }).map((_, index) => (
            <motion.div key={index} variants={itemVariants}>
              <ArticleCardSkeleton />
            </motion.div>
          ))
        ) : articles.length > 0 ? (
          // Actual articles
          paginatedArticles.map((article) => (
            <motion.div key={article.id} variants={itemVariants}>
              <ArticleCard article={article} variant="compact" />
            </motion.div>
          ))
        ) : (
          // No articles message
          <motion.div
            className="col-span-full text-center py-12"
            variants={itemVariants}
          >
            <div className="text-neutral-400">
              <div className="text-lg font-medium mb-2">
                No news available in this category
              </div>
              <div className="text-sm">
                No articles available in this category
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* View More Button for Mobile */}
      {!isLoading && articles.length > 3 && (
        <motion.div
          className="mt-8 text-center md:hidden"
          variants={itemVariants}
        >
          <Link
            href={`/category/${categorySlug}`}
            className="inline-flex items-center space-x-2 bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors min-h-[44px]"
          >
            <span>More News</span>
            <ArrowRight size={16} />
          </Link>
        </motion.div>
      )}

      {/* Pagination controls */}
      {!isLoading && articles.length > pageSize && (
        <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={(p) => { setCurrentPage(p); }} />
      )}

    </motion.section>
  );
};

export default CategorySection;
