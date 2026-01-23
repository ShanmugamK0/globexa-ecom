import mongoose from 'mongoose';
import { Product } from '../models/productModel.js';
import { Category } from '../models/categoryModel.js';
import { Brand } from '../models/brandModel.js';
import { Tax } from '../models/taxModel.js';
import { Discount } from '../models/discountModel.js';

/* =========================
   HELPERS
========================= */
const generateSlug = async (title, excludeId = null) => {
  const baseSlug = title
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  
  let slug = baseSlug;
  let counter = 1;
  
  while (true) {
    const query = { slug };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    
    const existing = await Product.findOne(query);
    if (!existing) break;
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  
  return slug;
};

// Helper function to parse JSON fields
const parseJsonField = (field, defaultValue) => {
  if (field === undefined) return defaultValue;
  if (typeof field === 'string' && field.trim() !== '') {
    try {
      return JSON.parse(field);
    } catch (err) {
      return defaultValue;
    }
  }
  return field || defaultValue;
};

// Helper function to validate category attributes
async function validateCategoryAttributes(categoryId, attributes) {
  const category = await Category.findById(categoryId);
  
  if (!category || !category.attributes) return;

  const requiredAttributes = category.attributes.filter(attr => attr.isRequired);
  
  for (const reqAttr of requiredAttributes) {
    const providedAttr = attributes.find(
      attr => attr.attributeId && attr.attributeId.toString() === reqAttr._id.toString()
    );
    
    // Check if attribute is provided and has a value
    if (!providedAttr || 
        providedAttr.value === null || 
        providedAttr.value === undefined || 
        (typeof providedAttr.value === 'string' && providedAttr.value.trim() === '') ||
        (Array.isArray(providedAttr.value) && providedAttr.value.length === 0)) {
      throw new Error(`Required attribute "${reqAttr.name}" is missing or empty`);
    }

    // Type validation
    if (reqAttr.type === 'number' && isNaN(parseFloat(providedAttr.value))) {
      throw new Error(`Attribute "${reqAttr.name}" must be a valid number`);
    }

    // Validate select options
    if ((reqAttr.type === 'select' || reqAttr.type === 'multi-select') && 
        reqAttr.values && reqAttr.values.length > 0) {
      
      if (Array.isArray(providedAttr.value)) {
        // For multi-select, all values must be in options
        const invalidValues = providedAttr.value.filter(
          val => !reqAttr.values.includes(val)
        );
        if (invalidValues.length > 0) {
          throw new Error(`Invalid values for "${reqAttr.name}": ${invalidValues.join(', ')}`);
        }
      } else {
        // For single select, value must be in options
        if (!reqAttr.values.includes(providedAttr.value)) {
          throw new Error(`Value "${providedAttr.value}" is not valid for "${reqAttr.name}"`);
        }
      }
    }
  }
}

/* =========================
   COMMON POPULATE
========================= */
const productPopulate = [
  { 
    path: 'brand', 
    select: 'name logo' 
  },
  { 
    path: 'category', 
    select: 'name slug parentCategory level' 
  },
  { 
    path: 'parentCategory', 
    select: 'name slug' 
  },
  { 
    path: 'tax', 
    select: 'name rate cgst sgst igst isActive' 
  },
  { 
    path: 'discount', 
    select: 'name type value isActive startDate endDate' 
  }
];

/* =========================
   CREATE PRODUCT
========================= */
export const createProduct = async (req, res) => {
  try {
    const data = req.body;

    /* =========================
       PARSE JSON FIELDS
    ========================= */
    if (data.specifications !== undefined) {
      data.specifications = parseJsonField(data.specifications, {});
    }
    if (data.variants !== undefined) {
      data.variants = parseJsonField(data.variants, []);
    }
    if (data.highlights !== undefined) {
      data.highlights = parseJsonField(data.highlights, []);
    }
    if (data.categoryHierarchy !== undefined) {
      data.categoryHierarchy = parseJsonField(data.categoryHierarchy, []);
    }
    if (data.categoryAttributes !== undefined) {
      data.categoryAttributes = parseJsonField(data.categoryAttributes, []);
    }
    if (data.gallery !== undefined) {
      data.gallery = parseJsonField(data.gallery, []);
    }

    // Parse variants' categoryAttributes if they exist
    if (data.variants && Array.isArray(data.variants)) {
      data.variants = data.variants.map(variant => ({
        ...variant,
        categoryAttributes: parseJsonField(variant.categoryAttributes, [])
      }));
    }

    /* =========================
       VALIDATE REQUIRED FIELDS
    ========================= */
    const requiredFields = [
      { field: 'title', name: 'Title' },
      { field: 'mainSku', name: 'SKU' },
      { field: 'category', name: 'Category' },
      { field: 'hsnCode', name: 'HSN Code' },
      { field: 'tax', name: 'Tax' },
      { field: 'basePrice', name: 'Base Price' },
      { field: 'sellingPrice', name: 'Selling Price' }
    ];

    const missingFields = requiredFields
      .filter(({ field }) => !data[field] || data[field].toString().trim() === '')
      .map(({ name }) => name);

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Required fields missing: ${missingFields.join(', ')}`
      });
    }

    /* =========================
       DETERMINE PRODUCT TYPE
    ========================= */
    const productType = data.productType || 'simple';
    const isVariable = productType === 'variable';

    /* =========================
       SIMPLE PRODUCT: VALIDATE CATEGORY ATTRIBUTES
    ========================= */
    if (!isVariable && data.categoryAttributes !== undefined) {
      if (Array.isArray(data.categoryAttributes) && data.categoryAttributes.length > 0) {
        try {
          await validateCategoryAttributes(data.category, data.categoryAttributes);
        } catch (error) {
          return res.status(400).json({
            success: false,
            message: error.message
          });
        }
      }
    }

    /* =========================
       VARIABLE PRODUCT: HANDLE VARIANTS
    ========================= */
    if (isVariable) {
      // Validate variants exist
      if (!Array.isArray(data.variants) || data.variants.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Variable products must have at least one variant'
        });
      }

      // Check for duplicate SKUs within the variants array
      const variantSkus = data.variants.map(v => v.variantSku).filter(sku => sku && sku.trim() !== '');
      const uniqueSkus = [...new Set(variantSkus)];
      
      if (variantSkus.length !== uniqueSkus.length) {
        // Find duplicates
        const duplicates = variantSkus.filter((sku, index) => variantSkus.indexOf(sku) !== index);
        
        return res.status(400).json({
          success: false,
          message: `Variant SKUs must be unique within the product. Duplicates found: ${duplicates.join(', ')}`
        });
      }

      // Process each variant
      for (let i = 0; i < data.variants.length; i++) {
        const variant = data.variants[i];
        
        // Validate variant SKU
        if (!variant.variantSku || variant.variantSku.trim() === '') {
          return res.status(400).json({
            success: false,
            message: `Variant ${i + 1} must have a SKU`
          });
        }

        // Check SKU uniqueness against existing products
        const existingSku = await Product.findOne({
          'variants.variantSku': variant.variantSku.trim()
        });
        if (existingSku) {
          return res.status(400).json({
            success: false,
            message: `Variant SKU "${variant.variantSku}" already exists in product "${existingSku.title}"`
          });
        }

        // Parse variant category attributes
        if (variant.categoryAttributes && variant.categoryAttributes.length > 0) {
          try {
            await validateCategoryAttributes(data.category, variant.categoryAttributes);
          } catch (error) {
            return res.status(400).json({
              success: false,
              message: `Variant "${variant.variantSku}": ${error.message}`
            });
          }
        }

        // Parse variant prices and stock
        variant.price = parseFloat(variant.price) || 0;
        variant.discountedPrice = variant.discountedPrice ? parseFloat(variant.discountedPrice) : variant.price;
        variant.stockQuantity = parseInt(variant.stockQuantity) || 0;
      }

      // Clear category attributes from main product for variable products
      data.categoryAttributes = [];
    }

    /* =========================
       VALIDATE NUMERIC FIELDS
    ========================= */
    data.basePrice = parseFloat(data.basePrice);
    data.sellingPrice = parseFloat(data.sellingPrice);
    data.compareAtPrice = data.compareAtPrice ? parseFloat(data.compareAtPrice) : null;
    data.stockQuantity = parseInt(data.stockQuantity) || 0;

    if (isNaN(data.basePrice) || data.basePrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Base price must be a valid number'
      });
    }
    if (isNaN(data.sellingPrice) || data.sellingPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Selling price must be a valid number'
      });
    }

    /* =========================
       MAIN IMAGE HANDLING
    ========================= */
    let mainImageUrl = '';
    if (req.files?.mainImage?.[0]) {
      mainImageUrl = `/uploads/products/main/${req.files.mainImage[0].filename}`;
    } else if (data.mainImage?.trim()) {
      mainImageUrl = data.mainImage.trim();
    } else {
      return res.status(400).json({
        success: false,
        message: 'Main image is required'
      });
    }

    /* =========================
       GALLERY IMAGE HANDLING
    ========================= */
    const galleryImages = [];
    if (req.files?.gallery) {
      req.files.gallery.forEach((file, index) => {
        galleryImages.push({
          url: `/uploads/products/gallery/${file.filename}`,
          isFeatured: false,
          sortOrder: index
        });
      });
    }

    /* =========================
       CATEGORY VALIDATION
    ========================= */
    if (!mongoose.Types.ObjectId.isValid(data.category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }

    const category = await Category.findById(data.category);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    /* =========================
       BUILD CATEGORY HIERARCHY
    ========================= */
    if (!data.categoryHierarchy || data.categoryHierarchy.length === 0) {
      data.categoryHierarchy = await buildCategoryHierarchy(category);
    }

    // Set parentCategory
    if (data.categoryHierarchy.length > 1) {
      data.parentCategory = data.categoryHierarchy[data.categoryHierarchy.length - 2].categoryId;
    } else {
      data.parentCategory = null;
    }

    /* =========================
       SKU UNIQUENESS CHECK
    ========================= */
    const skuExists = await Product.findOne({ 
      mainSku: data.mainSku.trim() 
    });
    if (skuExists) {
      return res.status(400).json({
        success: false,
        message: 'Main SKU already exists'
      });
    }
    data.mainSku = data.mainSku.trim();

    /* =========================
       BRAND VALIDATION (OPTIONAL)
    ========================= */
    let brandId = null;
    if (data.brand && data.brand.toString().trim() !== '') {
      if (!mongoose.Types.ObjectId.isValid(data.brand)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid brand ID'
        });
      }
      
      const brandExists = await Brand.findById(data.brand);
      if (!brandExists) {
        return res.status(404).json({
          success: false,
          message: 'Brand not found'
        });
      }
      brandId = data.brand;
    }

    /* =========================
       TAX VALIDATION (REQUIRED)
    ========================= */
    if (!mongoose.Types.ObjectId.isValid(data.tax)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid tax ID'
      });
    }

    const taxExists = await Tax.findById(data.tax);
    if (!taxExists) {
      return res.status(404).json({
        success: false,
        message: 'Tax slab not found'
      });
    }

    /* =========================
       DISCOUNT VALIDATION (OPTIONAL)
    ========================= */
    let discountId = null;
    if (data.discount && data.discount.toString().trim() !== '') {
      if (!mongoose.Types.ObjectId.isValid(data.discount)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid discount ID'
        });
      }

      const discountExists = await Discount.findById(data.discount);
      if (!discountExists) {
        return res.status(404).json({
          success: false,
          message: 'Discount not found'
        });
      }
      discountId = data.discount;
    }

    /* =========================
       CONVERT BOOLEAN FIELDS
    ========================= */
    const booleanFields = ['manageStock', 'isFeatured', 'isOnSale', 'isReturnable'];
    booleanFields.forEach(field => {
      if (data[field] !== undefined) {
        data[field] = data[field] === 'true' || data[field] === true;
      }
    });

    /* =========================
       CONVERT NUMBER FIELDS
    ========================= */
    const numberFields = [
      'basePrice',
      'sellingPrice',
      'compareAtPrice',
      'stockQuantity',
      'weight',
      'returnWindow'
    ];

    numberFields.forEach(field => {
      if (data[field] !== undefined) {
        if (field === 'compareAtPrice' && (data[field] === '' || data[field] === null)) {
          data[field] = null;
        } else {
          const numValue = parseFloat(data[field]);
          if (!isNaN(numValue)) {
            data[field] = field === 'returnWindow' ? Math.max(0, numValue) : Math.max(0, numValue);
          } else {
            delete data[field];
          }
        }
      }
    });

    // Handle dimensions separately
    if (data.dimensions && typeof data.dimensions === 'object') {
      const dimensions = {};
      if (data.dimensions.length !== undefined) dimensions.length = parseFloat(data.dimensions.length) || 0;
      if (data.dimensions.width !== undefined) dimensions.width = parseFloat(data.dimensions.width) || 0;
      if (data.dimensions.height !== undefined) dimensions.height = parseFloat(data.dimensions.height) || 0;
      data.dimensions = dimensions;
    }

    /* =========================
       PREPARE PRODUCT DATA
    ========================= */
    const productData = {
      title: data.title.trim(),
      mainSku: data.mainSku,
      productType: productType,
      category: data.category,
      categoryHierarchy: data.categoryHierarchy,
      parentCategory: data.parentCategory,
      brand: brandId,
      hsnCode: data.hsnCode.trim(),
      tax: data.tax,
      discount: discountId,
      basePrice: data.basePrice,
      sellingPrice: data.sellingPrice,
      compareAtPrice: data.compareAtPrice,
      currency: data.currency || 'INR',
      description: (data.description || '').trim(),
      shortDescription: (data.shortDescription || '').trim(),
      highlights: data.highlights || [],
      mainImage: mainImageUrl,
      gallery: galleryImages.length > 0 ? galleryImages : (data.gallery || []),
      manageStock: data.manageStock !== false,
      stockQuantity: data.stockQuantity,
      stockStatus: data.stockStatus || 'in_stock',
      isFeatured: data.isFeatured === true,
      isOnSale: data.isOnSale === true,
      status: data.status || 'draft',
      createdBy: req.user?._id,
      specifications: data.specifications || {},
      categoryAttributes: isVariable ? [] : (data.categoryAttributes || [])
    };

    // Handle specifications with defaults
    if (!productData.specifications) {
      productData.specifications = {
        weight: data.specifications?.weight || '',
        dimensions: data.specifications?.dimensions || {
          length: '',
          width: '',
          height: ''
        },
        warrantyPeriod: data.specifications?.warrantyPeriod || '1 Year',
        isReturnable: data.specifications?.isReturnable !== false,
        returnWindow: parseInt(data.specifications?.returnWindow) || 7,
        shippingClass: data.specifications?.shippingClass || 'standard'
      };
    }

    // Add variants for variable products
    if (isVariable) {
      productData.variants = data.variants.map(variant => ({
        variantSku: variant.variantSku.trim(),
        variantName: (variant.variantName || '').trim(),
        price: variant.price,
        discountedPrice: variant.discountedPrice,
        stockQuantity: variant.stockQuantity,
        categoryAttributes: variant.categoryAttributes || [],
        images: variant.images || [],
        thumbnail: variant.thumbnail || '',
        isDefault: variant.isDefault === true,
        isActive: variant.isActive !== false
      }));
    }

    /* =========================
       GENERATE SLUG
    ========================= */
    productData.slug = await generateSlug(productData.title);

    /* =========================
       CREATE PRODUCT
    ========================= */
    const product = await Product.create(productData);

    /* =========================
       RESPONSE
    ========================= */
    const populatedProduct = await Product.findById(product._id)
      .populate('brand category tax discount');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: populatedProduct.toObject()
    });
  } catch (error) {
    console.error('Create Product Error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      const fieldName = field === 'mainSku' ? 'SKU' : field === 'slug' ? 'Slug' : field;
      return res.status(400).json({
        success: false,
        message: `${fieldName} already exists`
      });
    }
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create product'
    });
  }
};

/* =========================
   UPDATE PRODUCT
========================= */
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    /* =========================
       PARSE JSON FIELDS
    ========================= */
    if (data.specifications !== undefined) {
      data.specifications = parseJsonField(data.specifications, {});
    }
    if (data.variants !== undefined) {
      data.variants = parseJsonField(data.variants, []);
    }
    if (data.highlights !== undefined) {
      data.highlights = parseJsonField(data.highlights, []);
    }
    if (data.categoryHierarchy !== undefined) {
      data.categoryHierarchy = parseJsonField(data.categoryHierarchy, []);
    }
    if (data.categoryAttributes !== undefined) {
      data.categoryAttributes = parseJsonField(data.categoryAttributes, []);
    }
    if (data.gallery !== undefined) {
      data.gallery = parseJsonField(data.gallery, []);
    }

    // Parse variants' categoryAttributes if they exist
    if (data.variants && Array.isArray(data.variants)) {
      data.variants = data.variants.map(variant => ({
        ...variant,
        categoryAttributes: parseJsonField(variant.categoryAttributes, [])
      }));
    }

    /* =========================
       DETERMINE PRODUCT TYPE
    ========================= */
    const newProductType = data.productType || product.productType;
    const isVariable = newProductType === 'variable';
    const wasVariable = product.productType === 'variable';

    /* =========================
       HANDLE PRODUCT TYPE CHANGE
    ========================= */
    if (newProductType !== product.productType) {
      // Changing from simple to variable
      if (!wasVariable && isVariable) {
        if (!data.variants || !Array.isArray(data.variants) || data.variants.length === 0) {
          return res.status(400).json({
            success: false,
            message: 'Variable products must have at least one variant'
          });
        }
        // Clear product-level attributes
        data.categoryAttributes = [];
      }
      // Changing from variable to simple
      else if (wasVariable && !isVariable) {
        // Use default variant data for simple product
        if (product.variants && product.variants.length > 0) {
          const defaultVariant = product.variants.find(v => v.isDefault) || product.variants[0];
          if (defaultVariant) {
            data.sellingPrice = defaultVariant.price;
            data.stockQuantity = defaultVariant.stockQuantity;
            // Move variant attributes to product attributes
            data.categoryAttributes = defaultVariant.categoryAttributes || [];
          }
        }
        data.variants = [];
      }
    }

    /* =========================
       SIMPLE PRODUCT: VALIDATE CATEGORY ATTRIBUTES
    ========================= */
    if (!isVariable && data.categoryAttributes !== undefined) {
      if (Array.isArray(data.categoryAttributes) && data.categoryAttributes.length > 0) {
        try {
          await validateCategoryAttributes(
            data.category || product.category, 
            data.categoryAttributes
          );
        } catch (error) {
          return res.status(400).json({
            success: false,
            message: error.message
          });
        }
      }
    } else if (isVariable && data.categoryAttributes !== undefined) {
      // For variable products, clear main product category attributes
      data.categoryAttributes = [];
    }

    /* =========================
      VARIABLE PRODUCT: HANDLE VARIANTS
    ========================= */
    if (isVariable && data.variants !== undefined) {
      if (!Array.isArray(data.variants) || data.variants.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Variable products must have at least one variant'
        });
      }

      // Check for duplicate SKUs within the variants array
      const variantSkus = data.variants.map(v => v.variantSku).filter(sku => sku && sku.trim() !== '');
      const uniqueSkus = [...new Set(variantSkus)];
      
      if (variantSkus.length !== uniqueSkus.length) {  // ← FIXED: Use .length not .size
        // Find duplicates
        const duplicates = variantSkus.filter((sku, index) => variantSkus.indexOf(sku) !== index);
        
        return res.status(400).json({
          success: false,
          message: `Variant SKUs must be unique within the product. Duplicates found: ${duplicates.join(', ')}`
        });
      }

      // Validate each variant
      for (let i = 0; i < data.variants.length; i++) {
        const variant = data.variants[i];
        
        // Validate variant SKU
        if (!variant.variantSku || variant.variantSku.trim() === '') {
          return res.status(400).json({
            success: false,
            message: `Variant ${i + 1} must have a SKU`
          });
        }

        // Check SKU uniqueness (excluding current product)
        const existingVariant = await Product.findOne({
          'variants.variantSku': variant.variantSku.trim(),
          _id: { $ne: id }
        });
        if (existingVariant) {
          return res.status(400).json({
            success: false,
            message: `Variant SKU "${variant.variantSku}" already exists in product "${existingVariant.title}"`
          });
        }

        // Parse variant category attributes
        if (variant.categoryAttributes && variant.categoryAttributes.length > 0) {
          try {
            await validateCategoryAttributes(
              data.category || product.category,
              variant.categoryAttributes
            );
          } catch (error) {
            return res.status(400).json({
              success: false,
              message: `Variant "${variant.variantSku}": ${error.message}`
            });
          }
        }

        // Parse variant prices and stock
        variant.price = parseFloat(variant.price) || 0;
        variant.discountedPrice = variant.discountedPrice ? parseFloat(variant.discountedPrice) : variant.price;
        variant.stockQuantity = parseInt(variant.stockQuantity) || 0;
      }
    }

    /* =========================
       GENERATE NEW SLUG IF TITLE CHANGED
    ========================= */
    if (data.title && data.title !== product.title) {
      data.slug = await generateSlug(data.title, id);
    }

    /* =========================
       CHECK MAIN SKU UNIQUENESS
    ========================= */
    if (data.mainSku && data.mainSku !== product.mainSku) {
      const existingSku = await Product.findOne({
        mainSku: data.mainSku.trim(),
        _id: { $ne: id }
      });
      
      if (existingSku) {
        return res.status(400).json({
          success: false,
          message: 'SKU already exists'
        });
      }
      data.mainSku = data.mainSku.trim();
    }

    /* =========================
       CATEGORY VALIDATION
    ========================= */
    if (data.category && data.category !== product.category.toString()) {
      if (!mongoose.Types.ObjectId.isValid(data.category)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid category ID'
        });
      }

      const categoryExists = await Category.findById(data.category);
      if (!categoryExists) {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      // Build new hierarchy
      data.categoryHierarchy = await buildCategoryHierarchy(categoryExists);
      
      // Set parentCategory
      if (data.categoryHierarchy.length > 1) {
        data.parentCategory = data.categoryHierarchy[data.categoryHierarchy.length - 2].categoryId;
      } else {
        data.parentCategory = null;
      }
    }

    /* =========================
       BRAND VALIDATION
    ========================= */
    if (data.brand !== undefined) {
      if (data.brand === '' || data.brand === null) {
        data.brand = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(data.brand)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid brand ID'
          });
        }
        
        const brandExists = await Brand.findById(data.brand);
        if (!brandExists) {
          return res.status(404).json({
            success: false,
            message: 'Brand not found'
          });
        }
      }
    }

    /* =========================
       TAX VALIDATION
    ========================= */
    if (data.tax && data.tax !== product.tax?.toString()) {
      if (!mongoose.Types.ObjectId.isValid(data.tax)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid tax ID'
        });
      }

      const taxExists = await Tax.findById(data.tax);
      if (!taxExists) {
        return res.status(404).json({
          success: false,
          message: 'Tax slab not found'
        });
      }
    }

    /* =========================
       DISCOUNT VALIDATION
    ========================= */
    if (data.discount !== undefined) {
      if (data.discount === '' || data.discount === null) {
        data.discount = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(data.discount)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid discount ID'
          });
        }

        const discountExists = await Discount.findById(data.discount);
        if (!discountExists) {
          return res.status(404).json({
            success: false,
            message: 'Discount not found'
          });
        }
      }
    }

    /* =========================
       HANDLE IMAGE UPDATES
    ========================= */
    if (req.files) {
      if (req.files.mainImage && req.files.mainImage[0]) {
        data.mainImage = `/uploads/products/main/${req.files.mainImage[0].filename}`;
      }
      
      if (req.files.gallery) {
        const newGalleryImages = req.files.gallery.map((file, index) => ({
          url: `/uploads/products/gallery/${file.filename}`,
          isFeatured: false,
          sortOrder: (product.gallery?.length || 0) + index
        }));
        
        // Append to existing gallery
        data.gallery = [...(product.gallery || []), ...newGalleryImages];
      }
    }

    /* =========================
       CONVERT BOOLEAN FIELDS
    ========================= */
    const booleanFields = ['manageStock', 'isFeatured', 'isOnSale', 'isReturnable'];
    booleanFields.forEach(field => {
      if (data[field] !== undefined) {
        data[field] = data[field] === 'true' || data[field] === true;
      }
    });

    /* =========================
       CONVERT NUMBER FIELDS
    ========================= */
    const numberFields = [
      'basePrice',
      'sellingPrice',
      'compareAtPrice',
      'stockQuantity',
      'weight',
      'returnWindow'
    ];

    numberFields.forEach(field => {
      if (data[field] !== undefined) {
        if (field === 'compareAtPrice' && (data[field] === '' || data[field] === null)) {
          data[field] = null;
        } else {
          const numValue = parseFloat(data[field]);
          if (!isNaN(numValue)) {
            data[field] = field === 'returnWindow' ? Math.max(0, numValue) : Math.max(0, numValue);
          } else {
            delete data[field];
          }
        }
      }
    });

    // Handle dimensions separately
    if (data.dimensions && typeof data.dimensions === 'object') {
      const dimensions = {};
      if (data.dimensions.length !== undefined) dimensions.length = parseFloat(data.dimensions.length) || 0;
      if (data.dimensions.width !== undefined) dimensions.width = parseFloat(data.dimensions.width) || 0;
      if (data.dimensions.height !== undefined) dimensions.height = parseFloat(data.dimensions.height) || 0;
      data.dimensions = dimensions;
    }

    /* =========================
       UPDATE PRODUCT
    ========================= */
    Object.assign(product, data);
    await product.save();

    /* =========================
       RESPONSE
    ========================= */
    const updatedProduct = await Product.findById(id)
      .populate('brand category tax discount');

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct.toObject()
    });
  } catch (error) {
    console.error('Update Product Error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field === 'slug' ? 'Slug' : field === 'mainSku' ? 'SKU' : field} already exists`
      });
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update product'
    });
  }
};

