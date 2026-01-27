import mongoose from 'mongoose';
import { Discount } from '../models/discountModel.js';

/* =========================
   CREATE DISCOUNT
========================= */
export const createDiscount = async (req, res) => {
  try {
    const { 
      name, 
      code, 
      type, 
      value, 
      startDate, 
      endDate, 
      minPurchase,
      usageLimit,
      isOneTimeUse 
    } = req.body;

    // Validation
    if (!name || !code || !type || value === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, code, type, and value are required'
      });
    }

    // Validate code format (alphanumeric, 4-20 characters)
    const codeRegex = /^[A-Z0-9]{4,20}$/;
    if (!codeRegex.test(code.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Code must be 4-20 alphanumeric characters (letters and numbers only)'
      });
    }

    if (!['percentage', 'fixed'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Type must be either "percentage" or "fixed"'
      });
    }

    if (value < 0) {
      return res.status(400).json({
        success: false,
        message: 'Value cannot be negative'
      });
    }

    if (type === 'percentage' && value > 100) {
      return res.status(400).json({
        success: false,
        message: 'Percentage value cannot exceed 100%'
      });
    }

    // Validate minimum purchase
    if (minPurchase !== undefined && minPurchase < 0) {
      return res.status(400).json({
        success: false,
        message: 'Minimum purchase cannot be negative'
      });
    }

    // Validate usage limit
    if (usageLimit !== undefined && usageLimit !== null && usageLimit < 1) {
      return res.status(400).json({
        success: false,
        message: 'Usage limit must be at least 1 or null for unlimited'
      });
    }

    // Validate date range
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (start >= end) {
        return res.status(400).json({
          success: false,
          message: 'Start date must be before end date'
        });
      }

      if (end < new Date()) {
        return res.status(400).json({
          success: false,
          message: 'End date cannot be in the past'
        });
      }
    }

    // Check if discount with same code already exists
    const existingDiscountByCode = await Discount.findOne({
      code: code.toUpperCase()
    });

    if (existingDiscountByCode) {
      return res.status(400).json({
        success: false,
        message: 'Discount code already exists'
      });
    }

    // Check if discount with same name already exists (case-insensitive)
    const existingDiscountByName = await Discount.findOne({
      name: { $regex: new RegExp(`^${name}$`, 'i') }
    });

    if (existingDiscountByName) {
      return res.status(400).json({
        success: false,
        message: 'Discount with this name already exists'
      });
    }

    // Create discount
    const discount = await Discount.create({
      name,
      code: code.toUpperCase(),
      type,
      value: parseFloat(value),
      minPurchase: minPurchase ? parseFloat(minPurchase) : 0,
      usageLimit: usageLimit || null,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      isOneTimeUse: isOneTimeUse || false,
      isActive: true,
      usedCount: 0,
      usedBy: []
    });

    // Add virtual fields
    const discountWithVirtuals = discount.toObject();
    discountWithVirtuals.status = discount.status;
    discountWithVirtuals.isValid = discount.isValid;

    res.status(201).json({
      success: true,
      message: 'Discount created successfully',
      data: discountWithVirtuals
    });
  } catch (error) {
    console.error('Create Discount Error:', error);
    
    // Handle duplicate key error for code
    if (error.code === 11000 && error.keyPattern?.code) {
      return res.status(400).json({
        success: false,
        message: 'Discount code already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to create discount'
    });
  }
};

