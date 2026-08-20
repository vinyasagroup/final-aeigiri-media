import { db } from '../db/index.js';
import { articles, articleCategories, categories as categoriesTable } from '../db/schema.js';
import { eq, and, or, ilike, desc, inArray, sql } from 'drizzle-orm';
import { getSignedDownloadUrl, getUnsignedUrl } from '../utils/s3Storage.js';
import { slugify } from '../utils/slugify.js';

/**
 * Sign all S3 URLs within article blocks
 */
const signArticleBlocks = async (blocks = []) => {
  return await Promise.all(blocks.map(async (block) => {
    const newBlock = { ...block };
    if (newBlock.url && (newBlock.type === 'image' || newBlock.type === 'youtube' || newBlock.type === 'video')) {
       newBlock.url = await getSignedDownloadUrl(newBlock.url);
    }
    if (newBlock.imageUrl) {
       newBlock.imageUrl = await getSignedDownloadUrl(newBlock.imageUrl);
    }
    return newBlock;
  }));
};

/**
 * Convert all S3 URLs within article blocks back to permanent (unsigned) form
 */
const normalizeArticleBlocks = (blocks = []) => {
  return blocks.map((block) => {
    const newBlock = { ...block };
    if (newBlock.url && (newBlock.type === 'image' || newBlock.type === 'youtube' || newBlock.type === 'video')) {
       newBlock.url = getUnsignedUrl(newBlock.url);
    }
    if (newBlock.imageUrl) {
       newBlock.imageUrl = getUnsignedUrl(newBlock.imageUrl);
    }
    return newBlock;
  });
};

const toPositiveInt = (value) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const safeParseJson = (value, fallback) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const normalizeCategorySlug = (category) => {
  if (!category) return category;
  return category;
};

const normalizeCategoryList = (categories = []) => {
  const values = Array.isArray(categories) ? categories : [categories];
  return Array.from(new Set(values.map(normalizeCategorySlug).filter(Boolean)));
};

const ensureCategoriesExistAndGetIds = async (categorySlugs) => {
  if (!categorySlugs || categorySlugs.length === 0) return { data: [] };
  const normalized = normalizeCategoryList(categorySlugs);

  const existing = await db.select({ id: categoriesTable.id, slug: categoriesTable.slug })
    .from(categoriesTable)
    .where(inArray(categoriesTable.slug, normalized));
  
  const existingSlugs = existing.map(r => r.slug);
  const missingSlugs = normalized.filter(s => !existingSlugs.includes(s));

  if (missingSlugs.length > 0) {
    const newCategories = missingSlugs.map(slug => ({
      slug,
      localName: slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' '),
      englishName: slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' '),
    }));

    try {
      const inserted = await db.insert(categoriesTable)
        .values(newCategories)
        .onConflictDoNothing()
        .returning({ id: categoriesTable.id, slug: categoriesTable.slug });

      const all = await db.select({ id: categoriesTable.id, slug: categoriesTable.slug })
        .from(categoriesTable)
        .where(inArray(categoriesTable.slug, normalized));

      return { data: all };
    } catch {
      return { data: existing };
    }
  }

  return { data: existing };
};

/**
 * GET /api/articles
 * Get all articles with optional filtering
 */
