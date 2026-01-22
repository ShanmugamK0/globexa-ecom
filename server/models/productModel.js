import mongoose from 'mongoose';

/* ======================================================
   VARIANT SCHEMA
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

  color: String,
  size: String,
  storage: String,
  ram: String,
  material: String,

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
   CATEGORY ATTRIBUTE VALUE SCHEMA (WITH OPTIONS)
====================================================== */
const categoryAttributeValueSchema = new mongoose.Schema({
  // Remove attributeId reference to non-existent model
  // attributeId: { type: mongoose.Schema.Types.ObjectId, ref: 'CategoryAttribute' },
  
  // Keep track of which category attribute this belongs to
  attributeId: { type: mongoose.Schema.Types.ObjectId }, // Just store ID, no ref
  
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

  /* ---------- CATEGORY ATTRIBUTES (SIMPLIFIED) ---------- */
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
      // Transform categoryAttributes array to object for easier access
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
      // Transform categoryAttributes array to object for easier access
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

// Get category attributes as object (for easy access)
productSchema.virtual('attributes').get(function () {
  if (!this.categoryAttributes || !Array.isArray(this.categoryAttributes)) {
    return {};
  }
  
  const attributes = {};
  this.categoryAttributes.forEach(attr => {
    attributes[attr.attributeName] = attr;
  });
  return attributes;
});

// Get specific attribute value by name
productSchema.methods.getAttributeValue = function(attributeName) {
  if (!this.categoryAttributes || !Array.isArray(this.categoryAttributes)) {
    return null;
  }
  
  const attribute = this.categoryAttributes.find(
    attr => attr.attributeName === attributeName
  );
  
  return attribute ? attribute.value : null;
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
     CATEGORY ATTRIBUTES POPULATION (NEW)
  ====================================================== */
  // Only populate category attributes if:
  // 1. Category is set
  // 2. Product is new OR category has changed
  // 3. Category attributes are not already set
  if (this.category && 
      (this.isNew || this.isModified('category')) && 
      (!this.categoryAttributes || this.categoryAttributes.length === 0)) {
    await this.populateCategoryAttributes();
  }

  // Validate required category attributes
  if (this.categoryAttributes && this.categoryAttributes.length > 0) {
    await this.validateCategoryAttributes();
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
     VARIANTS SKU UNIQUENESS CHECK
  ====================================================== */
  if (this.productType === 'variable' && this.variants && this.variants.length > 0) {
    const variantSkus = this.variants.map(v => v.variantSku).filter(Boolean);
    const uniqueSkus = [...new Set(variantSkus)];
    
    if (variantSkus.length !== uniqueSkus.length) {
      throw new Error('Variant SKUs must be unique');
    }

    // Also check against existing variants in other products
    if (!this.isNew) {
      for (const variant of this.variants) {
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

  /* ======================================================
     TIMESTAMP FOR CATEGORY ATTRIBUTES
  ====================================================== */
  if (this.categoryAttributes && this.categoryAttributes.length > 0) {
    const now = new Date();
    this.categoryAttributes.forEach(attr => {
      if (!attr.updatedAt) {
        attr.updatedAt = now;
      }
    });
  }
});

/* ======================================================
   NEW METHODS FOR CATEGORY ATTRIBUTES
====================================================== */

// Method to populate category attributes from category definition
productSchema.methods.populateCategoryAttributes = async function() {
  try {
    const Category = mongoose.model('Category');
    const category = await Category.findById(this.category);
    
    if (!category || !category.attributes || category.attributes.length === 0) {
      this.categoryAttributes = [];
      return;
    }

    const populatedAttributes = [];

    for (const catAttr of category.attributes) {
      // Use the attribute's _id from the category document
      const existingIndex = this.categoryAttributes ? 
        this.categoryAttributes.findIndex(attr => 
          attr.attributeId && attr.attributeId.toString() === catAttr._id.toString()
        ) : -1;

      if (existingIndex >= 0) {
        // Keep existing value
        const existingAttr = this.categoryAttributes[existingIndex];
        populatedAttributes.push({
          ...existingAttr,
          label: catAttr.name,
          type: catAttr.type,
          options: catAttr.values || [],
          unit: catAttr.unit || '',
          isRequired: catAttr.isRequired
        });
      } else {
        // Create new attribute
        const defaultValue = this.getDefaultAttributeValue(catAttr);
        
        populatedAttributes.push({
          attributeId: catAttr._id, // This is the _id from category.attributes array
          attributeName: catAttr.name,
          label: catAttr.name,
          type: catAttr.type,
          value: defaultValue,
          options: catAttr.values || [],
          unit: catAttr.unit || '',
          isRequired: catAttr.isRequired,
          updatedAt: new Date()
        });
      }
    }

    this.categoryAttributes = populatedAttributes;
  } catch (error) {
    console.error('Error populating category attributes:', error);
    this.categoryAttributes = [];
  }
};

// Helper method to get default attribute value
productSchema.methods.getDefaultAttributeValue = function(categoryAttribute) {
  // Define mappings between attribute names and product fields
  const FIELD_MAPPINGS = {
    // Direct product fields
    'weight': () => this.weight || '',
    'warranty': () => this.warrantyPeriod || '1 Year',
    
    // Specifications fields
    'brand': () => this.brand ? this.brand.toString() : '',
    'color': () => this.variants && this.variants[0] ? this.variants[0].color : '',
    'size': () => this.variants && this.variants[0] ? this.variants[0].size : '',
    'storage': () => this.variants && this.variants[0] ? this.variants[0].storage : '',
    'ram': () => this.variants && this.variants[0] ? this.variants[0].ram : '',
    'material': () => this.variants && this.variants[0] ? this.variants[0].material : '',
    
    // Special cases
    'isReturnable': () => this.isReturnable !== false,
    'returnWindow': () => this.returnWindow || 7
  };

  const getter = FIELD_MAPPINGS[categoryAttribute.name.toLowerCase()];
  if (getter) {
    return getter();
  }

  // For select type with options, return first option
  if (categoryAttribute.type === 'select' || categoryAttribute.type === 'multi-select') {
    return categoryAttribute.values && categoryAttribute.values.length > 0 
      ? categoryAttribute.values[0] 
      : '';
  }

  // Default values based on type
  const TYPE_DEFAULTS = {
    'text': '',
    'number': 0,
    'boolean': false,
    'color': '#000000',
    'size': 'M'
  };

  return TYPE_DEFAULTS[categoryAttribute.type] || '';
};

// Method to validate required category attributes
productSchema.methods.validateCategoryAttributes = async function() {
  const Category = mongoose.model('Category');
  const category = await Category.findById(this.category);
  
  if (!category || !category.attributes) return;

  const requiredAttributes = category.attributes.filter(attr => attr.isRequired);
  
  for (const reqAttr of requiredAttributes) {
    const productAttr = this.categoryAttributes.find(
      attr => attr.attributeId.toString() === reqAttr._id.toString()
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

// Method to add or update category attribute
productSchema.methods.setCategoryAttribute = function(attributeData) {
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

// Method to remove category attribute
productSchema.methods.removeCategoryAttribute = function(attributeId) {
  if (!this.categoryAttributes) {
    return this;
  }
  
  this.categoryAttributes = this.categoryAttributes.filter(
    attr => attr.attributeId.toString() !== attributeId.toString()
  );
  
  return this;
};

// Method to get category chain as array of objects
productSchema.methods.getCategoryChain = async function() {
  if (this.categoryHierarchy && this.categoryHierarchy.length > 0) {
    return this.categoryHierarchy;
  }
  
  await this.populateCategoryHierarchy();
  return this.categoryHierarchy;
};

// Method to check if product belongs to a category or any of its descendants
productSchema.methods.isInCategory = async function(categoryId, includeDescendants = true) {
  if (this.category.toString() === categoryId.toString()) {
    return true;
  }

  if (!includeDescendants) {
    return false;
  }

  // Check if categoryId is in hierarchy
  if (this.categoryHierarchy) {
    return this.categoryHierarchy.some(cat => 
      cat.categoryId.toString() === categoryId.toString()
    );
  }

  // If hierarchy not populated, check recursively
  const Category = mongoose.model('Category');
  const isDescendant = async (catId, targetId) => {
    const category = await Category.findById(catId);
    if (!category) return false;
    
    if (category.parentCategory) {
      if (category.parentCategory.toString() === targetId.toString()) {
        return true;
      }
      return await isDescendant(category.parentCategory, targetId);
    }
    return false;
  };

  return await isDescendant(this.category, categoryId);
};

/* ======================================================
   STATIC METHODS
====================================================== */

productSchema.statics.findBySlug = function(slug) {
  return this.findOne({ slug })
    .populate('brand category tax discount')
    .populate('categoryAttributes.attributeId', 'name type values unit');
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

// Find products by specific attribute value
productSchema.statics.findByAttribute = function(attributeName, attributeValue) {
  return this.find({
    status: 'active',
    categoryAttributes: {
      $elemMatch: {
        attributeName: attributeName,
        value: attributeValue
      }
    }
  });
};

// Find products with attributes
productSchema.statics.findWithAttributes = function(attributes = {}) {
  const query = { status: 'active' };
  
  const attributeFilters = [];
  Object.entries(attributes).forEach(([key, value]) => {
    attributeFilters.push({
      $elemMatch: {
        attributeName: key,
        value: value
      }
    });
  });
  
  if (attributeFilters.length > 0) {
    query.categoryAttributes = { $all: attributeFilters };
  }
  
  return this.find(query);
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
productSchema.index({ 'variants.color': 1, 'variants.size': 1 });
// Index for category attributes search
productSchema.index({ 'categoryAttributes.attributeName': 1, 'categoryAttributes.value': 1 });

/* ======================================================
   MODEL EXPORT
====================================================== */
export const Product = mongoose.model('Product', productSchema);