/* =========================
   GET ALL DISCOUNTS
========================= */
export const getAllDiscounts = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      search = '',
      type,
      isActive,
      status = 'all', // all, active, expired, upcoming
      sortBy = 'createdAt',
      sortOrder = 'desc' 
    } = req.query;

    const query = {};

    // Search functionality
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { value: !isNaN(search) ? parseFloat(search) : null }
      ].filter(condition => condition.value !== null || condition.name);
    }

    // Filter by type
    if (type && ['percentage', 'fixed'].includes(type)) {
      query.type = type;
    }

    // Filter by active status
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    // Filter by status (active/expired/upcoming based on dates)
    const now = new Date();
    if (status === 'active') {
      query.isActive = true;
      query.$or = [
        { startDate: null, endDate: null },
        { startDate: { $lte: now }, endDate: { $gte: now } },
        { startDate: { $lte: now }, endDate: null },
        { startDate: null, endDate: { $gte: now } }
      ];
    } else if (status === 'expired') {
      query.endDate = { $lt: now };
      query.isActive = true;
    } else if (status === 'upcoming') {
      query.startDate = { $gt: now };
      query.isActive = true;
    }

    const skip = (page - 1) * limit;
    const sortDirection = sortOrder === 'desc' ? -1 : 1;

    const discounts = await Discount.find(query)
      .sort({ [sortBy]: sortDirection })
      .skip(skip)
      .limit(Number(limit))
      .lean();

    const total = await Discount.countDocuments(query);

    // Add status field to each discount
    const discountsWithStatus = discounts.map(discount => {
      const discountObj = discount.toObject ? discount.toObject() : discount;
      discountObj.status = getDiscountStatus(discountObj);
      return discountObj;
    });

    res.json({
      success: true,
      data: discountsWithStatus,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get Discounts Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch discounts'
    });
  }
};

/* =========================
   GET ACTIVE DISCOUNTS (for dropdowns)
========================= */
export const getActiveDiscounts = async (req, res) => {
  try {
    const now = new Date();

    const discounts = await Discount.find({
      isActive: true,
      $or: [
        { startDate: null, endDate: null },
        { startDate: { $lte: now }, endDate: { $gte: now } },
        { startDate: { $lte: now }, endDate: null },
        { startDate: null, endDate: { $gte: now } }
      ]
    })
      .sort({ name: 1 })
      .select('name type value startDate endDate')
      .lean();

    // Format for dropdown
    const formattedDiscounts = discounts.map(discount => ({
      _id: discount._id,
      label: `${discount.name} (${discount.type === 'percentage' ? `${discount.value}%` : `₹${discount.value}`})`,
      name: discount.name,
      type: discount.type,
      value: discount.value,
      startDate: discount.startDate,
      endDate: discount.endDate
    }));

    res.json({
      success: true,
      data: formattedDiscounts
    });
  } catch (error) {
    console.error('Get Active Discounts Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active discounts'
    });
  }
};

/* =========================
   GET DISCOUNT BY ID
========================= */
export const getDiscountById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid discount ID'
      });
    }

    const discount = await Discount.findById(id).lean();

    if (!discount) {
      return res.status(404).json({
        success: false,
        message: 'Discount not found'
      });
    }

    // Add status field
    discount.status = getDiscountStatus(discount);

    res.json({ success: true, data: discount });
  } catch (error) {
    console.error('Get Discount By ID Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch discount'
    });
  }
};