/* =========================
   GET ALL PRODUCTS (WITH CATEGORY FILTERING)
========================= */
export const getAllProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      category,
      brand,
      status,
      isFeatured,
      minPrice,
      maxPrice,
      inStock,
      includeDescendants = 'true',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = {};

    // Text search
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: regex },
        { mainSku: regex },
        { description: regex },
        { 'variants.variantName': regex }
      ];
    }

    // Filter by category (with or without descendants)
    if (category && mongoose.Types.ObjectId.isValid(category)) {
      if (includeDescendants === 'true') {
        // Use the static method to find products in category and its descendants
        const products = await Product.findByCategory(category, true);
        const productIds = products.map(p => p._id);
        query._id = { $in: productIds };
      } else {
        query.category = category;
      }
    }

    // Filter by brand
    if (brand && mongoose.Types.ObjectId.isValid(brand)) {
      query.brand = brand;
    }

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by featured
    if (isFeatured !== undefined) {
      query.isFeatured = isFeatured === 'true';
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.sellingPrice = {};
      if (minPrice) query.sellingPrice.$gte = Number(minPrice);
      if (maxPrice) query.sellingPrice.$lte = Number(maxPrice);
    }

    // Stock filter
    if (inStock !== undefined) {
      if (inStock === 'true') {
        query.$or = [
          { stockQuantity: { $gt: 0 } },
          { 'variants.stockQuantity': { $gt: 0 } }
        ];
      } else {
        query.$and = [
          { stockQuantity: { $lte: 0 } },
          { $or: [
            { productType: 'simple' },
            { 'variants.stockQuantity': { $lte: 0 } }
          ]}
        ];
      }
    }

    const skip = (Number(page) - 1) * Number(limit);
    const sortDirection = sortOrder === 'desc' ? -1 : 1;

    // Build sort object
    let sort = {};
    if (sortBy === 'price') {
      sort = { sellingPrice: sortDirection };
    } else if (sortBy === 'name') {
      sort = { title: sortDirection };
    } else if (sortBy === 'viewCount') {
      sort = { viewCount: sortDirection };
    } else if (sortBy === 'stock') {
      sort = { stockQuantity: sortDirection };
    } else {
      sort = { [sortBy]: sortDirection };
    }

    // Execute query
    const products = await Product.find(query)
      .populate(productPopulate)
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    const total = await Product.countDocuments(query);

    // Convert to objects with virtuals and handle attribute serialization
    const productsWithVirtuals = products.map(product => {
      const productObj = product.toObject();
      
      // Handle categoryAttributes serialization - KEEP ALL METADATA
      if (productObj.categoryAttributes) {
        // If it's a Map
        if (productObj.categoryAttributes instanceof Map) {
          const attributesObj = {};
          for (const [key, value] of productObj.categoryAttributes.entries()) {
            // Keep the entire object structure including type, label, etc.
            if (value && typeof value === 'object') {
              // Convert to plain object if it's a Mongoose document
              attributesObj[key] = value.toObject ? value.toObject() : { ...value };
            } else {
              attributesObj[key] = value;
            }
          }
          productObj.categoryAttributes = attributesObj;
        } 
        // If it's an object
        else if (typeof productObj.categoryAttributes === 'object') {
          const attributesObj = {};
          for (const [key, value] of Object.entries(productObj.categoryAttributes)) {
            if (value && typeof value === 'object') {
              // Convert to plain object if it's a Mongoose document
              attributesObj[key] = value.toObject ? value.toObject() : { ...value };
            } else {
              attributesObj[key] = value;
            }
          }
          productObj.categoryAttributes = attributesObj;
        }
      }
      
      // Handle attributes serialization
      if (productObj.attributes) {
        if (productObj.attributes instanceof Map) {
          const attributesObj = {};
          for (const [key, value] of productObj.attributes.entries()) {
            if (value && typeof value === 'object') {
              attributesObj[key] = value.toObject ? value.toObject() : { ...value };
            } else {
              attributesObj[key] = value;
            }
          }
          productObj.attributes = attributesObj;
        } else if (typeof productObj.attributes === 'object') {
          const attributesObj = {};
          for (const [key, value] of Object.entries(productObj.attributes)) {
            if (value && typeof value === 'object') {
              attributesObj[key] = value.toObject ? value.toObject() : { ...value };
            } else {
              attributesObj[key] = value;
            }
          }
          productObj.attributes = attributesObj;
        }
      }
      
      // If you want to ensure both fields have the same structure for frontend compatibility
      if (!productObj.categoryAttributes || Object.keys(productObj.categoryAttributes).length === 0) {
        if (productObj.attributes && Object.keys(productObj.attributes).length > 0) {
          productObj.categoryAttributes = { ...productObj.attributes };
        }
      } else if (!productObj.attributes || Object.keys(productObj.attributes).length === 0) {
        if (productObj.categoryAttributes && Object.keys(productObj.categoryAttributes).length > 0) {
          productObj.attributes = { ...productObj.categoryAttributes };
        }
      }

      return productObj;
    });

    console.log('Get All Products Query:', productsWithVirtuals);

    res.json({
      success: true,
      data: productsWithVirtuals,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get Products Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products'
    });
  }
};

