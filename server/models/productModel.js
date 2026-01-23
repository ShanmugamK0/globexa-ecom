import mongoose from 'mongoose';

/* ======================================================
   CATEGORY ATTRIBUTE VALUE SCHEMA
====================================================== */
const categoryAttributeValueSchema = new mongoose.Schema({
  attributeId: { type: mongoose.Schema.Types.ObjectId },
  attributeName: { type: String, required: true },
  label: { 
    type: String, 
    default: function() {
      return this.attributeName;
    }
  },
  type: { type: String, enum: ['select', 'color', 'text', 'number', 'boolean', 'multi-select'] },
  value: { type: mongoose.Schema.Types.Mixed },
  options: { type: [mongoose.Schema.Types.Mixed] },
  unit: { type: String, default: '' }
}, { _id: false });

/* ======================================================
   VARIANT SCHEMA (WITH CATEGORY ATTRIBUTES)
====================================================== */
const variantSchema = new mongoose.Schema({
  variantSku: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
    index: true
  },

  variantName: {
    type: String,
    trim: true
  },

  price: {
    type: Number,
    required: true,
    min: 0
  },

  discountedPrice: {
    type: Number,
    min: 0
  },

  stockQuantity: {
    type: Number,
    default: 0,
    min: 0
  },

  // Category attributes stored at variant level for variable products
  categoryAttributes: [categoryAttributeValueSchema],

  images: [String],
  thumbnail: String,

  isActive: {
    type: Boolean,
    default: true
  },

  isDefault: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

/* ======================================================
   PRODUCT SCHEMA
====================================================== */
const productSchema = new mongoose.Schema({
  /* ---------- BASIC INFO ---------- */
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
    index: true
  },

  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },

  mainSku: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    index: true
  },

  /* ---------- CATEGORY HIERARCHY ---------- */
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
    index: true
  },

  // Store all parent categories in hierarchy (from root to leaf)
  categoryHierarchy: [{
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    name: {
      type: String,
      required: true
    },
    slug: {
      type: String,
      required: true
    },
    level: {
      type: Number,
      min: 0,
      required: true
    },
    _id: false
  }],

  // Category attributes stored at product level for SIMPLE products only
  categoryAttributes: [categoryAttributeValueSchema],

  // Keep the direct parent reference for compatibility
  parentCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  },

  /* ---------- BRAND ---------- */
  brand: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Brand',
    index: true
  },

  /* ---------- TAX & HSN ---------- */
  hsnCode: {
    type: String,
    required: true,
    index: true
  },

  tax: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tax',
    required: true
  },

  /* ---------- DISCOUNT ---------- */
  discount: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Discount',
    validate: {
      validator: async function(value) {
        if (!value) return true;
        try {
          const Discount = mongoose.model('Discount');
          const discount = await Discount.findById(value);
          return discount && discount.isActive;
        } catch (error) {
          console.error('Discount validation error:', error);
          return false;
        }
      },
      message: 'Discount must be active'
    }
  },

  /* ---------- PRICING ---------- */
  basePrice: {
    type: Number,
    required: true,
    min: 0
  },

  sellingPrice: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: function(value) {
        return value <= this.basePrice;
      },
      message: 'Selling price must be less than or equal to base price'
    }
  },

  compareAtPrice: {
    type: Number,
    min: 0,
    validate: {
      validator: function(value) {
        if (!value) return true;
        return value > this.sellingPrice;
      },
      message: 'Compare at price must be greater than selling price'
    }
  },

  currency: {
    type: String,
    enum: ['INR'],
    default: 'INR'
  },

  /* ---------- PRODUCT TYPE ---------- */
  productType: {
    type: String,
    enum: ['simple', 'variable'],
    default: 'simple'
  },

  /* ---------- CONTENT ---------- */
  description: {
    type: String,
    trim: true
  },

  shortDescription: {
    type: String,
    trim: true,
    maxlength: 500
  },

  highlights: [{
    type: String,
    trim: true
  }],

  specifications: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  /* ---------- VARIANTS ---------- */
  variants: [variantSchema],

  /* ---------- INVENTORY ---------- */
  stockQuantity: {
    type: Number,
    default: 0,
    min: 0
  },

  manageStock: {
    type: Boolean,
    default: true
  },

  stockStatus: {
    type: String,
    enum: ['in_stock', 'out_of_stock', 'backorder'],
    default: 'in_stock'
  },

  /* ---------- MEDIA ---------- */
  mainImage: {
    type: String,
    required: true
  },

  thumbnail: String,

  gallery: [{
    url: {
      type: String,
      required: true
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    sortOrder: {
      type: Number,
      default: 0
    },
    _id: false
  }],

  /* ---------- FLAGS ---------- */
  status: {
    type: String,
    enum: ['draft', 'active', 'inactive'],
    default: 'draft',
    index: true
  },

  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  },

  isOnSale: {
    type: Boolean,
    default: false
  },

  /* ---------- SEO ---------- */
  metaTitle: {
    type: String,
    trim: true,
    maxlength: 70
  },

  metaDescription: {
    type: String,
    trim: true,
    maxlength: 160
  },

  /* ---------- STATS ---------- */
  viewCount: {
    type: Number,
    default: 0,
    min: 0
  },

  /* ---------- AUDIT ---------- */
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  /* ---------- FLAGS FOR ECOMMERCE ---------- */
  isReturnable: {
    type: Boolean,
    default: true
  },

  returnWindow: {
    type: Number,
    default: 7, // days
    min: 0
  },

  warrantyPeriod: {
    type: String,
    default: '1 Year'
  },

  /* ---------- SHIPPING ---------- */
  weight: {
    type: Number,
    min: 0
  },

  dimensions: {
    length: Number,
    width: Number,
    height: Number,
    _id: false
  },

  shippingClass: {
    type: String,
    enum: ['standard', 'express', 'bulk'],
    default: 'standard'
  }

}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      // Transform categoryAttributes array to object for easier access (for simple products)
      if (ret.categoryAttributes && Array.isArray(ret.categoryAttributes)) {
        const attrObj = {};
        ret.categoryAttributes.forEach(attr => {
          attrObj[attr.attributeName] = attr;
        });
        ret.categoryAttributes = attrObj;
      }
      
      delete ret.__v;
      return ret;
    }
  },
  toObject: { 
    virtuals: true,
    transform: function(doc, ret) {
      // Transform categoryAttributes array to object for easier access (for simple products)
      if (ret.categoryAttributes && Array.isArray(ret.categoryAttributes)) {
        const attrObj = {};
        ret.categoryAttributes.forEach(attr => {
          attrObj[attr.attributeName] = attr;
        });
        ret.categoryAttributes = attrObj;
      }
      return ret;
    }
  }
});