export const getArticles = async (req, res) => {
  try {
    const { category, featured, breaking, search, limit = 20, offset = 0, author, createdById } = req.query;
    
    //const safeLimit = toPositiveInt(limit) || 20;
    const safeLimit = 1000
    const safeOffset = toPositiveInt(offset) || 0;

    let conditions = [];

    // Filter by Area Manager creator ONLY when explicitly requested (e.g. Area Manager Panel dashboard/news)
    const scopeAreaManager = req.query.myArticlesOnly === 'true' || req.query.createdById || req.query.author;

    if (scopeAreaManager) {
      const isAreaManagerReq = req.user && req.user.role === 'area_manager';
      const targetUserId = createdById || (isAreaManagerReq ? req.user.id : null);
      const targetAuthor = author || (isAreaManagerReq ? (req.user.fullName || req.user.username || req.user.email) : null);

      const authorConds = [];
      if (targetUserId) {
        authorConds.push(eq(articles.createdById, targetUserId));
      }
      if (targetAuthor) {
        authorConds.push(eq(articles.author, targetAuthor));
        authorConds.push(ilike(articles.author, `%${targetAuthor}%`));
      }
      if (isAreaManagerReq && req.user) {
        if (req.user.username) authorConds.push(eq(articles.author, req.user.username));
        if (req.user.fullName) authorConds.push(eq(articles.author, req.user.fullName));
        if (req.user.email) authorConds.push(eq(articles.author, req.user.email));
      }
      if (authorConds.length > 0) {
        conditions.push(or(...authorConds));
      }
    }

    if (category && category !== 'all') {
      const cats = normalizeCategoryList(
        Array.isArray(category) ? category : String(category).split(',').map(s => s.trim()).filter(Boolean),
      );
      if (cats.length > 0) {
        // Find category IDs for the given slugs
        const catIdsResult = await db.select({ id: categoriesTable.id }).from(categoriesTable).where(inArray(categoriesTable.slug, cats));
        const catIds = catIdsResult.map(c => c.id);
        
        if (catIds.length > 0) {
          conditions.push(
            inArray(
              articles.id,
              db.select({ articleId: articleCategories.articleId })
                .from(articleCategories)
                .where(inArray(articleCategories.categoryId, catIds))
            )
          );
        } else {
           // If category doesn't exist, return empty array immediately
           return res.json([]);
        }
      }
    }

    if (featured === 'true') {
      conditions.push(eq(articles.isFeatured, true));
    }

    if (breaking === 'true') {
      conditions.push(eq(articles.isBreaking, true));
    }

    if (search) {
      const searchTerm = `%${search.toLowerCase()}%`;
      conditions.push(
        or(
          ilike(articles.title, searchTerm),
          ilike(articles.summary, searchTerm),
          ilike(articles.content, searchTerm),
          ilike(articles.tags, searchTerm)
        )
      );
    }

    const result = await db.select()
      .from(articles)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(articles.createdAt))
      .limit(safeLimit)
      .offset(safeOffset);

    if (result.length === 0) {
      return res.json([]);
    }

    const formattedArticles = await Promise.all(result.map(async (article) => ({
      ...article,
      image: await getSignedDownloadUrl(article.imageUrl), // Signed URL for frontend
      thumbnail: await getSignedDownloadUrl(article.thumbnailUrl), // Signed thumbnail
      tags: safeParseJson(article.tags, []),
      blocks: await signArticleBlocks(safeParseJson(article.blocks, [])),
      categories: [],
    })));

    // fetch categories for returned articles
    const articleIds = formattedArticles.map(a => a.id).filter(Boolean);
    if (articleIds.length > 0) {
      const catRes = await db.select({
        articleId: articleCategories.articleId,
        categorySlug: categoriesTable.slug
      })
      .from(articleCategories)
      .innerJoin(categoriesTable, eq(articleCategories.categoryId, categoriesTable.id))
      .where(inArray(articleCategories.articleId, articleIds));

      const map = {};
      catRes.forEach(r => {
        map[r.articleId] = map[r.articleId] || [];
        map[r.articleId].push(r.categorySlug);
      });

      formattedArticles.forEach(a => {
        const fromJoin = map[a.id] || [];
        a.categories = Array.from(new Set(fromJoin.map(normalizeCategorySlug)));
        a.category = a.categories.length > 0 ? a.categories[0] : 'general';
      });
    }

    res.json(formattedArticles);
  } catch (error) {
    console.error('Error fetching articles:', error);
    res.status(500).json({ error: 'Failed to fetch articles' });
  }
};

/**
 * GET /api/articles/:slug
 * Get single article by slug
 */