/* =========================
   GET SINGLE PRODUCT BY ID
========================= */
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findById(id)
      .populate(productPopulate);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Convert to object with virtuals
    const productData = product.toObject();
    
    // Handle categoryAttributes serialization - KEEP ALL METADATA
    if (productData.categoryAttributes) {
      // If it's a Map
      if (productData.categoryAttributes instanceof Map) {
        const attributesObj = {};
        for (const [key, value] of productData.categoryAttributes.entries()) {
          // Keep the entire object structure
          if (value && typeof value === 'object') {
            // Convert to plain object if it's a Mongoose document
            attributesObj[key] = value.toObject ? value.toObject() : { ...value };
          } else {
            attributesObj[key] = value;
          }
        }
        productData.categoryAttributes = attributesObj;
      } 
      // If it's already an object
      else if (typeof productData.categoryAttributes === 'object') {
        const attributesObj = {};
        for (const [key, value] of Object.entries(productData.categoryAttributes)) {
          // Keep the entire object structure
          if (value && typeof value === 'object') {
            attributesObj[key] = value.toObject ? value.toObject() : { ...value };
          } else {
            attributesObj[key] = value;
          }
        }
        productData.categoryAttributes = attributesObj;
      }
    }
    
    // Handle attributes serialization if it's a Map
    if (productData.attributes) {
      if (productData.attributes instanceof Map) {
        const attributesObj = {};
        for (const [key, value] of productData.attributes.entries()) {
          if (value && typeof value === 'object') {
            attributesObj[key] = value.toObject ? value.toObject() : { ...value };
          } else {
            attributesObj[key] = value;
          }
        }
        productData.attributes = attributesObj;
      } else if (typeof productData.attributes === 'object') {
        // Ensure plain objects are properly handled
        const attributesObj = {};
        for (const [key, value] of Object.entries(productData.attributes)) {
          if (value && typeof value === 'object') {
            attributesObj[key] = value.toObject ? value.toObject() : { ...value };
          } else {
            attributesObj[key] = value;
          }
        }
        productData.attributes = attributesObj;
      }
    }
    
    // Ensure both fields have proper data for frontend
    // If categoryAttributes exists but has object definitions without values,
    // merge with values from attributes field
    if (productData.categoryAttributes && Object.keys(productData.categoryAttributes).length > 0) {
      // Check if categoryAttributes has definition objects (with type, values properties)
      const hasDefinitionObjects = Object.values(productData.categoryAttributes).some(
        v => v && typeof v === 'object' && v.type && v.values
      );
      
      if (hasDefinitionObjects && productData.attributes && Object.keys(productData.attributes).length > 0) {
        // Merge attribute values into definition objects
        Object.keys(productData.categoryAttributes).forEach(key => {
          const attrDef = productData.categoryAttributes[key];
          if (attrDef && typeof attrDef === 'object' && attrDef.type) {
            // Get value from attributes field
            const attrValue = productData.attributes[key];
            if (attrValue !== undefined) {
              attrDef.value = attrValue;
            }
          }
        });
      }
    }
    
    // If categoryAttributes is empty but attributes has data, copy it
    if ((!productData.categoryAttributes || Object.keys(productData.categoryAttributes).length === 0) &&
        productData.attributes && Object.keys(productData.attributes).length > 0) {
      productData.categoryAttributes = { ...productData.attributes };
    }
    
    // If attributes is empty but categoryAttributes has data, copy it
    if ((!productData.attributes || Object.keys(productData.attributes).length === 0) &&
        productData.categoryAttributes && Object.keys(productData.categoryAttributes).length > 0) {
      productData.attributes = { ...productData.categoryAttributes };
    }

    console.log('FINAL Product Data for Edit:', {
      id: productData._id,
      title: productData.title,
      categoryAttributes: productData.categoryAttributes,
      attributes: productData.attributes
    });

    res.json({
      success: true,
      data: productData
    });
  } catch (error) {
    console.error('Get Product Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch product'
    });
  }
};

