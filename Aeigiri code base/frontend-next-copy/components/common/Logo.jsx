"use client";

import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'
import logoImage from '@/assets/Aeigiri-Media-Logo-web.png'
import Image from 'next/image'

const Logo = ({ variant = 'default', className, onClick }) => {
  const Component = onClick ? motion.button : motion.div

  return (
    <Component
      type={onClick ? 'button' : undefined}
      className={cn('inline-flex max-w-[120px] sm:max-w-[140px] lg:max-w-[160px] items-center justify-start', className)}
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      aria-label="Aeigiri Media home"
    >
      <Image
        src={logoImage}
        alt="Aeigiri Media"
        className={cn(
          'block h-auto w-full select-none object-contain',
          variant === 'white' && 'brightness-100',
          variant === 'dark' && 'brightness-100',
        )}
        draggable="false"
        priority
      />
    </Component>
  )
}

export default Logo