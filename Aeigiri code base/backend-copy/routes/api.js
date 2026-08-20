import express from 'express';
import multer from 'multer';
import { authMiddleware, requireAdmin, requireAdminOrAreaManager } from '../middlewares/auth.js';
import { STORAGE_FOLDERS, uploadImageToS3, getSignedDownloadUrl, generateAndUploadThumbnail } from '../utils/s3Storage.js';
import pool from '../services/database.js';

// Controllers
import * as articleController from '../controllers/articleController.js';
import * as categoryController from '../controllers/categoryController.js';
import * as authController from '../controllers/authController.js';
import * as advertisementController from '../controllers/advertisementController.js';

const router = express.Router();

const LOCATIONS = {
  state: { localName: 'State', englishName: 'State', color: '#f97316' },
  national: { localName: 'National', englishName: 'National', color: '#2563eb' },
  world: { localName: 'World', englishName: 'World', color: '#7c3aed' },
  sports: { localName: 'Sports', englishName: 'Sports', color: '#16a34a' },
  business: { localName: 'Business', englishName: 'Business', color: '#4f46e5' },
  tech: { localName: 'Technology', englishName: 'Technology', color: '#0891b2' },
  health: { localName: 'Health', englishName: 'Health', color: '#db2777' },
  environment: { localName: 'Environment', englishName: 'Environment', color: '#15803d' },
};

// Multer setup for file uploads (memory storage for S3 upload)
const uploadStorage = multer.memoryStorage();
const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit for media
  fileFilter: (_req, file, cb) => {
    if (file.mimetype?.startsWith('image/') || file.mimetype?.startsWith('video/')) {
      cb(null, true);
      return;
    }
    cb(new Error('Only image and video uploads are allowed'));
  },
});

// ============================================================================
// Public Routes
// ============================================================================

// Articles (public read, authenticated user check)
router.get('/articles', authMiddleware, articleController.getArticles);
router.get('/articles/:slug', articleController.getArticleBySlug);

// Categories (public read)
router.get('/categories', categoryController.getCategories);

// Advertisements (public read)
router.get('/advertisements', advertisementController.getAdvertisements);

// Health checks
router.get('/healthz', (req, res) => res.json({ status: 'ok' }));
router.get('/readyz', async (req, res) => {
  try {
    await pool.query('SELECT NOW()');
    res.json({ status: 'ready' });
  } catch (error) {
    res.status(503).json({ status: 'not ready', error: error.message });
  }
});

router.get('/locations', (_req, res) => {
  res.json(LOCATIONS);
});

// ============================================================================
// Authentication Routes
// ============================================================================

router.post('/auth/login', authController.login);
router.post('/auth/register', authController.register);
router.post('/auth/logout', authController.logout);
router.get('/auth/me', authMiddleware, authController.getMe);
router.get('/auth/check', authMiddleware, authController.checkAuth);
router.put('/auth/profile', authMiddleware, authController.updateProfile);

// ============================================================================
// Protected Routes (Admin / Area Manager)
// ============================================================================

// Articles (admin or area_manager: create, update, delete)
router.post('/articles', authMiddleware, requireAdminOrAreaManager, articleController.createArticle);
router.put('/articles/:id', authMiddleware, requireAdminOrAreaManager, articleController.updateArticle);
router.delete('/articles/:id', authMiddleware, requireAdminOrAreaManager, articleController.deleteArticle);

const createImageUploadHandler = (folderName) => async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { thumbnail } = req.query;
    const url = await uploadImageToS3(req.file.buffer, req.file.originalname, folderName);
    const signedUrl = await getSignedDownloadUrl(url);

    let thumbnailUrl = null;
    let signedThumbnailUrl = null;

    if (thumbnail === 'true') {
      thumbnailUrl = await generateAndUploadThumbnail(req.file.buffer, req.file.originalname, folderName);
      signedThumbnailUrl = await getSignedDownloadUrl(thumbnailUrl);
    }

    res.json({ 
      url: signedUrl, 
      thumbnailUrl: signedThumbnailUrl,
      message: 'Image uploaded successfully' 
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload image' });
  }
};

// Image & Video upload endpoints
router.post('/upload', authMiddleware, requireAdminOrAreaManager, upload.single('image'), createImageUploadHandler(STORAGE_FOLDERS.image));
router.post('/uploads/image', authMiddleware, requireAdminOrAreaManager, upload.single('image'), createImageUploadHandler(STORAGE_FOLDERS.image));
router.post('/uploads/video', authMiddleware, requireAdminOrAreaManager, upload.single('video'), createImageUploadHandler(STORAGE_FOLDERS.video));
router.post('/uploads/media', authMiddleware, requireAdminOrAreaManager, upload.single('file'), createImageUploadHandler(STORAGE_FOLDERS.video));
router.post('/uploads/ad-image', authMiddleware, requireAdmin, upload.single('image'), createImageUploadHandler(STORAGE_FOLDERS.ad));

// Categories (admin only: create, delete)
router.post('/categories', authMiddleware, requireAdmin, categoryController.createCategory);
router.delete('/categories/:slug', authMiddleware, requireAdmin, categoryController.deleteCategory);

// Advertisements (admin only: create, update, delete, toggle)
router.post('/advertisements', authMiddleware, requireAdmin, advertisementController.createAdvertisement);
router.put('/advertisements/:id', authMiddleware, requireAdmin, advertisementController.updateAdvertisement);
router.delete('/advertisements/:id', authMiddleware, requireAdmin, advertisementController.deleteAdvertisement);
router.patch('/advertisements/:id/toggle', authMiddleware, requireAdmin, advertisementController.toggleAdvertisementStatus);

// Area Managers Management (admin only)
router.get('/admin/area-managers', authMiddleware, requireAdmin, authController.getAreaManagers);
router.patch('/admin/area-managers/:id/status', authMiddleware, requireAdmin, authController.updateAreaManagerStatus);
router.patch('/admin/area-managers/:id/approve-profile', authMiddleware, requireAdmin, authController.approveAreaManagerProfile);
router.delete('/admin/area-managers/:id/pending-profile', authMiddleware, requireAdmin, authController.rejectAreaManagerProfile);
router.delete('/admin/area-managers/:id', authMiddleware, requireAdmin, authController.deleteAreaManager);

export default router;