/* =========================
   GET PRODUCT BY SLUG
========================= */
export const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const product = await Product.findOne({ slug })
      .populate(productPopulate);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Increment view count
    product.viewCount += 1;
    await product.save();

    res.json({ 
      success: true, 
      data: product.toObject()
    });
  } catch (error) {
    console.error('Get Product By Slug Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch product'
    });
  }
};

/* =========================
   DELETE PRODUCT
========================= */
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { method = 'soft' } = req.query;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    await Product.findByIdAndDelete(id);
    return res.json({
      success: true,
      message: 'Product permanently deleted'
    });
  } catch (error) {
    console.error('Delete Product Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product'
    });
  }
};

/* =========================
   RESTORE PRODUCT
========================= */
export const restoreProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    product.status = 'active';
    await product.save();

    res.json({
      success: true,
      message: 'Product restored successfully'
    });
  } catch (error) {
    console.error('Restore Product Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to restore product'
    });
  }
};

/* =========================
   FEATURED PRODUCTS
========================= */
export const getFeaturedProducts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;

    const query = {
      isFeatured: true,
      status: 'active'
    };

    // Filter by category if provided
    if (req.query.category && mongoose.Types.ObjectId.isValid(req.query.category)) {
      const includeDescendants = req.query.includeDescendants === 'true';
      const products = await Product.findByCategory(req.query.category, includeDescendants);
      const productIds = products.map(p => p._id);
      query._id = { $in: productIds };
    }

    const products = await Product.find(query)
      .populate(productPopulate)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Product.countDocuments(query);

    const productsWithVirtuals = products.map(product => product.toObject());

    res.json({
      success: true,
      data: productsWithVirtuals,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get Featured Products Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch featured products'
    });
  }
};