/* =========================
   UPDATE DISCOUNT
========================= */
export const updateDiscount = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      name, 
      code, 
      type, 
      value, 
      startDate, 
      endDate, 
      isActive,
      minPurchase,
      usageLimit,
      isOneTimeUse,
      usedCount // Allow admin to reset or adjust used count
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid discount ID'
      });
    }

    const discount = await Discount.findById(id);
    if (!discount) {
      return res.status(404).json({
        success: false,
        message: 'Discount not found'
      });
    }

    // Validate type if provided
    if (type && !['percentage', 'fixed'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Type must be either "percentage" or "fixed"'
      });
    }

    // Validate value if provided
    if (value !== undefined) {
      if (value < 0) {
        return res.status(400).json({
          success: false,
          message: 'Value cannot be negative'
        });
      }

      if (type === 'percentage' && value > 100) {
        return res.status(400).json({
          success: false,
          message: 'Percentage value cannot exceed 100%'
        });
      }
    }

    // Validate minimum purchase
    if (minPurchase !== undefined && minPurchase < 0) {
      return res.status(400).json({
        success: false,
        message: 'Minimum purchase cannot be negative'
      });
    }

    // Validate usage limit
    if (usageLimit !== undefined) {
      if (usageLimit !== null && usageLimit < 1) {
        return res.status(400).json({
          success: false,
          message: 'Usage limit must be at least 1 or null for unlimited'
        });
      }
      
      // Check if new usage limit is less than current used count
      if (usageLimit !== null && usageLimit < discount.usedCount) {
        return res.status(400).json({
          success: false,
          message: `Cannot set usage limit to ${usageLimit} as ${discount.usedCount} usages already recorded`
        });
      }
    }

    // Validate used count
    if (usedCount !== undefined) {
      if (usedCount < 0) {
        return res.status(400).json({
          success: false,
          message: 'Used count cannot be negative'
        });
      }
      
      // Check if used count exceeds usage limit
      if (discount.usageLimit && usedCount > discount.usageLimit) {
        return res.status(400).json({
          success: false,
          message: `Used count cannot exceed usage limit of ${discount.usageLimit}`
        });
      }
    }

    // Validate code if provided
    if (code) {
      const codeRegex = /^[A-Z0-9]{4,20}$/;
      if (!codeRegex.test(code.toUpperCase())) {
        return res.status(400).json({
          success: false,
          message: 'Code must be 4-20 alphanumeric characters (letters and numbers only)'
        });
      }

      // Check if new code already exists (excluding current discount)
      if (code.toUpperCase() !== discount.code) {
        const existingDiscount = await Discount.findOne({
          code: code.toUpperCase(),
          _id: { $ne: id }
        });
        
        if (existingDiscount) {
          return res.status(400).json({
            success: false,
            message: 'Discount code already exists'
          });
        }
      }
    }

    // Validate date range if provided
    if ((startDate !== undefined || endDate !== undefined)) {
      const newStartDate = startDate !== undefined ? new Date(startDate) : discount.startDate;
      const newEndDate = endDate !== undefined ? new Date(endDate) : discount.endDate;

      if (newStartDate && newEndDate && newStartDate >= newEndDate) {
        return res.status(400).json({
          success: false,
          message: 'Start date must be before end date'
        });
      }

      if (newEndDate && newEndDate < new Date()) {
        return res.status(400).json({
          success: false,
          message: 'End date cannot be in the past'
        });
      }
    }

    // Check if name is being changed to one that already exists
    if (name && name !== discount.name) {
      const existingDiscount = await Discount.findOne({
        name: { $regex: new RegExp(`^${name}$`, 'i') },
        _id: { $ne: id }
      });
      
      if (existingDiscount) {
        return res.status(400).json({
          success: false,
          message: 'Discount with this name already exists'
        });
      }
    }

    // Update discount fields
    if (name) discount.name = name;
    if (code) discount.code = code.toUpperCase();
    if (type) discount.type = type;
    if (value !== undefined) discount.value = parseFloat(value);
    if (startDate !== undefined) discount.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) discount.endDate = endDate ? new Date(endDate) : null;
    if (isActive !== undefined) discount.isActive = isActive;
    if (minPurchase !== undefined) discount.minPurchase = parseFloat(minPurchase);
    if (usageLimit !== undefined) discount.usageLimit = usageLimit;
    if (usedCount !== undefined) discount.usedCount = usedCount;
    if (isOneTimeUse !== undefined) discount.isOneTimeUse = isOneTimeUse;

    await discount.save();

    // Add virtual fields
    const updatedDiscount = discount.toObject();
    updatedDiscount.status = discount.status;
    updatedDiscount.isValid = discount.isValid;

    res.json({
      success: true,
      message: 'Discount updated successfully',
      data: updatedDiscount
    });
  } catch (error) {
    console.error('Update Discount Error:', error);
    
    // Handle duplicate key error for code
    if (error.code === 11000 && error.keyPattern?.code) {
      return res.status(400).json({
        success: false,
        message: 'Discount code already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to update discount'
    });
  }
};

