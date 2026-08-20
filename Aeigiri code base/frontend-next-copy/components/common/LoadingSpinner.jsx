"use client";

import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'

const LoadingSpinner = ({ 
  size = 'medium', 
  text = '', 
  fullScreen = false,
  color = 'blue',
  className = ''
}) => {
  const sizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-6 h-6', 
    large: 'w-8 h-8',
    xl: 'w-12 h-12'
  }

  const colorClasses = {
    blue: 'text-blue-600',
    purple: 'text-purple-600',
    green: 'text-green-600',
    red: 'text-red-600',
    gray: 'text-gray-600'
  }

  const spinner = (
    <motion.div
      className="flex flex-col items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <Loader2 
        className={`${sizeClasses[size]} ${colorClasses[color]} animate-spin ${className}`} 
      />
      {text && (
        <motion.p 
          className="mt-2 text-sm text-gray-600"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          {text}
        </motion.p>
      )}
    </motion.div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white bg-opacity-90 backdrop-blur-sm z-50 flex items-center justify-center">
        {spinner}
      </div>
    )
  }

  return spinner
}

// Skeleton loading component for better UX
export const SkeletonLoader = ({ 
  lines = 3, 
  height = 'h-4', 
  className = '',
  avatar = false,
  image = false 
}) => {
  return (
    <div className={`animate-pulse ${className}`}>
      {image && (
        <div className="bg-gray-300 rounded-lg w-full h-48 mb-4"></div>
      )}
      
      {avatar && (
        <div className="flex items-center space-x-3 mb-4">
          <div className="bg-gray-300 rounded-full w-10 h-10"></div>
          <div className="flex-1 space-y-2">
            <div className="bg-gray-300 rounded h-4 w-3/4"></div>
            <div className="bg-gray-300 rounded h-3 w-1/2"></div>
          </div>
        </div>
      )}
      
      <div className="space-y-3">
        {Array.from({ length: lines }, (_, i) => (
          <div 
            key={i} 
            className={`bg-gray-300 rounded ${height} ${
              i === lines - 1 ? 'w-2/3' : 'w-full'
            }`}
          ></div>
        ))}
      </div>
    </div>
  )
}

// Progressive loading wrapper
export const ProgressiveLoader = ({ 
  isLoading, 
  error, 
  onRetry,
  skeleton,
  children,
  fallback
}) => {
  if (error) {
    return (
      <div className="p-4 text-center">
        <div className="text-red-600 mb-2">⚠️ Failed to load content</div>
        {onRetry && (
          <button 
            onClick={onRetry}
            className="text-blue-600 hover:underline text-sm"
          >
            Try again
          </button>
        )}
        {fallback && <div className="mt-4">{fallback}</div>}
      </div>
    )
  }

  if (isLoading) {
    return skeleton || <LoadingSpinner text="Loading content..." />
  }

  return children
}

export default LoadingSpinner