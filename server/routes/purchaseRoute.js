// routes/purchaseRoute.js
import express from 'express';
import {
  createPurchase,
  createPurchaseWithStock,
  quickPurchase,
  bulkCreatePurchases,
  getAllPurchases,
  getPurchaseById,
  getPurchaseByOrderNumber,
  updatePurchase,
  receivePurchaseItems,
  addStockToProducts,
  updatePurchasePayment,
  returnPurchaseItems,
  updatePurchaseStatus,
  deletePurchase,
  getPurchaseStats,
  getPurchasesBySupplier,
  getPurchasesByProduct,
  approvePurchase
} from '../controllers/purchaseController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Public routes (authenticated users)
router.get('/', getAllPurchases);
router.get('/order/:orderNumber', getPurchaseByOrderNumber);
router.get('/supplier/:supplierId', getPurchasesBySupplier);
router.get('/product/:productId', getPurchasesByProduct);
router.get('/:id', getPurchaseById);

// Admin routes - Standard purchase flow
router.post('/', authorize(['admin', 'super admin']), createPurchase);

// Admin routes - Immediate stock addition workflows
router.post('/create-with-stock', authorize(['admin', 'super admin']), createPurchaseWithStock);
router.post('/quick', authorize(['admin', 'super admin']), quickPurchase);
router.post('/bulk', authorize(['admin', 'super admin']), bulkCreatePurchases);

// Admin routes - Purchase management
router.put('/:id', authorize(['admin', 'super admin']), updatePurchase);
router.patch('/:id/receive', authorize(['admin', 'super admin']), receivePurchaseItems);
router.patch('/:id/add-stock', authorize(['admin', 'super admin']), addStockToProducts);
router.patch('/:id/payment', authorize(['admin', 'super admin']), updatePurchasePayment);
router.patch('/:id/return', authorize(['admin', 'super admin']), returnPurchaseItems);
router.patch('/:id/status', authorize(['admin', 'super admin']), updatePurchaseStatus);
router.delete('/:id', authorize(['admin', 'super admin']), deletePurchase);
router.post('/:id/approve', authorize(['admin', 'super admin']), approvePurchase);

// Stats route
router.get('/stats/overview', authorize(['admin', 'super admin']), getPurchaseStats);

export default router;