/* =========================
   DELETE DISCOUNT
========================= */
export const deleteDiscount = async (req, res) => {
  try {
    const { id } = req.params;
    const { method = 'soft' } = req.query;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid discount ID'
      });
    }

    const discount = await Discount.findById(id);
    if (!discount) {
      return res.status(404).json({
        success: false,
        message: 'Discount not found'
      });
    }

    // Check if discount is being used by any product
    const Product = mongoose.model('Product');
    const productUsingDiscount = await Product.findOne({ discount: id });
    
    if (productUsingDiscount) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete discount. It is being used by one or more products.'
      });
    }

    await Discount.findByIdAndDelete(id);
    return res.json({
      success: true,
      message: 'Discount permanently deleted'
    });
  } catch (error) {
    console.error('Delete Discount Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete discount'
    });
  }
};

/* =========================
   GET DISCOUNT STATISTICS
========================= */
export const getDiscountStats = async (req, res) => {
  try {
    const now = new Date();

    const [
      totalDiscounts,
      activeDiscounts,
      expiredDiscounts,
      upcomingDiscounts,
      percentageDiscounts,
      fixedDiscounts
    ] = await Promise.all([
      Discount.countDocuments(),
      Discount.countDocuments({ 
        isActive: true,
        $or: [
          { startDate: null, endDate: null },
          { startDate: { $lte: now }, endDate: { $gte: now } }
        ]
      }),
      Discount.countDocuments({ 
        isActive: true,
        endDate: { $lt: now }
      }),
      Discount.countDocuments({ 
        isActive: true,
        startDate: { $gt: now }
      }),
      Discount.countDocuments({ type: 'percentage' }),
      Discount.countDocuments({ type: 'fixed' })
    ]);

    // Get average discount values
    const averageValues = await Discount.aggregate([
      {
        $group: {
          _id: '$type',
          averageValue: { $avg: '$value' },
          maxValue: { $max: '$value' },
          minValue: { $min: '$value' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        totalDiscounts,
        activeDiscounts,
        expiredDiscounts,
        upcomingDiscounts,
        percentageDiscounts,
        fixedDiscounts,
        averageValues
      }
    });
  } catch (error) {
    console.error('Get Discount Stats Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch discount statistics'
    });
  }
};

/* =========================
   BULK DELETE DISCOUNTS
========================= */
export const bulkDeleteDiscounts = async (req, res) => {
  try {
    const { discountIds, method = 'soft' } = req.body;

    if (!discountIds || !Array.isArray(discountIds) || discountIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of discount IDs to delete'
      });
    }

    // Validate all IDs
    const invalidIds = discountIds.filter(id => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid discount IDs: ${invalidIds.join(', ')}`
      });
    }

    // Check if any discount is being used by products
    const Product = mongoose.model('Product');
    const discountsInUse = await Product.find({
      discount: { $in: discountIds }
    }).distinct('discount');

    if (discountsInUse.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete discounts that are in use by products. Affected discount IDs: ${discountsInUse.join(', ')}`
      });
    }

    const deleteResult = await Discount.deleteMany({
      _id: { $in: discountIds }
    });
    res.json({
      success: true,
      message: `Successfully deleted ${deleteResult.deletedCount} discounts`
    });
    
  } catch (error) {
    console.error('Bulk Delete Discounts Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete discounts'
    });
  }
};

/* =========================
   VALIDATE DISCOUNT (for external use)
========================= */
export const validateDiscount = async (req, res) => {
  try {
    const { discountId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(discountId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid discount ID'
      });
    }

    const discount = await Discount.findById(discountId).lean();

    if (!discount) {
      return res.json({
        success: true,
        valid: false,
        message: 'Discount not found'
      });
    }

    const now = new Date();
    let isValid = discount.isActive;

    // Check date validity
    if (discount.startDate && discount.startDate > now) {
      isValid = false;
    }
    if (discount.endDate && discount.endDate < now) {
      isValid = false;
    }

    res.json({
      success: true,
      valid: isValid,
      discount: isValid ? discount : null,
      message: isValid ? 'Discount is valid' : 'Discount is expired or inactive'
    });
  } catch (error) {
    console.error('Validate Discount Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate discount'
    });
  }
};

