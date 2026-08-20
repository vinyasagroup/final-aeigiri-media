"use client";

import { motion, AnimatePresence } from 'framer-motion'
import { SkeletonLoader } from '@/components/common/Loader'
import { ChevronRight, Clock } from 'lucide-react'
import { useState } from 'react'
import Link from 'next/link'
import { formatDate } from '@/utils/formatDate'
import { handleImageError } from '@/utils/imageFallback'
import { FormattedText, stripFormatting } from '@/utils/textFormatter'

const LatestNews = ({ 
  articles = [], 
  isLoading = false 
}) => {
  const [visibleCount, setVisibleCount] = useState(5);
  const visibleArticles = articles.slice(0, visibleCount);
  const hasMore = visibleCount < articles.length;

  const handleLoadMore = () => {
    setVisibleCount(prev => prev + 5);
  }

  if (isLoading) {
    return (
      <div className="p-4 space-y-6">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex gap-4 items-center">
            <div className="w-20 h-20 bg-gray-100 rounded-lg animate-pulse shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-100 rounded w-3/4 animate-pulse" />
              <div className="h-3 bg-gray-100 rounded w-1/2 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="relative">
      {/* Clean, borderless list of articles */}
      <div className="divide-y divide-gray-100 px-4 pb-4">
        <AnimatePresence mode='popLayout'>
          {visibleArticles.map((article, index) => (
            <motion.div
              key={article.id || index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (index % 5) * 0.05 }}
              className="group"
            >
              <Link href={`/article/${article.slug}`} className="block py-5">
                <div className="flex gap-4 items-start">
                  {/* Small, clean Thumbnail */}
                  <div className="relative w-20 h-20 shrink-0 overflow-hidden rounded-xl bg-gray-50 border border-gray-50/50 shadow-sm">
                    <img
                      src={article.thumbnail || article.image || article.images?.[0]}
                      alt={stripFormatting(article.title)}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      onError={handleImageError}
                    />
                    {article.isBreaking && (
                      <div className="absolute top-1 left-1">
                         <div className="h-2 w-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)] animate-pulse" />
                      </div>
                    )}
                  </div>

                  {/* Content - focused on title and time */}
                  <div className="flex-1 min-w-0 pt-0.5">
                    <h3 className="font-bold text-[15px] leading-snug text-gray-900 group-hover:text-primary-600 transition-colors line-clamp-2 mb-2 tracking-tight">
                      <FormattedText text={article.title} />
                    </h3>
                    
                    <div className="flex items-center gap-2.5 text-[11px] text-gray-400 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock size={12} className="text-gray-300" />
                        {formatDate(article.date)}
                      </span>
                      {article.readTime && (
                        <>
                          <div className="w-1 h-1 rounded-full bg-gray-200" />
                          <span>{article.readTime} min read</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Modern, clean Read More button */}
      {hasMore && (
        <div className="px-4 pb-6 pt-2">
          <button
            onClick={handleLoadMore}
            className="w-full py-3 text-sm font-bold text-gray-500 hover:text-primary-600 bg-gray-50 hover:bg-primary-50 rounded-xl transition-all flex items-center justify-center gap-2 group border border-transparent hover:border-primary-100"
          >
            <span>Show more updates</span>
            <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      )}

      {!hasMore && articles.length > 5 && (
        <p className="text-center text-[11px] text-gray-300 font-medium py-6 italic">
          You've caught up with everything.
        </p>
      )}
    </div>
  )
}

export default LatestNews
