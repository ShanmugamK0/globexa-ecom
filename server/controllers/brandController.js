// controllers/brandController.js
import { Brand } from '../models/brandModel.js';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

// ========= HELPERS =========
const generateSlug = (name) =>
  name
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

// ========= CREATE BRAND =========
export const createBrand = async (req, res) => {
  try {
    const {
      name,
      description,
      website,
      countryOfOrigin,
      isFeatured = false,
      isActive = true,
      metaTitle,
      metaDescription,
      sortOrder = 0
    } = req.body;

    // Validate required fields
    if (!name || name.trim() === '') {
      return res.status(400).json({ 
        success: false, 
        message: 'Brand name is required' 
      });
    }

    // Check for existing brand with same name (case-insensitive)
    const existingBrand = await Brand.findOne({
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') }
    });

    if (existingBrand) {
      return res.status(400).json({ 
        success: false, 
        message: 'Brand with this name already exists' 
      });
    }

    // Generate unique slug
    const slug = generateSlug(name);
    const slugExists = await Brand.findOne({ slug });
    if (slugExists) {
      return res.status(400).json({ 
        success: false, 
        message: 'Brand slug already exists, please choose a different name' 
      });
    }

    // Handle uploaded files
    let logoPath = '';
    let bannerPath = '';
    
    if (req.files?.logo) {
      logoPath = req.files.logo[0].path;
    }
    
    if (req.files?.bannerImage) {
      bannerPath = req.files.bannerImage[0].path;
    }

    // Create new brand
    const brand = await Brand.create({
      name: name.trim(),
      slug,
      description: description?.trim() || '',
      logo: logoPath ? `/${logoPath}` : '',
      bannerImage: bannerPath ? `/${bannerPath}` : '',
      website: website?.trim() || '',
      countryOfOrigin: countryOfOrigin?.trim() || '',
      isFeatured: Boolean(isFeatured),
      isActive: Boolean(isActive),
      metaTitle: metaTitle?.trim() || '',
      metaDescription: metaDescription?.trim() || '',
      sortOrder: parseInt(sortOrder) || 0
    });

    res.status(201).json({
      success: true,
      message: 'Brand created successfully',
      data: brand
    });
  } catch (error) {
    console.error('Create Brand Error:', error);
    
    // Clean up uploaded files if error occurs
    if (req.files?.logo) {
      fs.unlink(req.files.logo[0].path, () => {});
    }
    if (req.files?.bannerImage) {
      fs.unlink(req.files.bannerImage[0].path, () => {});
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create brand',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// ========= GET ALL BRANDS =========
export const getAllBrands = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      isActive,
      isFeatured,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } }
      ];
    }

    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (isFeatured !== undefined) query.isFeatured = isFeatured === 'true';

    const brands = await Brand.find(query)
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .lean();

    const total = await Brand.countDocuments(query);

    res.status(200).json({
      success: true,
      data: brands,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get Brands Error:', error);
    res.status(500).json({ success: false, message: 'Failed to get brands' });
  }
};

// ========= GET BRAND BY ID =========
export const getBrandById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid brand ID' });
    }

    const brand = await Brand.findById(req.params.id).lean();
    if (!brand) {
      return res.status(404).json({ success: false, message: 'Brand not found' });
    }

    res.json({ success: true, data: brand });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get brand' });
  }
};

// ========= GET BRAND BY SLUG =========
export const getBrandBySlug = async (req, res) => {
  const brand = await Brand.findOne({ slug: req.params.slug }).lean();
  if (!brand) {
    return res.status(404).json({ success: false, message: 'Brand not found' });
  }
  res.json({ success: true, data: brand });
};

