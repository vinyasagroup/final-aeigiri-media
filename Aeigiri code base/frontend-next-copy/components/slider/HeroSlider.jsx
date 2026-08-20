"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Play, Clock, Eye, ArrowRight } from "lucide-react";
import { formatArticleDate } from "@/utils/formatDate";
import { formatReadTime } from "@/utils/readTime";
import Badge from "@/components/common/Badge";
import { getCategoryLabel } from "@/utils/categoryLabel";
import { useCategories } from "@/hooks/useCategories";
import { FormattedText, stripFormatting } from "@/utils/textFormatter";

const HeroSlider = ({ articles = [] }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying || articles.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % articles.length);
    }, 5000); // Auto-rotate every 5 seconds

    return () => clearInterval(interval);
  }, [isPlaying, articles.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % articles.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + articles.length) % articles.length);
  };

  if (!articles.length) {
    return (
      <div className="relative bg-neutral-200 rounded-lg overflow-hidden h-[240px] sm:h-[360px] lg:h-[500px]">
        <div className="flex items-center justify-center h-full">
          <div className="text-neutral-400 text-center">
            <div className="text-lg font-medium mb-2">No featured articles</div>
            <div className="text-sm">No featured news available</div>
          </div>
        </div>
      </div>
    );
  }

  const currentArticle = articles[currentSlide];
  const { categories } = useCategories();
  const categoryData = categories[currentArticle?.category] || {};
  const categoryColor = categoryData.color;

  return (
    <div className="relative bg-black sm:rounded-lg overflow-hidden shadow-2xl h-[340px] sm:h-[380px] lg:h-[500px]">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          className="relative w-full h-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Background Image */}
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700"
            style={{
              backgroundImage: currentArticle.image 
                ? `url(${currentArticle.image})` 
                : "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/60 to-black/20" />
          </div>

          {/* Content */}
          <div className="relative h-full flex items-end">
            <div className="p-3.5 sm:p-8 md:p-12 text-white w-full max-w-4xl">
              {/* Article Category & Breaking News */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2 sm:mb-4">
                <Badge
                  color={categoryColor}
                  className="backdrop-blur-sm text-[10px] sm:text-xs"
                >
                  {getCategoryLabel(currentArticle.category)}
                </Badge>
                {currentArticle.isBreaking && (
                  <Badge
                    variant="breaking"
                    className="text-white bg-primary-600/95 backdrop-blur-sm uppercase tracking-wide text-[9px] sm:text-[10px]"
                  >
                    Breaking
                  </Badge>
                )}
              </div>

              {/* Article Title */}
              <motion.h1
                className="text-base sm:text-2xl md:text-3xl lg:text-4xl font-extrabold mb-2 sm:mb-4 leading-snug sm:leading-normal line-clamp-3 py-1 text-white drop-shadow-md"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <Link
                  href={`/article/${currentArticle.slug}`}
                  className="text-white hover:opacity-90 transition-opacity font-extrabold"
                >
                  <FormattedText text={currentArticle.title} />
                </Link>
              </motion.h1>

              {/* Article Summary */}
              <motion.p
                className="text-xs sm:text-base md:text-xl text-neutral-100 font-medium mb-3 sm:mb-6 line-clamp-2 drop-shadow"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                <FormattedText text={currentArticle.summary} />
              </motion.p>

              {/* Article Meta */}
              <motion.div
                className="flex items-center justify-between gap-2"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                <div className="flex items-center space-x-2 sm:space-x-6 text-neutral-300">
                  <div className="flex items-center space-x-1.5">
                    <Clock size={14} className="sm:w-4 sm:h-4" />
                    <span className="text-xs sm:text-sm">
                      {formatArticleDate(currentArticle.date)}
                    </span>
                  </div>
                  <div className="hidden sm:flex items-center space-x-2">
                    <Clock size={16} />
                    <span className="text-sm">
                      {formatReadTime(currentArticle.readTime)}
                    </span>
                  </div>
                  <div className="hidden sm:flex items-center space-x-2">
                    <Eye size={16} />
                    <span className="text-sm">
                      {currentArticle.views.toLocaleString()}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/article/${currentArticle.slug}`}
                  className="inline-flex items-center space-x-1.5 sm:space-x-2 bg-primary-600 hover:bg-primary-700 text-white px-3 sm:px-6 py-1.5 sm:py-2.5 rounded-lg text-xs sm:text-base font-medium transition-colors shrink-0 shadow-md"
                >
                  <span>Read More</span>
                  <ArrowRight size={14} className="sm:w-4 sm:h-4" />
                </Link>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation Controls */}
      {articles.length > 1 && (
        <>
          {/* Previous/Next Buttons */}
          <button
            onClick={prevSlide}
            className="absolute left-2 sm:left-4 top-1/2 transform -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-2 sm:p-2.5 rounded-full transition-all duration-200 backdrop-blur-md z-20 shadow-lg border border-white/10"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>

          <button
            onClick={nextSlide}
            className="absolute right-2 sm:right-4 top-1/2 transform -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-2 sm:p-2.5 rounded-full transition-all duration-200 backdrop-blur-md z-20 shadow-lg border border-white/10"
            aria-label="Next slide"
          >
            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>

          {/* Slide Indicators */}
          <div className="absolute bottom-3 sm:bottom-4 left-1/2 transform -translate-x-1/2 flex items-center space-x-1.5 sm:space-x-2 z-20">
            {articles.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  index === currentSlide
                    ? "w-8 bg-primary-500 shadow-md"
                    : "w-2.5 bg-white/50 hover:bg-white/80"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          {/* Play/Pause Button */}
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-all duration-200 backdrop-blur-sm z-20"
            aria-label={isPlaying ? "Pause slideshow" : "Play slideshow"}
          >
            <Play size={18} className={!isPlaying ? "block" : "hidden"} />
            <div className={isPlaying ? "block" : "hidden"}>
              <div className="w-4 h-4 flex items-center justify-center">
                <div className="w-1 h-3 bg-white rounded-sm mr-0.5"></div>
                <div className="w-1 h-3 bg-white rounded-sm"></div>
              </div>
            </div>
          </button>
        </>
      )}

      {/* Slide Counter */}
      {articles.length > 1 && (
        <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm z-20">
          {currentSlide + 1} / {articles.length}
        </div>
      )}
    </div>
  );
};

export default HeroSlider;
