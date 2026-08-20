"use client";

import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'
import { DevLog, ENV } from '@/utils/devUtils'
import { useEffect } from 'react'

const Loader = ({ 
  size = 'md', 
  variant = 'primary',
  text,
  className,
  fullScreen = false,
  showProgress = false,
  progress = 0,
  timeout = null,
  onTimeout = null,
  debugInfo = null
}) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  }

  const variants = {
    primary: 'border-primary-200 border-t-primary-600',
    secondary: 'border-secondary-200 border-t-secondary-600',
    white: 'border-white/30 border-t-white',
    neutral: 'border-neutral-200 border-t-neutral-600',
    success: 'border-green-200 border-t-green-600',
    warning: 'border-yellow-200 border-t-yellow-600',
    danger: 'border-red-200 border-t-red-600'
  }

  // Debug logging and timeout handling
  useEffect(() => {
    if (ENV.isDev) {
      DevLog.info(`🔄 Loader shown: ${text || 'Loading...'}`, debugInfo)
      
      if (timeout) {
        const timer = setTimeout(() => {
          DevLog.warn(`⏰ Loader timeout reached: ${text || 'Loading...'}`)
          onTimeout?.()
        }, timeout)
        
        return () => clearTimeout(timer)
      }
    }
  }, [text, timeout, onTimeout, debugInfo])

  const loaderContent = (
    <div className={cn('flex flex-col items-center justify-center', className)}>
      <motion.div
        className={cn(
          'rounded-full border-2 relative',
          sizes[size],
          variants[variant]
        )}
        animate={{ rotate: 360 }}
        transition={{ 
          duration: 1,
          repeat: Infinity,
          ease: 'linear'
        }}
      >
        {/* Progress indicator */}
        {showProgress && (
          <div 
            className="absolute inset-0 rounded-full border-2 border-transparent border-t-current opacity-60"
            style={{
              transform: `rotate(${progress * 3.6}deg)`,
              transition: 'transform 0.3s ease'
            }}
          />
        )}
      </motion.div>
      
      {/* Loading text */}
      {text && (
        <motion.p 
          className="mt-3 text-sm text-neutral-600 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {text}
          {showProgress && ` (${Math.round(progress)}%)`}
        </motion.p>
      )}
    </div>
  )

  if (fullScreen) {
    return (
      <motion.div 
        className="fixed inset-0 bg-white bg-opacity-90 backdrop-blur-sm z-50 flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {loaderContent}
      </motion.div>
    )
  }

  return loaderContent
}

export default Loader

// Skeleton loader for content
export const SkeletonLoader = ({ className, ...props }) => {
  return (
    <div 
      className={cn(
        'animate-pulse bg-neutral-200 rounded',
        className
      )}
      {...props}
    />
  )
}

// Article card skeleton
export const ArticleCardSkeleton = () => {
  return (
    <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
      <SkeletonLoader className="w-full h-48" />
      <div className="p-4">
        <SkeletonLoader className="h-4 w-3/4 mb-2" />
        <SkeletonLoader className="h-4 w-1/2 mb-3" />
        <SkeletonLoader className="h-3 w-full mb-1" />
        <SkeletonLoader className="h-3 w-full mb-1" />
        <SkeletonLoader className="h-3 w-2/3" />
        <div className="flex justify-between items-center mt-4">
          <SkeletonLoader className="h-3 w-1/4" />
          <SkeletonLoader className="h-6 w-16 rounded-full" />
        </div>
      </div>
    </div>
  )
}
