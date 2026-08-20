"use client";

import Advertisement from '@/components/ads/Advertisement'
import { useAdvertisements } from '@/hooks/useAdvertisements'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const slotConfig = {
  leaderboard: {
    size: 'banner',
    sizes: ['banner', 'large'],
    className: 'w-full'
  },
  inline: {
    size: 'medium',
    sizes: ['medium', 'square'],
    className: 'w-full'
  },
  sidebar: {
    size: 'sidebar',
    sizes: ['sidebar', 'medium', 'square'],
    className: 'w-full'
  },
  square: {
    size: 'square',
    sizes: ['square', 'medium'],
    className: 'w-full max-w-[300px] mx-auto'
  },
  footer: {
    size: 'banner',
    sizes: ['banner', 'medium', 'large', 'square'],
    className: 'w-full'
  }
}

const FixedAdSlot = ({
  slot = 'inline',
  position = 'content',
  category,
  sizes,
  adIndex = 0,
  adId,
  className = '',
  label = 'Advertisement',
  enableSlideshow = false,
  slideshowInterval = 5000
}) => {
  const config = slotConfig[slot] || slotConfig.inline
  const sizeFilter = Array.isArray(sizes) && sizes.length > 0 ? sizes : config.sizes || [config.size]
  const { ads, sourceAds, dismissAd } = useAdvertisements({
    position,
    size: sizeFilter,
    category,
    allowCategoryFallback: true
  })

  const [currentIndex, setCurrentIndex] = useState(0)

  // Slideshow effect
  useEffect(() => {
    // Only cycle if slideshow is enabled, we have multiple ads, and we aren't targeting a specific ID
    if (!enableSlideshow || ads.length <= 1 || adId) return

    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % ads.length)
    }, slideshowInterval)

    return () => clearInterval(timer)
  }, [enableSlideshow, ads.length, adId, slideshowInterval])

  // Reset current index if ads change significantly
  useEffect(() => {
    setCurrentIndex(0)
  }, [ads.length, position, category])

  // Find ad by ID if provided, otherwise fallback to index selection
  let ad;
  if (adId) {
    // Search in all ads to find the specific one requested by ID
    const matched = sourceAds.find(a => String(a.id) === String(adId));
    
    if (matched) {
      // Check if the explicitly requested ad is active and within date range
      const now = new Date();
      const start = new Date(matched.startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(matched.endDate);
      end.setHours(23, 59, 59, 999);
      
      if (matched.isActive && now >= start && now <= end) {
        ad = matched;
      }
    }
  }

  // Fallback to the filtered list if no specific ad was found or it was inactive
  if (!ad) {
    // Use currentIndex for slideshow, otherwise use provided adIndex (with 0 as ultimate fallback)
    const indexToUse = enableSlideshow ? (currentIndex % ads.length) : (ads[adIndex] ? adIndex : 0);
    ad = ads[indexToUse] || ads[0]
  }

  if (!ad) {
    return null
  }

  return (
    <div className={`relative ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={ad.id || `ad-slot-${position}-${currentIndex}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <Advertisement
            ad={ad}
            size={config.size}
            position={position}
            onClose={() => dismissAd(ad.id)}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export default FixedAdSlot
