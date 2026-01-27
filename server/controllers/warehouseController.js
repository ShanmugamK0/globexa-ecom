// controllers/warehouseController.js
import mongoose from 'mongoose';
import { Warehouse } from '../models/warehouseModel.js';
import { User } from '../models/userModel.js';

/**
 * @desc    Create a new warehouse
 * @route   POST /api/warehouses
 * @access  Private (Admin/Super Admin)
 */
export const createWarehouse = async (req, res) => {
  try {
    const {
      name,
      code,
      address,
      contactPerson,
      phone,
      email,
      type,
      area,
      capacity,
      operatingHours,
      notes,
      manager
    } = req.body;

    // Check required fields
    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: 'Name and code are required fields'
      });
    }

    // Check if warehouse with same name or code already exists
    const existingWarehouse = await Warehouse.findOne({
      $or: [{ name }, { code }]
    });

    if (existingWarehouse) {
      return res.status(400).json({
        success: false,
        message: existingWarehouse.name === name 
          ? 'Warehouse with this name already exists' 
          : 'Warehouse with this code already exists'
      });
    }

    // Validate manager if provided
    if (manager) {
      const managerExists = await User.findById(manager);
      if (!managerExists) {
        return res.status(404).json({
          success: false,
          message: 'Manager user not found'
        });
      }
    }

    // Create warehouse
    const warehouse = new Warehouse({
      name,
      code: code.toUpperCase(),
      address: address || {},
      contactPerson: contactPerson || {},
      phone,
      email,
      type: type || 'primary',
      area: area || 0,
      capacity: capacity || 0,
      operatingHours: operatingHours || {},
      notes,
      manager,
      createdBy: req.user._id,
      updatedBy: req.user._id
    });

    await warehouse.save();

    // Populate manager details
    await warehouse.populate([
      { path: 'manager', select: 'firstName lastName email username' },
      { path: 'createdBy', select: 'firstName lastName email username' },
      { path: 'updatedBy', select: 'firstName lastName email username' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Warehouse created successfully',
      data: warehouse
    });

  } catch (error) {
    console.error('Create warehouse error:', error);
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Warehouse with this name or code already exists'
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: messages
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get all warehouses with pagination and filtering
 * @route   GET /api/warehouses
 * @access  Private
 */
export const getAllWarehouses = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      type,
      isActive,
      minCapacity,
      maxCapacity
    } = req.query;

    // Build query
    const query = {};

    // Search by name or code
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by type
    if (type) {
      query.type = type;
    }

    // Filter by active status
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    // Filter by capacity range
    if (minCapacity || maxCapacity) {
      query.capacity = {};
      if (minCapacity) query.capacity.$gte = Number(minCapacity);
      if (maxCapacity) query.capacity.$lte = Number(maxCapacity);
    }

    // Calculate pagination
    const skip = (Number(page) - 1) * Number(limit);
    
    // Determine sort order
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query with pagination
    const [warehouses, total] = await Promise.all([
      Warehouse.find(query)
        .populate([
          { path: 'manager', select: 'firstName lastName email username' },
          { path: 'createdBy', select: 'firstName lastName email username' },
          { path: 'updatedBy', select: 'firstName lastName email username' }
        ])
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Warehouse.countDocuments(query)
    ]);

    // Calculate totals
    const totalPages = Math.ceil(total / limit);
    const currentPage = Number(page);

    // Add virtual fields manually since .lean() doesn't include them
    const warehousesWithVirtuals = warehouses.map(warehouse => ({
      ...warehouse,
      occupancyPercentage: warehouse.capacity > 0 
        ? Math.round((warehouse.currentOccupancy / warehouse.capacity) * 100) 
        : 0,
      availableSpace: Math.max(warehouse.capacity - warehouse.currentOccupancy, 0),
      fullAddress: warehouse.address 
        ? Object.values(warehouse.address).filter(val => val).join(', ')
        : ''
    }));

    res.status(200).json({
      success: true,
      message: 'Warehouses retrieved successfully',
      data: warehousesWithVirtuals,
      pagination: {
        total,
        totalPages,
        currentPage,
        limit: Number(limit),
        hasNextPage: currentPage < totalPages,
        hasPrevPage: currentPage > 1
      }
    });

  } catch (error) {
    console.error('Get all warehouses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get warehouse by ID
 * @route   GET /api/warehouses/:id
 * @access  Private
 */
export const getWarehouseById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warehouse ID format'
      });
    }

    const warehouse = await Warehouse.findById(id)
      .populate([
        { path: 'manager', select: 'firstName lastName email username' },
        { path: 'createdBy', select: 'firstName lastName email username' },
        { path: 'updatedBy', select: 'firstName lastName email username' }
      ]);

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }

    // Add virtual fields
    const warehouseWithVirtuals = {
      ...warehouse.toObject(),
      occupancyPercentage: warehouse.occupancyPercentage,
      availableSpace: warehouse.availableSpace,
      fullAddress: warehouse.fullAddress
    };

    res.status(200).json({
      success: true,
      message: 'Warehouse retrieved successfully',
      data: warehouseWithVirtuals
    });

  } catch (error) {
    console.error('Get warehouse by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get warehouse by code
 * @route   GET /api/warehouses/code/:code
 * @access  Private
 */
export const getWarehouseByCode = async (req, res) => {
  try {
    const { code } = req.params;

    const warehouse = await Warehouse.findOne({ code: code.toUpperCase() })
      .populate([
        { path: 'manager', select: 'firstName lastName email username' },
        { path: 'createdBy', select: 'firstName lastName email username' },
        { path: 'updatedBy', select: 'firstName lastName email username' }
      ]);

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }

    // Add virtual fields
    const warehouseWithVirtuals = {
      ...warehouse.toObject(),
      occupancyPercentage: warehouse.occupancyPercentage,
      availableSpace: warehouse.availableSpace,
      fullAddress: warehouse.fullAddress
    };

    res.status(200).json({
      success: true,
      message: 'Warehouse retrieved successfully',
      data: warehouseWithVirtuals
    });

  } catch (error) {
    console.error('Get warehouse by code error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Update warehouse
 * @route   PUT /api/warehouses/:id
 * @access  Private (Admin/Super Admin)
 */
export const updateWarehouse = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warehouse ID format'
      });
    }

    // Find warehouse
    const warehouse = await Warehouse.findById(id);
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }

    // Check if new name or code already exists (excluding current warehouse)
    if (updateData.name || updateData.code) {
      const existingQuery = {
        _id: { $ne: id },
        $or: []
      };

      if (updateData.name) {
        existingQuery.$or.push({ name: updateData.name });
      }

      if (updateData.code) {
        existingQuery.$or.push({ code: updateData.code.toUpperCase() });
      }

      const existingWarehouse = await Warehouse.findOne(existingQuery);
      if (existingWarehouse) {
        return res.status(400).json({
          success: false,
          message: existingWarehouse.name === updateData.name
            ? 'Another warehouse with this name already exists'
            : 'Another warehouse with this code already exists'
        });
      }
    }

    // Validate manager if being updated
    if (updateData.manager) {
      const managerExists = await User.findById(updateData.manager);
      if (!managerExists) {
        return res.status(404).json({
          success: false,
          message: 'Manager user not found'
        });
      }
    }

    // Convert code to uppercase if provided
    if (updateData.code) {
      updateData.code = updateData.code.toUpperCase();
    }

    // Update warehouse
    Object.keys(updateData).forEach(key => {
      if (key !== '_id' && key !== 'createdAt' && key !== 'updatedAt') {
        warehouse[key] = updateData[key];
      }
    });

    warehouse.updatedBy = req.user._id;
    warehouse.updatedAt = new Date();

    await warehouse.save();

    // Populate manager details
    await warehouse.populate([
      { path: 'manager', select: 'firstName lastName email username' },
      { path: 'createdBy', select: 'firstName lastName email username' },
      { path: 'updatedBy', select: 'firstName lastName email username' }
    ]);

    res.status(200).json({
      success: true,
      message: 'Warehouse updated successfully',
      data: warehouse
    });

  } catch (error) {
    console.error('Update warehouse error:', error);
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Warehouse with this name or code already exists'
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: messages
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Update warehouse occupancy (used when adding/removing stock)
 * @route   PATCH /api/warehouses/:id/occupancy
 * @access  Private (Admin/Super Admin)
 */
export const updateWarehouseOccupancy = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, operation = 'add' } = req.body; // operation: 'add' or 'remove'

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warehouse ID format'
      });
    }

    // Validate quantity
    if (!quantity || typeof quantity !== 'number' || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity is required'
      });
    }

    // Find warehouse
    const warehouse = await Warehouse.findById(id);
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }

    // Check capacity constraints
    let newOccupancy;
    if (operation === 'add') {
      newOccupancy = warehouse.currentOccupancy + quantity;
      if (warehouse.capacity > 0 && newOccupancy > warehouse.capacity) {
        return res.status(400).json({
          success: false,
          message: `Cannot add ${quantity} units. Exceeds capacity by ${newOccupancy - warehouse.capacity} units`,
          currentOccupancy: warehouse.currentOccupancy,
          capacity: warehouse.capacity,
          availableSpace: warehouse.capacity - warehouse.currentOccupancy
        });
      }
      warehouse.currentOccupancy = newOccupancy;
    } else if (operation === 'remove') {
      newOccupancy = warehouse.currentOccupancy - quantity;
      if (newOccupancy < 0) {
        return res.status(400).json({
          success: false,
          message: `Cannot remove ${quantity} units. Only ${warehouse.currentOccupancy} units available`,
          currentOccupancy: warehouse.currentOccupancy
        });
      }
      warehouse.currentOccupancy = newOccupancy;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid operation. Use "add" or "remove"'
      });
    }

    warehouse.updatedBy = req.user._id;
    await warehouse.save();

    res.status(200).json({
      success: true,
      message: `Warehouse occupancy ${operation === 'add' ? 'increased' : 'decreased'} successfully`,
      data: {
        currentOccupancy: warehouse.currentOccupancy,
        capacity: warehouse.capacity,
        occupancyPercentage: warehouse.occupancyPercentage,
        availableSpace: warehouse.availableSpace
      }
    });

  } catch (error) {
    console.error('Update warehouse occupancy error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Toggle warehouse active status
 * @route   PATCH /api/warehouses/:id/toggle-status
 * @access  Private (Admin/Super Admin)
 */
export const toggleWarehouseStatus = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warehouse ID format'
      });
    }

    const warehouse = await Warehouse.findById(id);
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }

    // Check if warehouse has occupancy before deactivating
    if (warehouse.isActive && warehouse.currentOccupancy > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot deactivate warehouse with stock. Please move stock first.',
        currentOccupancy: warehouse.currentOccupancy
      });
    }

    // Toggle status
    warehouse.isActive = !warehouse.isActive;
    warehouse.updatedBy = req.user._id;
    await warehouse.save();

    res.status(200).json({
      success: true,
      message: `Warehouse ${warehouse.isActive ? 'activated' : 'deactivated'} successfully`,
      data: {
        isActive: warehouse.isActive,
        name: warehouse.name,
        code: warehouse.code
      }
    });

  } catch (error) {
    console.error('Toggle warehouse status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Delete warehouse (soft delete)
 * @route   DELETE /api/warehouses/:id
 * @access  Private (Admin/Super Admin)
 */
export const deleteWarehouse = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid warehouse ID format'
      });
    }

    const warehouse = await Warehouse.findById(id);
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }

    // Check if warehouse has stock before deletion
    if (warehouse.currentOccupancy > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete warehouse with stock. Please move or clear stock first.',
        currentOccupancy: warehouse.currentOccupancy
      });
    }

    // Soft delete by marking as inactive (or you can use isDeleted flag)
    warehouse.isActive = false;
    warehouse.updatedBy = req.user._id;
    await warehouse.save();

    res.status(200).json({
      success: true,
      message: 'Warehouse marked as inactive successfully',
      data: {
        name: warehouse.name,
        code: warehouse.code,
        isActive: warehouse.isActive
      }
    });

  } catch (error) {
    console.error('Delete warehouse error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get warehouse statistics
 * @route   GET /api/warehouses/stats/overview
 * @access  Private (Admin/Super Admin)
 */
export const getWarehouseStats = async (req, res) => {
  try {
    const stats = await Warehouse.aggregate([
      {
        $group: {
          _id: null,
          totalWarehouses: { $sum: 1 },
          activeWarehouses: { 
            $sum: { $cond: ['$isActive', 1, 0] }
          },
          totalCapacity: { $sum: '$capacity' },
          totalOccupancy: { $sum: '$currentOccupancy' },
          avgOccupancyRate: { $avg: '$currentOccupancy' }
        }
      },
      {
        $project: {
          _id: 0,
          totalWarehouses: 1,
          activeWarehouses: 1,
          inactiveWarehouses: { $subtract: ['$totalWarehouses', '$activeWarehouses'] },
          totalCapacity: 1,
          totalOccupancy: 1,
          totalAvailableSpace: { $subtract: ['$totalCapacity', '$totalOccupancy'] },
          overallOccupancyRate: {
            $cond: [
              { $eq: ['$totalCapacity', 0] },
              0,
              { $multiply: [{ $divide: ['$totalOccupancy', '$totalCapacity'] }, 100] }
            ]
          }
        }
      }
    ]);

    // Get warehouses by type
    const typeStats = await Warehouse.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalCapacity: { $sum: '$capacity' },
          totalOccupancy: { $sum: '$currentOccupancy' }
        }
      },
      {
        $project: {
          type: '$_id',
          count: 1,
          totalCapacity: 1,
          totalOccupancy: 1,
          occupancyRate: {
            $cond: [
              { $eq: ['$totalCapacity', 0] },
              0,
              { $multiply: [{ $divide: ['$totalOccupancy', '$totalCapacity'] }, 100] }
            ]
          },
          _id: 0
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Get warehouses with high occupancy (>90%)
    const highOccupancyWarehouses = await Warehouse.find({
      capacity: { $gt: 0 },
      currentOccupancy: { $gt: 0 }
    })
    .select('name code type capacity currentOccupancy')
    .lean()
    .then(warehouses => 
      warehouses.map(w => ({
        ...w,
        occupancyPercentage: Math.round((w.currentOccupancy / w.capacity) * 100)
      }))
      .filter(w => w.occupancyPercentage > 90)
      .sort((a, b) => b.occupancyPercentage - a.occupancyPercentage)
      .slice(0, 5)
    );

    // Get warehouses with low occupancy (<20%)
    const lowOccupancyWarehouses = await Warehouse.find({
      capacity: { $gt: 0 },
      isActive: true
    })
    .select('name code type capacity currentOccupancy')
    .lean()
    .then(warehouses => 
      warehouses.map(w => ({
        ...w,
        occupancyPercentage: Math.round((w.currentOccupancy / w.capacity) * 100)
      }))
      .filter(w => w.occupancyPercentage < 20)
      .sort((a, b) => a.occupancyPercentage - b.occupancyPercentage)
      .slice(0, 5)
    );

    res.status(200).json({
      success: true,
      message: 'Warehouse statistics retrieved successfully',
      data: {
        overview: stats[0] || {
          totalWarehouses: 0,
          activeWarehouses: 0,
          inactiveWarehouses: 0,
          totalCapacity: 0,
          totalOccupancy: 0,
          totalAvailableSpace: 0,
          overallOccupancyRate: 0
        },
        byType: typeStats,
        alerts: {
          highOccupancy: highOccupancyWarehouses,
          lowOccupancy: lowOccupancyWarehouses
        }
      }
    });

  } catch (error) {
    console.error('Get warehouse stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get warehouses for dropdown/select options
 * @route   GET /api/warehouses/options
 * @access  Private
 */
export const getWarehouseOptions = async (req, res) => {
  try {
    const { activeOnly = true } = req.query;

    const query = {};
    if (activeOnly === 'true') {
      query.isActive = true;
    }

    const warehouses = await Warehouse.find(query)
      .select('name code type capacity currentOccupancy isActive')
      .sort({ name: 1 })
      .lean()
      .then(warehouses => 
        warehouses.map(w => ({
          value: w._id,
          label: `${w.name} (${w.code})`,
          code: w.code,
          type: w.type,
          capacity: w.capacity,
          currentOccupancy: w.currentOccupancy,
          isActive: w.isActive,
          occupancyPercentage: w.capacity > 0 
            ? Math.round((w.currentOccupancy / w.capacity) * 100) 
            : 0,
          availableSpace: Math.max(w.capacity - w.currentOccupancy, 0)
        }))
      );

    res.status(200).json({
      success: true,
      message: 'Warehouse options retrieved successfully',
      data: warehouses
    });

  } catch (error) {
    console.error('Get warehouse options error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Export warehouses data
 * @route   GET /api/warehouses/export
 * @access  Private (Admin/Super Admin)
 */
export const exportWarehouses = async (req, res) => {
  try {
    const warehouses = await Warehouse.find()
      .populate([
        { path: 'manager', select: 'firstName lastName email' },
        { path: 'createdBy', select: 'firstName lastName email' }
      ])
      .sort({ name: 1 })
      .lean();

    // Format data for export
    const exportData = warehouses.map(warehouse => ({
      Name: warehouse.name,
      Code: warehouse.code,
      Type: warehouse.type,
      Status: warehouse.isActive ? 'Active' : 'Inactive',
      'Contact Person': warehouse.contactPerson?.name || 'N/A',
      Phone: warehouse.phone || 'N/A',
      Email: warehouse.email || 'N/A',
      Address: Object.values(warehouse.address || {}).filter(val => val).join(', ') || 'N/A',
      Capacity: warehouse.capacity,
      'Current Occupancy': warehouse.currentOccupancy,
      'Occupancy %': warehouse.capacity > 0 
        ? `${Math.round((warehouse.currentOccupancy / warehouse.capacity) * 100)}%` 
        : '0%',
      'Available Space': Math.max(warehouse.capacity - warehouse.currentOccupancy, 0),
      Manager: warehouse.manager 
        ? `${warehouse.manager.firstName} ${warehouse.manager.lastName}` 
        : 'N/A',
      'Created By': warehouse.createdBy 
        ? `${warehouse.createdBy.firstName} ${warehouse.createdBy.lastName}` 
        : 'N/A',
      'Created Date': new Date(warehouse.createdAt).toLocaleDateString(),
      Notes: warehouse.notes || 'N/A'
    }));

    res.status(200).json({
      success: true,
      message: 'Warehouse data exported successfully',
      data: exportData,
      format: 'json', // You can extend this to support CSV, Excel, etc.
      timestamp: new Date().toISOString(),
      totalRecords: exportData.length
    });

  } catch (error) {
    console.error('Export warehouses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};