"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import HeroSlider from "@/components/slider/HeroSlider";
import FeaturedArticle from "@/components/news/FeaturedArticle";
import LatestNews from "@/components/news/LatestNews";
import CategorySection from "@/components/news/CategorySection";
import {
  useHeroArticles,
  useLatestNews,
  useArticles,
} from "@/hooks/useArticles";
import { useCategories } from "@/hooks/useCategories";
import Loader from "@/components/common/Loader";
import FixedAdSlot from "@/components/ads/FixedAdSlot";

// A wrapper component to safely call hooks inside a mapped array
const DynamicCategorySection = ({ category, index }) => {
  const { articles, isLoading } = useArticles({ category: category.slug, limit: 6 });

  // Hide the category section entirely if there are no articles
  if (!isLoading && (!articles || articles.length === 0)) {
    return null;
  }

  return (
    <>
      <CategorySection
        title={category.localName || category.englishName || category.slug}
        categorySlug={category.slug}
        articles={articles}
        isLoading={isLoading}
        variant={category.slug === 'state' ? 'state' : 'default'}
      />

      {/* View More Banner for the category */}
      {!isLoading && articles.length > 0 && (
        <div className="mt-1 mb-4">
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-gray-200/50 via-gray-100/20 to-transparent border border-gray-100 px-5 py-3">
            <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-6 bg-primary-600 rounded-full opacity-40" />
                <h3 className="text-base font-bold text-gray-800">
                  More {category.localName || category.englishName} Updates
                </h3>
              </div>
              <Link 
                href={`/category/${category.slug}`}
                className="inline-flex items-center justify-center px-6 py-2 bg-primary-600 text-white text-sm font-bold rounded-lg shadow-sm hover:bg-primary-700 transition-all hover:scale-[1.02] whitespace-nowrap"
              >
                View All
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Insert an inline ad after every 2 categories */}
      {(index + 1) % 2 === 0 && (
        <div className="my-4">
          <FixedAdSlot enableSlideshow={true} 
 slot="leaderboard" position="content" adIndex={index} />
        </div>
      )}
    </>
  );
};

export default function Home() {
  const { articles: heroArticles, isLoading: heroLoading } = useHeroArticles();
  const { articles: latestNews, isLoading: latestLoading } = useLatestNews();
  const { categories, isLoading: categoriesLoading } = useCategories();

  if (heroLoading || categoriesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader size="lg" text="Loading news..." />
      </div>
    );
  }

  const categoryList = Object.values(categories || {}).sort((a, b) => String(a.slug).localeCompare(String(b.slug)));

  return (
    <motion.div
      className="min-h-screen bg-background"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Hero Slider Section */}
      <section className="mb-2 sm:mb-4 lg:mb-6">
        <div className="w-full max-w-7xl mx-auto sm:px-6 lg:px-8 sm:pt-4">
          <HeroSlider articles={heroArticles} />
        </div>
      </section>

      {/* Top Banner Ad */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4 sm:mb-6">
        <FixedAdSlot enableSlideshow={true} slot="leaderboard" position="home-top" adIndex={0} />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-0">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-3 space-y-6 sm:space-y-10">
            {/* Featured Articles Grid */}
            {heroArticles.length > 0 && (
              <motion.section
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <h2 className="section-header">Today's Top News</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {heroArticles.slice(0, 3).map((article) => (
                    <FeaturedArticle
                      key={article.id}
                      article={article}
                      variant="grid"
                    />
                  ))}
                </div>
              </motion.section>
            )}

            <div className="py-1">
              <FixedAdSlot enableSlideshow={true} slot="leaderboard" position="home-middle" adIndex={0} />
            </div>

            {/* Dynamic Category Sections */}
            <div className="space-y-4">
              {categoryList.map((cat, index) => (
                <DynamicCategorySection key={cat.slug} category={cat} index={index} />
              ))}

              <div className="pt-2">
                 <FixedAdSlot enableSlideshow={true} slot="leaderboard" position="home-bottom" adIndex={0} />
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="space-y-4 sm:space-y-6">
              {/* Top Sidebar Ad */}
              <FixedAdSlot enableSlideshow={true} slot="sidebar" position="sidebar" adIndex={0} label="Sponsored" />

              {/* Latest News */}
              <motion.aside
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="bg-white rounded-lg border border-neutral-200 overflow-hidden shadow-sm"
              >
                <div className="bg-primary-600 text-white p-4">
                  <h3 className="text-lg font-semibold uppercase tracking-wide">Latest News</h3>
                </div>
                <LatestNews
                  articles={latestNews}
                  isLoading={latestLoading}
                  limit={15}
                />
              </motion.aside>

              {/* Recommended Sticky */}
              <motion.div
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 1.0 }}
                className="rounded-lg overflow-hidden shadow-sm"
              >
                <FixedAdSlot enableSlideshow={true} slot="sidebar" position="sidebar-sticky" adIndex={2} label="Recommended" />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}