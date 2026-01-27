import mongoose from 'mongoose';

const discountSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },

  type: {
    type: String,
    enum: ['percentage', 'fixed'],
    required: true
  },

  value: {
    type: Number,
    required: true,
    min: 0
  },

  minPurchase: {
    type: Number,
    default: 0,
    min: 0
  },

  usageLimit: {
    type: Number,
    default: null, // null means unlimited
    min: 1
  },

  usedCount: {
    type: Number,
    default: 0,
    min: 0
  },

  startDate: {
    type: Date,
    default: null
  },

  endDate: {
    type: Date,
    default: null
  },

  isActive: {
    type: Boolean,
    default: true
  },

  isOneTimeUse: {
    type: Boolean,
    default: false
  },

  // Reference to users who have used this discount
  usedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { 
  timestamps: true 
});

// Index for faster queries
discountSchema.index({ code: 1 }, { unique: true });
discountSchema.index({ isActive: 1 });
discountSchema.index({ startDate: 1, endDate: 1 });

// Virtual for checking if discount is still valid
discountSchema.virtual('isValid').get(function() {
  const now = new Date();
  
  // Check if inactive
  if (!this.isActive) return false;
  
  // Check if usage limit reached
  if (this.usageLimit && this.usedCount >= this.usageLimit) return false;
  
  // Check date validity
  if (this.startDate && now < this.startDate) return false;
  if (this.endDate && now > this.endDate) return false;
  
  return true;
});

// Virtual for status
discountSchema.virtual('status').get(function() {
  const now = new Date();
  
  if (!this.isActive) return 'inactive';
  if (this.startDate && now < this.startDate) return 'upcoming';
  if (this.endDate && now > this.endDate) return 'expired';
  if (this.usageLimit && this.usedCount >= this.usageLimit) return 'limit_reached';
  return 'active';
});

export const Discount = mongoose.model('Discount', discountSchema);