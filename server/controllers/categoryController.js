import { Category } from '../models/categoryModel.js';
import mongoose from 'mongoose';
import fs from 'fs';

// ========== HELPER FUNCTIONS ==========
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

const validateAttributes = (attributes) => {
  if (!Array.isArray(attributes)) return true;
  
  for (const attr of attributes) {
    if (!attr.name || typeof attr.name !== 'string') {
      return false;
    }
    if (attr.type && !['text', 'number', 'select', 'color', 'size'].includes(attr.type)) {
      return false;
    }
    if (attr.values && !Array.isArray(attr.values)) {
      return false;
    }
  }
  return true;
};

// Helper to parse FormData fields
const parseFormDataField = (field) => {
  if (field === undefined || field === null) return null;
  
  // If it's already an object/array, return it
  if (typeof field === 'object') return field;
  
  // If it's a string, try to parse it as JSON
  if (typeof field === 'string') {
    // Check if it looks like JSON (starts with { or [)
    if (field.trim().startsWith('{') || field.trim().startsWith('[')) {
      try {
        return JSON.parse(field);
      } catch (error) {
        // If parsing fails, return the original string
        return field;
      }
    }
    // Handle boolean strings
    if (field === 'true') return true;
    if (field === 'false') return false;
    // Handle empty strings
    if (field === '') return null;
    // Return the string
    return field;
  }
  
  // Return other types as-is
  return field;
};

