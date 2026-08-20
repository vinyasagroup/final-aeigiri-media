import { db } from '../db/index.js';
import { advertisements } from '../db/schema.js';
import { eq, and, sql, inArray } from 'drizzle-orm';
import { getSignedDownloadUrl, getUnsignedUrl } from '../utils/s3Storage.js';
import { slugify } from '../utils/slugify.js';

const toArray = (value, fallback = []) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return fallback;
};

const parseBoolean = (value, fallback = false) => {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  return fallback;
};

const parsePositiveInteger = (value, fallback = 1) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const normalizeAdvertisement = async (ad) => ({
  ...ad,
  imageUrl: await getSignedDownloadUrl(ad.imageUrl),
  position: toArray(ad.position, ['content']),
  size: toArray(ad.size, ['medium']),
  targetCategories: toArray(ad.targetCategories, []),
  adLabel: ad.adLabel || 'Advertisement',
});

/**
 * GET /api/advertisements
 * Get all advertisements
 */
export const getAdvertisements = async (req, res) => {
  try {
    const result = await db.select().from(advertisements).orderBy(sql`${advertisements.priority} ASC, ${advertisements.createdAt} DESC`);
    const normalized = await Promise.all(result.map(normalizeAdvertisement));
    res.json(normalized);
  } catch (error) {
    console.error('Error fetching advertisements:', error);
    res.status(500).json({ error: 'Failed to fetch advertisements' });
  }
};

/**
 * POST /api/advertisements
 * Create new advertisement (admin only)
 */
export const createAdvertisement = async (req, res) => {
  try {
    const ad = req.body;
    if (!ad.title?.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const title = ad.title.trim();
    let slug = slugify(title);
    const now = new Date();

    const insertData = {
      slug,
      title,
      type: ad.type || 'image',
      imageUrl: getUnsignedUrl(ad.imageUrl || ''),
      htmlContent: ad.htmlContent || '',
      description: ad.description || '',
      link: ad.link || '',
      position: toArray(ad.position, ['content']),
      size: toArray(ad.size, ['medium']),
      isActive: parseBoolean(ad.isActive, true),
      startDate: ad.startDate ? new Date(ad.startDate) : now,
      endDate: ad.endDate ? new Date(ad.endDate) : now,
      targetCategories: toArray(ad.targetCategories, []),
      adLabel: ad.adLabel || 'Advertisement',
      priority: parsePositiveInteger(ad.priority, 1),
    };

    let result;
    // Simple retry logic for unique slug
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const shortId = Math.random().toString(36).substring(2, 8);
        const finalSlug = attempt === 0 ? slug : `${slug}-${shortId}`;
        result = await db.insert(advertisements).values({ ...insertData, slug: finalSlug }).returning();
        break;
      } catch (error) {
        const errorCode = error.code || error.cause?.code;
        if (errorCode === '23505' && attempt < 4) continue;
        throw error;
      }
    }

    res.status(201).json(await normalizeAdvertisement(result[0]));
  } catch (error) {
    console.error('Error creating advertisement:', error);
    res.status(500).json({ error: 'Failed to create advertisement' });
  }
};

/**
 * PUT /api/advertisements/:id
 * Update advertisement (admin only)
 */
export const updateAdvertisement = async (req, res) => {
  try {
    const { id } = req.params;
    const ad = req.body;
    
    // UUID ID is a string
    const adId = id;

    if (!ad.title?.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const title = ad.title.trim();
    const slug = ad.slug || slugify(title);

    const updateData = {
      slug,
      title,
      type: ad.type,
      imageUrl: getUnsignedUrl(ad.imageUrl || ''),
      htmlContent: ad.htmlContent || '',
      description: ad.description || '',
      link: ad.link || '',
      position: toArray(ad.position, ['content']),
      size: toArray(ad.size, ['medium']),
      isActive: parseBoolean(ad.isActive, true),
      startDate: new Date(ad.startDate),
      endDate: new Date(ad.endDate),
      targetCategories: toArray(ad.targetCategories, []),
      adLabel: ad.adLabel || 'Advertisement',
      priority: parsePositiveInteger(ad.priority, 1),
      updatedAt: new Date(),
    };

    const result = await db.update(advertisements)
      .set(updateData)
      .where(eq(advertisements.id, adId))
      .returning();

    if (result.length === 0) {
      return res.status(404).json({ error: 'Advertisement not found' });
    }

    res.json(await normalizeAdvertisement(result[0]));
  } catch (error) {
    console.error('Error updating advertisement:', error);
    res.status(500).json({ error: 'Failed to update advertisement' });
  }
};

/**
 * DELETE /api/advertisements/:id
 * Delete advertisement (admin only)
 */
export const deleteAdvertisement = async (req, res) => {
  try {
    const { id } = req.params;
    const adId = id;
    const result = await db.delete(advertisements).where(eq(advertisements.id, adId)).returning();

    if (result.length === 0) {
      return res.status(404).json({ error: 'Advertisement not found' });
    }

    res.json({ message: 'Advertisement deleted successfully', id: result[0].id });
  } catch (error) {
    console.error('Error deleting advertisement:', error);
    res.status(500).json({ error: 'Failed to delete advertisement' });
  }
};

/**
 * PATCH /api/advertisements/:id/toggle
 * Toggle advertisement active status
 */
export const toggleAdvertisementStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const adId = id;

    const current = await db.select({ isActive: advertisements.isActive }).from(advertisements).where(eq(advertisements.id, adId)).limit(1);
    
    if (current.length === 0) {
      return res.status(404).json({ error: 'Advertisement not found' });
    }

    const result = await db.update(advertisements)
      .set({ isActive: !current[0].isActive, updatedAt: new Date() })
      .where(eq(advertisements.id, adId))
      .returning();

    res.json(await normalizeAdvertisement(result[0]));
  } catch (error) {
    console.error('Error toggling advertisement status:', error);
    res.status(500).json({ error: 'Failed to update advertisement status' });
  }
};