/* ======================================================
   VIRTUALS
====================================================== */

// Full category path
productSchema.virtual('categoryPath').get(function () {
  if (this.categoryHierarchy && this.categoryHierarchy.length > 0) {
    return this.categoryHierarchy.map(cat => cat.name).join(' > ');
  }
  return '';
});

// Root category
productSchema.virtual('rootCategory').get(function () {
  if (this.categoryHierarchy && this.categoryHierarchy.length > 0) {
    const root = this.categoryHierarchy.find(cat => cat.level === 0);
    return root || null;
  }
  return null;
});

// Parent category
productSchema.virtual('parentCategoryObj').get(function () {
  if (this.categoryHierarchy && this.categoryHierarchy.length > 1) {
    return this.categoryHierarchy[this.categoryHierarchy.length - 2] || null;
  }
  return null;
});

// All parent categories (excluding leaf)
productSchema.virtual('parentCategories').get(function () {
  if (this.categoryHierarchy && this.categoryHierarchy.length > 1) {
    return this.categoryHierarchy.slice(0, -1);
  }
  return [];
});

// Stock check
productSchema.virtual('inStock').get(function () {
  if (this.productType === 'variable') {
    return this.variants.some(v => v.stockQuantity > 0);
  }
  return this.stockQuantity > 0;
});