/* =========================
   NEW ARRIVALS
========================= */
export const getNewArrivals = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const days = parseInt(req.query.days) || 7;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const query = {
      status: 'active',
      createdAt: { $gte: cutoffDate }
    };

    // Filter by category if provided
    if (req.query.category && mongoose.Types.ObjectId.isValid(req.query.category)) {
      query.category = req.query.category;
    }

    const products = await Product.find(query)
      .populate(productPopulate)
      .limit(limit)
      .sort({ createdAt: -1 });

    const productsWithVirtuals = products.map(product => product.toObject());

    res.json({
      success: true,
      data: productsWithVirtuals
    });
  } catch (error) {
    console.error('Get New Arrivals Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch new arrivals'
    });
  }
};

/* =========================
   SEARCH PRODUCTS
========================= */
export const searchProducts = async (req, res) => {
  try {
    const { q, limit = 20, category, minPrice, maxPrice, sortBy = 'relevance' } = req.query;

    if (!q || q.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const searchRegex = new RegExp(q.trim(), 'i');

    const query = {
      $or: [
        { title: { $regex: searchRegex } },
        { description: { $regex: searchRegex } },
        { 'variants.variantName': { $regex: searchRegex } },
        { highlights: { $regex: searchRegex } }
      ],
      status: 'active'
    };

    // Filter by category
    if (category && mongoose.Types.ObjectId.isValid(category)) {
      query.category = category;
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.sellingPrice = {};
      if (minPrice) query.sellingPrice.$gte = Number(minPrice);
      if (maxPrice) query.sellingPrice.$lte = Number(maxPrice);
    }

    // Build sort
    let sort = {};
    switch (sortBy) {
      case 'price_low':
        sort = { sellingPrice: 1 };
        break;
      case 'price_high':
        sort = { sellingPrice: -1 };
        break;
      case 'newest':
        sort = { createdAt: -1 };
        break;
      case 'popular':
        sort = { viewCount: -1 };
        break;
      default: // relevance
        sort = { score: { $meta: 'textScore' } };
    }

    const products = await Product.find(query)
      .populate(productPopulate)
      .limit(parseInt(limit))
      .sort(sort);

    const productsWithVirtuals = products.map(product => product.toObject());

    res.json({
      success: true,
      data: productsWithVirtuals,
      count: products.length
    });
  } catch (error) {
    console.error('Search Products Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search products'
    });
  }
};

