// controllers/supplierController.js
import mongoose from 'mongoose';
import { Supplier } from '../models/supplierModel.js';
import { Category } from '../models/categoryModel.js';
import { Brand } from '../models/brandModel.js';

/**
 * @desc    Create a new supplier
 * @route   POST /api/suppliers
 * @access  Private (Admin/Super Admin)
 */
export const createSupplier = async (req, res) => {
  try {
    const {
      name,
      companyName,
      email,
      phone,
      altPhone,
      address,
      gstNumber,
      panNumber,
      bankName,
      bankAccountNumber,
      bankIFSCCode,
      contactPersons,
      category,
      productCategories,
      brands,
      paymentTerms,
      creditLimit,
      currentBalance,
      status,
      rating,
      notes,
      documents
    } = req.body;

    // Check required fields
    if (!name || !companyName || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name, company name, and phone are required fields'
      });
    }

    // Check if supplier with same GST or PAN already exists
    const existingQuery = {};
    if (gstNumber) existingQuery.gstNumber = gstNumber.toUpperCase();
    if (panNumber) existingQuery.panNumber = panNumber.toUpperCase();
    
    if (Object.keys(existingQuery).length > 0) {
      const existingSupplier = await Supplier.findOne(existingQuery);
      if (existingSupplier) {
        return res.status(400).json({
          success: false,
          message: existingSupplier.gstNumber === gstNumber
            ? 'Supplier with this GST number already exists'
            : 'Supplier with this PAN number already exists'
        });
      }
    }

    // Validate product categories if provided
    if (productCategories && productCategories.length > 0) {
      const validCategories = await Category.find({
        _id: { $in: productCategories }
      }).select('_id');
      
      if (validCategories.length !== productCategories.length) {
        return res.status(400).json({
          success: false,
          message: 'One or more product categories are invalid'
        });
      }
    }

    // Validate brands if provided
    if (brands && brands.length > 0) {
      const validBrands = await Brand.find({
        _id: { $in: brands }
      }).select('_id');
      
      if (validBrands.length !== brands.length) {
        return res.status(400).json({
          success: false,
          message: 'One or more brands are invalid'
        });
      }
    }

    // Create supplier
    const supplier = new Supplier({
      name: name.trim(),
      companyName: companyName.trim(),
      email: email ? email.toLowerCase().trim() : null,
      phone: phone.trim(),
      altPhone: altPhone ? altPhone.trim() : null,
      address: address || {},
      gstNumber: gstNumber ? gstNumber.toUpperCase().trim() : null,
      panNumber: panNumber ? panNumber.toUpperCase().trim() : null,
      bankName: bankName ? bankName.trim() : null,
      bankAccountNumber: bankAccountNumber ? bankAccountNumber.trim() : null,
      bankIFSCCode: bankIFSCCode ? bankIFSCCode.toUpperCase().trim() : null,
      contactPersons: contactPersons || [],
      category: category || 'wholesaler',
      productCategories: productCategories || [],
      brands: brands || [],
      paymentTerms: paymentTerms || 'Net 30',
      creditLimit: creditLimit || 0,
      currentBalance: currentBalance || 0,
      status: status || 'active',
      rating: rating || 3,
      notes: notes ? notes.trim() : null,
      documents: documents || [],
      createdBy: req.user._id,
      updatedBy: req.user._id
    });

    await supplier.save();

    // Populate references
    await supplier.populate([
      { path: 'productCategories', select: 'name slug' },
      { path: 'brands', select: 'name slug' },
      { path: 'createdBy', select: 'firstName lastName email username' },
      { path: 'updatedBy', select: 'firstName lastName email username' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Supplier created successfully',
      data: supplier
    });

  } catch (error) {
    console.error('Create supplier error:', error);
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Supplier with this GST or PAN number already exists'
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
 * @desc    Get all suppliers with pagination and filtering
 * @route   GET /api/suppliers
 * @access  Private
 */
export const getAllSuppliers = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      category,
      status,
      minRating,
      maxRating,
      hasGst
    } = req.query;

    // Build query
    const query = {};

    // Search by name, company name, phone, or GST
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { companyName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { gstNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by category
    if (category) {
      query.category = category;
    }

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by rating range
    if (minRating || maxRating) {
      query.rating = {};
      if (minRating) query.rating.$gte = Number(minRating);
      if (maxRating) query.rating.$lte = Number(maxRating);
    }

    // Filter by GST availability
    if (hasGst !== undefined) {
      if (hasGst === 'true') {
        query.gstNumber = { $ne: null, $ne: '' };
      } else {
        query.$or = [
          { gstNumber: null },
          { gstNumber: '' }
        ];
      }
    }

    // Calculate pagination
    const skip = (Number(page) - 1) * Number(limit);
    
    // Determine sort order
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query with pagination
    const [suppliers, total] = await Promise.all([
      Supplier.find(query)
        .populate([
          { path: 'productCategories', select: 'name slug' },
          { path: 'brands', select: 'name slug' },
          { path: 'createdBy', select: 'firstName lastName email' },
          { path: 'updatedBy', select: 'firstName lastName email' }
        ])
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Supplier.countDocuments(query)
    ]);

    // Calculate totals
    const totalPages = Math.ceil(total / limit);
    const currentPage = Number(page);

    // Add virtual fields manually
    const suppliersWithVirtuals = suppliers.map(supplier => ({
      ...supplier,
      fullAddress: supplier.address 
        ? Object.values(supplier.address).filter(val => val).join(', ')
        : '',
      isActive: supplier.status === 'active'
    }));

    res.status(200).json({
      success: true,
      message: 'Suppliers retrieved successfully',
      data: suppliersWithVirtuals,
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
    console.error('Get all suppliers error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get supplier by ID
 * @route   GET /api/suppliers/:id
 * @access  Private
 */
export const getSupplierById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID format'
      });
    }

    const supplier = await Supplier.findById(id)
      .populate([
        { path: 'productCategories', select: 'name slug' },
        { path: 'brands', select: 'name slug' },
        { path: 'createdBy', select: 'firstName lastName email' },
        { path: 'updatedBy', select: 'firstName lastName email' }
      ]);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Supplier retrieved successfully',
      data: supplier
    });

  } catch (error) {
    console.error('Get supplier by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get supplier by GST number
 * @route   GET /api/suppliers/gst/:gstNumber
 * @access  Private
 */
export const getSupplierByGST = async (req, res) => {
  try {
    const { gstNumber } = req.params;

    const supplier = await Supplier.findOne({ 
      gstNumber: gstNumber.toUpperCase() 
    })
      .populate([
        { path: 'productCategories', select: 'name slug' },
        { path: 'brands', select: 'name slug' }
      ]);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Supplier retrieved successfully',
      data: supplier
    });

  } catch (error) {
    console.error('Get supplier by GST error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Update supplier
 * @route   PUT /api/suppliers/:id
 * @access  Private (Admin/Super Admin)
 */
export const updateSupplier = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID format'
      });
    }

    // Find supplier
    const supplier = await Supplier.findById(id);
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Check if new GST or PAN already exists
    if (updateData.gstNumber || updateData.panNumber) {
      const existingQuery = {
        _id: { $ne: id },
        $or: []
      };

      if (updateData.gstNumber) {
        existingQuery.$or.push({ 
          gstNumber: updateData.gstNumber.toUpperCase().trim() 
        });
      }

      if (updateData.panNumber) {
        existingQuery.$or.push({ 
          panNumber: updateData.panNumber.toUpperCase().trim() 
        });
      }

      const existingSupplier = await Supplier.findOne(existingQuery);
      if (existingSupplier) {
        return res.status(400).json({
          success: false,
          message: existingSupplier.gstNumber === updateData.gstNumber
            ? 'Another supplier with this GST number already exists'
            : 'Another supplier with this PAN number already exists'
        });
      }
    }

    // Validate product categories if being updated
    if (updateData.productCategories) {
      const validCategories = await Category.find({
        _id: { $in: updateData.productCategories }
      }).select('_id');
      
      if (validCategories.length !== updateData.productCategories.length) {
        return res.status(400).json({
          success: false,
          message: 'One or more product categories are invalid'
        });
      }
    }

    // Validate brands if being updated
    if (updateData.brands) {
      const validBrands = await Brand.find({
        _id: { $in: updateData.brands }
      }).select('_id');
      
      if (validBrands.length !== updateData.brands.length) {
        return res.status(400).json({
          success: false,
          message: 'One or more brands are invalid'
        });
      }
    }

    // Convert GST/PAN to uppercase if provided
    if (updateData.gstNumber) {
      updateData.gstNumber = updateData.gstNumber.toUpperCase().trim();
    }
    if (updateData.panNumber) {
      updateData.panNumber = updateData.panNumber.toUpperCase().trim();
    }
    if (updateData.bankIFSCCode) {
      updateData.bankIFSCCode = updateData.bankIFSCCode.toUpperCase().trim();
    }

    // Convert email to lowercase if provided
    if (updateData.email) {
      updateData.email = updateData.email.toLowerCase().trim();
    }

    // Update supplier
    Object.keys(updateData).forEach(key => {
      if (key !== '_id' && key !== 'createdAt' && key !== 'updatedAt') {
        supplier[key] = updateData[key];
      }
    });

    supplier.updatedBy = req.user._id;
    supplier.updatedAt = new Date();

    await supplier.save();

    // Populate references
    await supplier.populate([
      { path: 'productCategories', select: 'name slug' },
      { path: 'brands', select: 'name slug' },
      { path: 'createdBy', select: 'firstName lastName email' },
      { path: 'updatedBy', select: 'firstName lastName email' }
    ]);

    res.status(200).json({
      success: true,
      message: 'Supplier updated successfully',
      data: supplier
    });

  } catch (error) {
    console.error('Update supplier error:', error);
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Supplier with this GST or PAN number already exists'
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
 * @desc    Update supplier balance
 * @route   PATCH /api/suppliers/:id/balance
 * @access  Private (Admin/Super Admin)
 */
export const updateSupplierBalance = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, operation = 'add', notes } = req.body;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID format'
      });
    }

    // Validate amount
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid amount is required'
      });
    }

    // Find supplier
    const supplier = await Supplier.findById(id);
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Update balance
    let newBalance;
    if (operation === 'add') {
      newBalance = supplier.currentBalance + amount;
    } else if (operation === 'subtract') {
      newBalance = supplier.currentBalance - amount;
      
      // Check if balance goes negative beyond credit limit
      if (newBalance < -supplier.creditLimit) {
        return res.status(400).json({
          success: false,
          message: `Operation would exceed credit limit. Available credit: ${supplier.creditLimit + supplier.currentBalance}`,
          currentBalance: supplier.currentBalance,
          creditLimit: supplier.creditLimit,
          availableCredit: supplier.creditLimit + supplier.currentBalance
        });
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid operation. Use "add" or "subtract"'
      });
    }

    supplier.currentBalance = newBalance;
    supplier.updatedBy = req.user._id;
    
    // Add to notes if provided
    if (notes) {
      supplier.notes = supplier.notes 
        ? `${supplier.notes}\n${new Date().toISOString()}: ${notes}`
        : `${new Date().toISOString()}: ${notes}`;
    }

    await supplier.save();

    res.status(200).json({
      success: true,
      message: `Supplier balance ${operation === 'add' ? 'increased' : 'decreased'} successfully`,
      data: {
        currentBalance: supplier.currentBalance,
        creditLimit: supplier.creditLimit,
        availableCredit: supplier.creditLimit + supplier.currentBalance,
        status: supplier.status
      }
    });

  } catch (error) {
    console.error('Update supplier balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Update supplier status
 * @route   PATCH /api/suppliers/:id/status
 * @access  Private (Admin/Super Admin)
 */
export const updateSupplierStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID format'
      });
    }

    // Validate status
    const validStatuses = ['active', 'inactive', 'blacklisted'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    // Find supplier
    const supplier = await Supplier.findById(id);
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Check if trying to blacklist with outstanding balance
    if (status === 'blacklisted' && supplier.currentBalance > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot blacklist supplier with outstanding balance',
        currentBalance: supplier.currentBalance
      });
    }

    const oldStatus = supplier.status;
    supplier.status = status;
    supplier.updatedBy = req.user._id;
    
    // Add reason to notes
    if (reason) {
      supplier.notes = supplier.notes 
        ? `${supplier.notes}\n${new Date().toISOString()}: Status changed from ${oldStatus} to ${status}. Reason: ${reason}`
        : `${new Date().toISOString()}: Status changed from ${oldStatus} to ${status}. Reason: ${reason}`;
    }

    await supplier.save();

    res.status(200).json({
      success: true,
      message: `Supplier status updated to ${status}`,
      data: {
        status: supplier.status,
        name: supplier.name,
        companyName: supplier.companyName,
        previousStatus: oldStatus
      }
    });

  } catch (error) {
    console.error('Update supplier status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Delete supplier (soft delete - mark as inactive)
 * @route   DELETE /api/suppliers/:id
 * @access  Private (Admin/Super Admin)
 */
export const deleteSupplier = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID format'
      });
    }

    const supplier = await Supplier.findById(id);
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Check if supplier has outstanding balance
    if (supplier.currentBalance > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete supplier with outstanding balance',
        currentBalance: supplier.currentBalance
      });
    }

    // Soft delete by marking as inactive
    supplier.status = 'inactive';
    supplier.updatedBy = req.user._id;
    
    // Add deletion note
    supplier.notes = supplier.notes 
      ? `${supplier.notes}\n${new Date().toISOString()}: Supplier marked as inactive (deleted)`
      : `${new Date().toISOString()}: Supplier marked as inactive (deleted)`;

    await supplier.save();

    res.status(200).json({
      success: true,
      message: 'Supplier marked as inactive successfully',
      data: {
        name: supplier.name,
        companyName: supplier.companyName,
        status: supplier.status
      }
    });

  } catch (error) {
    console.error('Delete supplier error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Add contact person to supplier
 * @route   POST /api/suppliers/:id/contact-persons
 * @access  Private (Admin/Super Admin)
 */
export const addContactPerson = async (req, res) => {
  try {
    const { id } = req.params;
    const contactPerson = req.body;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID format'
      });
    }

    // Validate contact person
    if (!contactPerson.name || !contactPerson.phone) {
      return res.status(400).json({
        success: false,
        message: 'Contact person name and phone are required'
      });
    }

    const supplier = await Supplier.findById(id);
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }

    // Add contact person
    supplier.contactPersons.push({
      ...contactPerson,
      isPrimary: contactPerson.isPrimary || false
    });

    // If this is marked as primary, unmark others
    if (contactPerson.isPrimary) {
      supplier.contactPersons.forEach(person => {
        if (person._id !== contactPerson._id) {
          person.isPrimary = false;
        }
      });
    }

    supplier.updatedBy = req.user._id;
    await supplier.save();

    res.status(200).json({
      success: true,
      message: 'Contact person added successfully',
      data: {
        contactPersons: supplier.contactPersons
      }
    });

  } catch (error) {
    console.error('Add contact person error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get supplier statistics
 * @route   GET /api/suppliers/stats/overview
 * @access  Private (Admin/Super Admin)
 */
export const getSupplierStats = async (req, res) => {
  try {
    const stats = await Supplier.aggregate([
      {
        $group: {
          _id: null,
          totalSuppliers: { $sum: 1 },
          activeSuppliers: { 
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          },
          totalCreditLimit: { $sum: '$creditLimit' },
          totalCurrentBalance: { $sum: '$currentBalance' },
          avgRating: { $avg: '$rating' }
        }
      },
      {
        $project: {
          _id: 0,
          totalSuppliers: 1,
          activeSuppliers: 1,
          inactiveSuppliers: { $subtract: ['$totalSuppliers', '$activeSuppliers'] },
          totalCreditLimit: 1,
          totalCurrentBalance: 1,
          totalAvailableCredit: { $subtract: ['$totalCreditLimit', '$totalCurrentBalance'] },
          avgRating: { $round: ['$avgRating', 2] }
        }
      }
    ]);

    // Get suppliers by category
    const categoryStats = await Supplier.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalCreditLimit: { $sum: '$creditLimit' },
          totalCurrentBalance: { $sum: '$currentBalance' },
          avgRating: { $avg: '$rating' }
        }
      },
      {
        $project: {
          category: '$_id',
          count: 1,
          totalCreditLimit: 1,
          totalCurrentBalance: 1,
          availableCredit: { $subtract: ['$totalCreditLimit', '$totalCurrentBalance'] },
          avgRating: { $round: ['$avgRating', 2] },
          _id: 0
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Get top suppliers by credit limit
    const topSuppliersByCredit = await Supplier.find({ status: 'active' })
      .select('name companyName creditLimit currentBalance rating')
      .sort({ creditLimit: -1 })
      .limit(5)
      .lean();

    // Get suppliers with high balance (>80% of credit limit)
    const highBalanceSuppliers = await Supplier.find({
      status: 'active',
      creditLimit: { $gt: 0 }
    })
    .select('name companyName creditLimit currentBalance')
    .lean()
    .then(suppliers => 
      suppliers.map(s => ({
        ...s,
        utilizationPercentage: Math.round((s.currentBalance / s.creditLimit) * 100)
      }))
      .filter(s => s.utilizationPercentage > 80)
      .sort((a, b) => b.utilizationPercentage - a.utilizationPercentage)
      .slice(0, 5)
    );

    res.status(200).json({
      success: true,
      message: 'Supplier statistics retrieved successfully',
      data: {
        overview: stats[0] || {
          totalSuppliers: 0,
          activeSuppliers: 0,
          inactiveSuppliers: 0,
          totalCreditLimit: 0,
          totalCurrentBalance: 0,
          totalAvailableCredit: 0,
          avgRating: 0
        },
        byCategory: categoryStats,
        topSuppliersByCredit: topSuppliersByCredit,
        alerts: {
          highBalanceSuppliers: highBalanceSuppliers
        }
      }
    });

  } catch (error) {
    console.error('Get supplier stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get suppliers for dropdown/select options
 * @route   GET /api/suppliers/options
 * @access  Private
 */
export const getSupplierOptions = async (req, res) => {
  try {
    const { activeOnly = true, category } = req.query;

    const query = {};
    if (activeOnly === 'true') {
      query.status = 'active';
    }
    if (category) {
      query.category = category;
    }

    const suppliers = await Supplier.find(query)
      .select('name companyName phone email category rating status')
      .sort({ name: 1 })
      .lean()
      .then(suppliers => 
        suppliers.map(s => ({
          value: s._id,
          label: `${s.name} - ${s.companyName}`,
          companyName: s.companyName,
          phone: s.phone,
          email: s.email,
          category: s.category,
          rating: s.rating,
          status: s.status
        }))
      );

    res.status(200).json({
      success: true,
      message: 'Supplier options retrieved successfully',
      data: suppliers
    });

  } catch (error) {
    console.error('Get supplier options error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Search suppliers by various criteria
 * @route   GET /api/suppliers/search/advanced
 * @access  Private
 */
export const searchSuppliers = async (req, res) => {
  try {
    const {
      name,
      companyName,
      phone,
      email,
      gstNumber,
      category,
      state,
      city,
      minRating,
      hasBankDetails
    } = req.query;

    const query = {};

    if (name) query.name = { $regex: name, $options: 'i' };
    if (companyName) query.companyName = { $regex: companyName, $options: 'i' };
    if (phone) query.phone = { $regex: phone, $options: 'i' };
    if (email) query.email = { $regex: email, $options: 'i' };
    if (gstNumber) query.gstNumber = gstNumber.toUpperCase();
    if (category) query.category = category;
    if (state) query['address.state'] = { $regex: state, $options: 'i' };
    if (city) query['address.city'] = { $regex: city, $options: 'i' };
    if (minRating) query.rating = { $gte: Number(minRating) };
    
    if (hasBankDetails === 'true') {
      query.$and = [
        { bankName: { $ne: null, $ne: '' } },
        { bankAccountNumber: { $ne: null, $ne: '' } },
        { bankIFSCCode: { $ne: null, $ne: '' } }
      ];
    }

    const suppliers = await Supplier.find(query)
      .select('name companyName phone email gstNumber category rating status address')
      .sort({ name: 1 })
      .limit(50)
      .lean();

    res.status(200).json({
      success: true,
      message: 'Suppliers search completed',
      data: suppliers,
      count: suppliers.length
    });

  } catch (error) {
    console.error('Search suppliers error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};