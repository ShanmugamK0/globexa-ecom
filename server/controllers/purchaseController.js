// controllers/purchaseController.js
import mongoose from 'mongoose';
import { Purchase } from '../models/purchaseModel.js';
import { Supplier } from '../models/supplierModel.js';
import { Product } from '../models/productModel.js';
import { Warehouse } from '../models/warehouseModel.js';
import { Tax } from '../models/taxModel.js';
import { Discount } from '../models/discountModel.js';

const generatePurchaseOrderNumber = async () => {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  
  const lastPurchase = await Purchase.findOne({
    purchaseOrderNumber: new RegExp(`^PO-${year}${month}`)
  }).sort({ purchaseOrderNumber: -1 });
  
  let sequence = 1;
  if (lastPurchase && lastPurchase.purchaseOrderNumber) {
    const lastSequence = parseInt(lastPurchase.purchaseOrderNumber.split('-')[2]);
    sequence = lastSequence + 1;
  }
  
  return `PO-${year}${month}-${String(sequence).padStart(4, '0')}`;
};

// Helper function to add stock to products
const addStockToProductsHelper = async (purchase, userId) => {
  const stockUpdates = [];
  
  for (const item of purchase.items) {
    if (item.receivedQuantity <= 0) continue;

    if (item.productType === 'simple') {
      const product = await Product.findById(item.productId);
      if (!product) {
        throw new Error(`Product not found: ${item.productId}`);
      }

      const newStock = (product.stockQuantity || 0) + item.receivedQuantity;
      
      await Product.findByIdAndUpdate(
        item.productId,
        { 
          stockQuantity: newStock,
          stockStatus: newStock > 0 ? 'in_stock' : 'out_of_stock',
          lastRestockDate: new Date(),
          updatedBy: userId
        }
      );

      if (item.warehouse || purchase.warehouse) {
        const warehouseId = item.warehouse || purchase.warehouse;
        const warehouse = await Warehouse.findById(warehouseId);
        if (warehouse) {
          warehouse.currentOccupancy += item.receivedQuantity;
          if (warehouse.capacity) {
            warehouse.occupancyPercentage = Math.round((warehouse.currentOccupancy / warehouse.capacity) * 100);
          }
          warehouse.updatedBy = userId;
          await warehouse.save();
        }
      }

      stockUpdates.push({
        productId: item.productId,
        productName: item.productName,
        type: 'simple',
        quantityAdded: item.receivedQuantity,
        newStock: newStock,
        warehouse: item.warehouse || purchase.warehouse
      });

      item.stockAfterPurchase = newStock;

    } else if (item.productType === 'variable' && item.variantSku) {
      const product = await Product.findById(item.productId);
      if (!product) {
        throw new Error(`Product not found: ${item.productId}`);
      }

      const variantIndex = product.variants.findIndex(
        v => v.variantSku === item.variantSku
      );

      if (variantIndex === -1) {
        throw new Error(`Variant not found: ${item.variantSku}`);
      }

      const variant = product.variants[variantIndex];
      const currentVariantStock = variant.stockQuantity || 0;
      const newVariantStock = currentVariantStock + item.receivedQuantity;

      await Product.findOneAndUpdate(
        { 
          _id: item.productId,
          'variants.variantSku': item.variantSku 
        },
        { 
          $set: { 
            'variants.$.stockQuantity': newVariantStock,
            'variants.$.updatedAt': new Date()
          }
        }
      );

      const updatedProduct = await Product.findById(item.productId);
      const productTotalStock = updatedProduct.variants.reduce(
        (sum, v) => sum + (v.stockQuantity || 0),
        0
      );

      await Product.findByIdAndUpdate(
        item.productId,
        { 
          stockQuantity: productTotalStock,
          stockStatus: productTotalStock > 0 ? 'in_stock' : 'out_of_stock',
          lastRestockDate: new Date(),
          updatedBy: userId
        }
      );

      if (item.warehouse || purchase.warehouse) {
        const warehouseId = item.warehouse || purchase.warehouse;
        const warehouse = await Warehouse.findById(warehouseId);
        if (warehouse) {
          warehouse.currentOccupancy += item.receivedQuantity;
          if (warehouse.capacity) {
            warehouse.occupancyPercentage = Math.round((warehouse.currentOccupancy / warehouse.capacity) * 100);
          }
          warehouse.updatedBy = userId;
          await warehouse.save();
        }
      }

      stockUpdates.push({
        productId: item.productId,
        productName: item.productName,
        variantSku: item.variantSku,
        variantName: item.variantName,
        type: 'variable',
        quantityAdded: item.receivedQuantity,
        oldVariantStock: currentVariantStock,
        newVariantStock: newVariantStock,
        productTotalStock: productTotalStock,
        warehouse: item.warehouse || purchase.warehouse
      });

      item.stockAfterPurchase = newVariantStock;
    }

    item.status = 'received';
  }

  return stockUpdates;
};

/**
 * @desc    Create a new purchase order
 * @route   POST /api/purchases
 * @access  Private (Admin/Super Admin)
 */