// Final price after discount
productSchema.virtual('finalPrice').get(function () {
  let price = this.sellingPrice;

  if (this.discount && typeof this.discount === 'object' && this.discount.isActive) {
    if (this.discount.type === 'percentage') {
      price -= (price * this.discount.value) / 100;
    } else {
      price -= this.discount.value;
    }
  }

  return Math.max(price, 0);
});

// GST amount
productSchema.virtual('gstAmount').get(function () {
  if (!this.tax || typeof this.tax !== 'object' || !this.tax.rate) return 0;
  return (this.finalPrice * this.tax.rate) / 100;
});

// Price including GST
productSchema.virtual('priceWithTax').get(function () {
  return this.finalPrice + this.gstAmount;
});

// Variable product price range
productSchema.virtual('priceRange').get(function () {
  if (this.productType === 'variable' && this.variants.length > 0) {
    const prices = this.variants.map(v => v.discountedPrice || v.price);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      hasRange: prices.length > 1
    };
  }

  return {
    min: this.sellingPrice,
    max: this.sellingPrice,
    hasRange: false
  };
});

// Discount percentage
productSchema.virtual('discountPercentage').get(function () {
  if (!this.compareAtPrice || this.compareAtPrice <= this.sellingPrice) return 0;
  return Math.round(((this.compareAtPrice - this.sellingPrice) / this.compareAtPrice) * 100);
});

// Total stock value
productSchema.virtual('stockValue').get(function () {
  if (this.productType === 'variable') {
    return this.variants.reduce((total, variant) => {
      return total + (variant.price * (variant.stockQuantity || 0));
    }, 0);
  }
  return this.sellingPrice * (this.stockQuantity || 0);
});

// Get all category attributes (for both simple and variable products)
productSchema.virtual('allAttributes').get(function () {
  if (this.productType === 'simple') {
    if (!this.categoryAttributes || !Array.isArray(this.categoryAttributes)) {
      return {};
    }
    
    const attributes = {};
    this.categoryAttributes.forEach(attr => {
      attributes[attr.attributeName] = attr;
    });
    return attributes;
  } else if (this.productType === 'variable' && this.variants.length > 0) {
    // For variable products, get attributes from the default variant or first variant
    const defaultVariant = this.variants.find(v => v.isDefault) || this.variants[0];
    if (defaultVariant && defaultVariant.categoryAttributes) {
      const attributes = {};
      defaultVariant.categoryAttributes.forEach(attr => {
        attributes[attr.attributeName] = attr;
      });
      return attributes;
    }
  }
  return {};
});

// Get specific attribute value by name
productSchema.methods.getAttributeValue = function(attributeName) {
  if (this.productType === 'simple') {
    if (!this.categoryAttributes || !Array.isArray(this.categoryAttributes)) {
      return null;
    }
    
    const attribute = this.categoryAttributes.find(
      attr => attr.attributeName === attributeName
    );
    
    return attribute ? attribute.value : null;
  } else if (this.productType === 'variable' && this.variants.length > 0) {
    // For variable products, get from default variant
    const defaultVariant = this.variants.find(v => v.isDefault) || this.variants[0];
    if (defaultVariant && defaultVariant.categoryAttributes) {
      const attribute = defaultVariant.categoryAttributes.find(
        attr => attr.attributeName === attributeName
      );
      return attribute ? attribute.value : null;
    }
  }
  return null;
};

