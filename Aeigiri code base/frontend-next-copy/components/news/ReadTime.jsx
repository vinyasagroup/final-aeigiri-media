"use client";

import { motion } from 'framer-motion'
import { Clock, BookOpen, Eye } from 'lucide-react'
import { formatReadTime } from '@/utils/readTime'

const ReadTime = ({ readTime, wordsCount = 0 }) => {
  const estimatedWords = wordsCount || readTime * 200
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between p-4 bg-neutral-50 border border-neutral-200 rounded-lg mb-6"
    >
      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-2 text-neutral-600">
          <Clock size={16} className="text-primary-500" />
          <span className="text-sm font-medium">
            {formatReadTime(readTime)} read
          </span>
        </div>

        <div className="flex items-center space-x-2 text-neutral-600">
          <BookOpen size={16} className="text-secondary-500" />
          <span className="text-sm">
            {estimatedWords > 1000 
              ? `${Math.round(estimatedWords / 100) / 10}K` 
              : estimatedWords
            } words
          </span>
        </div>

        <div className="flex items-center space-x-2 text-neutral-600">
          <Eye size={16} className="text-green-500" />
          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
            Easy Read
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <div className="w-24 h-2 bg-neutral-200 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-primary-500"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 2, delay: 0.5 }}
          />
        </div>
        <span className="text-xs text-neutral-500">Ready</span>
      </div>
    </motion.div>
  )
}

export default ReadTime