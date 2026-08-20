"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { Filter, Grid, List, TrendingUp } from "lucide-react";
import { useArticles } from "@/hooks/useArticles";
import { useCategories } from "@/hooks/useCategories";
import ArticleCard from "@/components/news/ArticleCard";
import FeaturedArticle from "@/components/news/FeaturedArticle";
import { ArticleCardSkeleton } from "@/components/common/Loader";
import Button from "@/components/common/Button";
import Badge from "@/components/common/Badge";
import { cn } from "@/utils/cn";
import FixedAdSlot from "@/components/ads/FixedAdSlot";
import { formatDate } from "@/utils/formatDate";

export default function CategoryPage({ params }) {
  const categorySlug = params.slug;
  const resolvedCategorySlug = categorySlug;
  const [viewMode, setViewMode] = useState("grid"); // 'grid' or 'list'
  const [sortBy, setSortBy] = useState("date"); // 'date', 'views', 'readTime'
  const [pageSize, setPageSize] = useState(12);
  const [currentPage, setCurrentPage] = useState(1);

  const { categories, isLoading: isCategoriesLoading } = useCategories();
  const category = categories ? categories[resolvedCategorySlug] : undefined;

  const { articles, isLoading, totalCount } = useArticles({
    category: resolvedCategorySlug,
  });

  if (!category) {
    if (isCategoriesLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-neutral-800 mb-4">
            Category not found
          </h1>
          <p className="text-neutral-600 mb-6">
            The category you're looking for doesn't exist.
          </p>
          <Link href="/" className="text-primary-600 hover:underline">Return to Homepage</Link>
        </div>
      </div>
    );
  }

  const sortedArticles = [...articles].sort((a, b) => {
    switch (sortBy) {
      case "views":
        return b.views - a.views;
      case "readTime":
        return a.readTime - b.readTime;
      default:
        return new Date(b.date) - new Date(a.date);
    }
  });

  // Most popular for sidebar
  const popularArticles = [...articles].sort((a, b) => (b.views || 0) - (a.views || 0));

  // Separate articles by type
  const breakingArticles = sortedArticles.filter(
    (article) => article.isBreaking,
  );
  const featuredArticles = sortedArticles
    .filter((article) => article.isFeatured && !article.isBreaking)
    .slice(0, 3);
  const remainingArticles = sortedArticles.filter(
    (article) => !article.isFeatured && !article.isBreaking,
  );

  const totalPages = Math.max(1, Math.ceil(remainingArticles.length / pageSize));
  const pagedArticles = remainingArticles.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-background"
    >
      {/* Category Top Ad */}
      <div className="max-w-7xl mx-auto px-3 sm:px-4 mt-4">
        <FixedAdSlot enableSlideshow={true} 
 slot="leaderboard" position="category-top" category={resolvedCategorySlug} />
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3">
        {/* Category Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-6 sm:mb-8"
        >
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-4">
            <Badge
              color={category.color}
              size="lg"
              className="text-lg px-4 py-2"
            >
              {category.localName}
            </Badge>
            <div className="flex items-center space-x-2 text-neutral-600">
              <TrendingUp size={16} />
              <span className="text-sm font-medium">{totalCount} articles</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-neutral-800 mb-2">
            {category.localName} News
          </h1>
          <p className="text-neutral-600">
            Latest news and updates from {category.englishName || category.localName} category
          </p>
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 sm:mb-8 p-3 sm:p-4 bg-white rounded-lg border border-neutral-200"
        >
          {/* Sort & Filter */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="flex items-center space-x-2">
              <Filter size={16} className="text-neutral-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-sm border border-neutral-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="date">Latest First</option>
                <option value="views">Most Viewed</option>
                <option value="readTime">Quick Read</option>
              </select>
            </div>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center space-x-2 bg-neutral-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode("grid")}
              className={cn(
                "p-2.5 rounded transition-colors",
                viewMode === "grid"
                  ? "bg-white text-primary-600 shadow-sm"
                  : "text-neutral-600 hover:text-neutral-800",
              )}
              aria-label="Grid view"
            >
              <Grid size={16} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={cn(
                "p-2.5 rounded transition-colors",
                viewMode === "list"
                  ? "bg-white text-primary-600 shadow-sm"
                  : "text-neutral-600 hover:text-neutral-800",
              )}
              aria-label="List view"
            >
              <List size={16} />
            </button>
          </div>
        </motion.div>

        {/* Breaking News Section */}
        {breakingArticles.length > 0 && (
          <motion.section
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="mb-12"
          >
            <div className="flex items-center space-x-3 mb-6">
              <Badge variant="breaking" className="animate-pulse">
                Breaking News
              </Badge>
              <h2 className="text-2xl font-bold text-neutral-800">
                Today's Top Stories
              </h2>
            </div>
            <div className={cn(
              viewMode === "grid" 
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
                : "space-y-6"
            )}>
              {breakingArticles.map((article) => (
                <FeaturedArticle
                  key={article.id}
                  article={article}
                  variant={viewMode === "grid" ? "grid" : "list"}
                />
              ))}
            </div>
          </motion.section>
        )}

        {/* Featured Articles */}
        {featuredArticles.length > 0 && (
          <motion.section
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mb-12"
          >
            <h2 className="text-2xl font-bold text-neutral-800 mb-6">
              Top {category.localName} News
            </h2>
            <div className={cn(
              viewMode === "grid" 
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
                : "space-y-6"
            )}>
              {featuredArticles.map((article) => (
                <FeaturedArticle
                  key={article.id}
                  article={article}
                  variant={viewMode === "grid" ? "grid" : "list"}
                />
              ))}
            </div>
          </motion.section>
        )}

        <div className="mb-10">
          <FixedAdSlot enableSlideshow={true} 

            slot="leaderboard"
            position="content"
            category={resolvedCategorySlug}
            adIndex={0}
          />
        </div>

        {/* All Articles */}
        <motion.section
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-2xl font-bold text-neutral-800 mb-6">
            All {category.localName} News
          </h2>

              {isLoading ? (
            <div
              className={cn(
                viewMode === "grid"
                  ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                  : "space-y-6",
              )}
            >
              {Array.from({ length: 6 }).map((_, index) => (
                <ArticleCardSkeleton key={index} />
              ))}
            </div>
            ) : remainingArticles.length > 0 ? (
            <>
              <div
                className={cn(
                  viewMode === "grid"
                    ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                    : "space-y-6",
                )}
              >
                {pagedArticles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    variant={viewMode === "grid" ? "compact" : "horizontal"}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-8 flex justify-center">
                  <div className="inline-block">
                    {Array.from({ length: totalPages }).map((_, i) => {
                      const p = i + 1;
                      return (
                        <button
                          key={p}
                          onClick={() => { setCurrentPage(p); }}
                          className={`mx-1 px-3 py-1 rounded ${p === currentPage ? 'bg-primary-600 text-white' : 'bg-white border border-neutral-200'}`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            null
          )}
          </motion.section>          </div>

          {/* Category Sidebar */}
          <div className="lg:col-span-1">
            <div className="space-y-8 sticky top-[104px]">
              <FixedAdSlot enableSlideshow={true} 

                slot="sidebar"
                position="sidebar"
                category={resolvedCategorySlug}
                adIndex={0}
                label="Promoted"
              />

              <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-sm overflow-hidden">
                <h3 className="font-bold text-neutral-900 mb-4 border-b pb-2">Most Popular</h3>
                <div className="space-y-4">
                  {popularArticles.slice(0, 5).map((pop, idx) => (
                    <Link key={pop.id} href={`/article/${pop.slug}`} className="flex gap-3 group">
                      <span className="text-2xl font-bold text-neutral-200 group-hover:text-primary-200 transition-colors">{idx + 1}</span>
                      <div>
                        <h4 className="text-sm font-semibold text-neutral-800 group-hover:text-primary-600 transition-colors line-clamp-2 leading-snug">
                          {pop.title}
                        </h4>
                        <p className="text-[10px] text-neutral-500 mt-1 uppercase tracking-wide">{formatDate(pop.date, 'short')}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <FixedAdSlot enableSlideshow={true} 

                slot="square"
                position="sidebar-sticky"
                category={resolvedCategorySlug}
                adIndex={1}
                label="Advertisement"
              />

              <FixedAdSlot enableSlideshow={true} 

                slot="sidebar"
                position="sidebar-sticky"
                adIndex={2}
                label="Recommended"
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}