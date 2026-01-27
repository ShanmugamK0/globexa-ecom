import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Create upload directories if they don't exist
const createUploadDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath;
    
    if (file.fieldname === 'mainImage') {
      uploadPath = 'uploads/products/main';
    } else if (file.fieldname === 'gallery') {
      uploadPath = 'uploads/products/gallery';
    } else if (file.fieldname === 'profileImage') {
      uploadPath = 'uploads/profiles';
    } else {
      uploadPath = 'uploads';
    }
    
    createUploadDir(uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  
  if (mimetype && extname) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

// Create multer instances
export const uploadProductImages = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
    files: 10 // Maximum 10 files
  }
}).fields([
  { name: 'mainImage', maxCount: 1 },
  { name: 'gallery', maxCount: 9 }
]);

export const uploadProfileImage = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 } // 2MB
}).single('profileImage');


export const uploadCategoryImages = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      let uploadPath;
      
      if (file.fieldname === 'image') {
        uploadPath = 'uploads/categories/images';
      } else if (file.fieldname === 'icon') {
        uploadPath = 'uploads/categories/icons';
      } else {
        uploadPath = 'uploads/categories';
      }
      
      createUploadDir(uploadPath);
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
      cb(null, uniqueName);
    }
  }),
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
  }
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'icon', maxCount: 1 }
]);

// Storage configuration for brands
const brandStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath;
    
    if (file.fieldname === 'logo') {
      uploadPath = 'uploads/brands/logos';
    } else if (file.fieldname === 'bannerImage') {
      uploadPath = 'uploads/brands/banners';
    } else {
      uploadPath = 'uploads/brands';
    }
    
    createUploadDir(uploadPath);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// File filter for images
const imageFileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|svg/; // Added svg for logos
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  
  if (mimetype && extname) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

// Create multer instance for brands
export const uploadBrandImages = multer({
  storage: brandStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB for banners, logos usually smaller
  }
}).fields([
  { name: 'logo', maxCount: 1 },
  { name: 'bannerImage', maxCount: 1 }
]);