"use client";

import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'

const Badge = ({ 
  children, 
  variant = 'default', 
  size = 'sm',
  color,
  className,
  style,
  ...props 
}) => {
  const variants = {
    default: 'bg-neutral-100 text-neutral-800',
    primary: 'bg-primary-100 text-primary-900',
    secondary: 'bg-secondary-100 text-secondary-900',
    success: 'bg-green-100 text-green-800',
    warning: 'bg-yellow-100 text-yellow-800',
    danger: 'bg-primary-600 text-white font-bold shadow-lg border border-primary-700',
    breaking: 'bg-primary-600 text-white font-bold shadow-lg border border-primary-700',
  }
  
  // Dynamic color support
  const isDynamic = !!color;
  const dynamicClasses = isDynamic ? 'text-white border-transparent' : variants[variant] || variants.default;

  const sizes = {
    xs: 'px-1.5 py-0.5 text-[10px] uppercase tracking-wider',
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
    lg: 'px-3 py-1.5 text-sm',
  }

  return (
    <motion.span
      className={cn(
        'inline-flex items-center font-bold rounded-full border shadow-sm',
        dynamicClasses,
        sizes[size],
        className
      )}
      style={{
        backgroundColor: color || undefined,
        textShadow: isDynamic ? '0 1px 2px rgba(0,0,0,0.2)' : 'none',
        ...style
      }}
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.1 }}
      {...props}
    >
      {children}
    </motion.span>
  )
}

export default Badge