export const createPurchase = async (req, res) => {
  try {
    const {
      supplier,
      purchaseDate,
      expectedDeliveryDate,
      items,
      discount,
      taxAmount,
      shippingCharges,
      otherCharges,
      paymentMethod,
      paymentTerms,
      paymentDueDate,
      shippingMethod,
      trackingNumber,
      shippingAddress,
      warehouse,
      notes,
      internalNotes,
      termsConditions,
      attachments,
      addToStockImmediately = false,
      autoApprove = false
    } = req.body;

    if (!supplier || !purchaseDate || !items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Supplier, purchase date, and items are required'
      });
    }

    const supplierExists = await Supplier.findById(supplier);
    if (!supplierExists || supplierExists.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Invalid or inactive supplier'
      });
    }

    if (warehouse) {
      const warehouseExists = await Warehouse.findById(warehouse);
      if (!warehouseExists || !warehouseExists.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or inactive warehouse'
        });
      }
    }

    const validatedItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(400).json({
          success: false,
          message: `Product not found: ${item.productId}`
        });
      }

      if (product.productType === 'variable') {
        if (!item.variantSku) {
          return res.status(400).json({
            success: false,
            message: `Variant SKU required for variable product: ${product.title}`
          });
        }

        const variant = product.variants.find(v => v.variantSku === item.variantSku);
        if (!variant) {
          return res.status(400).json({
            success: false,
            message: `Variant not found: ${item.variantSku}`
          });
        }

        item.variantName = variant.variantName;
      }

      if (!item.quantity || item.quantity <= 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid quantity for product: ${product.title}`
        });
      }

      if (!item.purchasePrice || item.purchasePrice < 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid purchase price for product: ${product.title}`
        });
      }

      const receivedQuantity = addToStockImmediately ? item.quantity : 0;
      const itemTotal = item.quantity * item.purchasePrice;
      subtotal += itemTotal;

      validatedItems.push({
        productId: item.productId,
        variantSku: item.variantSku,
        productName: product.title,
        variantName: item.variantName || '',
        productType: product.productType,
        hsnCode: product.hsnCode || '',
        quantity: item.quantity,
        receivedQuantity: receivedQuantity,
        purchasePrice: item.purchasePrice,
        sellingPrice: item.sellingPrice || product.sellingPrice,
        mrp: item.mrp || product.compareAtPrice || product.basePrice,
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate,
        manufacturerDate: item.manufacturerDate,
        warehouse: item.warehouse || warehouse,
        serialNumbers: item.serialNumbers || [],
        notes: item.notes,
        status: addToStockImmediately ? 'received' : 'pending'
      });
    }

    let discountAmount = discount || 0;
    if (discount) {
      const discountObj = await Discount.findById(discount);
      if (!discountObj || !discountObj.isValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired discount'
        });
      }
    }

    const calculatedTaxAmount = taxAmount || 0;
    const calculatedShippingCharges = shippingCharges || 0;
    const calculatedOtherCharges = otherCharges || 0;
    
    const totalAmount = subtotal - discountAmount + calculatedTaxAmount + 
                       calculatedShippingCharges + calculatedOtherCharges;

    const purchaseOrderNumber = await generatePurchaseOrderNumber();
    
    let initialStatus = 'draft';
    if (autoApprove) {
      initialStatus = 'ordered';
    }
    if (addToStockImmediately) {
      initialStatus = 'received';
    }

    const purchase = new Purchase({
      supplier,
      purchaseOrderNumber,
      supplierName: supplierExists.companyName,
      purchaseDate: new Date(purchaseDate),
      expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : null,
      items: validatedItems,
      subtotal,
      discountAmount,
      taxAmount: calculatedTaxAmount,
      shippingCharges: calculatedShippingCharges,
      otherCharges: calculatedOtherCharges,
      totalAmount,
      amountDue: totalAmount,
      currency: 'INR',
      paymentMethod: paymentMethod || 'bank_transfer',
      paymentTerms: paymentTerms || 'Net 30',
      paymentDueDate: paymentDueDate ? new Date(paymentDueDate) : null,
      shippingMethod,
      trackingNumber,
      shippingAddress: shippingAddress || {},
      warehouse,
      notes,
      internalNotes,
      termsConditions,
      attachments: attachments || [],
      createdBy: req.user._id,
      updatedBy: req.user._id,
      status: initialStatus,
      ...(autoApprove && {
        approvedBy: req.user._id,
        approvedAt: new Date()
      }),
      ...(addToStockImmediately && {
        actualDeliveryDate: new Date(),
        stockUpdated: false,
        stockUpdateDate: null
      })
    });

    await purchase.save();

    supplierExists.currentBalance += totalAmount;
    await supplierExists.save();

    let stockUpdates = [];
    if (addToStockImmediately) {
      try {
        stockUpdates = await addStockToProductsHelper(purchase, req.user._id);
        
        purchase.stockUpdated = true;
        purchase.stockUpdateDate = new Date();
        await purchase.save();
        
      } catch (stockError) {
        console.error('Error adding stock immediately:', stockError);
        purchase.status = 'error';
        purchase.internalNotes = `Failed to add stock: ${stockError.message}`;
        await purchase.save();
        
        return res.status(500).json({
          success: false,
          message: 'Purchase created but failed to add stock',
          error: stockError.message,
          data: purchase
        });
      }
    }

    await purchase.populate([
      { path: 'supplier', select: 'name companyName phone email' },
      { path: 'warehouse', select: 'name code' },
      { path: 'createdBy', select: 'firstName lastName email' },
      { path: 'updatedBy', select: 'firstName lastName email' },
      { 
        path: 'items.productId', 
        select: 'title mainSku productType',
        populate: {
          path: 'variants',
          match: { variantSku: { $in: purchase.items.map(item => item.variantSku).filter(Boolean) } }
        }
      }
    ]);

    const responseMessage = addToStockImmediately 
      ? 'Purchase order created and stock added immediately' 
      : 'Purchase order created successfully';

    res.status(201).json({
      success: true,
      message: responseMessage,
      data: {
        ...purchase.toObject(),
        ...(addToStockImmediately && { stockUpdates })
      }
    });

  } catch (error) {
    console.error('Create purchase error:', error);
    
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
 * @desc    Create purchase and add stock immediately
 * @route   POST /api/purchases/create-with-stock
 * @access  Private (Admin/Super Admin)
 */
export const createPurchaseWithStock = async (req, res) => {
  try {
    req.body.addToStockImmediately = true;
    req.body.autoApprove = true;
    
    return createPurchase(req, res);
    
  } catch (error) {
    console.error('Create purchase with stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Quick purchase with immediate stock
 * @route   POST /api/purchases/quick
 * @access  Private (Admin/Super Admin)
 */
export const quickPurchase = async (req, res) => {
  try {
    const {
      supplier,
      items,
      warehouse,
      notes
    } = req.body;

    if (!supplier || !items || items.length === 0 || !warehouse) {
      return res.status(400).json({
        success: false,
        message: 'Supplier, items, and warehouse are required'
      });
    }

    const purchaseData = {
      supplier,
      purchaseDate: new Date().toISOString().split('T')[0],
      items,
      warehouse,
      notes,
      addToStockImmediately: true,
      autoApprove: true
    };

    const mockReq = {
      body: purchaseData,
      user: req.user
    };

    return createPurchase(mockReq, res);

  } catch (error) {
    console.error('Quick purchase error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Bulk create purchases
 * @route   POST /api/purchases/bulk
 * @access  Private (Admin/Super Admin)
 */
export const bulkCreatePurchases = async (req, res) => {
  try {
    const { purchases, addToStockImmediately = false } = req.body;

    if (!purchases || !Array.isArray(purchases) || purchases.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Purchases array is required'
      });
    }

    if (purchases.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Maximum 100 purchases per batch'
      });
    }

    const results = {
      success: [],
      failed: []
    };

    for (const purchaseData of purchases) {
      try {
        const mockReq = {
          body: {
            ...purchaseData,
            addToStockImmediately
          },
          user: req.user
        };

        let resultData;
        const mockRes = {
          status: () => mockRes,
          json: (data) => {
            resultData = data;
          }
        };

        await createPurchase(mockReq, mockRes);

        if (resultData && resultData.success) {
          results.success.push({
            purchaseOrderNumber: resultData.data.purchaseOrderNumber,
            id: resultData.data._id,
            totalAmount: resultData.data.totalAmount
          });
        } else {
          results.failed.push({
            data: purchaseData,
            error: resultData?.message || 'Unknown error'
          });
        }

      } catch (error) {
        results.failed.push({
          data: purchaseData,
          error: error.message
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `Processed ${purchases.length} purchases`,
      data: results
    });

  } catch (error) {
    console.error('Bulk create purchases error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get all purchases with pagination and filtering
 * @route   GET /api/purchases
 * @access  Private
 */
export const getAllPurchases = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      sortBy = 'purchaseDate',
      sortOrder = 'desc',
      search,
      status,
      paymentStatus,
      supplier,
      warehouse,
      startDate,
      endDate,
      minAmount,
      maxAmount
    } = req.query;

    const query = { isDeleted: false };

    if (search) {
      query.$or = [
        { purchaseOrderNumber: { $regex: search, $options: 'i' } },
        { referenceNumber: { $regex: search, $options: 'i' } },
        { 'supplierName': { $regex: search, $options: 'i' } }
      ];
    }

    if (status) {
      query.status = status;
    }

    if (paymentStatus) {
      query.paymentStatus = paymentStatus;
    }

    if (supplier) {
      query.supplier = supplier;
    }

    if (warehouse) {
      query.warehouse = warehouse;
    }

    if (startDate || endDate) {
      query.purchaseDate = {};
      if (startDate) query.purchaseDate.$gte = new Date(startDate);
      if (endDate) query.purchaseDate.$lte = new Date(endDate);
    }

    if (minAmount || maxAmount) {
      query.totalAmount = {};
      if (minAmount) query.totalAmount.$gte = Number(minAmount);
      if (maxAmount) query.totalAmount.$lte = Number(maxAmount);
    }

    const skip = (Number(page) - 1) * Number(limit);
    
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const [purchases, total] = await Promise.all([
      Purchase.find(query)
        .populate([
          { path: 'supplier', select: 'name companyName' },
          { path: 'warehouse', select: 'name code' },
          { path: 'createdBy', select: 'firstName lastName' }
        ])
        .sort(sort)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Purchase.countDocuments(query)
    ]);

    const totalPages = Math.ceil(total / limit);
    const currentPage = Number(page);

    const purchasesWithVirtuals = purchases.map(purchase => ({
      ...purchase,
      totalItems: purchase.items.reduce((sum, item) => sum + item.quantity, 0),
      totalReceivedItems: purchase.items.reduce((sum, item) => sum + (item.receivedQuantity || 0), 0),
      receiptProgress: purchase.items.reduce((sum, item) => sum + item.quantity, 0) > 0
        ? Math.round((purchase.items.reduce((sum, item) => sum + (item.receivedQuantity || 0), 0) / 
                     purchase.items.reduce((sum, item) => sum + item.quantity, 0)) * 100)
        : 0,
      paymentProgress: purchase.totalAmount > 0
        ? Math.round((purchase.amountPaid / purchase.totalAmount) * 100)
        : 0
    }));

    res.status(200).json({
      success: true,
      message: 'Purchases retrieved successfully',
      data: purchasesWithVirtuals,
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
    console.error('Get all purchases error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get purchase by ID
 * @route   GET /api/purchases/:id
 * @access  Private
 */
export const getPurchaseById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase ID format'
      });
    }

    const purchase = await Purchase.findById(id)
      .populate([
        { path: 'supplier', select: 'name companyName phone email gstNumber address' },
        { path: 'warehouse', select: 'name code address' },
        { path: 'createdBy', select: 'firstName lastName email' },
        { path: 'updatedBy', select: 'firstName lastName email' },
        { path: 'approvedBy', select: 'firstName lastName email' },
        { 
          path: 'items.productId', 
          select: 'title mainSku productType categoryAttributes variants images',
          populate: {
            path: 'variants',
            match: { variantSku: { $in: [] } }
          }
        }
      ]);

    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    purchase.items = purchase.items.map(item => {
      if (item.productId && item.productId.variants) {
        const variant = item.productId.variants.find(v => v.variantSku === item.variantSku);
        item.productId.variants = variant ? [variant] : [];
      }
      return item;
    });

    res.status(200).json({
      success: true,
      message: 'Purchase retrieved successfully',
      data: purchase
    });

  } catch (error) {
    console.error('Get purchase by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get purchase by purchase order number
 * @route   GET /api/purchases/order/:orderNumber
 * @access  Private
 */
export const getPurchaseByOrderNumber = async (req, res) => {
  try {
    const { orderNumber } = req.params;

    const purchase = await Purchase.findOne({ 
      purchaseOrderNumber: orderNumber.toUpperCase() 
    })
      .populate([
        { path: 'supplier', select: 'name companyName phone email' },
        { path: 'warehouse', select: 'name code' },
        { path: 'createdBy', select: 'firstName lastName' }
      ]);

    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Purchase retrieved successfully',
      data: purchase
    });

  } catch (error) {
    console.error('Get purchase by order number error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Update purchase order
 * @route   PUT /api/purchases/:id
 * @access  Private (Admin/Super Admin)
 */
export const updatePurchase = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase ID format'
      });
    }

    const purchase = await Purchase.findById(id);
    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    if (!['draft', 'pending'].includes(purchase.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot update purchase in ${purchase.status} status`
      });
    }

    if (updateData.supplier) {
      const supplierExists = await Supplier.findById(updateData.supplier);
      if (!supplierExists || supplierExists.status !== 'active') {
        return res.status(400).json({
          success: false,
          message: 'Invalid or inactive supplier'
        });
      }
      updateData.supplierName = supplierExists.companyName;
    }

    if (updateData.warehouse) {
      const warehouseExists = await Warehouse.findById(updateData.warehouse);
      if (!warehouseExists || !warehouseExists.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or inactive warehouse'
        });
      }
    }

    if (updateData.items) {
      const validatedItems = [];
      let subtotal = 0;

      for (const item of updateData.items) {
        const product = await Product.findById(item.productId);
        if (!product) {
          return res.status(400).json({
            success: false,
            message: `Product not found: ${item.productId}`
          });
        }

        if (product.productType === 'variable') {
          if (!item.variantSku) {
            return res.status(400).json({
              success: false,
              message: `Variant SKU required for variable product: ${product.title}`
            });
          }

          const variant = product.variants.find(v => v.variantSku === item.variantSku);
          if (!variant) {
            return res.status(400).json({
              success: false,
              message: `Variant not found: ${item.variantSku}`
            });
          }

          item.variantName = variant.variantName;
        }

        if (!item.quantity || item.quantity <= 0) {
          return res.status(400).json({
            success: false,
            message: `Invalid quantity for product: ${product.title}`
          });
        }

        if (!item.purchasePrice || item.purchasePrice < 0) {
          return res.status(400).json({
            success: false,
            message: `Invalid purchase price for product: ${product.title}`
          });
        }

        const itemTotal = item.quantity * item.purchasePrice;
        subtotal += itemTotal;

        validatedItems.push({
          productId: item.productId,
          variantSku: item.variantSku,
          productName: product.title,
          variantName: item.variantName || '',
          productType: product.productType,
          hsnCode: product.hsnCode || '',
          quantity: item.quantity,
          purchasePrice: item.purchasePrice,
          sellingPrice: item.sellingPrice || product.sellingPrice,
          mrp: item.mrp || product.compareAtPrice || product.basePrice,
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate,
          manufacturerDate: item.manufacturerDate,
          warehouse: item.warehouse || purchase.warehouse,
          serialNumbers: item.serialNumbers || [],
          notes: item.notes,
          status: 'pending'
        });
      }

      purchase.items = validatedItems;
      purchase.subtotal = subtotal;
      
      purchase.totalAmount = subtotal - (updateData.discountAmount || purchase.discountAmount) + 
                            (updateData.taxAmount || purchase.taxAmount) + 
                            (updateData.shippingCharges || purchase.shippingCharges) + 
                            (updateData.otherCharges || purchase.otherCharges);
      
      purchase.amountDue = purchase.totalAmount - purchase.amountPaid;
    }

    const allowedFields = [
      'purchaseDate', 'expectedDeliveryDate', 'supplier', 'supplierName',
      'supplierInvoiceNumber', 'supplierInvoiceDate', 'discountAmount',
      'taxAmount', 'shippingCharges', 'otherCharges', 'paymentMethod',
      'paymentTerms', 'paymentDueDate', 'shippingMethod', 'trackingNumber',
      'shippingAddress', 'warehouse', 'notes', 'internalNotes',
      'termsConditions', 'attachments', 'status'
    ];

    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        purchase[field] = updateData[field];
      }
    });

    if (updateData.discountAmount !== undefined || updateData.taxAmount !== undefined ||
        updateData.shippingCharges !== undefined || updateData.otherCharges !== undefined) {
      purchase.totalAmount = purchase.subtotal - purchase.discountAmount + 
                            purchase.taxAmount + purchase.shippingCharges + 
                            purchase.otherCharges;
      purchase.amountDue = purchase.totalAmount - purchase.amountPaid;
    }

    purchase.updatedBy = req.user._id;
    purchase.updatedAt = new Date();

    await purchase.save();

    if (updateData.supplier || updateData.items) {
      const oldSupplier = await Supplier.findById(purchase.supplier);
      if (oldSupplier) {
        oldSupplier.currentBalance -= purchase.totalAmount;
        await oldSupplier.save();
      }

      const newSupplier = await Supplier.findById(purchase.supplier);
      if (newSupplier) {
        newSupplier.currentBalance += purchase.totalAmount;
        await newSupplier.save();
      }
    }

    await purchase.populate([
      { path: 'supplier', select: 'name companyName phone email' },
      { path: 'warehouse', select: 'name code' },
      { path: 'createdBy', select: 'firstName lastName email' },
      { path: 'updatedBy', select: 'firstName lastName email' }
    ]);

    res.status(200).json({
      success: true,
      message: 'Purchase updated successfully',
      data: purchase
    });

  } catch (error) {
    console.error('Update purchase error:', error);
    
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
 * @desc    Receive purchase items
 * @route   PATCH /api/purchases/:id/receive
 * @access  Private (Admin/Super Admin)
 */
export const receivePurchaseItems = async (req, res) => {
  try {
    const { id } = req.params;
    const { receivedItems } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase ID format'
      });
    }

    if (!receivedItems || !Array.isArray(receivedItems) || receivedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Received items are required'
      });
    }

    const purchase = await Purchase.findById(id);
    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    if (!['ordered', 'partially_received'].includes(purchase.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot receive items for purchase in ${purchase.status} status`
      });
    }

    for (const receivedItem of receivedItems) {
      const item = purchase.items.id(receivedItem.itemId);
      if (!item) {
        return res.status(400).json({
          success: false,
          message: `Item not found: ${receivedItem.itemId}`
        });
      }

      const receivedQty = receivedItem.quantity || 0;
      if (receivedQty <= 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid quantity for item: ${item.productName}`
        });
      }

      const totalReceived = (item.receivedQuantity || 0) + receivedQty;
      
      if (totalReceived > item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Cannot receive more than ordered quantity for ${item.productName}. Ordered: ${item.quantity}, Already received: ${item.receivedQuantity || 0}, Trying to receive: ${receivedQty}`
        });
      }

      item.receivedQuantity = totalReceived;
      
      if (receivedItem.batchNumber) {
        item.batchNumber = receivedItem.batchNumber;
      }
      
      if (receivedItem.expiryDate) {
        item.expiryDate = new Date(receivedItem.expiryDate);
      }
      
      if (receivedItem.manufacturerDate) {
        item.manufacturerDate = new Date(receivedItem.manufacturerDate);
      }
      
      if (receivedItem.serialNumbers) {
        item.serialNumbers = receivedItem.serialNumbers;
      }
      
      if (receivedItem.notes) {
        item.notes = receivedItem.notes;
      }

      if (totalReceived === 0) {
        item.status = 'pending';
      } else if (totalReceived < item.quantity) {
        item.status = 'partial';
      } else {
        item.status = 'received';
      }
    }

    const allReceived = purchase.items.every(item => item.status === 'received');
    const anyReceived = purchase.items.some(item => item.status === 'received' || item.status === 'partial');
    const anyPending = purchase.items.some(item => item.status === 'pending');

    if (allReceived) {
      purchase.status = 'received';
      purchase.actualDeliveryDate = new Date();
    } else if (anyReceived) {
      purchase.status = 'partially_received';
      if (!purchase.actualDeliveryDate) {
        purchase.actualDeliveryDate = new Date();
      }
    } else if (anyPending) {
      purchase.status = 'ordered';
    }

    purchase.updatedBy = req.user._id;
    await purchase.save();

    res.status(200).json({
      success: true,
      message: 'Items received successfully',
      data: {
        status: purchase.status,
        items: purchase.items.map(item => ({
          productName: item.productName,
          ordered: item.quantity,
          received: item.receivedQuantity || 0,
          status: item.status
        }))
      }
    });

  } catch (error) {
    console.error('Receive purchase items error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Add stock to products from received purchase
 * @route   PATCH /api/purchases/:id/add-stock
 * @access  Private (Admin/Super Admin)
 */
export const addStockToProducts = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase ID format'
      });
    }

    const purchase = await Purchase.findById(id);
    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    if (purchase.status !== 'received' && purchase.status !== 'partially_received') {
      return res.status(400).json({
        success: false,
        message: `Cannot add stock for purchase in ${purchase.status} status`
      });
    }

    if (purchase.stockUpdated) {
      return res.status(400).json({
        success: false,
        message: 'Stock has already been updated for this purchase'
      });
    }

    const stockUpdates = await addStockToProductsHelper(purchase, req.user._id);

    purchase.stockUpdated = true;
    purchase.stockUpdateDate = new Date();
    purchase.updatedBy = req.user._id;

    await purchase.save();

    res.status(200).json({
      success: true,
      message: 'Stock added to products successfully',
      data: {
        purchaseOrderNumber: purchase.purchaseOrderNumber,
        stockUpdated: purchase.stockUpdated,
        stockUpdateDate: purchase.stockUpdateDate,
        itemsUpdated: purchase.items.filter(item => item.receivedQuantity > 0).length,
        stockUpdates: stockUpdates
      }
    });

  } catch (error) {
    console.error('Add stock to products error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Update purchase payment
 * @route   PATCH /api/purchases/:id/payment
 * @access  Private (Admin/Super Admin)
 */
export const updatePurchasePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, paymentMethod, reference, notes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase ID format'
      });
    }

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid payment amount is required'
      });
    }

    const purchase = await Purchase.findById(id);
    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    const newPaidAmount = purchase.amountPaid + amount;
    if (newPaidAmount > purchase.totalAmount) {
      return res.status(400).json({
        success: false,
        message: `Payment exceeds total amount. Amount due: ${purchase.amountDue}`
      });
    }

    purchase.amountPaid = newPaidAmount;
    purchase.amountDue = purchase.totalAmount - newPaidAmount;
    
    if (newPaidAmount === 0) {
      purchase.paymentStatus = 'pending';
    } else if (newPaidAmount < purchase.totalAmount) {
      purchase.paymentStatus = 'partial';
    } else {
      purchase.paymentStatus = 'paid';
    }

    if (paymentMethod) {
      purchase.paymentMethod = paymentMethod;
    }

    purchase.paymentTransactions = purchase.paymentTransactions || [];
    purchase.paymentTransactions.push({
      date: new Date(),
      amount: amount,
      paymentMethod: paymentMethod || purchase.paymentMethod,
      reference: reference,
      notes: notes,
      _id: false
    });

    const supplier = await Supplier.findById(purchase.supplier);
    if (supplier) {
      supplier.currentBalance -= amount;
      await supplier.save();
    }

    purchase.updatedBy = req.user._id;
    await purchase.save();

    res.status(200).json({
      success: true,
      message: 'Payment updated successfully',
      data: {
        amountPaid: purchase.amountPaid,
        amountDue: purchase.amountDue,
        paymentStatus: purchase.paymentStatus,
        supplierBalance: supplier ? supplier.currentBalance : 0
      }
    });

  } catch (error) {
    console.error('Update purchase payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Return purchase items
 * @route   PATCH /api/purchases/:id/return
 * @access  Private (Admin/Super Admin)
 */
export const returnPurchaseItems = async (req, res) => {
  try {
    const { id } = req.params;
    const { returnedItems } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase ID format'
      });
    }

    if (!returnedItems || !Array.isArray(returnedItems) || returnedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Returned items are required'
      });
    }

    const purchase = await Purchase.findById(id);
    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    for (const returnedItem of returnedItems) {
      const item = purchase.items.id(returnedItem.itemId);
      if (!item) {
        return res.status(400).json({
          success: false,
          message: `Item not found: ${returnedItem.itemId}`
        });
      }

      const returnQty = returnedItem.quantity || 0;
      if (returnQty <= 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid return quantity for item: ${item.productName}`
        });
      }

      const totalReturned = (item.returnedQuantity || 0) + returnQty;
      
      if (totalReturned > item.receivedQuantity) {
        return res.status(400).json({
          success: false,
          message: `Cannot return more than received quantity for ${item.productName}. Received: ${item.receivedQuantity || 0}, Already returned: ${item.returnedQuantity || 0}, Trying to return: ${returnQty}`
        });
      }

      item.returnedQuantity = totalReturned;
      item.returnDate = new Date();
      item.returnReason = returnedItem.reason || '';
      
      if (totalReturned > 0) {
        item.status = 'returned';
        
        if (item.stockAfterPurchase !== undefined) {
          if (item.productType === 'simple') {
            const product = await Product.findById(item.productId);
            if (product) {
              const newStock = Math.max((product.stockQuantity || 0) - returnQty, 0);
              await Product.updateOne(
                { _id: item.productId },
                { 
                  $set: { 
                    stockQuantity: newStock,
                    stockStatus: newStock > 0 ? 'in_stock' : 'out_of_stock'
                  }
                }
              );
            }
          } else if (item.productType === 'variable' && item.variantSku) {
            const product = await Product.findById(item.productId);
            if (product) {
              const variantIndex = product.variants.findIndex(
                v => v.variantSku === item.variantSku
              );
              
              if (variantIndex !== -1) {
                const variant = product.variants[variantIndex];
                const newVariantStock = Math.max((variant.stockQuantity || 0) - returnQty, 0);
                
                const updatePath = `variants.${variantIndex}.stockQuantity`;
                await Product.updateOne(
                  { _id: item.productId },
                  { $set: { [updatePath]: newVariantStock } }
                );
                
                const productTotalStock = product.variants.reduce(
                  (sum, v, idx) => sum + (idx === variantIndex ? newVariantStock : v.stockQuantity || 0),
                  0
                );
                
                await Product.updateOne(
                  { _id: item.productId },
                  { 
                    $set: { 
                      stockQuantity: productTotalStock,
                      stockStatus: productTotalStock > 0 ? 'in_stock' : 'out_of_stock'
                    }
                  }
                );
              }
            }
          }
          
          if (item.warehouse) {
            const warehouse = await Warehouse.findById(item.warehouse);
            if (warehouse) {
              warehouse.currentOccupancy = Math.max(warehouse.currentOccupancy - returnQty, 0);
              await warehouse.save();
            }
          }
        }
      }
    }

    purchase.updatedBy = req.user._id;
    await purchase.save();

    res.status(200).json({
      success: true,
      message: 'Items returned successfully',
      data: {
        items: purchase.items.map(item => ({
          productName: item.productName,
          received: item.receivedQuantity || 0,
          returned: item.returnedQuantity || 0,
          status: item.status
        }))
      }
    });

  } catch (error) {
    console.error('Return purchase items error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Update purchase status
 * @route   PATCH /api/purchases/:id/status
 * @access  Private (Admin/Super Admin)
 */
export const updatePurchaseStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase ID format'
      });
    }

    const validStatuses = ['draft', 'pending', 'ordered', 'partially_received', 'received', 'cancelled', 'closed'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const purchase = await Purchase.findById(id);
    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    const validTransitions = {
      'draft': ['pending', 'ordered', 'cancelled'],
      'pending': ['ordered', 'cancelled'],
      'ordered': ['partially_received', 'received', 'cancelled'],
      'partially_received': ['received', 'cancelled'],
      'received': ['closed'],
      'cancelled': ['draft'],
      'closed': []
    };

    if (!validTransitions[purchase.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${purchase.status} to ${status}`
      });
    }

    if (status === 'cancelled') {
      const supplier = await Supplier.findById(purchase.supplier);
      if (supplier) {
        supplier.currentBalance -= purchase.totalAmount;
        await supplier.save();
      }
    }

    const oldStatus = purchase.status;
    purchase.status = status;
    purchase.updatedBy = req.user._id;
    
    if (status === 'received' && !purchase.actualDeliveryDate) {
      purchase.actualDeliveryDate = new Date();
    }

    await purchase.save();

    res.status(200).json({
      success: true,
      message: `Purchase status updated to ${status}`,
      data: {
        purchaseOrderNumber: purchase.purchaseOrderNumber,
        previousStatus: oldStatus,
        newStatus: purchase.status
      }
    });

  } catch (error) {
    console.error('Update purchase status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Delete purchase (soft delete)
 * @route   DELETE /api/purchases/:id
 * @access  Private (Admin/Super Admin)
 */
export const deletePurchase = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase ID format'
      });
    }

    const purchase = await Purchase.findById(id);
    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    if (!['draft', 'cancelled'].includes(purchase.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete purchase in ${purchase.status} status`
      });
    }

    if (purchase.stockUpdated) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete purchase after stock has been added'
      });
    }

    const supplier = await Supplier.findById(purchase.supplier);
    if (supplier) {
      supplier.currentBalance -= purchase.totalAmount;
      await supplier.save();
    }

    purchase.isDeleted = true;
    purchase.updatedBy = req.user._id;
    await purchase.save();

    res.status(200).json({
      success: true,
      message: 'Purchase deleted successfully',
      data: {
        purchaseOrderNumber: purchase.purchaseOrderNumber,
        totalAmount: purchase.totalAmount
      }
    });

  } catch (error) {
    console.error('Delete purchase error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Approve/confirm purchase order
 * @route   PATCH /api/purchases/:id/approve
 * @access  Private (Admin/Super Admin)
 */
export const approvePurchase = async (req, res) => {
  try {
    const { id } = req.params;
    const { approve = true } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase ID format'
      });
    }

    const purchase = await Purchase.findById(id);
    if (!purchase || purchase.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    if (purchase.status !== 'draft' && purchase.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot approve purchase in ${purchase.status} status`
      });
    }

    const oldStatus = purchase.status;
    
    if (approve) {
      purchase.status = 'ordered';
      purchase.approvedBy = req.user._id;
      purchase.approvedAt = new Date();
      
      if (!purchase.expectedDeliveryDate) {
        purchase.expectedDeliveryDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      }
      
      if (!purchase.paymentDueDate) {
        purchase.paymentDueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      }
    } else {
      purchase.status = 'cancelled';
      purchase.cancelledBy = req.user._id;
      purchase.cancelledAt = new Date();
      
      const supplier = await Supplier.findById(purchase.supplier);
      if (supplier) {
        supplier.currentBalance -= purchase.totalAmount;
        await supplier.save();
      }
    }

    purchase.updatedBy = req.user._id;
    await purchase.save();

    res.status(200).json({
      success: true,
      message: `Purchase ${approve ? 'approved and moved to ordered' : 'cancelled'}`,
      data: {
        purchaseOrderNumber: purchase.purchaseOrderNumber,
        previousStatus: oldStatus,
        newStatus: purchase.status,
        approvedBy: approve ? req.user._id : undefined,
        approvedAt: approve ? purchase.approvedAt : undefined
      }
    });

  } catch (error) {
    console.error('Approve purchase error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get purchase statistics
 * @route   GET /api/purchases/stats/overview
 * @access  Private (Admin/Super Admin)
 */
export const getPurchaseStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const matchStage = { isDeleted: false };
    
    if (startDate || endDate) {
      matchStage.purchaseDate = {};
      if (startDate) matchStage.purchaseDate.$gte = new Date(startDate);
      if (endDate) matchStage.purchaseDate.$lte = new Date(endDate);
    }

    const stats = await Purchase.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalPurchases: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          amountPaid: { $sum: '$amountPaid' },
          amountDue: { $sum: '$amountDue' },
          draftPurchases: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } },
          pendingPurchases: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
          orderedPurchases: { $sum: { $cond: [{ $eq: ['$status', 'ordered'] }, 1, 0] } },
          receivedPurchases: { $sum: { $cond: [{ $eq: ['$status', 'received'] }, 1, 0] } },
          cancelledPurchases: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }
        }
      },
      {
        $project: {
          _id: 0,
          totalPurchases: 1,
          totalAmount: 1,
          amountPaid: 1,
          amountDue: 1,
          draftPurchases: 1,
          pendingPurchases: 1,
          orderedPurchases: 1,
          receivedPurchases: 1,
          cancelledPurchases: 1,
          completionRate: {
            $cond: [
              { $eq: ['$totalPurchases', 0] },
              0,
              { $multiply: [{ $divide: ['$receivedPurchases', '$totalPurchases'] }, 100] }
            ]
          },
          paymentRate: {
            $cond: [
              { $eq: ['$totalAmount', 0] },
              0,
              { $multiply: [{ $divide: ['$amountPaid', '$totalAmount'] }, 100] }
            ]
          }
        }
      }
    ]);

    const monthlyTrend = await Purchase.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            year: { $year: '$purchaseDate' },
            month: { $month: '$purchaseDate' }
          },
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          amountPaid: { $sum: '$amountPaid' }
        }
      },
      {
        $project: {
          _id: 0,
          year: '$_id.year',
          month: '$_id.month',
          count: 1,
          totalAmount: 1,
          amountPaid: 1,
          amountDue: { $subtract: ['$totalAmount', '$amountPaid'] }
        }
      },
      { $sort: { year: -1, month: -1 } },
      { $limit: 12 }
    ]);

    const topSuppliers = await Purchase.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$supplier',
          totalPurchases: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          amountDue: { $sum: '$amountDue' }
        }
      },
      { $sort: { totalAmount: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'suppliers',
          localField: '_id',
          foreignField: '_id',
          as: 'supplier'
        }
      },
      { $unwind: '$supplier' },
      {
        $project: {
          _id: 0,
          supplierId: '$_id',
          supplierName: '$supplier.companyName',
          totalPurchases: 1,
          totalAmount: 1,
          amountDue: 1
        }
      }
    ]);

    res.status(200).json({
      success: true,
      message: 'Purchase statistics retrieved successfully',
      data: {
        overview: stats[0] || {
          totalPurchases: 0,
          totalAmount: 0,
          amountPaid: 0,
          amountDue: 0,
          draftPurchases: 0,
          pendingPurchases: 0,
          orderedPurchases: 0,
          receivedPurchases: 0,
          cancelledPurchases: 0,
          completionRate: 0,
          paymentRate: 0
        },
        monthlyTrend: monthlyTrend,
        topSuppliers: topSuppliers
      }
    });

  } catch (error) {
    console.error('Get purchase stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get purchases by supplier
 * @route   GET /api/purchases/supplier/:supplierId
 * @access  Private
 */
export const getPurchasesBySupplier = async (req, res) => {
  try {
    const { supplierId } = req.params;
    const { 
      page = 1, 
      limit = 10,
      status,
      startDate,
      endDate
    } = req.query;

    if (!mongoose.Types.ObjectId.isValid(supplierId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID format'
      });
    }

    const query = { 
      supplier: supplierId,
      isDeleted: false 
    };

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.purchaseDate = {};
      if (startDate) query.purchaseDate.$gte = new Date(startDate);
      if (endDate) query.purchaseDate.$lte = new Date(endDate);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [purchases, total] = await Promise.all([
      Purchase.find(query)
        .select('purchaseOrderNumber purchaseDate totalAmount amountPaid amountDue status paymentStatus')
        .sort({ purchaseDate: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Purchase.countDocuments(query)
    ]);

    const totalPages = Math.ceil(total / limit);
    const currentPage = Number(page);

    const summary = await Purchase.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalPurchases: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          amountPaid: { $sum: '$amountPaid' },
          amountDue: { $sum: '$amountDue' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      message: 'Purchases by supplier retrieved successfully',
      data: {
        purchases: purchases,
        summary: summary[0] || {
          totalPurchases: 0,
          totalAmount: 0,
          amountPaid: 0,
          amountDue: 0
        }
      },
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
    console.error('Get purchases by supplier error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

/**
 * @desc    Get purchases by product
 * @route   GET /api/purchases/product/:productId
 * @access  Private
 */
export const getPurchasesByProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const { 
      page = 1, 
      limit = 10,
      variantSku
    } = req.query;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format'
      });
    }

    const query = { 
      'items.productId': productId,
      isDeleted: false 
    };

    if (variantSku) {
      query['items.variantSku'] = variantSku;
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [purchases, total] = await Promise.all([
      Purchase.find(query)
        .select('purchaseOrderNumber purchaseDate supplierName items')
        .sort({ purchaseDate: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Purchase.countDocuments(query)
    ]);

    const filteredPurchases = purchases.map(purchase => {
      const filteredItems = purchase.items.filter(item => 
        item.productId.toString() === productId && 
        (!variantSku || item.variantSku === variantSku)
      );
      return {
        ...purchase,
        items: filteredItems
      };
    });

    const totalPages = Math.ceil(total / limit);
    const currentPage = Number(page);

    res.status(200).json({
      success: true,
      message: 'Purchases by product retrieved successfully',
      data: filteredPurchases,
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
    console.error('Get purchases by product error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};