/* =========================
   HELPER FUNCTION: Get Discount Status
========================= */
export const getDiscountStatus = (discount) => {
  const now = new Date();
  
  if (!discount.isActive) return 'inactive';
  if (discount.startDate && now < new Date(discount.startDate)) return 'upcoming';
  if (discount.endDate && now > new Date(discount.endDate)) return 'expired';
  if (discount.usageLimit && discount.usedCount >= discount.usageLimit) return 'limit_reached';
  return 'active';
};

/* =========================
   APPLY DISCOUNT (Validate and record usage)
========================= */
export const applyDiscount = async (req, res) => {
  try {
    const { code, userId, orderAmount } = req.body;

    if (!code || !userId || orderAmount === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Code, user ID, and order amount are required'
      });
    }

    const discount = await Discount.findOne({ 
      code: code.toUpperCase() 
    });

    if (!discount) {
      return res.status(404).json({
        success: false,
        message: 'Invalid discount code'
      });
    }

    // Check if discount is valid
    const now = new Date();
    
    if (!discount.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Discount is not active'
      });
    }

    if (discount.startDate && now < discount.startDate) {
      return res.status(400).json({
        success: false,
        message: 'Discount has not started yet'
      });
    }

    if (discount.endDate && now > discount.endDate) {
      return res.status(400).json({
        success: false,
        message: 'Discount has expired'
      });
    }

    // Check minimum purchase amount
    if (discount.minPurchase > 0 && orderAmount < discount.minPurchase) {
      return res.status(400).json({
        success: false,
        message: `Minimum purchase amount of ₹${discount.minPurchase} required`
      });
    }

    // Check usage limit
    if (discount.usageLimit && discount.usedCount >= discount.usageLimit) {
      return res.status(400).json({
        success: false,
        message: 'Discount usage limit reached'
      });
    }

    // Check if user has already used this discount (for one-time use)
    if (discount.isOneTimeUse && discount.usedBy.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You have already used this discount'
      });
    }

    // Calculate discount amount
    let discountAmount = 0;
    if (discount.type === 'percentage') {
      discountAmount = (orderAmount * discount.value) / 100;
    } else {
      discountAmount = Math.min(discount.value, orderAmount); // Can't discount more than order total
    }

    const finalAmount = orderAmount - discountAmount;

    // Return discount details without applying yet
    res.json({
      success: true,
      message: 'Discount applied successfully',
      data: {
        discountId: discount._id,
        discountName: discount.name,
        discountCode: discount.code,
        discountType: discount.type,
        discountValue: discount.value,
        originalAmount: orderAmount,
        discountAmount,
        finalAmount,
        minPurchase: discount.minPurchase,
        isOneTimeUse: discount.isOneTimeUse
      }
    });
  } catch (error) {
    console.error('Apply Discount Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to apply discount'
    });
  }
};

/* =========================
   RECORD DISCOUNT USAGE (After successful payment)
========================= */
export const recordDiscountUsage = async (req, res) => {
  try {
    const { discountId, userId } = req.body;

    if (!discountId || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Discount ID and user ID are required'
      });
    }

    const discount = await Discount.findById(discountId);
    if (!discount) {
      return res.status(404).json({
        success: false,
        message: 'Discount not found'
      });
    }

    // Increment usage count
    discount.usedCount += 1;
    
    // Add user to usedBy array if not already there
    if (!discount.usedBy.includes(userId)) {
      discount.usedBy.push(userId);
    }

    await discount.save();

    res.json({
      success: true,
      message: 'Discount usage recorded',
      data: {
        usedCount: discount.usedCount,
        remainingUses: discount.usageLimit ? discount.usageLimit - discount.usedCount : null
      }
    });
  } catch (error) {
    console.error('Record Discount Usage Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record discount usage'
    });
  }
};