// ========= UPDATE BRAND =========
export const updateBrand = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid brand ID' 
      });
    }

    const brand = await Brand.findById(id);
    if (!brand) {
      return res.status(404).json({ 
        success: false, 
        message: 'Brand not found' 
      });
    }

    const {
      name,
      description,
      website,
      countryOfOrigin,
      isFeatured,
      isActive,
      metaTitle,
      metaDescription,
      sortOrder
    } = req.body;

    // Check if name is being updated
    if (name && name.trim() !== brand.name) {
      // Check for duplicate brand name
      const existingBrand = await Brand.findOne({
        name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
        _id: { $ne: id }
      });

      if (existingBrand) {
        return res.status(400).json({ 
          success: false, 
          message: 'Another brand with this name already exists' 
        });
      }

      // Update slug if name changed
      brand.slug = generateSlug(name);
      brand.name = name.trim();
    }

    // Handle uploaded files
    let logoDeleted = false;
    let bannerDeleted = false;
    
    if (req.files?.logo) {
      // Delete old logo if exists
      if (brand.logo) {
        const oldLogoPath = path.join(process.cwd(), brand.logo);
        if (fs.existsSync(oldLogoPath)) {
          fs.unlink(oldLogoPath, (err) => {
            if (err) console.error('Error deleting old logo:', err);
          });
        }
      }
      brand.logo = `/${req.files.logo[0].path}`;
      logoDeleted = true;
    }
    
    if (req.files?.bannerImage) {
      // Delete old banner if exists
      if (brand.bannerImage) {
        const oldBannerPath = path.join(process.cwd(), brand.bannerImage);
        if (fs.existsSync(oldBannerPath)) {
          fs.unlink(oldBannerPath, (err) => {
            if (err) console.error('Error deleting old banner:', err);
          });
        }
      }
      brand.bannerImage = `/${req.files.bannerImage[0].path}`;
      bannerDeleted = true;
    }

    // Update other fields
    if (description !== undefined) brand.description = description.trim();
    if (website !== undefined) brand.website = website.trim();
    if (countryOfOrigin !== undefined) brand.countryOfOrigin = countryOfOrigin.trim();
    if (isFeatured !== undefined) brand.isFeatured = Boolean(isFeatured);
    if (isActive !== undefined) brand.isActive = Boolean(isActive);
    if (metaTitle !== undefined) brand.metaTitle = metaTitle.trim();
    if (metaDescription !== undefined) brand.metaDescription = metaDescription.trim();
    if (sortOrder !== undefined) brand.sortOrder = parseInt(sortOrder) || 0;

    await brand.save();

    res.json({
      success: true,
      message: 'Brand updated successfully',
      data: brand
    });
  } catch (error) {
    console.error('Update Brand Error:', error);
    
    // Clean up uploaded files if error occurs
    if (req.files?.logo) {
      fs.unlink(req.files.logo[0].path, () => {});
    }
    if (req.files?.bannerImage) {
      fs.unlink(req.files.bannerImage[0].path, () => {});
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update brand',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// ========= DELETE BRAND =========
export const deleteBrand = async (req, res) => {
  try {
    const { method = 'soft' } = req.query;
    const brand = await Brand.findById(req.params.id);

    if (!brand) {
      return res.status(404).json({ success: false, message: 'Brand not found' });
    }

    if (method === 'hard') {
      await Brand.findByIdAndDelete(req.params.id);
      return res.json({ success: true, message: 'Brand deleted permanently' });
    }

    brand.isActive = false;
    await brand.save();

    res.json({ success: true, message: 'Brand deactivated', data: brand });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete brand' });
  }
};

// ========= FEATURED BRANDS =========
export const getFeaturedBrands = async (req, res) => {
  const brands = await Brand.find({ isFeatured: true, isActive: true })
    .limit(Number(req.query.limit || 10))
    .lean();

  res.json({ success: true, data: brands });
};

// ========= SEARCH BRANDS =========
export const searchBrands = async (req, res) => {
  const { q } = req.query;

  if (!q) {
    return res.status(400).json({ success: false, message: 'Search query required' });
  }

  const brands = await Brand.find({
    name: { $regex: q, $options: 'i' },
    isActive: true
  }).lean();

  res.json({ success: true, data: brands });
};