/* =========================
   GET PRODUCT STATISTICS
========================= */
export const getProductStats = async (req, res) => {
  try {
    const [
      totalProducts,
      activeProducts,
      featuredProducts,
      lowStockProducts,
      draftProducts,
      variableProducts
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: 'active' }),
      Product.countDocuments({ isFeatured: true }),
      Product.countDocuments({
        $or: [
          { stockQuantity: { $lt: 10 } },
          { 'variants.stockQuantity': { $lt: 10 } }
        ],
        status: 'active'
      }),
      Product.countDocuments({ status: 'draft' }),
      Product.countDocuments({ productType: 'variable' })
    ]);

    // Calculate total inventory value
    const totalValueResult = await Product.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: null,
          totalValue: {
            $sum: {
              $multiply: ['$sellingPrice', '$stockQuantity']
            }
          }
        }
      }
    ]);

    // Get products by status distribution
    const statusDistribution = await Product.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get products by category distribution
    const categoryDistribution = await Product.aggregate([
      { $match: { status: 'active' } },
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'categoryInfo'
        }
      },
      { $unwind: '$categoryInfo' },
      {
        $group: {
          _id: '$categoryInfo.name',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Get top viewed products
    const topViewed = await Product.find({ status: 'active' })
      .populate('category', 'name')
      .populate('parentCategory', 'name')
      .sort({ viewCount: -1 })
      .limit(5)
      .select('title viewCount sellingPrice mainImage categoryPath');

    res.json({
      success: true,
      data: {
        totalProducts,
        activeProducts,
        featuredProducts,
        lowStockProducts,
        draftProducts,
        variableProducts,
        totalInventoryValue: totalValueResult[0]?.totalValue || 0,
        statusDistribution,
        categoryDistribution,
        topViewed
      }
    });
  } catch (error) {
    console.error('Get Product Stats Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch product statistics'
    });
  }
};

/* =========================
   BULK DELETE PRODUCTS
========================= */
export const bulkDeleteProducts = async (req, res) => {
  try {
    const { productIds, method = 'soft' } = req.body;

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of product IDs to delete'
      });
    }

    // Validate all IDs
    const invalidIds = productIds.filter(id => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid product IDs: ${invalidIds.join(', ')}`
      });
    }

    result = await Product.deleteMany({
      _id: { $in: productIds }
    });

    res.status(200).json({
      success: true,
      message: `Successfully deleted ${result.deletedCount} product(s)`,
      data: {
        deletedCount: result.deletedCount
      }
    });
  } catch (error) {
    console.error('Bulk Delete Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete products'
    });
  }
};

/* =========================
   BULK UPDATE PRODUCTS
========================= */
export const bulkUpdateProducts = async (req, res) => {
  try {
    const { productIds, updateData } = req.body;

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of product IDs'
      });
    }

    if (!updateData || typeof updateData !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Please provide update data'
      });
    }

    // Validate all IDs
    const invalidIds = productIds.filter(id => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid product IDs: ${invalidIds.join(', ')}`
      });
    }

    // Remove fields that shouldn't be bulk updated
    const allowedFields = ['status', 'isFeatured', 'isOnSale', 'stockQuantity', 'sellingPrice', 'category', 'brand'];
    const filteredUpdate = {};
    
    for (const key in updateData) {
      if (allowedFields.includes(key)) {
        filteredUpdate[key] = updateData[key];
      }
    }

    if (Object.keys(filteredUpdate).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    // Convert boolean fields
    if (filteredUpdate.isFeatured !== undefined) {
      filteredUpdate.isFeatured = filteredUpdate.isFeatured === 'true' || filteredUpdate.isFeatured === true;
    }

    if (filteredUpdate.isOnSale !== undefined) {
      filteredUpdate.isOnSale = filteredUpdate.isOnSale === 'true' || filteredUpdate.isOnSale === true;
    }

    // Convert number fields safely
    if (filteredUpdate.stockQuantity !== undefined) {
      const numValue = parseFloat(filteredUpdate.stockQuantity);
      filteredUpdate.stockQuantity = isNaN(numValue) ? 0 : numValue;
    }

    if (filteredUpdate.sellingPrice !== undefined) {
      const numValue = parseFloat(filteredUpdate.sellingPrice);
      filteredUpdate.sellingPrice = isNaN(numValue) ? 0 : numValue;
    }

    // If category is being updated, skip for bulk update (handle individually)
    if (filteredUpdate.category) {
      delete filteredUpdate.category;
    }

    // Perform bulk update
    const result = await Product.updateMany(
      { _id: { $in: productIds } },
      { $set: filteredUpdate }
    );

    res.json({
      success: true,
      message: `Successfully updated ${result.modifiedCount} product(s)`,
      data: {
        modifiedCount: result.modifiedCount
      }
    });
  } catch (error) {
    console.error('Bulk Update Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update products'
    });
  }
};

