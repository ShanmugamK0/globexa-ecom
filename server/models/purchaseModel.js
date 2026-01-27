// models/purchaseModel.js
import mongoose from 'mongoose';

/* ======================================================
   PURCHASE ITEM SCHEMA
====================================================== */
const purchaseItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
    index: true
  },
  
  variantSku: {
    type: String,
    uppercase: true,
    trim: true,
    index: true
  },
  
  productName: {
    type: String,
    required: true,
    trim: true
  },
  
  variantName: {
    type: String,
    trim: true
  },
  
  productType: {
    type: String,
    enum: ['simple', 'variable'],
    required: true
  },
  
  hsnCode: {
    type: String,
    required: true
  },
  
  // Quantity purchased
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  
  // Purchase price (cost price)
  purchasePrice: {
    type: Number,
    required: true,
    min: 0
  },
  
  // Selling price (for reference)
  sellingPrice: {
    type: Number,
    min: 0
  },
  
  // MRP/Base price
  mrp: {
    type: Number,
    min: 0
  },
  
  // Tax information at purchase time
  taxRate: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Batch details (optional)
  batchNumber: {
    type: String,
    trim: true
  },
  
  expiryDate: {
    type: Date
  },
  
  manufacturerDate: {
    type: Date
  },
  
  // Location/warehouse
  warehouse: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Warehouse',
    index: true
  },
  
  // Stock status after this purchase
  stockAfterPurchase: {
    type: Number,
    min: 0
  },
  
  // Serial numbers (for high-value items)
  serialNumbers: [{
    type: String,
    trim: true
  }],
  
  // Notes specific to this item
  notes: {
    type: String,
    trim: true
  },
  
  // Status of this item
  status: {
    type: String,
    enum: ['pending', 'received', 'partial', 'returned', 'damaged', 'expired'],
    default: 'pending'
  },
  
  // Received quantity (for partial receipts)
  receivedQuantity: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Return information
  returnedQuantity: {
    type: Number,
    default: 0,
    min: 0
  },
  
  returnDate: {
    type: Date
  },
  
  returnReason: {
    type: String,
    trim: true
  }
}, { timestamps: true, _id: true });

/* ======================================================
   PURCHASE ORDER SCHEMA
====================================================== */
const purchaseSchema = new mongoose.Schema({
  // Purchase Information
  purchaseOrderNumber: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    index: true
  },
  
  referenceNumber: {
    type: String,
    trim: true,
    index: true
  },
  
  purchaseDate: {
    type: Date,
    required: true,
    index: true
  },
  
  expectedDeliveryDate: {
    type: Date,
    index: true
  },
  
  actualDeliveryDate: {
    type: Date
  },
  
  // Supplier Information
  supplier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier',
    required: true,
    index: true
  },
  
  supplierName: {
    type: String,
    required: true,
    trim: true
  },
  
  supplierInvoiceNumber: {
    type: String,
    trim: true
  },
  
  supplierInvoiceDate: {
    type: Date
  },
  
  // Items in this purchase
  items: [purchaseItemSchema],
  
  // Pricing Summary
  subtotal: {
    type: Number,
    required: true,
    min: 0
  },
  
  discountAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  taxAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  shippingCharges: {
    type: Number,
    default: 0,
    min: 0
  },
  
  otherCharges: {
    type: Number,
    default: 0,
    min: 0
  },
  
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  
  amountPaid: {
    type: Number,
    default: 0,
    min: 0
  },
  
  amountDue: {
    type: Number,
    default: 0,
    min: 0
  },
  
  currency: {
    type: String,
    enum: ['INR'],
    default: 'INR'
  },
  
  // Payment Information
  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'overdue'],
    default: 'pending',
    index: true
  },
  
  paymentMethod: {
    type: String,
    enum: ['cash', 'bank_transfer', 'cheque', 'credit_card', 'upi', 'other'],
    default: 'bank_transfer'
  },
  
  paymentTerms: {
    type: String,
    trim: true
  },
  
  paymentDueDate: {
    type: Date
  },
  
  // Purchase Status
  status: {
    type: String,
    enum: ['draft', 'pending', 'ordered', 'partially_received', 'received', 'cancelled', 'closed'],
    default: 'draft',
    index: true
  },
  
  // Shipping Information
  shippingMethod: {
    type: String,
    trim: true
  },
  
  trackingNumber: {
    type: String,
    trim: true
  },
  
  shippingAddress: {
    street: String,
    city: String,
    state: String,
    country: String,
    pincode: String,
    _id: false
  },
  
  // Warehouse/Location
  warehouse: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Warehouse',
    index: true
  },
  
  warehouseName: {
    type: String,
    trim: true
  },
  
  // Notes
  notes: {
    type: String,
    trim: true
  },
  
  internalNotes: {
    type: String,
    trim: true
  },
  
  termsConditions: {
    type: String,
    trim: true
  },
  
  // Attachments
  attachments: [{
    name: String,
    url: String,
    uploadedAt: Date,
    _id: false
  }],
  
  // Audit Trail
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  approvedAt: {
    type: Date
  },
  
  // Flags
  isDeleted: {
    type: Boolean,
    default: false,
    index: true
  },
  
  // Stock Update Tracking
  stockUpdated: {
    type: Boolean,
    default: false
  },
  
  stockUpdateDate: {
    type: Date
  }
  
}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

