// routes/categoryRoutes.js
import express from 'express';
import {
  createCategory,
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  updateCategory,
  deleteCategory,
  bulkUpdateCategories,
  getCategoryTree,
  getFeaturedCategories,
  searchCategories,
  getParentChain
} from '../controllers/categoryController.js';
import { uploadCategoryImages } from '../config/multerConfig.js';

const router = express.Router();

// Public routes
router.get('/', getAllCategories);
router.get('/tree', getCategoryTree);
router.get('/featured', getFeaturedCategories);
router.get('/search', searchCategories);
router.get('/slug/:slug', getCategoryBySlug);
router.get('/:id', getCategoryById);
router.get('/parent-chain/:id', getParentChain);

// Protected/Admin routes (add authentication middleware as needed)
router.post('/', uploadCategoryImages, createCategory);
router.put('/:id', uploadCategoryImages, updateCategory);
router.delete('/:id', deleteCategory);
router.patch('/bulk-update', bulkUpdateCategories);

export default router;