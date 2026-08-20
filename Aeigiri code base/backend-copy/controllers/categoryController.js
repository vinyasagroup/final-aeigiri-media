import { db } from '../db/index.js';
import { categories } from '../db/schema.js';
import { eq, asc } from 'drizzle-orm';

/**
 * GET /api/categories
 * Get all categories
 */
export const getCategories = async (req, res) => {
  try {
    const result = await db.select({
      slug: categories.slug,
      localName: categories.localName,
      englishName: categories.englishName,
      color: categories.color,
      priority: categories.priority,
    })
    .from(categories)
    .orderBy(asc(categories.priority), asc(categories.slug));

    const categoriesObj = {};
    for (const cat of result) {
      categoriesObj[cat.slug] = cat;
    }

    res.json(categoriesObj);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
};

/**
 * POST /api/categories
 * Create or update category (admin only)
 */
export const createCategory = async (req, res) => {
  try {
    const { slug, localName, englishName, color, priority } = req.body;

    if (!slug?.trim() || !localName?.trim()) {
      return res.status(400).json({ error: 'Slug and localName are required' });
    }

    const cleanSlug = slug.trim().toLowerCase();
    const safePriority = priority !== undefined && priority !== null ? Number.parseInt(priority, 10) : null;

    await db.insert(categories)
      .values({
        slug: cleanSlug,
        localName: localName.trim(),
        englishName: (englishName || localName).trim(),
        color: color || '#6b7280',
        priority: safePriority,
      })
      .onConflictDoUpdate({
        target: categories.slug,
        set: {
          localName: localName.trim(),
          englishName: (englishName || localName).trim(),
          color: color || '#6b7280',
          priority: safePriority,
        },
      });

    res.status(201).json({ message: 'Category saved successfully', slug: cleanSlug });
  } catch (error) {
    console.error('Error creating/updating category:', error);
    res.status(500).json({ error: 'Failed to save category' });
  }
};

/**
 * DELETE /api/categories/:slug
 * Delete category (admin only)
 */
export const deleteCategory = async (req, res) => {
  try {
    const { slug } = req.params;

    const result = await db.delete(categories)
      .where(eq(categories.slug, slug))
      .returning({ slug: categories.slug });

    if (result.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json({ message: 'Category deleted successfully', slug: result[0].slug });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
};
