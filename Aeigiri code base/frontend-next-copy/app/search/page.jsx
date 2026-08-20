"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Filter, X, Hash } from "lucide-react";
import { useArticles } from "@/hooks/useArticles";
import { useCategories } from "@/hooks/useCategories";
import ArticleCard from "@/components/news/ArticleCard";
import { ArticleCardSkeleton } from "@/components/common/Loader";
import Pagination from "@/components/common/Pagination";
import Button from "@/components/common/Button";
import { cn } from "@/utils/cn";

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || "",
  );
  const [sortBy, setSortBy] = useState("relevance");
  const [showFilters, setShowFilters] = useState(false);

  const { categories = {} } = useCategories();

  const { articles, isLoading } = useArticles({
    searchQuery: query,
    category: selectedCategory || undefined,
  });

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    const q = searchParams.get("q") || "";
    const category = searchParams.get("category") || "";
    setQuery(q);
    setSelectedCategory(category);
  }, [searchParams]);

  const updateURL = (newQuery, newCategory) => {
    const params = new URLSearchParams();
    if (newQuery?.trim()) {
      params.set("q", newQuery.trim());
    }
    if (newCategory) {
      params.set("category", newCategory);
    }
    router.push(`/search?${params.toString()}`);
  };

  const handleSearch = (newQuery) => {
    updateURL(newQuery, selectedCategory);
  };

  const handleCategoryFilter = (category) => {
    setSelectedCategory(category);
    updateURL(query, category);
  };

  const clearFilters = () => {
    setSelectedCategory("");
    updateURL(query, "");
  };

  // Sort articles based on selected sort option
  const sortedArticles = [...articles].sort((a, b) => {
    switch (sortBy) {
      case "date":
        return new Date(b.date) - new Date(a.date);
      case "views":
        return b.views - a.views;
      case "readTime":
        return a.readTime - b.readTime;
      default: // relevance - could be enhanced with actual relevance scoring
        return b.views - a.views;
    }
  });

  // Popular search suggestions (could be dynamic)
  const popularSearches = [
    "Bangalore",
    "Cricket",
    "Election",
    "Health",
    "Technology",
    "Politics",
    "Cinema",
    "Economy",
  ];

  const totalPages = Math.max(1, Math.ceil(sortedArticles.length / pageSize));
  const pagedArticles = sortedArticles.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
      {/* Search Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="mb-6 sm:mb-8"
      >
        {/* Search Bar */}
        <div className="relative w-full mb-5 sm:mb-6">
          <div className="relative flex items-center rounded-xl border-2 border-neutral-300 focus-within:border-primary-500 focus-within:ring-4 focus-within:ring-primary-100 transition-all bg-white">
            <Search
              className="absolute left-3 sm:left-4 text-neutral-400 flex-shrink-0"
              size={18}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch(query)}
              placeholder="Search news..."
              className="flex-1 pl-10 sm:pl-12 pr-2 sm:pr-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white border-none focus:outline-none"
            />
            <Button
              onClick={() => handleSearch(query)}
              disabled={!query.trim()}
              className="m-1 sm:m-1.5 rounded-lg px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm"
            >
              Search
            </Button>
          </div>
        </div>

        {/* Search Info */}
        {query && (
          <div className="text-center mb-4">
            <h1 className="text-xl sm:text-2xl font-bold text-neutral-800 mb-2 line-clamp-2">
              Search results for "{query}"
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600">
              {isLoading
                ? "Searching..."
                : `${articles.length} results found`}
            </p>
          </div>
        )}
      </motion.div>

      {/* Popular Searches (shown when no query) */}
      {!query && (
        <motion.section
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-12 text-center"
        >
          <h2 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4 sm:mb-6">
            Popular Searches
          </h2>
          <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
            {popularSearches.map((search) => (
              <motion.button
                key={search}
                onClick={() => {
                  setQuery(search);
                  handleSearch(search);
                }}
                className="flex items-center space-x-1 sm:space-x-2 bg-white border border-neutral-300 hover:border-primary-300 hover:bg-primary-50 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full transition-all tap-target text-xs sm:text-sm"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Hash size={14} className="text-neutral-500 flex-shrink-0" />
                <span>{search}</span>
              </motion.button>
            ))}
          </div>
        </motion.section>
      )}

      {/* Filters & Sort */}
      {query && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-8"
        >
          <div className="flex flex-col gap-4">
            {/* Filters Row */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-2 min-h-[44px] text-sm"
              >
                <Filter size={16} />
                <span>Filter</span>
              </Button>

              {/* Active Filters */}
              <AnimatePresence>
                {selectedCategory && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    className="flex items-center space-x-2 bg-primary-100 text-primary-800 px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm"
                  >
                    <span className="truncate">
                      {categories[selectedCategory]?.localName || 
                       categories[selectedCategory]?.englishName || 
                       categories[selectedCategory]?.slug}
                    </span>
                    <button
                      onClick={() => handleCategoryFilter("")}
                      className="text-primary-600 hover:text-primary-800 flex-shrink-0"
                    >
                      <X size={14} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {selectedCategory && (
                <button
                  onClick={clearFilters}
                  className="text-xs sm:text-sm text-neutral-600 hover:text-primary-600 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Sort Row */}
            <div className="flex items-center justify-between sm:justify-start sm:space-x-3">
              <span className="text-xs sm:text-sm text-neutral-600 flex-shrink-0">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs sm:text-sm border border-neutral-300 rounded px-2 sm:px-3 py-2 flex-1 sm:flex-initial"
              >
                <option value="relevance">Relevance</option>
                <option value="date">Latest First</option>
                <option value="views">Most Viewed</option>
                <option value="readTime">Reading Time</option>
              </select>
            </div>
          </div>

          {/* Filter Panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden mt-4 p-2 sm:p-4 bg-white border border-neutral-200 rounded-lg"
              >
                <h3 className="font-semibold text-xs sm:text-sm text-neutral-800 mb-3">
                  Categories
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleCategoryFilter("")}
                    className={cn(
                      "px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm transition-colors",
                      !selectedCategory
                        ? "bg-primary-600 text-white"
                        : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200",
                    )}
                  >
                    All
                  </button>
                  {Object.entries(categories).map(([key, category]) => (
                    <button
                      key={key}
                      onClick={() => handleCategoryFilter(key)}
                      className={cn(
                        "px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm transition-colors",
                        selectedCategory === key
                          ? "bg-primary-600 text-white"
                          : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200",
                      )}
                    >
                      {category.localName || category.englishName || category.slug}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Search Results */}
      {query && (
        <motion.section
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <ArticleCardSkeleton key={index} />
              ))}
            </div>
          )}

          {!isLoading && sortedArticles.length > 0 && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pagedArticles.map((article) => (
                  <ArticleCard key={article.id} article={article} variant="compact" />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8">
                  <Pagination 
                    currentPage={currentPage} 
                    totalPages={totalPages} 
                    onPageChange={(p) => {
                      setCurrentPage(p);
                    }}
                  />
                </div>
              )}
            </>
          )}

          {!isLoading && sortedArticles.length === 0 && (
            <div className="text-center py-12">
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-neutral-400">
                <Search size={40} className="mx-auto mb-4 text-neutral-300 sm:w-12 sm:h-12" />
                <div className="text-base sm:text-lg font-medium mb-2">No results found for "{query}"</div>
                <div className="text-xs sm:text-sm mb-4">Try searching with different keywords or check spelling</div>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-neutral-500">Suggestions:</div>
                  <ul className="text-xs text-neutral-500 space-y-1">
                    <li>• Try different keywords</li>
                    <li>• Use less specific terms</li>
                    <li>• Check spelling</li>
                  </ul>
                </div>
              </motion.div>
            </div>
          )}
        </motion.section>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-background pt-24 sm:pt-28"
    >
      <Suspense fallback={<div className="max-w-7xl mx-auto p-8 text-center">Loading search...</div>}>
        <SearchContent />
      </Suspense>
    </motion.div>
  );
}
