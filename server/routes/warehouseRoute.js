// routes/warehouseRoute.js
import express from 'express';
import {
  createWarehouse,
  getAllWarehouses,
  getWarehouseById,
  getWarehouseByCode,
  updateWarehouse,
  updateWarehouseOccupancy,
  toggleWarehouseStatus,
  deleteWarehouse,
  getWarehouseStats,
  getWarehouseOptions,
  exportWarehouses
} from '../controllers/warehouseController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Public routes (authenticated users)
router.get('/', getAllWarehouses);
router.get('/options', getWarehouseOptions);
router.get('/code/:code', getWarehouseByCode);
router.get('/:id', getWarehouseById);

// Admin routes
router.post('/', authorize(['admin', 'super admin']), createWarehouse);
router.put('/:id', authorize(['admin', 'super admin']), updateWarehouse);
router.patch('/:id/occupancy', authorize(['admin', 'super admin']), updateWarehouseOccupancy);
router.patch('/:id/toggle-status', authorize(['admin', 'super admin']), toggleWarehouseStatus);
router.delete('/:id', authorize(['admin', 'super admin']), deleteWarehouse);

// Stats and export routes
router.get('/stats/overview', authorize(['admin', 'super admin']), getWarehouseStats);
router.get('/export', authorize(['admin', 'super admin']), exportWarehouses);

export default router;