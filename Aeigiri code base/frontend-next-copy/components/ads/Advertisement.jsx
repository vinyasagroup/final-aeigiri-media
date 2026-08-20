"use client";

import { motion } from 'framer-motion'
import { X, ExternalLink } from 'lucide-react'
import { useState } from 'react'

const Advertisement = ({ 
  ad, 
  size = 'medium', 
  position = 'content',
  onClose,
  className = ''
}) => {
  const [isLoaded, setIsLoaded] = useState(false)
  const [error, setError] = useState(false)

  const sizeClasses = {
    small: 'w-full',
    medium: 'w-full',
    large: 'w-full',
    banner: 'w-full',
    square: 'w-full',
    sidebar: 'w-full'
  }

  const positionClasses = {
    content: 'my-6',
    sidebar: 'mb-6',
    'sidebar-sticky': 'mb-6',
    header: 'mb-2',
    footer: 'mt-4',
    'article-header': 'my-8',
    'article-footer': 'mt-8',
    'home-top': 'my-4',
    'home-middle': 'my-8',
    'home-bottom': 'my-8',
    'category-top': 'my-4',
    'global-top': 'w-full'
  }

  if (!ad) {
    return (
      <motion.div
        className={`${sizeClasses[size]} ${positionClasses[position]} ${className} 
          bg-neutral-50 border-2 border-dashed border-neutral-300 rounded-lg 
          flex items-center justify-center min-h-24`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="text-center text-neutral-400 p-4">
          <div className="text-sm font-medium mb-1">Advertisement Slot</div>
          <div className="text-xs uppercase tracking-widest opacity-60">
            {position.replace('-', ' ')}
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className={`${sizeClasses[size]} ${positionClasses[position]} ${className} relative`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
    >
      <div className="relative w-full h-full bg-white rounded-lg border border-neutral-200 overflow-hidden shadow-sm">
        
        {/* Advertisement content */}
        {ad.type === 'image' && (
          <div className="w-full relative group cursor-pointer overflow-hidden" onClick={() => ad.link && window.open(ad.link, '_blank')}>
            <img
              src={ad.imageUrl}
              alt={ad.title}
              className="w-full h-auto object-contain max-h-[500px] max-w-full block mx-auto"
              loading="lazy"
              decoding="async"
              onLoad={() => setIsLoaded(true)}
              onError={(e) => {
                console.error("Ad Image Load Failed:", ad.imageUrl);
                setError(true)
                setIsLoaded(false)
              }}
            />
            {!isLoaded && !error && (
              <div className="absolute inset-0 bg-neutral-100 animate-pulse flex items-center justify-center">
                <div className="text-neutral-400 text-sm">Loading ad...</div>
              </div>
            )}
            {error && (
              <div className="absolute inset-0 bg-neutral-50 border-2 border-dashed border-neutral-300 flex items-center justify-center p-4">
                <div className="text-center text-neutral-400">
                  <div className="text-sm font-medium mb-1">{ad.title}</div>
                  <div className="text-[10px] uppercase tracking-widest">Image unavailable</div>
                </div>
              </div>
            )}
            {ad.link && (
              <div className="absolute bottom-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                <ExternalLink size={14} />
              </div>
            )}
          </div>
        )}

        {ad.type === 'html' && (
          <div
            className="w-full h-full p-4 flex items-center justify-center overflow-auto min-h-[150px]"
            dangerouslySetInnerHTML={{ __html: ad.htmlContent }}
          />
        )}

        {ad.type === 'text' && (
          <div className="w-full h-full p-6 flex flex-col justify-center text-center bg-gradient-to-br from-neutral-50 to-neutral-100 min-h-[150px]">
            <h3 className="font-bold text-lg text-neutral-900 mb-2">{ad.title}</h3>
            <p className="text-sm text-neutral-600 mb-4 line-clamp-3">{ad.description}</p>
            {ad.link && (
              <a
                href={ad.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors self-center text-sm font-semibold shadow-md"
              >
                Visit Site
                <ExternalLink size={14} />
              </a>
            )}
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default Advertisement