export const getArticleBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    let result = await db.select().from(articles).where(eq(articles.slug, slug)).limit(1);

    if (result.length === 0) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);
      if (isUuid) {
        result = await db.select().from(articles).where(eq(articles.id, slug)).limit(1);
      }
    }

    if (result.length === 0) {
      return res.status(404).json({ error: 'Article not found' });
    }

    const article = result[0];

    // increment views
    await db.update(articles)
      .set({ views: sql`${articles.views} + 1` })
      .where(eq(articles.id, article.id));

    // fetch again for updated view count
    const updatedResult = await db.select().from(articles).where(eq(articles.id, article.id)).limit(1);
    const updatedArticle = updatedResult[0];

    updatedArticle.image = await getSignedDownloadUrl(updatedArticle.imageUrl); // Signed URL for frontend
    updatedArticle.thumbnail = await getSignedDownloadUrl(updatedArticle.thumbnailUrl); // Signed thumbnail
    updatedArticle.tags = safeParseJson(updatedArticle.tags, []);
    updatedArticle.blocks = await signArticleBlocks(safeParseJson(updatedArticle.blocks, []));

    // load categories from join table
    const catRes = await db.select({ categorySlug: categoriesTable.slug })
      .from(articleCategories)
      .innerJoin(categoriesTable, eq(articleCategories.categoryId, categoriesTable.id))
      .where(eq(articleCategories.articleId, updatedArticle.id));

    const joinCats = catRes.map(r => r.categorySlug);
    updatedArticle.categories = Array.from(new Set(joinCats.map(normalizeCategorySlug)));
    updatedArticle.category = updatedArticle.categories.length > 0 ? updatedArticle.categories[0] : 'general';

    res.json(updatedArticle);
  } catch (error) {
    console.error('Error fetching article:', error);
    res.status(500).json({ error: 'Failed to fetch article' });
  }
};

/**
 * POST /api/articles
 * Create new article (admin only)
 */
export const createArticle = async (req, res) => {
  try {
    const article = req.body;
    
    if (!article.title?.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const title = article.title.trim();
    const categoriesSlugs = normalizeCategoryList(article.categories || (article.category ? [article.category] : []));
    
    const dbCategoriesResult = await ensureCategoriesExistAndGetIds(categoriesSlugs);

    if (dbCategoriesResult.error) {
      return res.status(400).json({ error: dbCategoriesResult.error });
    }

    const dbCategories = dbCategoriesResult.data;

    const rawSlug = article.slug?.trim() || title;
    const slug = slugify(rawSlug);
    if (!slug) {
      return res.status(400).json({ error: 'Slug is required' });
    }
    
    const safeReadTime = toPositiveInt(article.readTime) || 5;

    let author = article.author?.trim();
    if (req.user && req.user.role === 'area_manager') {
      author = req.user.fullName || req.user.username || req.user.email || 'Area Manager';

      if (req.user.id) {
        const [dbUser] = await db.select({ accountStatus: users.accountStatus }).from(users).where(eq(users.id, req.user.id)).limit(1);
        const statusLower = (dbUser?.accountStatus || 'active').toLowerCase();
        if (statusLower === 'inactive' || statusLower === 'disabled' || statusLower === 'rejected' || statusLower === 'pending') {
          return res.status(403).json({
            error: 'Your Area Manager account is currently inactive. You cannot add news articles until your account is activated by an administrator.'
          });
        }
      }
    } else if (!author || author === 'Editorial Team') {
      author = req.user ? (req.user.fullName || req.user.username || 'Editorial Team') : 'Editorial Team';
    }

    let validCreatedById = null;
    if (req.user?.id) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.user.id);
      if (isUuid) {
        validCreatedById = req.user.id;
      }
    }

    let insertResult;
    try {
      insertResult = await db.insert(articles)
        .values({
          slug,
          title,
          summary: article.summary || '',
          content: article.content || '',
          imageUrl: getUnsignedUrl(article.image || ''), 
          thumbnailUrl: getUnsignedUrl(article.thumbnail || ''),
          date: article.date ? new Date(article.date) : new Date(),
          author,
          createdById: validCreatedById,
          readTime: safeReadTime,
          views: article.views || 0,
          tags: JSON.stringify(article.tags || []),
          blocks: JSON.stringify(normalizeArticleBlocks(article.blocks || [])),
          isFeatured: article.isFeatured ? true : false,
          isBreaking: article.isBreaking ? true : false,
        })
        .returning({ id: articles.id, slug: articles.slug });
    } catch (insertErr) {
      console.warn('Primary insert note (falling back without createdById):', insertErr.message);
      insertResult = await db.insert(articles)
        .values({
          slug,
          title,
          summary: article.summary || '',
          content: article.content || '',
          imageUrl: getUnsignedUrl(article.image || ''), 
          thumbnailUrl: getUnsignedUrl(article.thumbnail || ''),
          date: article.date ? new Date(article.date) : new Date(),
          author,
          readTime: safeReadTime,
          views: article.views || 0,
          tags: JSON.stringify(article.tags || []),
          blocks: JSON.stringify(normalizeArticleBlocks(article.blocks || [])),
          isFeatured: article.isFeatured ? true : false,
          isBreaking: article.isBreaking ? true : false,
        })
        .returning({ id: articles.id, slug: articles.slug });
    }

    const articleId = insertResult[0].id;

    // insert into join table
    if (dbCategories && dbCategories.length > 0) {
      const values = dbCategories.map(c => ({
        articleId,
        categoryId: c.id,
      }));
      await db.insert(articleCategories).values(values).onConflictDoNothing();
    }

    res.status(201).json({
      id: articleId,
      slug: insertResult[0].slug,
      message: 'Article created successfully',
    });
  } catch (error) {
    console.error('Error creating article:', error);
    res.status(500).json({ error: error.message || 'Failed to create article' });
  }
};