/* =========================
   GET RELATED PRODUCTS
========================= */
export const getRelatedProducts = async (req, res) => {
  try {
    const { id } = req.params;
    const limit = parseInt(req.query.limit) || 4;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findById(id).select('category brand parentCategory');
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Use category hierarchy for better related products
    let categoryFilter = { category: product.category };
    
    // If product has parent category, also include products from same parent category
    if (product.parentCategory) {
      categoryFilter = {
        $or: [
          { category: product.category },
          { parentCategory: product.parentCategory }
        ]
      };
    }

    const relatedProducts = await Product.find({
      _id: { $ne: id },
      status: 'active',
      $or: [
        categoryFilter,
        { brand: product.brand }
      ]
    })
      .populate(productPopulate)
      .limit(limit)
      .sort({ createdAt: -1 });

    const productsWithVirtuals = relatedProducts.map(p => p.toObject());

    res.json({
      success: true,
      data: productsWithVirtuals
    });
  } catch (error) {
    console.error('Get Related Products Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch related products'
    });
  }
};

/* =========================
   UPDATE PRODUCT STOCK
========================= */
export const updateProductStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { stockQuantity, operation = 'set', variantId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const parsedStockQuantity = parseFloat(stockQuantity);
    if (isNaN(parsedStockQuantity) || parsedStockQuantity < 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid stock quantity is required'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    if (product.productType === 'variable' && variantId) {
      // Update variant stock
      const variant = product.variants.id(variantId);
      if (!variant) {
        return res.status(404).json({
          success: false,
          message: 'Variant not found'
        });
      }

      if (operation === 'set') {
        variant.stockQuantity = parsedStockQuantity;
      } else if (operation === 'increment') {
        variant.stockQuantity += parsedStockQuantity;
      } else if (operation === 'decrement') {
        variant.stockQuantity = Math.max(0, variant.stockQuantity - parsedStockQuantity);
      }
    } else if (product.productType === 'simple') {
      // Update simple product stock
      if (operation === 'set') {
        product.stockQuantity = parsedStockQuantity;
      } else if (operation === 'increment') {
        product.stockQuantity += parsedStockQuantity;
      } else if (operation === 'decrement') {
        product.stockQuantity = Math.max(0, product.stockQuantity - parsedStockQuantity);
      }
    } else {
      return res.status(400).json({
        success: false,
        message: variantId ? 'Variant not found' : 'This is a variable product, please specify variantId'
      });
    }

    // Recalculate overall stock status
    if (product.manageStock) {
      if (product.productType === 'variable') {
        const totalStock = product.variants.reduce((sum, v) => sum + v.stockQuantity, 0);
        product.stockQuantity = totalStock;
        product.stockStatus = totalStock > 0 ? 'in_stock' : 'out_of_stock';
      } else {
        product.stockStatus = product.stockQuantity > 0 ? 'in_stock' : 'out_of_stock';
      }
    }

    await product.save();

    // Get updated product with population
    const updatedProduct = await Product.findById(id)
      .populate(productPopulate);

    res.json({
      success: true,
      message: 'Stock updated successfully',
      data: updatedProduct.toObject()
    });
  } catch (error) {
    console.error('Update Stock Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update stock'
    });
  }
};

/* =========================
   GET PRODUCTS BY CATEGORY (WITH HIERARCHY SUPPORT)
========================= */
export const getProductsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { 
      page = 1, 
      limit = 20, 
      sortBy = 'createdAt', 
      sortOrder = 'desc',
      includeDescendants = 'true'
    } = req.query;

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }

    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const skip = (page - 1) * limit;
    const sortDirection = sortOrder === 'desc' ? -1 : 1;

    // Use the static method to find products
    const products = includeDescendants === 'true'
      ? await Product.findByCategory(categoryId, true)
      : await Product.findByCategory(categoryId, false);

    // Get product IDs and then fetch with pagination
    const productIds = products.map(p => p._id);
    
    const paginatedProducts = await Product.find({ _id: { $in: productIds } })
      .populate(productPopulate)
      .sort({ [sortBy]: sortDirection })
      .skip(skip)
      .limit(Number(limit));

    const total = productIds.length;

    const productsWithVirtuals = paginatedProducts.map(product => product.toObject());

    res.json({
      success: true,
      data: productsWithVirtuals,
      category: {
        name: category.name,
        slug: category.slug,
        level: category.level,
        parentCategory: category.parentCategory
      },
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get Products By Category Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products by category'
    });
  }
};

/* =========================
   REMOVE GALLERY IMAGE
========================= */
export const removeGalleryImage = async (req, res) => {
  try {
    const { id } = req.params;
    const { imageUrl } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Image URL is required'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Remove the image from gallery array
    product.gallery = product.gallery.filter(img => img.url !== imageUrl);
    await product.save();

    // Get updated product
    const updatedProduct = await Product.findById(id)
      .populate(productPopulate);

    res.json({
      success: true,
      message: 'Image removed successfully',
      data: updatedProduct.toObject()
    });
  } catch (error) {
    console.error('Remove Gallery Image Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove gallery image'
    });
  }
};

/* =========================
   TOGGLE PRODUCT FEATURE
========================= */
export const toggleProductFeature = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    product.isFeatured = !product.isFeatured;
    await product.save();

    res.json({
      success: true,
      message: `Product ${product.isFeatured ? 'featured' : 'unfeatured'} successfully`,
      data: {
        isFeatured: product.isFeatured
      }
    });
  } catch (error) {
    console.error('Toggle Product Feature Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle product feature'
    });
  }
};

/* =========================
   GET PRODUCT VARIANT BY SKU
========================= */
export const getProductVariantBySku = async (req, res) => {
  try {
    const { variantSku } = req.params;

    if (!variantSku) {
      return res.status(400).json({
        success: false,
        message: 'Variant SKU is required'
      });
    }

    const product = await Product.findOne({
      'variants.variantSku': variantSku
    }).populate(productPopulate);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Variant not found'
      });
    }

    // Find the specific variant
    const variant = product.variants.find(v => v.variantSku === variantSku);
    if (!variant) {
      return res.status(404).json({
        success: false,
        message: 'Variant not found'
      });
    }

    // Create response with product and variant details
    const response = {
      product: {
        _id: product._id,
        title: product.title,
        slug: product.slug,
        mainSku: product.mainSku,
        brand: product.brand,
        category: product.category,
        tax: product.tax,
        discount: product.discount,
        description: product.description,
        mainImage: product.mainImage,
        categoryPath: product.categoryPath
      },
      variant: variant.toObject()
    };

    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('Get Product Variant By SKU Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch variant'
    });
  }
};

