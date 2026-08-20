"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import { useBreakingNews } from "@/hooks/useArticles";
import Link from "next/link";
import { FormattedText } from "@/utils/textFormatter";

/**
 * BreakingNews Component - Responsive Mobile-First Ticker
 * Design: 
 * - Mobile (< 768px): Compact bar, high-contrast badge, smaller typography.
 * - Desktop (> 768px): The existing "Smooth" design you already like.
 */
const BreakingNews = () => {
  const { articles: breakingArticles = [] } = useBreakingNews();
  const [isPaused, setIsPaused] = useState(false);

  if (breakingArticles.length === 0) return null;

  // Slow duration for readability
  const duration = breakingArticles.length * 8;

  return (
    <div className="bg-white border-b border-neutral-100 h-9 sm:h-10 w-full relative z-40 overflow-hidden font-sans">
      <div className="max-w-7xl mx-auto h-full flex items-center px-2 sm:px-4">
        
        {/* BRANDED BADGE SECTION */}
        <div className="shrink-0 z-30 mr-2 sm:mr-4">
          {/* Mobile Badge (< 768px) */}
          <div className="flex md:hidden bg-primary-600 px-2 py-0.5 rounded-md shadow-sm">
             <span className="text-[9px] font-black uppercase tracking-tighter text-white whitespace-nowrap">
              Breaking
            </span>
          </div>

          {/* Desktop Badge (> 768px) - Your Existing Design */}
          <div className="hidden md:flex bg-primary-600 px-3 py-1 rounded-full items-center gap-2 shadow-sm border border-primary-500/20">
            <motion.div
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <AlertCircle size={12} className="text-white fill-white/10" />
            </motion.div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-white whitespace-nowrap">
              Breaking
            </span>
          </div>
        </div>

        {/* CONTINUOUS MARQUEE SECTION */}
        <div 
          className="flex-1 h-full relative flex items-center overflow-hidden"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <motion.div
            className="flex items-center whitespace-nowrap"
            animate={{ x: isPaused ? undefined : [0, "-50%"] }}
            transition={{
              duration: duration,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            {/* Set 1 */}
            <div className="flex items-center">
              {breakingArticles.map((article) => (
                <Link
                  key={`set1-${article.id}`}
                  href={`/article/${article.slug}`}
                  className="flex items-center px-6 sm:px-10 group"
                >
                  <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-primary-200 group-hover:bg-primary-500 transition-colors duration-300" />
                  <span className="ml-3 sm:ml-4 text-neutral-600 text-[12px] sm:text-[13.5px] font-medium tracking-tight sm:tracking-normal group-hover:text-primary-700 transition-colors duration-200">
                    <FormattedText text={article.title} />
                  </span>
                </Link>
              ))}
            </div>

            {/* Set 2 (Duplicate for seamless loop) */}
            <div className="flex items-center">
              {breakingArticles.map((article) => (
                <Link
                  key={`set2-${article.id}`}
                  href={`/article/${article.slug}`}
                  className="flex items-center px-6 sm:px-10 group"
                >
                  <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-primary-200 group-hover:bg-primary-500 transition-colors duration-300" />
                  <span className="ml-3 sm:ml-4 text-neutral-600 text-[12px] sm:text-[13.5px] font-medium tracking-tight sm:tracking-normal group-hover:text-primary-700 transition-colors duration-200">
                    <FormattedText text={article.title} />
                  </span>
                </Link>
              ))}
            </div>
          </motion.div>

          {/* Edge Fades - Responsive width */}
          <div className="absolute inset-y-0 left-0 w-8 sm:w-20 bg-gradient-to-r from-white via-white/80 to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-8 sm:w-20 bg-gradient-to-l from-white via-white/80 to-transparent z-10 pointer-events-none" />
        </div>

      </div>
    </div>
  );
};

export default BreakingNews;
