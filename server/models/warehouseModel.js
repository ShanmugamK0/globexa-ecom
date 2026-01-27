// models/warehouseModel.js
import mongoose from 'mongoose';

const warehouseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true
  },
  
  code: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
    unique: true
  },
  
  // Location
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    pincode: String,
    _id: false
  },
  
  // Contact
  contactPerson: {
    name: String,
    phone: String,
    email: String
  },
  
  phone: {
    type: String,
    trim: true
  },
  
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  
  // Warehouse Details
  type: {
    type: String,
    enum: ['primary', 'regional', 'storage', 'return', 'other'],
    default: 'primary'
  },
  
  area: {
    type: Number, // in square feet
    min: 0
  },
  
  capacity: {
    type: Number, // in units
    min: 0
  },
  
  currentOccupancy: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  // Operating Hours
  operatingHours: {
    from: String,
    to: String
  },
  
  // Notes
  notes: {
    type: String,
    trim: true
  },
  
  // Manager
  manager: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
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
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    }
  }
});

// Virtual for occupancy percentage
warehouseSchema.virtual('occupancyPercentage').get(function() {
  if (!this.capacity || this.capacity === 0) return 0;
  return Math.round((this.currentOccupancy / this.capacity) * 100);
});

// Virtual for available space
warehouseSchema.virtual('availableSpace').get(function() {
  return Math.max(this.capacity - this.currentOccupancy, 0);
});

// Virtual for full address
warehouseSchema.virtual('fullAddress').get(function() {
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

// Indexes
warehouseSchema.index({ code: 1 }, { unique: true });
warehouseSchema.index({ type: 1, isActive: 1 });
warehouseSchema.index({ name: 'text' });

export const Warehouse = mongoose.model('Warehouse', warehouseSchema);