/* ======================================================
   VIRTUALS
====================================================== */

// Total items count
purchaseSchema.virtual('totalItems').get(function() {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

// Total received items count
purchaseSchema.virtual('totalReceivedItems').get(function() {
  return this.items.reduce((total, item) => total + (item.receivedQuantity || 0), 0);
});

// Total returned items count
purchaseSchema.virtual('totalReturnedItems').get(function() {
  return this.items.reduce((total, item) => total + (item.returnedQuantity || 0), 0);
});

// Purchase progress percentage
purchaseSchema.virtual('receiptProgress').get(function() {
  if (this.totalItems === 0) return 0;
  return Math.round((this.totalReceivedItems / this.totalItems) * 100);
});

// Payment progress percentage
purchaseSchema.virtual('paymentProgress').get(function() {
  if (this.totalAmount === 0) return 0;
  return Math.round((this.amountPaid / this.totalAmount) * 100);
});

// Check if purchase is overdue
purchaseSchema.virtual('isOverdue').get(function() {
  if (!this.paymentDueDate) return false;
  const now = new Date();
  return this.paymentStatus === 'pending' && now > this.paymentDueDate;
});

// Check if delivery is overdue
purchaseSchema.virtual('isDeliveryOverdue').get(function() {
  if (!this.expectedDeliveryDate) return false;
  const now = new Date();
  return now > this.expectedDeliveryDate && this.status !== 'received' && this.status !== 'cancelled';
});

// Days overdue
purchaseSchema.virtual('daysOverdue').get(function() {
  if (!this.isOverdue) return 0;
  const now = new Date();
  const diffTime = Math.abs(now - this.paymentDueDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

/* ======================================================
   METHODS
====================================================== */

// Method to add stock to products
purchaseSchema.methods.addStockToProducts = async function() {
  if (this.stockUpdated) {
    throw new Error('Stock has already been updated for this purchase');
  }

  if (this.status !== 'received') {
    throw new Error('Cannot add stock for non-received purchase');
  }

  const Product = mongoose.model('Product');
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();
    
    for (const item of this.items) {
      if (item.productType === 'simple') {
        // Update simple product stock
        const product = await Product.findById(item.productId).session(session);
        if (!product) {
          throw new Error(`Product not found: ${item.productId}`);
        }
        
        // Update stock quantity
        const newStock = product.stockQuantity + item.receivedQuantity;
        await Product.updateOne(
          { _id: item.productId },
          { 
            $set: { 
              stockQuantity: newStock,
              stockStatus: newStock > 0 ? 'in_stock' : 'out_of_stock'
            }
          },
          { session }
        );
        
        // Update item with stock after purchase
        item.stockAfterPurchase = newStock;
        
      } else if (item.productType === 'variable' && item.variantSku) {
        // Update variant stock
        const product = await Product.findById(item.productId).session(session);
        if (!product) {
          throw new Error(`Product not found: ${item.productId}`);
        }
        
        // Find variant
        const variantIndex = product.variants.findIndex(
          v => v.variantSku === item.variantSku
        );
        
        if (variantIndex === -1) {
          throw new Error(`Variant not found: ${item.variantSku}`);
        }
        
        // Update variant stock
        const variant = product.variants[variantIndex];
        const newStock = variant.stockQuantity + item.receivedQuantity;
        
        // Update variant in array
        const updatePath = `variants.${variantIndex}.stockQuantity`;
        await Product.updateOne(
          { _id: item.productId },
          { 
            $set: { 
              [updatePath]: newStock
            }
          },
          { session }
        );
        
        // Update product total stock
        const productTotalStock = product.variants.reduce(
          (sum, v, idx) => sum + (idx === variantIndex ? newStock : v.stockQuantity || 0),
          0
        );
        
        await Product.updateOne(
          { _id: item.productId },
          { 
            $set: { 
              stockQuantity: productTotalStock,
              stockStatus: productTotalStock > 0 ? 'in_stock' : 'out_of_stock'
            }
          },
          { session }
        );
        
        item.stockAfterPurchase = newStock;
      }
      
      // Save the updated item
      item.status = 'received';
    }
    
    // Mark purchase as stock updated
    this.stockUpdated = true;
    this.stockUpdateDate = new Date();
    
    await this.save({ session });
    await session.commitTransaction();
    
    return this;
    
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

// Method to receive items (partial or full)
purchaseSchema.methods.receiveItems = async function(receivedItems) {
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();
    
    for (const receivedItem of receivedItems) {
      const item = this.items.id(receivedItem.itemId);
      if (!item) {
        throw new Error(`Item not found: ${receivedItem.itemId}`);
      }
      
      const receivedQty = receivedItem.quantity || 0;
      const totalReceived = item.receivedQuantity + receivedQty;
      
      if (totalReceived > item.quantity) {
        throw new Error(`Cannot receive more than ordered quantity for item: ${item.productName}`);
      }
      
      // Update received quantity
      item.receivedQuantity = totalReceived;
      
      // Update item status
      if (totalReceived === 0) {
        item.status = 'pending';
      } else if (totalReceived < item.quantity) {
        item.status = 'partial';
      } else {
        item.status = 'received';
      }
      
      // Update batch info if provided
      if (receivedItem.batchNumber) {
        item.batchNumber = receivedItem.batchNumber;
      }
      
      if (receivedItem.expiryDate) {
        item.expiryDate = receivedItem.expiryDate;
      }
      
      if (receivedItem.manufacturerDate) {
        item.manufacturerDate = receivedItem.manufacturerDate;
      }
      
      if (receivedItem.serialNumbers) {
        item.serialNumbers = receivedItem.serialNumbers;
      }
      
      if (receivedItem.notes) {
        item.notes = receivedItem.notes;
      }
    }
    
    // Update purchase status based on items
    const allReceived = this.items.every(item => item.status === 'received');
    const anyReceived = this.items.some(item => item.status === 'received' || item.status === 'partial');
    const anyPending = this.items.some(item => item.status === 'pending');
    
    if (allReceived) {
      this.status = 'received';
      this.actualDeliveryDate = new Date();
    } else if (anyReceived) {
      this.status = 'partially_received';
      if (!this.actualDeliveryDate) {
        this.actualDeliveryDate = new Date();
      }
    } else if (anyPending) {
      this.status = 'ordered';
    }
    
    await this.save({ session });
    await session.commitTransaction();
    
    return this;
    
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

// Method to return items
purchaseSchema.methods.returnItems = async function(returnedItems) {
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();
    
    for (const returnedItem of returnedItems) {
      const item = this.items.id(returnedItem.itemId);
      if (!item) {
        throw new Error(`Item not found: ${returnedItem.itemId}`);
      }
      
      const returnQty = returnedItem.quantity || 0;
      const totalReturned = item.returnedQuantity + returnQty;
      
      if (totalReturned > item.receivedQuantity) {
        throw new Error(`Cannot return more than received quantity for item: ${item.productName}`);
      }
      
      // Update returned quantity
      item.returnedQuantity = totalReturned;
      item.returnDate = new Date();
      item.returnReason = returnedItem.reason || '';
      
      // Update item status
      if (totalReturned > 0) {
        item.status = 'returned';
      }
    }
    
    await this.save({ session });
    await session.commitTransaction();
    
    return this;
    
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

// Method to update payment
purchaseSchema.methods.updatePayment = async function(paymentData) {
  const { amount, paymentMethod, reference, notes } = paymentData;
  
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();
    
    this.amountPaid += amount;
    this.amountDue = this.totalAmount - this.amountPaid;
    
    // Update payment status
    if (this.amountPaid === 0) {
      this.paymentStatus = 'pending';
    } else if (this.amountPaid < this.totalAmount) {
      this.paymentStatus = 'partial';
    } else if (this.amountPaid >= this.totalAmount) {
      this.paymentStatus = 'paid';
    }
    
    if (paymentMethod) {
      this.paymentMethod = paymentMethod;
    }
    
    // Add payment transaction to payment history
    this.paymentTransactions = this.paymentTransactions || [];
    this.paymentTransactions.push({
      date: new Date(),
      amount: amount,
      paymentMethod: paymentMethod || this.paymentMethod,
      reference: reference,
      notes: notes,
      _id: false
    });
    
    await this.save({ session });
    await session.commitTransaction();
    
    return this;
    
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

// Method to calculate totals
purchaseSchema.methods.calculateTotals = function() {
  let subtotal = 0;
  
  for (const item of this.items) {
    subtotal += item.quantity * item.purchasePrice;
  }
  
  this.subtotal = subtotal;
  this.totalAmount = subtotal - this.discountAmount + this.taxAmount + 
                     this.shippingCharges + this.otherCharges;
  this.amountDue = this.totalAmount - this.amountPaid;
  
  return this;
};

/* ======================================================
   STATIC METHODS
====================================================== */

// Find purchases by product
purchaseSchema.statics.findByProduct = function(productId) {
  return this.find({
    'items.productId': productId,
    isDeleted: false
  }).sort({ purchaseDate: -1 });
};

// Find purchases by variant
purchaseSchema.statics.findByVariant = function(variantSku) {
  return this.find({
    'items.variantSku': variantSku,
    isDeleted: false
  }).sort({ purchaseDate: -1 });
};

// Find purchases by supplier
purchaseSchema.statics.findBySupplier = function(supplierId, options = {}) {
  const { startDate, endDate, status } = options;
  
  const query = {
    supplier: supplierId,
    isDeleted: false
  };
  
  if (startDate || endDate) {
    query.purchaseDate = {};
    if (startDate) query.purchaseDate.$gte = startDate;
    if (endDate) query.purchaseDate.$lte = endDate;
  }
  
  if (status) {
    query.status = status;
  }
  
  return this.find(query).sort({ purchaseDate: -1 });
};

// Get purchase summary by period
purchaseSchema.statics.getPurchaseSummary = async function(startDate, endDate) {
  const matchStage = {
    purchaseDate: { $gte: startDate, $lte: endDate },
    isDeleted: false
  };
  
  const summary = await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalPurchases: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' },
        totalItems: { $sum: '$totalItems' },
        amountPaid: { $sum: '$amountPaid' },
        amountDue: { $sum: '$amountDue' }
      }
    },
    {
      $project: {
        _id: 0,
        totalPurchases: 1,
        totalAmount: 1,
        totalItems: 1,
        amountPaid: 1,
        amountDue: 1
      }
    }
  ]);
  
  return summary[0] || {
    totalPurchases: 0,
    totalAmount: 0,
    totalItems: 0,
    amountPaid: 0,
    amountDue: 0
  };
};

// Get product purchase history
purchaseSchema.statics.getProductPurchaseHistory = function(productId, limit = 10) {
  return this.aggregate([
    { $match: { 'items.productId': productId, isDeleted: false } },
    { $unwind: '$items' },
    { $match: { 'items.productId': productId } },
    { $sort: { purchaseDate: -1 } },
    { $limit: limit },
    {
      $project: {
        purchaseOrderNumber: 1,
        purchaseDate: 1,
        supplierName: 1,
        quantity: '$items.quantity',
        receivedQuantity: '$items.receivedQuantity',
        purchasePrice: '$items.purchasePrice',
        status: '$items.status',
        batchNumber: '$items.batchNumber',
        expiryDate: '$items.expiryDate'
      }
    }
  ]);
};

/* ======================================================
   MIDDLEWARE
====================================================== */

// Pre-save middleware
purchaseSchema.pre('save', async function () {
  // Generate purchase order number
  if (this.isNew) {
    const year = new Date().getFullYear();
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    
    // Get the last purchase order number
    const lastPurchase = await mongoose.models.Purchase.findOne({
      purchaseOrderNumber: new RegExp(`^PO-${year}${month}`)
    })
    .sort({ purchaseOrderNumber: -1 })
    .select('purchaseOrderNumber');
    
    let sequence = 1;
    if (lastPurchase && lastPurchase.purchaseOrderNumber) {
      const lastSeq = parseInt(lastPurchase.purchaseOrderNumber.split('-').pop());
      sequence = lastSeq + 1;
    }
    
    this.purchaseOrderNumber = `PO-${year}${month}-${sequence.toString().padStart(4, '0')}`;
  }
  
  // Calculate totals if items are modified
  if (this.isModified('items') || this.isNew) {
    this.calculateTotals();
  }
  
  // Set payment due date if not set
  if (!this.paymentDueDate && this.purchaseDate) {
    const dueDate = new Date(this.purchaseDate);
    dueDate.setDate(dueDate.getDate() + 30); // Default 30 days credit
    this.paymentDueDate = dueDate;
  }
  
  // Update payment status based on amount
  if (this.amountPaid === 0) {
    this.paymentStatus = 'pending';
  } else if (this.amountPaid < this.totalAmount) {
    this.paymentStatus = 'partial';
  } else {
    this.paymentStatus = 'paid';
  }
  
  // Set warehouse name if warehouse is provided
  if (this.warehouse && !this.warehouseName) {
    const Warehouse = mongoose.model('Warehouse');
    const warehouse = await Warehouse.findById(this.warehouse).select('name');
    if (warehouse) {
      this.warehouseName = warehouse.name;
    }
  }
});

/* ======================================================
   INDEXES
====================================================== */
purchaseSchema.index({ purchaseOrderNumber: 1 }, { unique: true });
purchaseSchema.index({ supplier: 1, purchaseDate: -1 });
purchaseSchema.index({ purchaseDate: -1 });
purchaseSchema.index({ status: 1, paymentStatus: 1 });
purchaseSchema.index({ warehouse: 1 });
purchaseSchema.index({ 'items.productId': 1 });
purchaseSchema.index({ 'items.variantSku': 1 });
purchaseSchema.index({ createdBy: 1 });
purchaseSchema.index({ expectedDeliveryDate: 1 });
purchaseSchema.index({ paymentDueDate: 1 });

export const Purchase = mongoose.model('Purchase', purchaseSchema);