"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Bookmark, ArrowLeft } from "lucide-react";
import ArticleCard from "@/components/news/ArticleCard";
import Loader from "@/components/common/Loader";
import { useArticles } from "@/hooks/useArticles";
import { getBookmarkedSlugs } from "@/utils/bookmarks";

export default function BookmarksPage() {
  const { articles, isLoading } = useArticles({});
  const [bookmarkedSlugs, setBookmarkedSlugs] = useState([]);

  useEffect(() => {
    setBookmarkedSlugs(getBookmarkedSlugs());
    
    const syncBookmarks = () => setBookmarkedSlugs(getBookmarkedSlugs());

    window.addEventListener("storage", syncBookmarks);
    window.addEventListener("bookmarks:changed", syncBookmarks);

    return () => {
      window.removeEventListener("storage", syncBookmarks);
      window.removeEventListener("bookmarks:changed", syncBookmarks);
    };
  }, []);

  const bookmarkedArticles = useMemo(() => {
    if (!bookmarkedSlugs.length) return [];

    const articleMap = new Map(articles.map((article) => [article.slug, article]));
    return bookmarkedSlugs
      .map((slug) => articleMap.get(slug))
      .filter(Boolean);
  }, [articles, bookmarkedSlugs]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader size="lg" text="Loading bookmarks..." />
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
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-primary-600 mb-3"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>

          <div className="flex items-center gap-2 mb-1">
            <Bookmark className="h-5 w-5 text-primary-600" />
            <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900">Bookmarked Articles</h1>
          </div>
          <p className="text-sm text-neutral-600">
            {bookmarkedArticles.length} saved article{bookmarkedArticles.length === 1 ? "" : "s"}
          </p>
        </div>

        {bookmarkedArticles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center">
            <h2 className="text-lg font-semibold text-neutral-800 mb-2">No bookmarks yet</h2>
            <p className="text-sm text-neutral-600 mb-4">
              Tap the bookmark icon on any article card to save it here.
            </p>
            <Link
              href="/"
              className="inline-flex items-center rounded-lg bg-primary-600 text-white px-4 py-2.5 text-sm font-medium hover:bg-primary-700"
            >
              Browse Articles
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {bookmarkedArticles.map((article) => (
              <ArticleCard key={article.id} article={article} variant="compact" />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
