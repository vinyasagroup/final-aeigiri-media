"use client";

import { useAdvertisements } from '@/hooks/useAdvertisements'
import Advertisement from '@/components/ads/Advertisement'

// This component can be used to insert advertisements between content sections
// without modifying existing components
const AdContainer = ({ 
  position = 'content',
  size = 'medium',
  category,
  interval = 3, // Insert ad every N children
  className = '',
  children
}) => {
  const { ads, dismissAd } = useAdvertisements({ position, size, category })
  
  // Convert children to array if not already
  const childArray = Array.isArray(children) ? children : [children]
  
  if (!ads.length) {
    return <>{children}</>
  }

  const result = []
  let adIndex = 0

  childArray.forEach((child, index) => {
    // Add the original child
    result.push(child)
    
    // Insert ad after every 'interval' items
    if ((index + 1) % interval === 0 && adIndex < ads.length) {
      result.push(
        <Advertisement
          key={`ad-${ads[adIndex].id}-${index}`}
          ad={ads[adIndex]}
          size={size}
          position={position}
          onClose={() => dismissAd(ads[adIndex].id)}
          className={className}
        />
      )
      adIndex++
    }
  })

  return <>{result}</>
}

export default AdContainer

// Example usage components that demonstrate how to integrate ads
// without modifying existing code:

export const HomePageWithAds = ({ children }) => {
  return (
    <div className="space-y-8">
      <AdContainer position="content" size="banner" interval={2}>
        {children}
      </AdContainer>
    </div>
  )
}

export const CategoryPageWithAds = ({ children, category }) => {
  return (
    <div className="space-y-6">
      <AdContainer position="content" size="medium" category={category} interval={3}>
        {children}
      </AdContainer>
    </div>
  )
}

export const SidebarWithAds = ({ children }) => {
  const { ads } = useAdvertisements({ position: 'sidebar', size: 'sidebar', limit: 2 })
  
  return (
    <div className="space-y-6">
      {children}
      {ads.map((ad) => (
        <Advertisement
          key={ad.id}
          ad={ad}
          size="sidebar"
          position="sidebar"
        />
      ))}
    </div>
  )
}