/* ======================================================
   MIDDLEWARE
====================================================== */
productSchema.pre('save', async function () {
  /* ======================================================
     SLUG GENERATION
  ====================================================== */
  if (!this.slug || this.isModified('title')) {
    const baseSlug = this.title
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await mongoose.models.Product.findOne({
        slug,
        _id: { $ne: this._id }
      });
      if (!existing) break;
      slug = `${baseSlug}-${counter++}`;
    }

    this.slug = slug;
  }

  /* ======================================================
     CATEGORY HIERARCHY VALIDATION & POPULATION
  ====================================================== */
  // If category is provided but hierarchy is empty, populate it
  if (this.category && (!this.categoryHierarchy || this.categoryHierarchy.length === 0)) {
    await this.populateCategoryHierarchy();
  }

  // If categoryHierarchy is provided, set parentCategory from it
  if (this.categoryHierarchy && this.categoryHierarchy.length > 1) {
    const parent = this.categoryHierarchy[this.categoryHierarchy.length - 2];
    this.parentCategory = parent.categoryId;
  }

  /* ======================================================
     PRODUCT TYPE SPECIFIC ATTRIBUTE HANDLING
  ====================================================== */
  // For variable products, ensure categoryAttributes at product level is empty
  if (this.productType === 'variable' && this.categoryAttributes && this.categoryAttributes.length > 0) {
    this.categoryAttributes = [];
  }

  /* ======================================================
     SALE FLAG CALCULATION
  ====================================================== */
  this.isOnSale = !!this.compareAtPrice && this.compareAtPrice > this.sellingPrice;

  /* ======================================================
     VARIABLE PRODUCT STOCK MANAGEMENT
  ====================================================== */
  if (this.productType === 'variable') {
    // Calculate total stock from variants
    this.stockQuantity = this.variants.reduce(
      (sum, v) => sum + (v.stockQuantity || 0),
      0
    );

    // Ensure exactly one default variant
    const defaults = this.variants.filter(v => v.isDefault);

    if (defaults.length === 0 && this.variants.length > 0) {
      this.variants[0].isDefault = true;
    }

    if (defaults.length > 1) {
      this.variants.forEach((v, i) => {
        v.isDefault = i === 0;
      });
    }
  }

  /* ======================================================
     STOCK STATUS MANAGEMENT
  ====================================================== */
  if (this.manageStock) {
    this.stockStatus = this.stockQuantity > 0 ? 'in_stock' : 'out_of_stock';
  } else {
    this.stockStatus = 'in_stock'; // If not managing stock, assume in stock
  }

  /* ======================================================
     SEO FALLBACK VALUES
  ====================================================== */
  if (!this.metaTitle && this.title) {
    this.metaTitle = this.title.substring(0, 70);
  }

  if (!this.metaDescription && this.shortDescription) {
    this.metaDescription = this.shortDescription.substring(0, 160);
  }

  /* ======================================================
     THUMBNAIL FALLBACK
  ====================================================== */
  if (!this.thumbnail && this.mainImage) {
    this.thumbnail = this.mainImage;
  }

  /* ======================================================
     PRICE VALIDATION
  ====================================================== */
  if (this.compareAtPrice && this.compareAtPrice <= this.sellingPrice) {
    this.compareAtPrice = null;
  }

  /* ======================================================
     IS_FEATURED VALIDATION
  ====================================================== */
  if (this.status !== 'active' && this.isFeatured) {
    this.isFeatured = false;
  }

  /* ======================================================
     VARIANTS SKU UNIQUENESS CHECK - FIXED VERSION
  ====================================================== */
  if (this.productType === 'variable' && this.variants && this.variants.length > 0) {
    // Check for duplicate SKUs within the same product
    const variantSkus = this.variants.map(v => v.variantSku).filter(Boolean);
    const uniqueSkus = [...new Set(variantSkus)];
    
    if (variantSkus.length !== uniqueSkus.length) {
      throw new Error('Variant SKUs must be unique within the product');
    }

    // Check against existing variants in other products (skip for new products being created)
    if (!this.isNew) {
      // For update: check each variant's SKU uniqueness
      for (const variant of this.variants) {
        // Only check if variant has been modified or is new
        if (variant.isNew || variant.isModified('variantSku')) {
          const existingVariant = await mongoose.models.Product.findOne({
            'variants.variantSku': variant.variantSku,
            _id: { $ne: this._id }
          });
          
          if (existingVariant) {
            throw new Error(`Variant SKU "${variant.variantSku}" already exists in another product`);
          }
        }
      }
    }
  }

  /* ======================================================
     DISCOUNT VALIDATION
  ====================================================== */
  if (this.discount) {
    try {
      const Discount = mongoose.model('Discount');
      const discount = await Discount.findById(this.discount);
      if (!discount || !discount.isActive) {
        this.discount = null;
      }
    } catch (error) {
      this.discount = null;
    }
  }
});