/**
 * PUT /api/articles/:id
 * Update article (admin only)
 */
export const updateArticle = async (req, res) => {
  try {
    const { id } = req.params;
    const article = req.body;
    
    // With UUIDs, ID is string.
    const articleId = id;

    if (!article.title?.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const title = article.title.trim();
    const safeReadTime = toPositiveInt(article.readTime) || 5;
    const categoriesSlugs = normalizeCategoryList(article.categories || (article.category ? [article.category] : []));
    
    const dbCategoriesResult = await ensureCategoriesExistAndGetIds(categoriesSlugs);

    if (dbCategoriesResult.error) {
      return res.status(400).json({ error: dbCategoriesResult.error });
    }

    const dbCategories = dbCategoriesResult.data;

    let updateAuthor = article.author?.trim();
    if (!updateAuthor || updateAuthor === 'Admin') {
      if (req.user && req.user.role === 'area_manager') {
        updateAuthor = req.user.fullName || req.user.username || req.user.email || 'Area Manager';
      }
    }

    const rawSlug = article.slug?.trim() || title;
    const cleanSlug = slugify(rawSlug);

    const updateFields = {
      title,
      slug: cleanSlug,
      summary: article.summary || '',
      content: article.content || '',
      imageUrl: getUnsignedUrl(article.image || ''),
      thumbnailUrl: getUnsignedUrl(article.thumbnail || ''),
      readTime: safeReadTime,
      tags: JSON.stringify(article.tags || []),
      blocks: JSON.stringify(normalizeArticleBlocks(article.blocks || [])),
      isFeatured: article.isFeatured ? true : false,
      isBreaking: article.isBreaking ? true : false,
      updatedAt: new Date(),
    };

    if (updateAuthor) {
      updateFields.author = updateAuthor;
    }

    if (req.user && req.user.id && req.user.role === 'area_manager') {
      updateFields.createdById = req.user.id;
    }

    const updateResult = await db.update(articles)
      .set(updateFields)
      .where(eq(articles.id, articleId))
      .returning({ id: articles.id });

    if (updateResult.length === 0) {
      return res.status(404).json({ error: 'Article not found' });
    }

    // sync join table: delete existing and insert new
    await db.delete(articleCategories).where(eq(articleCategories.articleId, articleId));
    
    if (dbCategories && dbCategories.length > 0) {
      const values = dbCategories.map(c => ({
        articleId,
        categoryId: c.id,
      }));
      await db.insert(articleCategories).values(values).onConflictDoNothing();
    }

    res.json({ message: 'Article updated successfully', id: updateResult[0].id });
  } catch (error) {
    console.error('Error updating article:', error);
    res.status(500).json({ error: 'Failed to update article' });
  }
};

/**
 * DELETE /api/articles/:id
 * Delete article (admin only)
 */
export const deleteArticle = async (req, res) => {
  try {
    const { id } = req.params;
    // With UUIDs, ID is string.
    const articleId = id;
    
    const result = await db.delete(articles).where(eq(articles.id, articleId)).returning({ id: articles.id });

    if (result.length === 0) {
      return res.status(404).json({ error: 'Article not found' });
    }

    res.json({ message: 'Article deleted successfully', id: result[0].id });
  } catch (error) {
    console.error('Error deleting article:', error);
    res.status(500).json({ error: 'Failed to delete article' });
  }
};
