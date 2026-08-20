"use client";

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from 'react-query'
import { API_BASE_URL } from '@/utils/apiBase'
import { authFetch as adminFetch } from '@/contexts/AuthContext'

const normalizeArray = (value, fallback = []) => {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  return fallback
}

const slugify = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `ad-${Date.now()}`

const normalizeAdImageUrl = (ad) => {
  if (!ad || ad.type !== 'image') return normalizeAdArrays(ad)
  const imageUrl = String(ad.imageUrl || '')
  const isLegacyRandomUrl =
    /[?&]random=/i.test(imageUrl) ||
    /picsum\.photos/i.test(imageUrl) ||
    /placehold\.co/i.test(imageUrl)
  if (!isLegacyRandomUrl) return normalizeAdArrays(ad)

  return {
    ...normalizeAdArrays(ad),
    imageUrl: ''
  }
}

const normalizeAdArrays = (ad = {}) => ({
  ...ad,
  imageUrl: ad.imageUrl || ad.image_url || ad.imageurl || '',
  startDate: ad.startDate || ad.start_date || ad.startdate || '',
  endDate: ad.endDate || ad.end_date || ad.enddate || '',
  position: normalizeArray(ad.position, ['content']),
  size: normalizeArray(ad.size, ['medium']),
  targetCategories: normalizeArray(ad.targetCategories || ad.target_categories || ad.targetcategories, []),
  adLabel: ad.adLabel || ad.ad_label || ad.adlabel || 'Advertisement',
})

const normalizeAds = (ads = []) => ads.map((ad) => normalizeAdImageUrl(normalizeAdArrays(ad)))

const fetchAdvertisements = async () => {
  const response = await fetch(`${API_BASE_URL}/advertisements`)

  if (!response.ok) {
    throw new Error('Failed to load advertisements')
  }

  const data = await response.json()
  return Array.isArray(data) ? normalizeAds(data) : []
}

const buildAdvertisementPayload = (ad = {}) => ({
  ...ad,
  slug: ad.slug || slugify(ad.title),
  position: normalizeArray(ad.position, ['content']),
  size: normalizeArray(ad.size, ['medium']),
  targetCategories: normalizeArray(ad.targetCategories || ad.targetcategories, []),
  priority: Number(ad.priority) || 1,
  isActive: Boolean(ad.isActive),
})

export const useAdvertisements = (options = {}) => {
  const { position, size, category, limit, allowCategoryFallback = false } = options
  const queryResult = useQuery(['advertisements'], fetchAdvertisements, {
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000,
  })

  const sourceAds = queryResult.data || []

  const ads = useMemo(() => {
    const sizeFilters = Array.isArray(size)
      ? size.filter(Boolean)
      : size
        ? [size]
        : []
    const normalizedCategory = category === 'state' ? 'state' : category

    const runFilter = (targetCategory) => sourceAds.filter(ad => {
      // Check if ad is active manually or date-based
      if (!ad.isActive) return false

      // Avoid rendering image ads without a real image URL.
      if (ad.type === 'image' && !String(ad.imageUrl || '').trim()) return false

      // Check date range to determine if ad is active
      const now = new Date()
      const start = new Date(ad.startDate)
      // Normalize start and end times to encompass the entire day
      start.setHours(0, 0, 0, 0)
      const end = new Date(ad.endDate)
      end.setHours(23, 59, 59, 999)
      
      if (now < start || now > end) return false

      // Filter by position
      if (position && !ad.position.includes(position)) return false

      // Filter by size
      if (sizeFilters.length > 0 && !sizeFilters.some((slotSize) => ad.size.includes(slotSize))) return false

      // Filter by category
      if (targetCategory && ad.targetCategories.length > 0) {
        const normalizedTargets = ad.targetCategories.map((target) => target)
        if (!normalizedTargets.includes(targetCategory)) return false
      }

      return true
    })

    let filteredAds = runFilter(normalizedCategory)

    if (allowCategoryFallback && filteredAds.length === 0 && normalizedCategory) {
      filteredAds = runFilter(null)
    }

    // Sort by priority
    filteredAds.sort((a, b) => a.priority - b.priority)

    // Apply limit
    if (limit) {
      filteredAds = filteredAds.slice(0, limit)
    }

    return filteredAds
  }, [position, size, category, limit, sourceAds, allowCategoryFallback])

  const getActiveCount = () => {
    const now = new Date();
    return sourceAds.filter(ad => {
      if (!ad.isActive) return false;
      const start = new Date(ad.startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(ad.endDate);
      end.setHours(23, 59, 59, 999);
      return now >= start && now <= end;
    }).length;
  }

  return {
    ads,
    sourceAds,
    totalAds: sourceAds.length,
    activeAds: getActiveCount(),
    isLoading: queryResult.isLoading,
    error: queryResult.error,
    refetch: queryResult.refetch,
  }
}

// Admin hook for managing advertisements
export const useAdminAds = () => {
  const queryClient = useQueryClient()

  const queryResult = useQuery(['adminAdvertisements'], fetchAdvertisements, {
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000,
  })

  const createMutation = useMutation(
    async (newAd) => {
      const response = await adminFetch(`${API_BASE_URL}/advertisements`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(buildAdvertisementPayload(newAd)),
      })

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(payload?.error || 'Failed to create advertisement')
      }

      return response.json()
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['adminAdvertisements'])
        queryClient.invalidateQueries(['advertisements'])
      },
    },
  )

  const updateMutation = useMutation(
    async ({ id, updates }) => {
      const response = await adminFetch(`${API_BASE_URL}/advertisements/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(buildAdvertisementPayload(updates)),
      })

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(payload?.error || 'Failed to update advertisement')
      }

      return response.json()
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['adminAdvertisements'])
        queryClient.invalidateQueries(['advertisements'])
      },
    },
  )

  const deleteMutation = useMutation(
    async (id) => {
      const response = await adminFetch(`${API_BASE_URL}/advertisements/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(payload?.error || 'Failed to delete advertisement')
      }

      return response.json()
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['adminAdvertisements'])
        queryClient.invalidateQueries(['advertisements'])
      },
    },
  )

  const toggleMutation = useMutation(
    async (id) => {
      const response = await adminFetch(`${API_BASE_URL}/advertisements/${id}/toggle`, {
        method: 'PATCH',
      })

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(payload?.error || 'Failed to update advertisement status')
      }

      return response.json()
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['adminAdvertisements'])
        queryClient.invalidateQueries(['advertisements'])
      },
    },
  )

  const ads = queryResult.data || []

  const addAd = async (newAd) => createMutation.mutateAsync(newAd)

  const updateAd = async (id, updates) => updateMutation.mutateAsync({ id, updates })

  const deleteAd = async (id) => deleteMutation.mutateAsync(id)

  const toggleAdStatus = async (id) => toggleMutation.mutateAsync(id)

  const getActiveCount = () => {
    const now = new Date();
    return ads.filter(ad => {
      if (!ad.isActive) return false;
      const start = new Date(ad.startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(ad.endDate);
      end.setHours(23, 59, 59, 999);
      return now >= start && now <= end;
    }).length;
  }

  const activeAdsCount = getActiveCount();

  return {
    ads,
    addAd,
    updateAd,
    deleteAd,
    toggleAdStatus,
    totalAds: ads.length,
    activeAds: activeAdsCount,
    inactiveAds: ads.length - activeAdsCount
  }
}