/* ======================================================
   METHODS
====================================================== */

// Method to populate category hierarchy
productSchema.methods.populateCategoryHierarchy = async function() {
  if (!this.category) return;

  const Category = mongoose.model('Category');
  let currentCategory = await Category.findById(this.category).lean();
  
  if (!currentCategory) return;

  const hierarchy = [];
  let level = 0;
  
  // Build hierarchy array
  const buildHierarchy = async (catId, level) => {
    const cat = await Category.findById(catId).lean();
    if (!cat) return null;

    hierarchy.unshift({
      categoryId: cat._id,
      name: cat.name,
      slug: cat.slug,
      level: level
    });

    if (cat.parentCategory) {
      return await buildHierarchy(cat.parentCategory, level + 1);
    }
    
    return null;
  };

  await buildHierarchy(this.category, 0);
  
  // Reverse to get root to leaf order
  this.categoryHierarchy = hierarchy;
  
  // Set parentCategory
  if (hierarchy.length > 1) {
    this.parentCategory = hierarchy[hierarchy.length - 2].categoryId;
  }
};

// Method to validate category attributes
productSchema.methods.validateCategoryAttributes = async function(attributes) {
  const Category = mongoose.model('Category');
  const category = await Category.findById(this.category);
  
  if (!category || !category.attributes) return;

  const requiredAttributes = category.attributes.filter(attr => attr.isRequired);
  
  for (const reqAttr of requiredAttributes) {
    const productAttr = attributes.find(
      attr => attr.attributeId && attr.attributeId.toString() === reqAttr._id.toString()
    );
    
    if (!productAttr || 
        productAttr.value === null || 
        productAttr.value === undefined || 
        (typeof productAttr.value === 'string' && productAttr.value.trim() === '') ||
        (Array.isArray(productAttr.value) && productAttr.value.length === 0)) {
      throw new Error(`Required attribute "${reqAttr.name}" is missing or empty`);
    }

    // Additional validation based on type
    if (reqAttr.type === 'number' && isNaN(parseFloat(productAttr.value))) {
      throw new Error(`Attribute "${reqAttr.name}" must be a valid number`);
    }

    // Validate select options
    if ((reqAttr.type === 'select' || reqAttr.type === 'multi-select') && 
        reqAttr.values && reqAttr.values.length > 0) {
      
      if (Array.isArray(productAttr.value)) {
        // For multi-select, all values must be in options
        const invalidValues = productAttr.value.filter(
          val => !reqAttr.values.includes(val)
        );
        if (invalidValues.length > 0) {
          throw new Error(`Invalid values for "${reqAttr.name}": ${invalidValues.join(', ')}`);
        }
      } else {
        // For single select, value must be in options
        if (!reqAttr.values.includes(productAttr.value)) {
          throw new Error(`Value "${productAttr.value}" is not valid for "${reqAttr.name}"`);
        }
      }
    }
  }
};

// Method to add or update category attribute (for simple products)
productSchema.methods.setCategoryAttribute = function(attributeData) {
  if (this.productType !== 'simple') {
    throw new Error('Category attributes can only be set on simple products');
  }
  
  if (!this.categoryAttributes) {
    this.categoryAttributes = [];
  }
  
  const { attributeId, attributeName, label, type, value, unit } = attributeData;
  
  const existingIndex = this.categoryAttributes.findIndex(
    attr => attr.attributeId.toString() === attributeId.toString()
  );
  
  if (existingIndex >= 0) {
    // Update existing attribute
    this.categoryAttributes[existingIndex] = {
      attributeId,
      attributeName,
      label,
      type,
      value,
      unit: unit || '',
      updatedAt: new Date()
    };
  } else {
    // Add new attribute
    this.categoryAttributes.push({
      attributeId,
      attributeName,
      label,
      type,
      value,
      unit: unit || '',
      updatedAt: new Date()
    });
  }
  
  return this;
};