// ========== CREATE CATEGORY ==========
export const createCategory = async (req, res) => {
  try {
    // Parse all fields from FormData
    const name = parseFormDataField(req.body.name);
    const parentCategory = parseFormDataField(req.body.parentCategory);
    const description = parseFormDataField(req.body.description);
    const metaTitle = parseFormDataField(req.body.metaTitle);
    const metaDescription = parseFormDataField(req.body.metaDescription);
    
    // Parse boolean and number fields
    const isFeatured = parseFormDataField(req.body.isFeatured) === true || parseFormDataField(req.body.isFeatured) === 'true';
    const isActive = parseFormDataField(req.body.isActive) === undefined ? true : 
                    (parseFormDataField(req.body.isActive) === true || parseFormDataField(req.body.isActive) === 'true');
    const sortOrder = parseInt(parseFormDataField(req.body.sortOrder)) || 0;
    
    // Parse JSON fields
    const attributes = parseFormDataField(req.body.attributes) || [];
    const categoryHierarchy = parseFormDataField(req.body.categoryHierarchy);

    // ===== VALIDATION =====
    
    // Required field validation
    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Category name is required'
      });
    }

    // Check if category already exists (case-insensitive)
    const existingCategory = await Category.findOne({ 
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } 
    });
    
    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: 'Category with this name already exists'
      });
    }

    // Validate parent category if provided
    let parentCategoryData = null;
    if (parentCategory && parentCategory !== 'null') {
      if (!mongoose.Types.ObjectId.isValid(parentCategory)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid parent category ID'
        });
      }

      parentCategoryData = await Category.findById(parentCategory);
      if (!parentCategoryData) {
        return res.status(404).json({
          success: false,
          message: 'Parent category not found'
        });
      }
    }

    // Validate attributes
    if (attributes && !validateAttributes(attributes)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attributes format'
      });
    }

    // Generate slug
    const slug = generateSlug(name);

    // Check if slug already exists
    const existingSlug = await Category.findOne({ slug });
    if (existingSlug) {
      return res.status(400).json({
        success: false,
        message: 'Category with this slug already exists'
      });
    }

    // ===== FILE HANDLING =====
    let imagePath = '';
    let iconPath = '';

    if (req.files) {
      // Handle category image
      if (req.files.image && req.files.image[0]) {
        imagePath = `/uploads/categories/images/${req.files.image[0].filename}`;
      }
      
      // Handle category icon
      if (req.files.icon && req.files.icon[0]) {
        iconPath = `/uploads/categories/icons/${req.files.icon[0].filename}`;
      }
    }

    // ===== CREATE CATEGORY DATA =====
    const categoryData = {
      name: name.trim(),
      slug,
      description: description?.trim() || '',
      isFeatured,
      isActive,
      metaTitle: metaTitle?.trim() || '',
      metaDescription: metaDescription?.trim() || '',
      attributes: Array.isArray(attributes) ? attributes : [],
      sortOrder,
      createdBy: req.user?._id,
      image: imagePath,  // Add image path
      icon: iconPath     // Add icon path
    };

    // Add parent category
    if (parentCategory && parentCategory !== 'null') {
      categoryData.parentCategory = parentCategory;
    }

    // Create category
    const category = new Category(categoryData);
    await category.save();

    // Get the category with populated fields
    const populatedCategory = await Category.findById(category._id)
      .populate('parentCategory', 'name slug level')
      .populate('createdBy', 'name email')
      .lean();

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: populatedCategory
    });

  } catch (error) {    
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Category with this name or slug already exists'
      });
    }

    // Handle circular reference errors
    if (error.message.includes('Circular reference')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    // Handle file upload errors
    if (error.message.includes('Only image files are allowed')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create category',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};
// ========== GET ALL CATEGORIES ==========
export const getAllCategories = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      sortBy = 'sortOrder',
      sortOrder = 'asc',
      search = '',
      parent = null,
      isActive = null,
      isFeatured = null,
      includeChildren = false,
      level = null
    } = req.query;

    // Build query
    const query = {};
    
    // Search by name, slug, or description
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by parent category
    if (parent === 'null' || parent === '') {
      query.parentCategory = null;
    } else if (parent) {
      if (!mongoose.Types.ObjectId.isValid(parent)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid parent category ID'
        });
      }
      query.parentCategory = parent;
    }

    // Filter by level
    if (level !== null && !isNaN(level)) {
      query.level = parseInt(level);
    }

    // Filter by active status
    if (isActive !== null) {
      query.isActive = isActive === 'true';
    }

    // Filter by featured status
    if (isFeatured !== null) {
      query.isFeatured = isFeatured === 'true';
    }

    // Pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Sorting
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query
    const categories = await Category.find(query)
      .populate('parentCategory', 'name slug level')
      .populate('createdBy', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Get total count for pagination
    const total = await Category.countDocuments(query);

    // Include children if requested
    let result = categories;
    if (includeChildren === 'true') {
      result = await buildCategoryTreeWithAncestors(categories);
    } else {
      // Add virtual properties for each category
      result = categories.map(cat => ({
        ...cat,
        fullPath: cat.ancestors ? cat.ancestors.map(a => a.name).concat(cat.name).join(' > ') : cat.name,
        childrenCount: 0 // Will be populated if needed
      }));
    }

    res.status(200).json({
      success: true,
      message: 'Categories retrieved successfully',
      data: result,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum)
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve categories',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Helper function to build category tree using ancestors
const buildCategoryTreeWithAncestors = async (categories) => {
  const categoryMap = new Map();
  const rootCategories = [];

  // First pass: create map and find root categories
  for (const category of categories) {
    const categoryWithChildren = {
      ...category,
      fullPath: category.ancestors ? category.ancestors.map(a => a.name).concat(cat.name).join(' > ') : category.name,
      children: []
    };
    
    categoryMap.set(category._id.toString(), categoryWithChildren);
    
    if (!category.parentCategory) {
      rootCategories.push(categoryWithChildren);
    }
  }

  // Second pass: build tree structure
  for (const category of categoryMap.values()) {
    if (category.parentCategory) {
      const parent = categoryMap.get(category.parentCategory.toString());
      if (parent) {
        parent.children.push(category);
        parent.children.sort((a, b) => a.sortOrder - b.sortOrder);
      } else {
        // Parent not in current query results, add to root
        rootCategories.push(category);
      }
    }
  }

  // Sort root categories
  rootCategories.sort((a, b) => a.sortOrder - b.sortOrder);

  return rootCategories;
};

// ========== GET CATEGORY BY ID ==========
export const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }

    const category = await Category.findById(id)
      .populate('parentCategory', 'name slug level isActive')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .lean();

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Get direct children
    const children = await Category.find({ parentCategory: id })
      .select('name slug level isActive isFeatured image sortOrder productCount')
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    // Get all descendants count
    const descendantsCount = await Category.countDocuments({
      'ancestors.categoryId': id
    });

    // Get sibling categories
    const siblings = await Category.find({
      parentCategory: category.parentCategory,
      _id: { $ne: id }
    })
    .select('name slug level isActive isFeatured')
    .sort({ sortOrder: 1, name: 1 })
    .lean();

    // Add virtual properties - FIXED: Changed 'cat.name' to 'category.name'
    const categoryWithExtras = {
      ...category,
      fullPath: category.ancestors ? category.ancestors.map(a => a.name).concat(category.name).join(' > ') : category.name, // FIX HERE
      slugPath: category.ancestors ? category.ancestors.map(a => a.slug).concat(category.slug).join('/') : category.slug,
      children,
      descendantsCount,
      siblings
    };

    res.status(200).json({
      success: true,
      message: 'Category retrieved successfully',
      data: categoryWithExtras
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve category',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== GET CATEGORY BY SLUG ==========
export const getCategoryBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const category = await Category.findOne({ slug })
      .populate('parentCategory', 'name slug level')
      .populate('createdBy', 'name email')
      .lean();

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Get direct children
    const children = await Category.find({ parentCategory: category._id })
      .select('name slug level isActive isFeatured image icon sortOrder productCount')
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    // Get category chain (breadcrumbs)
    const breadcrumbs = category.ancestors ? [...category.ancestors] : [];
    breadcrumbs.push({
      categoryId: category._id,
      name: category.name,
      slug: category.slug,
      level: category.level,
      isCurrent: true
    });

    const categoryWithExtras = {
      ...category,
      fullPath: category.ancestors ? category.ancestors.map(a => a.name).concat(cat.name).join(' > ') : category.name,
      slugPath: category.ancestors ? category.ancestors.map(a => a.slug).concat(category.slug).join('/') : category.slug,
      breadcrumbs,
      children
    };

    res.status(200).json({
      success: true,
      message: 'Category retrieved successfully',
      data: categoryWithExtras
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve category',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== UPDATE CATEGORY ==========
export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Find category
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    // Parse form data with better handling
    const parseField = (field) => {
      if (field === undefined || field === null) {
        return '';
      }
      if (typeof field === 'string') {
        return field.trim();
      }
      if (typeof field === 'boolean' || typeof field === 'number') {
        return field;
      }
      if (Array.isArray(field)) {
        try {
          if (typeof field[0] === 'string') {
            return field[0].trim();
          }
        } catch (error) {
          return '';
        }
      }
      return '';
    };

    // Parse each field
    const name = parseField(req.body.name);
    
    const parentCategory = parseField(req.body.parentCategory);
    const description = parseField(req.body.description);
    const metaTitle = parseField(req.body.metaTitle);
    const metaDescription = parseField(req.body.metaDescription);
    
    // Parse boolean fields
    const parseBoolean = (field) => {
      const value = parseField(field);
      if (value === true || value === 'true' || value === '1' || value === 1) {
        return true;
      }
      if (value === false || value === 'false' || value === '0' || value === 0) {
        return false;
      }
      // If updating without changing the boolean field, return current value
      if (value === '') {
        return undefined;
      }
      return Boolean(value);
    };

    // Parse number field
    const parseNumber = (field) => {
      const value = parseField(field);
      if (value === '' || value === null || value === undefined) {
        return undefined;
      }
      const num = parseInt(value);
      return isNaN(num) ? undefined : num;
    };

    // Get values with fallbacks
    const isFeatured = req.body.isFeatured !== undefined ? parseBoolean(req.body.isFeatured) : category.isFeatured;
    const isActive = req.body.isActive !== undefined ? parseBoolean(req.body.isActive) : category.isActive;
    const sortOrder = req.body.sortOrder !== undefined ? parseNumber(req.body.sortOrder) : category.sortOrder;

    // Parse JSON fields
    let attributes = [];
    try {
      if (req.body.attributes) {
        const parsed = typeof req.body.attributes === 'string' 
          ? JSON.parse(req.body.attributes) 
          : req.body.attributes;
        attributes = Array.isArray(parsed) ? parsed : [];
      }
    } catch (error) {
      attributes = category.attributes;
    }

    let categoryHierarchy = [];
    try {
      if (req.body.categoryHierarchy) {
        const parsed = typeof req.body.categoryHierarchy === 'string'
          ? JSON.parse(req.body.categoryHierarchy)
          : req.body.categoryHierarchy;
        categoryHierarchy = Array.isArray(parsed) ? parsed : [];
      }
    } catch (error) {
      categoryHierarchy = category.categoryHierarchy || [];
    }

    // ===== VALIDATION =====
    const nameIsBeingUpdated = req.body.name !== undefined;
    
    if (nameIsBeingUpdated) {
      // If name field is provided in the request, validate it
      if (typeof name !== 'string' || name.trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'Category name is required when provided'
        });
      }

      // Check if category with same name already exists (excluding current category)
      const existingCategory = await Category.findOne({ 
        name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
        _id: { $ne: id }
      });
      
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: 'Category with this name already exists'
        });
      }
    }

    // If name is not being updated, use the existing name
    const finalName = nameIsBeingUpdated && name ? name.trim() : category.name;

    // Validate parent category if provided
    let parentCategoryData = null;
    if (parentCategory !== undefined && parentCategory !== '' && parentCategory !== 'null') {
      
      if (parentCategory === id) {
        return res.status(400).json({
          success: false,
          message: 'Category cannot be its own parent'
        });
      }
      
      if (!mongoose.Types.ObjectId.isValid(parentCategory)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid parent category ID'
        });
      }

      parentCategoryData = await Category.findById(parentCategory);
      if (!parentCategoryData) {
        return res.status(404).json({
          success: false,
          message: 'Parent category not found'
        });
      }
    }

    // Validate attributes if provided
    if (req.body.attributes !== undefined && !validateAttributes(attributes)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attributes format'
      });
    }

    // Generate new slug if name changed
    let slug = category.slug;
    if (nameIsBeingUpdated && name && name.trim() !== category.name) {
      slug = generateSlug(name);
      
      // Check if new slug already exists
      const existingSlug = await Category.findOne({ 
        slug, 
        _id: { $ne: id } 
      });
      if (existingSlug) {
        return res.status(400).json({
          success: false,
          message: 'Category with this slug already exists'
        });
      }
    }

    // ===== FILE HANDLING =====
    let imagePath = category.image;
    let iconPath = category.icon;

    if (req.files) {
      // Handle category image update
      if (req.files.image && req.files.image[0]) {
        // Delete old image if exists
        if (category.image && fs.existsSync(`.${category.image}`)) {
          fs.unlinkSync(`.${category.image}`);
        }
        imagePath = `/uploads/categories/images/${req.files.image[0].filename}`;
      }
      
      // Handle category icon update
      if (req.files.icon && req.files.icon[0]) {
        // Delete old icon if exists
        if (category.icon && fs.existsSync(`.${category.icon}`)) {
          fs.unlinkSync(`.${category.icon}`);
        }
        iconPath = `/uploads/categories/icons/${req.files.icon[0].filename}`;
      }
    }

    // ===== UPDATE CATEGORY DATA =====
    // Only update fields that are provided
    const updateData = {
      updatedAt: Date.now()
    };

    if (nameIsBeingUpdated && name) {
      updateData.name = finalName;
      updateData.slug = slug;
    }
    
    if (req.body.description !== undefined) {
      updateData.description = description?.trim() || '';
    }
    
    if (req.body.isFeatured !== undefined) {
      updateData.isFeatured = isFeatured;
    }
    
    if (req.body.isActive !== undefined) {
      updateData.isActive = isActive;
    }
    
    if (req.body.metaTitle !== undefined) {
      updateData.metaTitle = metaTitle?.trim() || '';
    }
    
    if (req.body.metaDescription !== undefined) {
      updateData.metaDescription = metaDescription?.trim() || '';
    }
    
    if (req.body.attributes !== undefined) {
      updateData.attributes = Array.isArray(attributes) ? attributes : [];
    }
    
    if (req.body.sortOrder !== undefined) {
      updateData.sortOrder = sortOrder;
    }
    
    if (imagePath !== category.image) {
      updateData.image = imagePath;
    }
    
    if (iconPath !== category.icon) {
      updateData.icon = iconPath;
    }
    
    // Update parent category if provided
    if (parentCategory !== undefined) {
      if (parentCategory && parentCategory !== 'null') {
        updateData.parentCategory = parentCategory;
      } else {
        updateData.parentCategory = null;
      }
    }
    
    if (req.body.categoryHierarchy !== undefined) {
      updateData.categoryHierarchy = categoryHierarchy;
    }

    // Apply the updates
    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        category[key] = updateData[key];
      }
    });

    await category.save();

    // Get the updated category with populated fields
    const updatedCategory = await Category.findById(category._id)
      .populate('parentCategory', 'name slug level')
      .populate('createdBy', 'name email')
      .lean();

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: updatedCategory
    });

  } catch (error) {
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Category with this name or slug already exists'
      });
    }

    // Handle circular reference errors
    if (error.message.includes('Circular reference')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    // Handle file upload errors
    if (error.message.includes('Only image files are allowed')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to update category',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== DELETE CATEGORY ==========
export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { method = 'soft' } = req.query; // 'soft' or 'hard'

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }

    // Check if category exists
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Check if category has children
    const childCount = await Category.countDocuments({ parentCategory: id });
    if (childCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete category with subcategories. Please delete subcategories first or reassign them.'
      });
    }

    await Category.findByIdAndDelete(id);
    res.status(200).json({
      success: true,
      message: 'Category permanently deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete category',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== BULK UPDATE CATEGORIES ==========
export const bulkUpdateCategories = async (req, res) => {
  try {
    const { ids, updates } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Category IDs array is required'
      });
    }

    // Validate all IDs
    const invalidIds = ids.filter(id => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid category IDs: ${invalidIds.join(', ')}`
      });
    }

    // Build update object
    const updateData = {};
    const allowedFields = ['isActive', 'isFeatured', 'sortOrder'];
    
    Object.keys(updates).forEach(key => {
      if (allowedFields.includes(key)) {
        updateData[key] = updates[key];
      }
    });

    // Note: We don't allow bulk parentCategory updates
    if (updates.parentCategory) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update parentCategory in bulk operation. Please update categories individually.'
      });
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    // Add updatedBy if user is authenticated
    if (req.user) {
      updateData.updatedBy = req.user._id;
      updateData.updatedAt = new Date();
    }

    // Perform bulk update
    const result = await Category.updateMany(
      { _id: { $in: ids } },
      { $set: updateData }
    );

    res.status(200).json({
      success: true,
      message: 'Categories updated successfully',
      data: {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update categories',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== GET CATEGORY TREE ==========
export const getCategoryTree = async (req, res) => {
  try {
    const { 
      includeInactive = false,
      maxDepth = 10,
      parentId = null
    } = req.query;

    const options = {
      includeInactive: includeInactive === 'true',
      maxDepth: parseInt(maxDepth) || 10,
      parentId: parentId || null
    };

    const tree = await Category.getTree(options);

    res.status(200).json({
      success: true,
      message: 'Category tree retrieved successfully',
      data: tree
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve category tree',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== GET HIERARCHY LIST ==========
export const getHierarchyList = async (req, res) => {
  try {
    const list = await Category.getHierarchyList();

    res.status(200).json({
      success: true,
      message: 'Category hierarchy list retrieved successfully',
      data: list
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve hierarchy list',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== GET CATEGORY BY SLUG PATH ==========
export const getCategoryBySlugPath = async (req, res) => {
  try {
    const { slugPath } = req.params;

    const category = await Category.findBySlugPath(slugPath);
    
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Category retrieved successfully',
      data: category
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve category',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== GET BRANCH CATEGORIES ==========
export const getBranchCategories = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }

    const branchCategories = await Category.getBranchCategories(id);

    res.status(200).json({
      success: true,
      message: 'Branch categories retrieved successfully',
      data: branchCategories
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve branch categories',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== MOVE CATEGORY ==========
export const moveCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { newParentId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }

    // Check if category exists
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Use the moveToParent method from the model
    await category.moveToParent(newParentId || null);

    // Get updated category
    const updatedCategory = await Category.findById(id)
      .populate('parentCategory', 'name slug level')
      .populate('updatedBy', 'name email')
      .lean();

    res.status(200).json({
      success: true,
      message: 'Category moved successfully',
      data: updatedCategory
    });

  } catch (error) {
    if (error.message.includes('Circular reference')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to move category',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== GET FEATURED CATEGORIES ==========
export const getFeaturedCategories = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const categories = await Category.find({
      isFeatured: true,
      isActive: true,
      level: 0 // Only show top-level featured categories
    })
    .select('name slug image icon description level productCount')
    .sort({ sortOrder: 1, name: 1 })
    .limit(parseInt(limit))
    .lean();

    // Add full path for each category
    const categoriesWithPath = categories.map(cat => ({
      ...cat,
      fullPath: cat.name
    }));

    res.status(200).json({
      success: true,
      message: 'Featured categories retrieved successfully',
      data: categoriesWithPath
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve featured categories',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== SEARCH CATEGORIES ==========
export const searchCategories = async (req, res) => {
  try {
    const { q, limit = 20, includeInactive = false } = req.query;

    if (!q || q.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const query = {
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { slug: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ]
    };

    if (includeInactive !== 'true') {
      query.isActive = true;
    }

    const categories = await Category.find(query)
      .select('name slug level parentCategory isActive isFeatured')
      .populate('parentCategory', 'name slug')
      .limit(parseInt(limit))
      .lean();

    // Add full path
    const categoriesWithPath = categories.map(cat => ({
      ...cat,
      fullPath: cat.ancestors ? cat.ancestors.map(a => a.name).concat(cat.name).join(' > ') : cat.name
    }));

    res.status(200).json({
      success: true,
      message: 'Categories search results',
      data: categoriesWithPath
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to search categories',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== GET CATEGORY STATISTICS ==========
export const getCategoryStats = async (req, res) => {
  try {
    const stats = await Category.aggregate([
      {
        $group: {
          _id: null,
          totalCategories: { $sum: 1 },
          activeCategories: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          },
          featuredCategories: {
            $sum: { $cond: [{ $eq: ['$isFeatured', true] }, 1, 0] }
          },
          maxLevel: { $max: '$level' },
          avgProductCount: { $avg: '$productCount' }
        }
      },
      {
        $project: {
          _id: 0,
          totalCategories: 1,
          activeCategories: 1,
          featuredCategories: 1,
          maxLevel: 1,
          avgProductCount: { $round: ['$avgProductCount', 2] }
        }
      }
    ]);

    // Get level distribution
    const levelDistribution = await Category.aggregate([
      {
        $group: {
          _id: '$level',
          count: { $sum: 1 },
          activeCount: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      success: true,
      message: 'Category statistics retrieved successfully',
      data: {
        ...stats[0] || {},
        levelDistribution
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve category statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== GET PARENT CHAIN ==========
export const getParentChain = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const chain = await category.getCategoryChain();

    res.status(200).json({
      success: true,
      message: 'Parent chain retrieved successfully',
      data: chain
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve parent chain',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// ========== GET ALL DESCENDANT IDS ==========
export const getAllDescendantIds = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID'
      });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const descendantIds = await category.getAllDescendantIds();

    res.status(200).json({
      success: true,
      message: 'Descendant IDs retrieved successfully',
      data: descendantIds
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve descendant IDs',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};