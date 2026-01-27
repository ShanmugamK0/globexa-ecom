// routes/supplierRoutes.js
import express from 'express';
import {
  createSupplier,
  getAllSuppliers,
  getSupplierById,
  getSupplierByGST,
  updateSupplier,
  updateSupplierBalance,
  updateSupplierStatus,
  deleteSupplier,
  addContactPerson,
  getSupplierStats,
  getSupplierOptions,
  searchSuppliers
} from '../controllers/supplierController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Public routes (authenticated users)
router.get('/', getAllSuppliers);
router.get('/options', getSupplierOptions);
router.get('/search/advanced', searchSuppliers);
router.get('/gst/:gstNumber', getSupplierByGST);
router.get('/:id', getSupplierById);

// Admin routes
router.post('/', authorize(['admin', 'super admin']), createSupplier);
router.put('/:id', authorize(['admin', 'super admin']), updateSupplier);
router.patch('/:id/balance', authorize(['admin', 'super admin']), updateSupplierBalance);
router.patch('/:id/status', authorize(['admin', 'super admin']), updateSupplierStatus);
router.delete('/:id', authorize(['admin', 'super admin']), deleteSupplier);
router.post('/:id/contact-persons', authorize(['admin', 'super admin']), addContactPerson);

// Stats route
router.get('/stats/overview', authorize(['admin', 'super admin']), getSupplierStats);

export default router;