/* =========================
   UPDATE VARIANT
========================= */
export const updateVariant = async (req, res) => {
  try {
    const { id, variantId } = req.params;
    const data = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    if (!variantId) {
      return res.status(400).json({
        success: false,
        message: 'Variant ID is required'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const variant = product.variants.id(variantId);
    if (!variant) {
      return res.status(404).json({
        success: false,
        message: 'Variant not found'
      });
    }

    // Check SKU uniqueness if changing
    if (data.variantSku && data.variantSku !== variant.variantSku) {
      const existingVariant = await Product.findOne({
        'variants.variantSku': data.variantSku,
        _id: { $ne: id }
      });
      
      if (existingVariant) {
        return res.status(400).json({
          success: false,
          message: `Variant SKU ${data.variantSku} already exists in another product`
        });
      }
    }

    // Update variant fields
    Object.assign(variant, data);

    // Convert number fields safely
    if (data.price !== undefined) {
      const numValue = parseFloat(data.price);
      variant.price = isNaN(numValue) ? variant.price : numValue;
    }
    
    if (data.discountedPrice !== undefined) {
      const numValue = parseFloat(data.discountedPrice);
      variant.discountedPrice = isNaN(numValue) ? variant.discountedPrice : numValue;
    }
    
    if (data.stockQuantity !== undefined) {
      const numValue = parseFloat(data.stockQuantity);
      variant.stockQuantity = isNaN(numValue) ? variant.stockQuantity : numValue;
    }
    
    // Convert boolean fields
    if (data.isDefault !== undefined) variant.isDefault = data.isDefault === 'true' || data.isDefault === true;
    if (data.isActive !== undefined) variant.isActive = data.isActive === 'true' || data.isActive === true;

    // Recalculate product stock
    if (product.productType === 'variable') {
      product.stockQuantity = product.variants.reduce(
        (sum, v) => sum + (v.stockQuantity || 0),
        0
      );
    }

    await product.save();

    // Get updated product
    const updatedProduct = await Product.findById(id)
      .populate(productPopulate);

    res.json({
      success: true,
      message: 'Variant updated successfully',
      data: updatedProduct.toObject()
    });
  } catch (error) {
    console.error('Update Variant Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update variant'
    });
  }
};

/* =========================
   ADD NEW VARIANT
========================= */
export const addVariant = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    if (product.productType !== 'variable') {
      return res.status(400).json({
        success: false,
        message: 'Only variable products can have variants'
      });
    }

    // Check SKU uniqueness
    if (data.variantSku) {
      const existingVariant = await Product.findOne({
        'variants.variantSku': data.variantSku,
        _id: { $ne: id }
      });
      
      if (existingVariant) {
        return res.status(400).json({
          success: false,
          message: `Variant SKU ${data.variantSku} already exists in another product`
        });
      }
    }

    // Create new variant with safe conversions
    const newVariant = {
      variantSku: data.variantSku.toString().trim(),
      variantName: (data.variantName || '').toString().trim(),
      price: parseFloat(data.price) || 0,
      discountedPrice: parseFloat(data.discountedPrice) || parseFloat(data.price) || 0,
      stockQuantity: parseInt(data.stockQuantity) || 0,
      images: data.images || [],
      thumbnail: data.thumbnail || '',
      isDefault: data.isDefault === 'true' || data.isDefault === true,
      isActive: data.isActive !== false
    };

    product.variants.push(newVariant);
    
    // Recalculate product stock
    product.stockQuantity = product.variants.reduce(
      (sum, v) => sum + (v.stockQuantity || 0),
      0
    );
    
    await product.save();

    // Get updated product
    const updatedProduct = await Product.findById(id)
      .populate(productPopulate);

    res.status(201).json({
      success: true,
      message: 'Variant added successfully',
      data: updatedProduct.toObject()
    });
  } catch (error) {
    console.error('Add Variant Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add variant'
    });
  }
};

/* =========================
   DELETE VARIANT
========================= */
export const deleteVariant = async (req, res) => {
  try {
    const { id, variantId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    if (!variantId) {
      return res.status(400).json({
        success: false,
        message: 'Variant ID is required'
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if variant exists
    const variant = product.variants.id(variantId);
    if (!variant) {
      return res.status(404).json({
        success: false,
        message: 'Variant not found'
      });
    }

    // Check if this is the last variant
    if (product.variants.length === 1) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete the last variant. Consider changing product type to simple.'
      });
    }

    // If deleting default variant, set another as default
    if (variant.isDefault) {
      const otherVariant = product.variants.find(v => v._id.toString() !== variantId);
      if (otherVariant) {
        otherVariant.isDefault = true;
      }
    }

    // Remove variant
    product.variants.pull(variantId);
    
    // Recalculate product stock
    product.stockQuantity = product.variants.reduce(
      (sum, v) => sum + (v.stockQuantity || 0),
      0
    );
    
    await product.save();

    // Get updated product
    const updatedProduct = await Product.findById(id)
      .populate(productPopulate);

    res.json({
      success: true,
      message: 'Variant deleted successfully',
      data: updatedProduct.toObject()
    });
  } catch (error) {
    console.error('Delete Variant Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete variant'
    });
  }
};

/* =========================
   GET PRODUCTS BY CATEGORY HIERARCHY
========================= */
export const getProductsByCategoryHierarchy = async (req, res) => {
  try {
    const { categoryIds } = req.body;
    const { 
      page = 1, 
      limit = 20, 
      sortBy = 'createdAt', 
      sortOrder = 'desc' 
    } = req.query;

    if (!categoryIds || !Array.isArray(categoryIds) || categoryIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Category IDs array is required'
      });
    }

    // Validate all category IDs
    const invalidIds = categoryIds.filter(id => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid category IDs: ${invalidIds.join(', ')}`
      });
    }

    const skip = (page - 1) * limit;
    const sortDirection = sortOrder === 'desc' ? -1 : 1;

    // Use the static method to find products by category hierarchy
    const products = await Product.findByCategoryHierarchy(categoryIds);

    // Get product IDs and then fetch with pagination
    const productIds = products.map(p => p._id);
    
    const paginatedProducts = await Product.find({ _id: { $in: productIds } })
      .populate(productPopulate)
      .sort({ [sortBy]: sortDirection })
      .skip(skip)
      .limit(Number(limit));

    const total = productIds.length;

    const productsWithVirtuals = paginatedProducts.map(product => product.toObject());

    res.json({
      success: true,
      data: productsWithVirtuals,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get Products By Category Hierarchy Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products by category hierarchy'
    });
  }
};

/* =========================
   GET PRODUCTS BY CATEGORY PATH
========================= */
export const getProductsByCategoryPath = async (req, res) => {
  try {
    const { pathArray } = req.body;
    const { 
      page = 1, 
      limit = 20, 
      sortBy = 'createdAt', 
      sortOrder = 'desc' 
    } = req.query;

    if (!pathArray || !Array.isArray(pathArray) || pathArray.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Category path array is required'
      });
    }

    const skip = (page - 1) * limit;
    const sortDirection = sortOrder === 'desc' ? -1 : 1;

    // Use the static method to find products by category path
    const products = await Product.findByCategoryPath(pathArray);

    // Get product IDs and then fetch with pagination
    const productIds = products.map(p => p._id);
    
    const paginatedProducts = await Product.find({ _id: { $in: productIds } })
      .populate(productPopulate)
      .sort({ [sortBy]: sortDirection })
      .skip(skip)
      .limit(Number(limit));

    const total = productIds.length;

    const productsWithVirtuals = paginatedProducts.map(product => product.toObject());

    res.json({
      success: true,
      data: productsWithVirtuals,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get Products By Category Path Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products by category path'
    });
  }
};