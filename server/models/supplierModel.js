// models/supplierModel.js
import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  
  companyName: {
    type: String,
    required: true,
    trim: true
  },
  
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  
  phone: {
    type: String,
    required: true,
    trim: true
  },
  
  altPhone: {
    type: String,
    trim: true
  },
  
  // Address Information
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    pincode: String,
    _id: false
  },
  
  // GST Information
  gstNumber: {
    type: String,
    trim: true,
    uppercase: true,
    index: true
  },
  
  panNumber: {
    type: String,
    trim: true,
    uppercase: true
  },
  
  // Bank Details
  bankName: {
    type: String,
    trim: true
  },
  
  bankAccountNumber: {
    type: String,
    trim: true
  },
  
  bankIFSCCode: {
    type: String,
    trim: true,
    uppercase: true
  },
  
  // Contact Persons
  contactPersons: [{
    name: String,
    designation: String,
    email: String,
    phone: String,
    isPrimary: Boolean,
    _id: false
  }],
  
  // Supplier Category
  category: {
    type: String,
    enum: ['manufacturer', 'distributor', 'wholesaler', 'retailer', 'other'],
    default: 'wholesaler'
  },
  
  // Products they supply (references to categories or brands)
  productCategories: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  
  brands: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Brand'
  }],
  
  // Terms
  paymentTerms: {
    type: String,
    default: 'Net 30'
  },
  
  creditLimit: {
    type: Number,
    default: 0,
    min: 0
  },
  
  currentBalance: {
    type: Number,
    default: 0
  },
  
  // Status
  status: {
    type: String,
    enum: ['active', 'inactive', 'blacklisted'],
    default: 'active',
    index: true
  },
  
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: 3
  },
  
  // Notes
  notes: {
    type: String,
    trim: true
  },
  
  // Documents
  documents: [{
    name: String,
    url: String,
    uploadedAt: Date,
    _id: false
  }],
  
  // Audit
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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

// Virtual for full address
supplierSchema.virtual('fullAddress').get(function() {
  const addr = this.address;
  if (!addr) return '';
  
  const parts = [];
  if (addr.street) parts.push(addr.street);
  if (addr.city) parts.push(addr.city);
  if (addr.state) parts.push(addr.state);
  if (addr.pincode) parts.push(addr.pincode);
  if (addr.country) parts.push(addr.country);
  
  return parts.join(', ');
});

// Virtual for active status
supplierSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Indexes
supplierSchema.index({ name: 1, companyName: 1 });
supplierSchema.index({ phone: 1 });
supplierSchema.index({ email: 1 });
supplierSchema.index({ gstNumber: 1 });
supplierSchema.index({ status: 1, rating: -1 });
supplierSchema.index({ category: 1 });
supplierSchema.index({ 'contactPersons.email': 1 });
supplierSchema.index({ 'contactPersons.phone': 1 });

export const Supplier = mongoose.model('Supplier', supplierSchema);