// Method to add or update variant attribute
productSchema.methods.setVariantAttribute = function(variantSku, attributeData) {
  if (this.productType !== 'variable') {
    throw new Error('Variant attributes can only be set on variable products');
  }
  
  const variant = this.variants.find(v => v.variantSku === variantSku);
  if (!variant) {
    throw new Error(`Variant with SKU ${variantSku} not found`);
  }
  
  if (!variant.categoryAttributes) {
    variant.categoryAttributes = [];
  }
  
  const { attributeId, attributeName, label, type, value, unit } = attributeData;
  
  const existingIndex = variant.categoryAttributes.findIndex(
    attr => attr.attributeId.toString() === attributeId.toString()
  );
  
  if (existingIndex >= 0) {
    // Update existing attribute
    variant.categoryAttributes[existingIndex] = {
      attributeId,
      attributeName,
      label,
      type,
      value,
      unit: unit || '',
      updatedAt: new Date()
    };
  } else {
    // Add new attribute
    variant.categoryAttributes.push({
      attributeId,
      attributeName,
      label,
      type,
      value,
      unit: unit || '',
      updatedAt: new Date()
    });
  }
  
  return this;
};

/* ======================================================
   STATIC METHODS
====================================================== */

productSchema.statics.findBySlug = function(slug) {
  return this.findOne({ slug })
    .populate('brand category tax discount');
};

productSchema.statics.findActiveProducts = function() {
  return this.find({ status: 'active' });
};

// Find products by category (including descendants)
productSchema.statics.findByCategory = async function(categoryId, includeDescendants = true) {
  const Category = mongoose.model('Category');
  
  if (!includeDescendants) {
    return this.find({ 
      category: categoryId, 
      status: 'active' 
    }).sort({ createdAt: -1 });
  }

  // Get all descendant category IDs
  const getDescendantIds = async (catId) => {
    const descendants = [];
    const queue = [catId];
    
    while (queue.length > 0) {
      const currentId = queue.shift();
      const children = await Category.find({ parentCategory: currentId }).select('_id');
      
      children.forEach(child => {
        descendants.push(child._id);
        queue.push(child._id);
      });
    }
    
    return descendants;
  };

  const descendantIds = await getDescendantIds(categoryId);
  const allCategoryIds = [categoryId, ...descendantIds];

  return this.find({ 
    category: { $in: allCategoryIds }, 
    status: 'active' 
  }).sort({ createdAt: -1 });
};

// Find products by attribute value (for simple products)
productSchema.statics.findByAttribute = function(attributeName, attributeValue) {
  return this.find({
    status: 'active',
    productType: 'simple',
    categoryAttributes: {
      $elemMatch: {
        attributeName: attributeName,
        value: attributeValue
      }
    }
  });
};

// Find products with variants by attribute value
productSchema.statics.findByVariantAttribute = function(attributeName, attributeValue) {
  return this.find({
    status: 'active',
    productType: 'variable',
    'variants.categoryAttributes': {
      $elemMatch: {
        attributeName: attributeName,
        value: attributeValue
      }
    }
  });
};

/* ======================================================
   INDEXES
====================================================== */
productSchema.index({ title: 'text', description: 'text', 'variants.variantName': 'text' });
productSchema.index({ category: 1, brand: 1, status: 1 });
productSchema.index({ 'categoryHierarchy.categoryId': 1 });
productSchema.index({ 'categoryHierarchy.level': 1 });
productSchema.index({ parentCategory: 1 });
productSchema.index({ isFeatured: 1, status: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ sellingPrice: 1 });
productSchema.index({ stockQuantity: 1 });
// Index for category attributes search
productSchema.index({ 'categoryAttributes.attributeName': 1, 'categoryAttributes.value': 1 });
// Index for variant attributes search
productSchema.index({ 'variants.categoryAttributes.attributeName': 1, 'variants.categoryAttributes.value': 1 });

/* ======================================================
   MODEL EXPORT
====================================================== */
export const Product = mongoose.model('Product', productSchema);