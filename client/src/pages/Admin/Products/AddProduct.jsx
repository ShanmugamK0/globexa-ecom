import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { FaHome, FaAngleRight, FaSave, FaTimes, FaTrash, FaPercent } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const AddProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [showHelp, setShowHelp] = useState(true);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [activeTab, setActiveTab] = useState('basic');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCategoryDropdowns, setShowCategoryDropdowns] = useState(true);
  const [productData, setProductData] = useState(null);
  const [touchedVariants, setTouchedVariants] = useState({});

  // Data states
  const [brands, setBrands] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [taxes, setTaxes] = useState([]);
  const [discounts, setDiscounts] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [highlights, setHighlights] = useState(['']);
  
  // Dynamic category levels state
  const [categoryLevels, setCategoryLevels] = useState([]);
  const [categoryAttributes, setCategoryAttributes] = useState({});

  // Variants state
  const [variants, setVariants] = useState([
    {
      variantSku: '',
      variantName: '',
      color: '',
      size: '',
      storage: '',
      ram: '',
      material: '',
      price: '',
      discountedPrice: '',
      stockQuantity: '',
      images: [],
      thumbnail: '',
      categoryAttributes: [], // Added for variant-specific attributes
      isDefault: true,
      isActive: true
    }
  ]);

  // Form state
  const [form, setForm] = useState({
    // Basic Info
    title: '',
    mainSku: '',
    productType: 'simple',
    
    // Category & Brand
    brand: '',
    category: '',
    parentCategory: '',
    categoryHierarchy: [],
    
    // Category Attributes (for simple products only)
    categoryAttributes: [],
    
    // Tax & HSN
    hsnCode: '',
    tax: '',
    discount: '',
    
    // Pricing
    basePrice: '',
    sellingPrice: '',
    compareAtPrice: '',
    currency: 'INR',
    
    // Content
    description: '',
    shortDescription: '',
    // In the form state initialization, update the specifications object:
    specifications: {
      weight: {
        value: '',
        unit: 'g' // Default unit
      },
      dimensions: {
        length: '',
        width: '',
        height: '',
        unit: 'cm' // Added unit for dimensions too
      },
      warrantyPeriod: '1 Year',
      isReturnable: true,
      returnWindow: 7,
      shippingClass: 'standard'
    },
    
    // Inventory
    stockQuantity: '',
    manageStock: true,
    stockStatus: 'in_stock',
    
    // Media
    mainImage: '',
    thumbnail: '',
    
    // Flags
    status: 'draft',
    isFeatured: false,
    isOnSale: false,
    
    // SEO
    metaTitle: '',
    metaDescription: '',
  });

  // Image preview states
  const [mainImagePreview, setMainImagePreview] = useState('');
  const [galleryPreviews, setGalleryPreviews] = useState([]);

  // Weight units configuration
  const weightUnits = [
    { value: 'g', label: 'Grams (g)', conversion: 1 },
    { value: 'kg', label: 'Kilograms (kg)', conversion: 1000 },
    { value: 'lb', label: 'Pounds (lb)', conversion: 453.592 },
    { value: 'oz', label: 'Ounces (oz)', conversion: 28.3495 },
    { value: 'mg', label: 'Milligrams (mg)', conversion: 0.001 }
  ];

  // Dimension units configuration
  const dimensionUnits = [
    { value: 'cm', label: 'Centimeters (cm)' },
    { value: 'm', label: 'Meters (m)' },
    { value: 'in', label: 'Inches (in)' },
    { value: 'ft', label: 'Feet (ft)' },
    { value: 'mm', label: 'Millimeters (mm)' }
  ];

  /* ================= WEIGHT CONVERSION HELPER ================= */
  const convertWeight = (value, fromUnit, toUnit) => {
    // Handle null/undefined/empty values
    if (!value || value === '' || isNaN(parseFloat(value))) return 0;
    
    const fromUnitData = weightUnits.find(u => u.value === fromUnit);
    const toUnitData = weightUnits.find(u => u.value === toUnit);
    
    if (!fromUnitData || !toUnitData) return parseFloat(value);
    
    // Convert to grams first, then to target unit
    const valueInGrams = parseFloat(value) * fromUnitData.conversion;
    return valueInGrams / toUnitData.conversion;
  };

  /* ================= DIMENSION CONVERSION HELPER ================= */
  const convertDimension = (value, fromUnit, toUnit) => {
    if (!value || isNaN(value)) return 0;
    
    const conversions = {
      'cm': { m: 0.01, in: 0.393701, ft: 0.0328084, mm: 10 },
      'm': { cm: 100, in: 39.3701, ft: 3.28084, mm: 1000 },
      'in': { cm: 2.54, m: 0.0254, ft: 0.0833333, mm: 25.4 },
      'ft': { cm: 30.48, m: 0.3048, in: 12, mm: 304.8 },
      'mm': { cm: 0.1, m: 0.001, in: 0.0393701, ft: 0.00328084 }
    };
    
    if (fromUnit === toUnit) return parseFloat(value);
    return parseFloat(value) * (conversions[fromUnit]?.[toUnit] || 1);
  };

  // Toast notification configuration
  const notify = {
    success: (message) => toast.success(message, {
      position: "top-right",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    }),
    error: (message) => toast.error(message, {
      position: "top-right",
      autoClose: 5000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    }),
    warning: (message) => toast.warning(message, {
      position: "top-right",
      autoClose: 4000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    }),
    info: (message) => toast.info(message, {
      position: "top-right",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    }),
  };

  /* ================= FETCH ALL INITIAL DATA ================= */
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);
        const [brandRes, categoryRes, taxRes, discountRes] = await Promise.all([
          axios.get('http://localhost:8000/api/brands'),
          axios.get('http://localhost:8000/api/categories'),
          axios.get('http://localhost:8000/api/taxes/active'),
          axios.get('http://localhost:8000/api/discounts/active')
        ]);

        setBrands(brandRes.data.data || []);
        const categoriesData = categoryRes.data.data || [];
        setAllCategories(categoriesData);

        // Get top-level categories (level 0)
        const topLevelCategories = categoriesData.filter(cat => 
          cat.level === 0
        );

        // Initialize with level 1
        setCategoryLevels([
          {
            id: 'level1',
            name: 'Main Category',
            selectedCategory: null,
            categories: topLevelCategories,
            loading: false,
            isVisible: true
          }
        ]);
        
        setTaxes(taxRes.data.data || []);
        setDiscounts(discountRes.data.data || []);

        // If edit mode, fetch product data
        if (isEditMode) {
          await fetchProduct();
        }
        
        notify.success('Data loaded successfully!');
      } catch (error) {
        console.error('Error fetching data:', error);
        let errorMessage = 'Failed to load initial data. ';
        
        if (error.response) {
          errorMessage += error.response.data?.message || 'Please check your connection.';
        } else if (error.request) {
          errorMessage = 'Unable to connect to server. Please check your connection.';
        }
        
        notify.error(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [id]);

  /* ================= GET CATEGORY ATTRIBUTES FOR VARIANTS ================= */
  const getCategoryAttributesForVariant = (leafCategory) => {
    if (!leafCategory) return [];
    
    const categoryAttrs = categoryAttributes[leafCategory._id];
    if (!categoryAttrs || categoryAttrs.length === 0) return [];
    
    return categoryAttrs.map(attr => ({
      attributeId: attr._id || attr.attributeId,
      attributeName: attr.name || attr.attributeName,
      label: attr.name || attr.attributeName,
      type: attr.type || 'text',
      value: '',
      options: attr.values || [],
      unit: attr.unit || '',
      isRequired: attr.isRequired || false
    }));
  };

  /* ================= FETCH PRODUCT DATA FOR EDIT ================= */
  const fetchProduct = async () => {
    setFetching(true);
    try {
      const response = await axios.get(`http://localhost:8000/api/products/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.data.success) {
        const product = response.data.data;

        setProductData(product);
        
        // Update form with product data
        setForm({
          title: product.title || '',
          mainSku: product.mainSku || '',
          productType: product.productType || 'simple',
          brand: product.brand?._id || product.brand || '',
          category: product.category?._id || product.category || '',
          parentCategory: product.parentCategory || '',
          categoryHierarchy: product.categoryHierarchy || [],
          categoryAttributes: product.categoryAttributes || [],
          hsnCode: product.hsnCode || '',
          tax: product.tax?._id || product.tax || '',
          discount: product.discount?._id || product.discount || '',
          basePrice: product.basePrice || '',
          sellingPrice: product.sellingPrice || '',
          compareAtPrice: product.compareAtPrice || '',
          currency: product.currency || 'INR',
          description: product.description || '',
          shortDescription: product.shortDescription || '',
          specifications: {
            weight: product.specifications?.weight || { 
              value: '', 
              unit: 'g' // Ensure unit is set
            },
            dimensions: {
              length: product.specifications?.dimensions?.length || '',
              width: product.specifications?.dimensions?.width || '',
              height: product.specifications?.dimensions?.height || '',
              unit: product.specifications?.dimensions?.unit || 'cm'
            },
            warrantyPeriod: product.specifications?.warrantyPeriod || '1 Year',
            isReturnable: product.specifications?.isReturnable ?? true,
            returnWindow: product.specifications?.returnWindow || 7,
            shippingClass: product.specifications?.shippingClass || 'standard'
          },
          stockQuantity: product.stockQuantity || '',
          manageStock: product.manageStock ?? true,
          stockStatus: product.stockStatus || 'in_stock',
          mainImage: product.mainImage || '',
          thumbnail: product.thumbnail || '',
          status: product.status || 'draft',
          isFeatured: product.isFeatured || false,
          isOnSale: product.isOnSale || false,
          metaTitle: product.metaTitle || '',
          metaDescription: product.metaDescription || ''
        });

        // Set main image preview
        if (product.mainImage) {
          if (product.mainImage.startsWith('http')) {
            setMainImagePreview(product.mainImage);
          } else {
            setMainImagePreview(`http://localhost:8000${product.mainImage}`);
          }
        } else {
          setMainImagePreview('');
        }

        // Handle gallery images
        setGalleryFiles([]);
        
        if (product.gallery && product.gallery.length > 0) {
          const existingGalleryPreviews = product.gallery.map(img => {
            if (img.url && img.url.startsWith('http')) {
              return img.url;
            } else {
              return `http://localhost:8000${img.url}`;
            }
          });
          setGalleryPreviews(existingGalleryPreviews);
        } else {
          setGalleryPreviews([]);
        }

        // Set highlights
        if (product.highlights && product.highlights.length > 0) {
          setHighlights(product.highlights);
        } else {
          setHighlights(['']);
        }
        
        // Set variants - UPDATED VERSION WITH CATEGORY ATTRIBUTES
        if (product.productType === 'variable') {
          if (product.variants && Array.isArray(product.variants)) {
            // Transform variants data with proper category attributes mapping
            const transformedVariants = product.variants.map(variant => {
              
              // Get category attributes from variant or empty array
              const variantCategoryAttrs = variant.categoryAttributes || [];
              
              // Format category attributes properly
              const formattedCategoryAttrs = variantCategoryAttrs.map(attr => {
                // Check if attribute already has the correct structure
                if (attr.attributeId && attr.value !== undefined) {
                  return {
                    attributeId: attr.attributeId,
                    attributeName: attr.attributeName || attr.label || '',
                    label: attr.label || attr.attributeName || '',
                    type: attr.type || 'text',
                    value: attr.value || '',
                    options: attr.options || [],
                    unit: attr.unit || '',
                    isRequired: attr.isRequired || false
                  };
                }
                return attr;
              });
              
              return {
                variantSku: variant.variantSku || '',
                variantName: variant.variantName || '',
                color: variant.color || '',
                size: variant.size || '',
                storage: variant.storage || '',
                ram: variant.ram || '',
                material: variant.material || '',
                price: variant.price || variant.price === 0 ? variant.price : '',
                discountedPrice: variant.discountedPrice || variant.discountedPrice === 0 ? variant.discountedPrice : '',
                stockQuantity: variant.stockQuantity || variant.stockQuantity === 0 ? variant.stockQuantity : '',
                images: variant.images || [],
                thumbnail: variant.thumbnail || '',
                categoryAttributes: formattedCategoryAttrs.length > 0 ? formattedCategoryAttrs : [], // Set the formatted attributes
                isDefault: variant.isDefault || false,
                isActive: variant.isActive !== false
              };
            });
            setVariants(transformedVariants);
          } else {
            // Check if we need to load category attributes for empty variants
            const leafCategory = categoryLevels.find(level => level.isLeaf && level.selectedCategory);
            const categoryAttrs = leafCategory ? getCategoryAttributesForVariant(leafCategory.selectedCategory) : [];
            
            setVariants([{
              variantSku: '',
              variantName: '',
              color: '',
              size: '',
              storage: '',
              ram: '',
              material: '',
              price: '',
              discountedPrice: '',
              stockQuantity: '',
              images: [],
              thumbnail: '',
              categoryAttributes: categoryAttrs,
              isDefault: true,
              isActive: true
            }]);
          }
        }

        // Process category selection if category hierarchy exists
        if (product.categoryHierarchy && product.categoryHierarchy.length > 0) {
          await processCategoryHierarchy(product.categoryHierarchy, product);
        } else if (product.category) {
          // If no hierarchy but category exists, try to build it
          try {
            const categoryResponse = await axios.get(`http://localhost:8000/api/categories/${product.category}`);
            if (categoryResponse.data.success) {
              const category = categoryResponse.data.data;
              const simpleHierarchy = [{
                categoryId: category._id,
                name: category.name,
                slug: category.slug,
                level: category.level || 0
              }];
              await processCategoryHierarchy(simpleHierarchy, product);
            }
          } catch (error) {
            console.warn('Could not fetch category details:', error);
          }
        }
        
        notify.success('Product data loaded successfully!');
      } else {
        notify.error('Failed to load product data');
      }
    } catch (error) {
      console.error('Error fetching product:', error);
      
      let errorMessage = 'Failed to fetch product details. Please try again.';
      if (error.response) {
        errorMessage = error.response.data?.message || errorMessage;
        if (error.response.status === 404) {
          errorMessage = 'Product not found. It may have been deleted.';
        } else if (error.response.status === 401) {
          errorMessage = 'Unauthorized. Please login again.';
        }
      } else if (error.request) {
        errorMessage = 'No response from server. Please check your connection.';
      }
      
      notify.error(errorMessage);
      setTimeout(() => {
        navigate('/dashboard/products');
      }, 2000);
    } finally {
      setFetching(false);
    }
  };

  /* ================= PROCESS CATEGORY HIERARCHY FOR EDIT ================= */
  const processCategoryHierarchy = async (hierarchy, productData) => {
    try {
      const correctedHierarchy = [];
      
      // First, fetch all categories to get their correct levels
      for (let i = 0; i < hierarchy.length; i++) {
        const categoryInfo = hierarchy[i];
        
        // Try to find category in allCategories
        let category = findCategoryById(categoryInfo.categoryId);
        
        // If not found, fetch it
        if (!category) {
          try {
            const categoryResponse = await axios.get(
              `http://localhost:8000/api/categories/${categoryInfo.categoryId}`,
              {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem('token')}`
                }
              }
            );
            if (categoryResponse.data.success) {
              category = categoryResponse.data.data;
              // Add to local and state
              setAllCategories(prev => {
                if (!prev.find(cat => cat._id === category._id)) {
                  return [...prev, category];
                }
                return prev;
              });
            }
          } catch (error) {
            console.error(`Failed to fetch category ${categoryInfo.categoryId}:`, error);
            continue;
          }
        }
        
        if (category) {
          // Create corrected category info with proper level
          correctedHierarchy.push({
            categoryId: category._id,
            name: category.name,
            slug: category.slug,
            level: category.level,
            categoryData: category
          });
        }
      }
      
      // Now sort by level ascending (root to leaf)
      const sortedHierarchy = [...correctedHierarchy].sort((a, b) => a.level - b.level);
      
      const updatedLevels = [];
      
      // Process each level in the CORRECTED hierarchy
      for (let i = 0; i < sortedHierarchy.length; i++) {
        const categoryInfo = sortedHierarchy[i];
        const category = categoryInfo.categoryData;
        
        let categoriesToShow = [];
        
        if (i === 0) {
          // First level: show all top-level categories
          categoriesToShow = allCategories.filter(cat => 
            !cat.parentCategory || cat.level === 0
          );
        } else {
          // Get subcategories of previous category
          const parentCategory = sortedHierarchy[i - 1].categoryData;
          if (parentCategory) {
            categoriesToShow = getSubCategories(parentCategory._id);
          }
        }
        
        // The LAST category in the sorted hierarchy is the LEAF category
        const isLeafCategory = i === sortedHierarchy.length - 1;
        
        // Determine if this level should be visible
        const isVisible = i === sortedHierarchy.length; // Show next empty level
        
        updatedLevels.push({
          id: `level${i + 1}`,
          name: i === 0 ? 'Main Category' : `Sub Category ${i}`,
          selectedCategory: category,
          categories: categoriesToShow,
          loading: false,
          isVisible: isVisible,
          isLeaf: isLeafCategory
        });
        
        // Handle category attributes based on product type
        if (isLeafCategory) {
          // Check if category has attributes
          if (category.attributes && category.attributes.length > 0) {
            // Set category attributes
            setCategoryAttributes(prev => ({
              ...prev,
              [category._id]: category.attributes
            }));
            
            // Initialize attributes based on product type
            // FIX: Handle both array and object formats
            let existingAttributes = [];
            
            if (productData.categoryAttributes) {
              if (Array.isArray(productData.categoryAttributes)) {
                existingAttributes = productData.categoryAttributes;
              } else if (typeof productData.categoryAttributes === 'object') {
                // Convert object to array
                existingAttributes = Object.values(productData.categoryAttributes);
              }
            }
            
            const categoryAttrs = category.attributes.map(attr => {
              const existingAttr = existingAttributes.find(
                ca => ca.attributeId === attr._id || 
                      ca.attributeName === attr.name || 
                      ca.label === attr.name
              );
              
              return {
                attributeId: attr._id,
                attributeName: attr.name,
                label: attr.name,
                type: attr.type || 'text',
                value: existingAttr?.value || '',
                options: attr.values || [],
                unit: attr.unit || '',
                isRequired: attr.isRequired || false
              };
            });

            if (productData.productType === 'simple') {
              // For simple products, set form-level attributes
              setForm(prev => ({
                ...prev,
                categoryAttributes: categoryAttrs
              }));
            } else {
              // For variable products - preserve existing variant attribute values
              setVariants(prevVariants => {
                if (prevVariants.length === 0) {
                  // If no variants exist, create one with attributes
                  return [{
                    variantSku: '',
                    variantName: '',
                    color: '',
                    size: '',
                    storage: '',
                    ram: '',
                    material: '',
                    price: '',
                    discountedPrice: '',
                    stockQuantity: '',
                    images: [],
                    thumbnail: '',
                    categoryAttributes: [...categoryAttrs],
                    isDefault: true,
                    isActive: true
                  }];
                } else {
                  // Map existing variants and preserve their attribute values
                  return prevVariants.map(variant => {
                    const existingVariantAttrs = variant.categoryAttributes || [];
                    
                    const mergedAttrs = categoryAttrs.map(categoryAttr => {
                      const existingAttr = existingVariantAttrs.find(
                        attr => attr.attributeId === categoryAttr.attributeId
                      );
                      
                      if (existingAttr && existingAttr.value) {
                        return {
                          ...categoryAttr,
                          value: existingAttr.value
                        };
                      }
                      
                      return categoryAttr;
                    });
                    
                    return {
                      ...variant,
                      categoryAttributes: mergedAttrs
                    };
                  });
                }
              });
            }
          }
        }
      }

      // Add one more empty level for selection if not leaf
      const lastLevel = updatedLevels[updatedLevels.length - 1];
      if (lastLevel && !lastLevel.isLeaf) {
        const parentCategory = lastLevel.selectedCategory;
        const categoriesToShow = getSubCategories(parentCategory._id);
        
        updatedLevels.push({
          id: `level${updatedLevels.length + 1}`,
          name: `Sub Category ${updatedLevels.length}`,
          selectedCategory: null,
          categories: categoriesToShow,
          loading: false,
          isVisible: true,
          isLeaf: categoriesToShow.length === 0
        });
      }

      // Update state
      setCategoryLevels(updatedLevels);
      
      // Show category dropdowns
      setShowCategoryDropdowns(true);
      
      // Update form with corrected hierarchy
      const selectedCategories = updatedLevels
        .filter(level => level.selectedCategory)
        .map(level => level.selectedCategory);
      
      if (selectedCategories.length > 0) {
        const leafCategory = selectedCategories[selectedCategories.length - 1];
        const parentCategory = selectedCategories.length > 1 
          ? selectedCategories[selectedCategories.length - 2] 
          : null;

        // Create hierarchy array with CORRECT levels
        const formattedHierarchy = selectedCategories.map((cat, idx) => ({
          categoryId: cat._id,
          name: cat.name,
          slug: cat.slug,
          level: cat.level
        }));

        setForm(prev => ({
          ...prev,
          category: leafCategory._id,
          parentCategory: parentCategory ? parentCategory._id : '',
          categoryHierarchy: formattedHierarchy
        }));
      }
    } catch (error) {
      console.error('Error processing category hierarchy:', error);
      notify.error('Failed to process category hierarchy');
    }
  };

  /* ================= FIND CATEGORY BY ID ================= */
  const findCategoryById = (id) => {
    return allCategories.find(cat => cat._id === id);
  };

  /* ================= GET SUB-CATEGORIES BY PARENT ID ================= */
  const getSubCategories = (parentId) => {
    return allCategories.filter(cat => 
      cat.parentCategory && 
      (cat.parentCategory._id === parentId || cat.parentCategory === parentId)
    );
  };

  /* ================= HANDLE CATEGORY SELECTION ================= */
  const handleCategoryChange = async (levelIndex, categoryId) => {
    
    if (!categoryId) {
      // If clearing selection, remove all subsequent levels
      const updatedLevels = categoryLevels.slice(0, levelIndex);
      setCategoryLevels(updatedLevels);
      
      // Clear attributes for removed levels
      const newCategoryAttributes = { ...categoryAttributes };
      updatedLevels.forEach(level => {
        if (level.selectedCategory && newCategoryAttributes[level.selectedCategory._id]) {
          // Keep attributes for existing selected categories
        }
      });
      setCategoryAttributes(newCategoryAttributes);
      
      updateFormCategory(updatedLevels.filter(l => l.selectedCategory));
      
      notify.info('Category selection cleared.');
      return;
    }

    const selectedCategory = findCategoryById(categoryId);
    if (!selectedCategory) {
      notify.error('Selected category not found.');
      return;
    }

    // Get subcategories for the selected category
    const subCategories = getSubCategories(categoryId);
    
    // Check if this is a leaf category (no subcategories)
    const isLeafCategory = subCategories.length === 0;

    // Update category levels
    const updatedLevels = [...categoryLevels];
    
    // Update current level with selected category
    updatedLevels[levelIndex] = {
      ...updatedLevels[levelIndex],
      selectedCategory,
      isVisible: false,
      isLeaf: isLeafCategory
    };

    // Remove any levels beyond current selection
    if (updatedLevels.length > levelIndex + 1) {
      updatedLevels.splice(levelIndex + 1);
    }

    // Add next level if not leaf
    if (!isLeafCategory) {
      const nextVisibleIndex = levelIndex + 1;
      
      if (updatedLevels.length > nextVisibleIndex) {
        updatedLevels[nextVisibleIndex] = {
          ...updatedLevels[nextVisibleIndex],
          name: `Sub Category ${nextVisibleIndex}`,
          selectedCategory: null,
          categories: subCategories,
          loading: false,
          isVisible: true,
          isLeaf: false
        };
      } else {
        updatedLevels.push({
          id: `level${nextVisibleIndex + 1}`,
          name: `Sub Category ${nextVisibleIndex}`,
          selectedCategory: null,
          categories: subCategories,
          loading: false,
          isVisible: true,
          isLeaf: false
        });
      }
    } else {
      while (updatedLevels.length > levelIndex + 1) {
        updatedLevels.pop();
      }
    }

    setCategoryLevels(updatedLevels);

    // Build category hierarchy from selected categories
    const selectedCategories = updatedLevels
      .filter(level => level.selectedCategory)
      .map(level => level.selectedCategory);

    updateFormCategory(selectedCategories);
    
    // Load attributes ONLY for leaf category
    if (isLeafCategory) {
      notify.success(`Selected leaf category: ${selectedCategory.name}`);
      
      // Check if category has attributes
      if (selectedCategory.attributes && selectedCategory.attributes.length > 0) {
        setCategoryAttributes({
          [selectedCategory._id]: selectedCategory.attributes
        });
        
        // Handle attributes based on product type
        const categoryAttrs = selectedCategory.attributes.map(attr => ({
          attributeId: attr._id,
          attributeName: attr.name,
          label: attr.name,
          type: attr.type || 'text',
          value: '',
          options: attr.values || [],
          unit: attr.unit || '',
          isRequired: attr.isRequired || false
        }));
        
        if (form.productType === 'simple') {
          // For simple products, attributes go to form level
          setForm(prev => ({
            ...prev,
            categoryAttributes: categoryAttrs
          }));
          
          // Clear variant attributes
          setVariants(prev => prev.map(v => ({
            ...v,
            categoryAttributes: []
          })));
        } else {
          // For variable products, attributes go to variants
          setForm(prev => ({
            ...prev,
            categoryAttributes: [] // Clear form level
          }));
          
          // Add attributes to existing variants, preserving existing values
          const updatedVariants = variants.map(variant => {
            const existingVariantAttrs = variant.categoryAttributes || [];
            
            const mergedAttrs = categoryAttrs.map(categoryAttr => {
              const existingAttr = existingVariantAttrs.find(
                attr => attr.attributeId === categoryAttr.attributeId
              );
              
              if (existingAttr && existingAttr.value) {
                return {
                  ...categoryAttr,
                  value: existingAttr.value // Preserve existing value
                };
              }
              
              return categoryAttr;
            });
            
            return {
              ...variant,
              categoryAttributes: mergedAttrs
            };
          });
          setVariants(updatedVariants);
        }
        
        if (selectedCategory.attributes.length > 0) {
          notify.info(`Loaded ${selectedCategory.attributes.length} category attributes for ${form.productType === 'simple' ? 'product' : 'variants'}`);
        }
      } else {
        setCategoryAttributes({});
        setForm(prev => ({
          ...prev,
          categoryAttributes: []
        }));
        // Clear variant attributes too
        setVariants(prev => prev.map(v => ({
          ...v,
          categoryAttributes: []
        })));
      }
    } else {
      setCategoryAttributes({});
      setForm(prev => ({
        ...prev,
        categoryAttributes: []
      }));
      // Clear variant attributes
      setVariants(prev => prev.map(v => ({
        ...v,
        categoryAttributes: []
      })));
    }
  };

  /* ================= UPDATE FORM WITH SELECTED CATEGORY ================= */
  const updateFormCategory = (selectedCategories) => {
    if (selectedCategories.length === 0) {
      setForm(prev => ({
        ...prev,
        category: '',
        parentCategory: '',
        categoryHierarchy: [],
        categoryAttributes: []
      }));
      return;
    }

    // Get leaf category (last in array)
    const leafCategory = selectedCategories[selectedCategories.length - 1];
    const parentCategory = selectedCategories.length > 1 
      ? selectedCategories[selectedCategories.length - 2] 
      : null;

    // Create hierarchy array with proper levels
    const formattedHierarchy = selectedCategories.map((cat, idx) => ({
      categoryId: cat._id,
      name: cat.name,
      slug: cat.slug,
      level: cat.level !== undefined ? cat.level : idx
    }));

    setForm(prev => ({
      ...prev,
      category: leafCategory._id,
      parentCategory: parentCategory ? parentCategory._id : '',
      categoryHierarchy: formattedHierarchy
    }));

    // Clear category error if we have a selection
    if (errors.category) {
      setErrors(prev => ({ ...prev, category: '' }));
    }
  };

  /* ================= RESET CATEGORY SELECTION ================= */
  const resetCategorySelection = () => {
    // Get top-level categories
    const topLevelCategories = allCategories.filter(cat => 
      !cat.parentCategory || cat.level === 0
    );

    // Reset to just the first level
    setCategoryLevels([
      {
        id: 'level1',
        name: 'Main Category',
        selectedCategory: null,
        categories: topLevelCategories,
        loading: false,
        isVisible: true,
        isLeaf: false
      }
    ]);

    setCategoryAttributes({});

    setForm(prev => ({
      ...prev,
      category: '',
      parentCategory: '',
      categoryHierarchy: [],
      categoryAttributes: []
    }));

    // Clear variant attributes
    setVariants(prev => prev.map(v => ({
      ...v,
      categoryAttributes: []
    })));

    // Clear category error if exists
    if (errors.category) {
      setErrors(prev => ({ ...prev, category: '' }));
    }
    
    notify.info('Category selection reset. Please select a new category.');
  };

  /* ================= RENDER CATEGORY DROPDOWNS ================= */
  const renderCategoryDropdowns = () => {
    if (!categoryLevels || categoryLevels.length === 0) {
      return (
        <div className="category-selection-wrapper">
          <div className="alert alert-info">
            <i className="fas fa-info-circle me-2"></i>
            Loading categories...
          </div>
        </div>
      );
    }

    // Find the next visible dropdown level
    const activeDropdownIndex = categoryLevels.findIndex(
      level => level.isVisible && !level.selectedCategory
    );

    // Get all selected categories
    const selectedCategories = categoryLevels
      .filter(level => level && level.selectedCategory)
      .map(level => level.selectedCategory);

    // Check if we've reached a leaf category
    const isLeafReached = categoryLevels.some(level => level.isLeaf && level.selectedCategory);

    // Check if we should show dropdowns or just display selected categories
    if (!showCategoryDropdowns && selectedCategories.length > 0) {
      return (
        <div className="category-selection-wrapper">
          {/* Display Selected Categories */}
          <div className="selected-categories-summary mb-3 p-3 border rounded bg-light">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="text-success mb-0">
                <i className="fas fa-sitemap me-2"></i>
                Selected Category Path:
              </h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                onClick={() => {
                  setShowCategoryDropdowns(true);
                  // Show the next available dropdown
                  const updatedLevels = [...categoryLevels];
                  if (updatedLevels.length > 0) {
                    updatedLevels[updatedLevels.length - 1].isVisible = true;
                    setCategoryLevels(updatedLevels);
                  }
                }}
              >
                <i className="fas fa-edit me-1"></i> Change Category
              </button>
            </div>
            
            {/* Category Path Display */}
            <div className="category-path mb-2">
              {selectedCategories.map((cat, index) => {
                const isLeaf = categoryLevels[index]?.isLeaf;
                return (
                  <React.Fragment key={cat._id}>
                    {index > 0 && (
                      <span className="text-muted mx-2">
                        <i className="fas fa-chevron-right"></i>
                      </span>
                    )}
                    <span className={`badge ${isLeaf ? 'bg-success' : 'bg-primary'} fs-6 py-2 px-3`}>
                      <i className={`fas ${isLeaf ? 'fa-leaf' : 'fa-folder'} me-1`}></i>
                      {cat.name}
                      {isLeaf && <small className="ms-1">(Leaf)</small>}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
            
            {/* Category Info */}
            <div className="category-info small text-muted">
              <div className="d-flex justify-content-between">
                <div>
                  <i className="fas fa-info-circle me-1"></i>
                  {selectedCategories.length} level(s) selected
                  {isLeafReached && ' - Leaf category reached!'}
                </div>
                <div>
                  Category ID: {form.category}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="category-selection-wrapper">
        {/* Selected Categories Summary */}
        {selectedCategories.length > 0 && (
          <div className="selected-categories-summary mb-3 p-3 border rounded bg-light">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="text-success mb-0">
                <i className="fas fa-sitemap me-2"></i>
                Selected Category Path:
              </h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => {resetCategorySelection();}}
              >
                <FaTimes /> Clear All
              </button>
            </div>
            
            {/* Category Path Display */}
            <div className="category-path mb-2">
              {selectedCategories.map((cat, index) => {
                const isLeaf = categoryLevels[index]?.isLeaf;
                return (
                  <React.Fragment key={cat._id}>
                    {index > 0 && (
                      <span className="text-muted mx-2">
                        <i className="fas fa-chevron-right"></i>
                      </span>
                    )}
                    <span className={`badge ${isLeaf ? 'bg-success' : 'bg-primary'} fs-6 py-2 px-3`}>
                      <i className={`fas ${isLeaf ? 'fa-leaf' : 'fa-folder'} me-1`}></i>
                      {cat.name}
                      {isLeaf && <small className="ms-1">(Leaf)</small>}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
            
            {/* Category Info */}
            <div className="category-info small text-muted">
              <div className="d-flex justify-content-between">
                <div>
                  <i className="fas fa-info-circle me-1"></i>
                  {selectedCategories.length} level(s) selected
                  {isLeafReached && ' - Leaf category reached!'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Dropdown */}
        {activeDropdownIndex !== -1 && (
          <div className="active-dropdown-section mb-4">
            <div className="category-dropdown-card p-3 border rounded">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <label className="form-label fw-semibold mb-0">
                  {categoryLevels[activeDropdownIndex].name}
                  {activeDropdownIndex === 0 && <span className="text-danger ms-1">*</span>}
                </label>
                <span className="badge bg-light text-dark">
                  Step {activeDropdownIndex + 1}
                </span>
              </div>
              
              <div className="input-group">
                <select
                  className={`form-select ${errors.category && touched.category && !form.category && activeDropdownIndex === 0 ? 'is-invalid' : ''}`}
                  value={categoryLevels[activeDropdownIndex]?.selectedCategory?._id || ""}
                  onChange={(e) => handleCategoryChange(activeDropdownIndex, e.target.value)}
                  onBlur={() => handleBlur({ target: { name: 'category', value: form.category } })}
                  disabled={activeDropdownIndex > 0 && !categoryLevels[activeDropdownIndex - 1]?.selectedCategory}
                >
                  <option value="">
                    {activeDropdownIndex > 0 && !categoryLevels[activeDropdownIndex - 1]?.selectedCategory
                      ? `-- Select ${categoryLevels[activeDropdownIndex - 1]?.name || 'previous category'} First --`
                      : `-- Select ${categoryLevels[activeDropdownIndex].name} --`
                    }
                  </option>
                  {categoryLevels[activeDropdownIndex].selectedCategory && (
                    <option value={categoryLevels[activeDropdownIndex].selectedCategory._id}>
                      {categoryLevels[activeDropdownIndex].selectedCategory.name}
                      {categoryLevels[activeDropdownIndex].isLeaf && ' (Current Leaf Category)'}
                    </option>
                  )}
                  {categoryLevels[activeDropdownIndex].categories && 
                  Array.isArray(categoryLevels[activeDropdownIndex].categories) && 
                  categoryLevels[activeDropdownIndex].categories
                    .filter(cat => !categoryLevels[activeDropdownIndex].selectedCategory || cat._id !== categoryLevels[activeDropdownIndex].selectedCategory._id)
                    .map(cat => {
                      if (!cat) return null;
                      const subCount = cat._id ? getSubCategories(cat._id).length : 0;
                      const isLeaf = subCount === 0;
                      const optionText = isLeaf 
                        ? `${cat.name}`
                        : `${cat.name} (${subCount} subcategories)`;
                      
                      return (
                        <option key={cat._id} value={cat._id}>
                          {optionText}
                        </option>
                      );
                    })}
                </select>
              </div>
              
              <small className="text-muted mt-1 d-block">
                {activeDropdownIndex > 0 && !categoryLevels[activeDropdownIndex - 1]?.selectedCategory ? (
                  <>
                    <i className="fas fa-lock me-1"></i>
                    Select the previous category level first
                  </>
                ) : (categoryLevels[activeDropdownIndex].categories && 
                    categoryLevels[activeDropdownIndex].categories.length === 0) ? (
                  <>
                    <i className="fas fa-info-circle me-1"></i>
                    No subcategories available - this is a leaf category
                  </>
                ) : (
                  <>
                    <i className="fas fa-layer-group me-1"></i>
                    {categoryLevels[activeDropdownIndex].categories?.length || 0} option(s) available
                  </>
                )}
              </small>
            </div>
          </div>
        )}

        {/* Category Status */}
        {isLeafReached ? (
          <div className="category-status-card card border-success mb-3">
            <div className="card-body p-3">
              <h6 className="card-title text-success mb-2">
                <i className="fas fa-check-circle me-2"></i>
                Category Selection Complete!
              </h6>
              <div className="row small">
                <div className="col-md-6">
                  <div className="mb-1">
                    <strong>Total Levels:</strong> {selectedCategories.length}
                  </div>
                  <div className="mb-1">
                    <strong>Leaf Category:</strong> 
                    <span className="badge bg-success ms-2">
                      {selectedCategories[selectedCategories.length - 1]?.name}
                    </span>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="alert alert-info small py-1 mb-0">
                    <i className="fas fa-lightbulb me-1"></i>
                    {form.productType === 'simple' 
                      ? 'Category attributes (if any) are displayed below.' 
                      : 'Category attributes (if any) are loaded into each variant.'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : selectedCategories.length > 0 ? (
          <div className="alert alert-info small py-2">
            <i className="fas fa-info-circle me-2"></i>
            Continue selecting from the dropdown above to extend the category path.
            Click "Change Category" to modify existing selections.
          </div>
        ) : null}

        {/* Category validation error */}
        {errors.category && touched.category && !form.category && selectedCategories.length === 0 && (
          <div className="alert alert-danger mt-3 py-2">
            <i className="fas fa-exclamation-circle me-2"></i>
            {errors.category}
          </div>
        )}
      </div>
    );
  };

  /* ================= RENDER CATEGORY ATTRIBUTES ================= */
  const renderCategoryAttributes = () => {
    // Only show for simple products
    if (form.productType !== 'simple') {
      return null;
    }

    const leafCategory = categoryLevels.find(level => level.isLeaf && level.selectedCategory);
    
    if (!leafCategory || !leafCategory.selectedCategory) {
      return (
        <div className="alert alert-info mt-3">
          <i className="fas fa-info-circle me-2"></i>
          Select a leaf category (no subcategories) to see category-specific attributes.
        </div>
      );
    }

    const category = leafCategory.selectedCategory;
    
    if (!categoryAttributes[category._id] || categoryAttributes[category._id].length === 0) {
      return (
        <div className="alert alert-warning mt-3">
          <i className="fas fa-exclamation-triangle me-2"></i>
          No attributes defined for this category.
        </div>
      );
    }
    
    // Handle existing attributes from productData (could be object or array)
    let existingAttrMap = {};
    if (productData && productData.categoryAttributes) {
      if (Array.isArray(productData.categoryAttributes)) {
        productData.categoryAttributes.forEach(attr => {
          existingAttrMap[attr.attributeName || attr.label] = attr;
        });
      } else if (typeof productData.categoryAttributes === 'object') {
        existingAttrMap = productData.categoryAttributes;
      }
    }

    // REMOVED: const [categoryAttrTouched, setCategoryAttrTouched] = useState({});

    const handleAttrBlur = (attributeId) => {
      // Update touched state at component level
      setTouched(prev => ({
        ...prev,
        [`category_attr_${attributeId}`]: true
      }));
    };

    const isAttrInvalid = (attr, value) => {
      return attr.isRequired && 
            touched[`category_attr_${attr.attributeId}`] && 
            (!value || value.trim() === '');
    };
    
    return (
      <div className="category-attributes-section mt-4 p-4 bg-light border rounded">
        <h6 className="border-bottom pb-2 mb-3 text-success">
          <i className="fas fa-tags me-2"></i>
          {category.name} - Category Attributes
          <span className="badge bg-success ms-2">
            Simple Product <i className="fas fa-box ms-1"></i>
          </span>
        </h6>
        
        <div className="row g-3">
          {categoryAttributes[category._id]?.map((attr, attrIndex) => {
            const existingAttr = existingAttrMap[attr.name || attr.attributeName];
            const attributeId = attr._id || attr.attributeId;
            
            return (
              <div key={`${category._id}-${attrIndex}`} className="col-md-6">
                <label className="form-label fw-medium">
                  {attr.name || attr.attributeName}
                  {attr.isRequired && <span className="text-danger ms-1">*</span>}
                  <small className="text-muted ms-2">
                    ({attr.type})
                    {attr.unit && ` in ${attr.unit}`}
                  </small>
                </label>
                
                {renderAttributeInput(
                  attr, 
                  category._id, 
                  attrIndex, 
                  'form', 
                  existingAttr,
                  isAttrInvalid,
                  handleAttrBlur
                )}
                
                {/* Required field error - only show after blur */}
                {isAttrInvalid(attr, existingAttr?.value) && (
                  <div className="text-danger small mt-1">
                    <i className="fas fa-exclamation-circle me-1"></i>
                    {attr.name || attr.attributeName} is required
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        <div className="mt-3 text-muted small">
          <i className="fas fa-info-circle me-1"></i>
          These attributes are specific to the selected category and will be displayed on the product page.
        </div>
      </div>
    );
  };

  /* ================= RENDER ATTRIBUTE INPUT ================= */
  const renderAttributeInput = (attr, categoryId, attrIndex, level = 'form', existingAttr, isInvalid, onBlur) => {
    const attributeId = attr._id || attr.attributeId;
    const attributeName = attr.name || attr.attributeName;
    
    let fieldValue = '';
    if (level === 'form') {
      // First check form.categoryAttributes array
      const formAttr = form.categoryAttributes?.find(
        ca => ca.attributeId === attributeId
      );
      
      // If not found, check existingAttr from productData
      fieldValue = formAttr?.value || existingAttr?.value || '';
    }

    const handleInputChange = (value) => {
      if (level === 'form') {
        setForm(prev => {
          const existingIndex = prev.categoryAttributes.findIndex(
            ca => ca.attributeId === attributeId
          );
          
          if (existingIndex >= 0) {
            const updatedAttributes = [...prev.categoryAttributes];
            updatedAttributes[existingIndex] = {
              ...updatedAttributes[existingIndex],
              value: value,
              updatedAt: new Date()
            };
            
            return {
              ...prev,
              categoryAttributes: updatedAttributes
            };
          } else {
            const newAttribute = {
              attributeId: attributeId,
              attributeName: attributeName,
              label: attributeName,
              type: attr.type || 'text',
              value: value,
              options: attr.values || [],
              unit: attr.unit || '',
              isRequired: attr.isRequired || false
            };
            
            return {
              ...prev,
              categoryAttributes: [...prev.categoryAttributes, newAttribute]
            };
          }
        });
      }
    };

    // Determine if field should show as invalid
    const shouldShowInvalid = isInvalid ? isInvalid(attr, fieldValue) : false;

    const inputProps = {
      className: `form-control ${shouldShowInvalid ? 'is-invalid' : ''}`,
      value: fieldValue,
      onChange: (e) => handleInputChange(e.target.value),
      placeholder: `Enter ${attributeName}`,
      required: attr.isRequired,
      onBlur: () => onBlur && onBlur(attributeId) // This is where onBlur gets called
    };

    switch (attr.type) {
      case 'select':
        return (
          <select
            {...inputProps}
            className={`form-select ${shouldShowInvalid ? 'is-invalid' : ''}`}
          >
            <option value="">-- Select {attributeName} --</option>
            {attr.values && attr.values.map((value, index) => (
              <option key={index} value={value}>{value}</option>
            ))}
          </select>
        );

      case 'color':
        return (
          <div>
            <select
              {...inputProps}
              className={`form-select ${shouldShowInvalid ? 'is-invalid' : ''}`}
            >
              <option value="">-- Select Color --</option>
              {attr.values && attr.values.length > 0 ? (
                attr.values.map((value, index) => (
                  <option key={index} value={value}>{value}</option>
                ))
              ) : (
                <>
                  <option value="Red">Red</option>
                  <option value="Blue">Blue</option>
                  <option value="Green">Green</option>
                  <option value="Black">Black</option>
                  <option value="White">White</option>
                </>
              )}
            </select>
            {fieldValue && (
              <div className="mt-2 d-flex align-items-center">
                <span 
                  className="color-preview d-inline-block rounded-circle border me-2"
                  style={{
                    width: '24px',
                    height: '24px',
                    backgroundColor: fieldValue.toLowerCase(),
                  }}
                ></span>
                <span className="text-muted small">{fieldValue}</span>
              </div>
            )}
          </div>
        );

      case 'number':
        return (
          <input
            type="number"
            {...inputProps}
            min="0"
          />
        );

      case 'text':
      default:
        return (
          <input
            type="text"
            {...inputProps}
          />
        );
    }
  };

  /* ================= RENDER VARIANT ATTRIBUTE INPUT ================= */
  const renderVariantAttributeInput = (variant, variantIndex, attr, attrIndex) => {
    const handleVariantAttrChange = (value) => {
      handleVariantChange(variantIndex, 'categoryAttributes', {
        attrIndex,
        field: 'value',
        value
      });
    };

    const handleVariantAttrBlur = () => {
      setTouchedVariants(prev => ({
        ...prev,
        [`${variantIndex}_${attrIndex}`]: true
      }));
    };

    // SAFELY check if the touched state exists
    const isAttrInvalid = () => {
      const touchedKey = `${variantIndex}_${attrIndex}`;
      const isTouched = touchedVariants[touchedKey] || false;
      
      return attr.isRequired && 
            isTouched && 
            (!attr.value || attr.value.trim() === '');
    };

    const shouldShowInvalid = isAttrInvalid();

    switch (attr.type) {
      case 'select':
        return (
          <select
            className={`form-select form-select-sm ${shouldShowInvalid ? 'is-invalid' : ''}`}
            value={attr.value || ''}
            onChange={(e) => handleVariantAttrChange(e.target.value)}
            onBlur={handleVariantAttrBlur}
            required={attr.isRequired}
          >
            <option value="">-- Select {attr.attributeName} --</option>
            {attr.options && attr.options.map((value, optIndex) => (
              <option key={optIndex} value={value}>{value}</option>
            ))}
          </select>
        );

      case 'color':
        return (
          <div>
            <select
              className={`form-select form-select-sm ${shouldShowInvalid ? 'is-invalid' : ''}`}
              value={attr.value || ''}
              onChange={(e) => handleVariantAttrChange(e.target.value)}
              onBlur={handleVariantAttrBlur}
              required={attr.isRequired}
            >
              <option value="">-- Select Color --</option>
              {attr.options && attr.options.length > 0 ? (
                attr.options.map((value, optIndex) => (
                  <option key={optIndex} value={value}>{value}</option>
                ))
              ) : (
                <>
                  <option value="Red">Red</option>
                  <option value="Blue">Blue</option>
                  <option value="Green">Green</option>
                  <option value="Black">Black</option>
                  <option value="White">White</option>
                </>
              )}
            </select>
            {attr.value && (
              <div className="mt-1">
                <span 
                  className="color-preview d-inline-block rounded-circle border me-1"
                  style={{
                    width: '20px',
                    height: '20px',
                    backgroundColor: attr.value.toLowerCase(),
                  }}
                ></span>
                <span className="text-muted small">{attr.value}</span>
              </div>
            )}
          </div>
        );

      case 'number':
        return (
          <input
            type="number"
            className={`form-control form-control-sm ${shouldShowInvalid ? 'is-invalid' : ''}`}
            value={attr.value || ''}
            onChange={(e) => handleVariantAttrChange(e.target.value)}
            onBlur={handleVariantAttrBlur}
            placeholder={`Enter ${attr.attributeName}`}
            required={attr.isRequired}
            min="0"
          />
        );

      case 'text':
      default:
        return (
          <input
            type="text"
            className={`form-control form-control-sm ${shouldShowInvalid ? 'is-invalid' : ''}`}
            value={attr.value || ''}
            onChange={(e) => handleVariantAttrChange(e.target.value)}
            onBlur={handleVariantAttrBlur}
            placeholder={`Enter ${attr.attributeName}`}
            required={attr.isRequired}
          />
        );
    }
  };

  /* ================= VALIDATION RULES ================= */
  const validateField = (name, value) => {
    let error = '';
    
    switch (name) {
      case 'title':
        if (!value || value.trim() === '') error = 'Product title is required';
        else if (value.length < 3) error = 'Title must be at least 3 characters';
        else if (value.length > 200) error = 'Title cannot exceed 200 characters';
        break;
      
      case 'mainSku':
        if (!value || value.trim() === '') error = 'SKU is required';
        else if (value.length < 3) error = 'SKU must be at least 3 characters';
        break;
      
      case 'basePrice':
        if (!value && value !== 0) error = 'Base price is required';
        else if (value === '' || isNaN(value) || parseFloat(value) < 0) error = 'Price must be a positive number';
        break;
      
      case 'sellingPrice':
        if (!value && value !== 0) error = 'Selling price is required';
        else if (value === '' || isNaN(value) || parseFloat(value) < 0) error = 'Price must be a positive number';
        else if (form.basePrice && parseFloat(value) > parseFloat(form.basePrice)) {
          error = 'Selling price should not exceed base price';
        }
        break;
      
      case 'stockQuantity':
        if (form.productType === 'simple' && (!value && value !== 0)) error = 'Stock quantity is required';
        else if (value !== '' && (isNaN(value) || parseInt(value) < 0)) error = 'Stock must be a positive number';
        break;
      
      case 'category':
        if (!value && !showCategoryDropdowns) {
          error = 'Please select a category (click "Change Category" to select)';
        } else if (!value) {
          error = 'Please select a category (at least Main Category)';
        }
        break;
      
      case 'hsnCode':
        if (!value || value.trim() === '') error = 'HSN code is required';
        break;
      
      case 'tax':
        if (!value) error = 'Please select a tax rate';
        break;
      
      default:
        break;
    }
    
    return error;
  };

  /* ================= HANDLE FORM CHANGE ================= */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    
    setForm(prev => ({
      ...prev,
      [name]: newValue
    }));

    // Auto-update product type based on variants
    if (name === 'productType') {
      if (value === 'simple') {
        // Reset to single variant
        const leafCategory = categoryLevels.find(level => level.isLeaf && level.selectedCategory);
        const categoryAttrs = leafCategory ? getCategoryAttributesForVariant(leafCategory.selectedCategory) : [];
        
        // For simple products, move attributes to form level
        if (leafCategory && categoryAttrs.length > 0) {
          setForm(prev => ({
            ...prev,
            categoryAttributes: categoryAttrs
          }));
        }
        
        setVariants([{
          variantSku: '',
          variantName: '',
          color: '',
          size: '',
          storage: '',
          ram: '',
          material: '',
          price: '',
          discountedPrice: '',
          stockQuantity: '',
          images: [],
          thumbnail: '',
          categoryAttributes: [], // Clear variant attributes
          isDefault: true,
          isActive: true
        }]);
        
        setForm(prev => ({ ...prev, stockQuantity: '' }));
      } else if (value === 'variable') {
        // For variable products, move attributes from form to variants
        const leafCategory = categoryLevels.find(level => level.isLeaf && level.selectedCategory);
        const categoryAttrs = leafCategory ? getCategoryAttributesForVariant(leafCategory.selectedCategory) : [];
        
        // Clear form-level attributes
        setForm(prev => ({
          ...prev,
          categoryAttributes: []
        }));
        
        // Add attributes to all variants
        const updatedVariants = variants.map(variant => ({
          ...variant,
          categoryAttributes: [...categoryAttrs]
        }));
        setVariants(updatedVariants);
      }
    }

    // Validate on change if field has been touched
    if (touched[name]) {
      const error = validateField(name, newValue);
      setErrors(prev => ({
        ...prev,
        [name]: error
      }));
    }
  };

  /* ================= HANDLE SPECIFICATIONS CHANGE ================= */
  const handleSpecificationChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('dimensions.')) {
      const dimensionField = name.split('.')[1];
      setForm(prev => ({
        ...prev,
        specifications: {
          ...prev.specifications,
          dimensions: {
            ...prev.specifications.dimensions,
            [dimensionField]: value
          }
        }
      }));
    } else if (name.startsWith('weight.')) {
      const weightField = name.split('.')[1];
      setForm(prev => ({
        ...prev,
        specifications: {
          ...prev.specifications,
          weight: {
            ...prev.specifications.weight,
            [weightField]: value
          }
        }
      }));
    } else if (name === 'dimensionUnit') {
      setForm(prev => ({
        ...prev,
        specifications: {
          ...prev.specifications,
          dimensions: {
            ...prev.specifications.dimensions,
            unit: value
          }
        }
      }));
    } else if (name === 'weightUnit') {
      setForm(prev => ({
        ...prev,
        specifications: {
          ...prev.specifications,
          weight: {
            ...prev.specifications.weight,
            unit: value
          }
        }
      }));
    } else {
      setForm(prev => ({
        ...prev,
        specifications: {
          ...prev.specifications,
          [name]: value
        }
      }));
    }
  };

  /* ================= HANDLE HIGHLIGHTS CHANGE ================= */
  const handleHighlightChange = (index, value) => {
    const newHighlights = [...highlights];
    newHighlights[index] = value;
    setHighlights(newHighlights);
  };

  const addHighlight = () => {
    setHighlights([...highlights, '']);
    notify.info('Added new highlight field');
  };

  const removeHighlight = (index) => {
    if (highlights.length > 1) {
      const newHighlights = highlights.filter((_, i) => i !== index);
      setHighlights(newHighlights);
      notify.info('Highlight removed');
    }
  };

  /* ================= HANDLE VARIANTS CHANGE ================= */
  const handleVariantChange = (index, field, value) => {
    const newVariants = [...variants];
    
    if (field === 'categoryAttributes') {
      // Special handling for category attributes array updates
      const { attrIndex, field: attrField, value: attrValue } = value;
      
      newVariants[index] = {
        ...newVariants[index],
        categoryAttributes: newVariants[index].categoryAttributes.map((attr, i) => 
          i === attrIndex ? { ...attr, [attrField]: attrValue } : attr
        )
      };
    } else {
      newVariants[index] = {
        ...newVariants[index],
        [field]: value
      };
    }
    
    setVariants(newVariants);
  };

  const addVariant = () => {
    const leafCategory = categoryLevels.find(level => level.isLeaf && level.selectedCategory);
    const categoryAttrs = leafCategory ? getCategoryAttributesForVariant(leafCategory.selectedCategory) : [];
    
    setVariants([
      ...variants,
      {
        variantSku: '',
        variantName: '',
        color: '',
        size: '',
        storage: '',
        ram: '',
        material: '',
        price: '',
        discountedPrice: '',
        stockQuantity: '',
        images: [],
        thumbnail: '',
        categoryAttributes: categoryAttrs, // Include category attributes
        isDefault: false,
        isActive: true
      }
    ]);
    notify.success('New variant added with category attributes');
  };

  const removeVariant = (index) => {
    if (variants.length > 1) {
      const newVariants = variants.filter((_, i) => i !== index);
      
      if (variants[index].isDefault && newVariants.length > 0) {
        newVariants[0].isDefault = true;
      }
      
      setVariants(newVariants);
      notify.info('Variant removed');
    } else {
      notify.warning('Cannot remove the last variant');
    }
  };

  const setDefaultVariant = (index) => {
    const newVariants = variants.map((variant, i) => ({
      ...variant,
      isDefault: i === index
    }));
    setVariants(newVariants);
    notify.success('Default variant updated');
  };

  /* ================= HANDLE DISCOUNT SELECTION WITH CALCULATION ================= */
  const handleDiscountChange = async (e) => {
    const { value } = e.target;
    
    setForm(prev => ({
      ...prev,
      discount: value
    }));
    
    if (value && form.basePrice) {
      try {
        const selectedDiscount = discounts.find(d => d._id === value);
        
        if (selectedDiscount) {
          const basePrice = parseFloat(form.basePrice);
          let calculatedPrice = basePrice;
          
          if (selectedDiscount.type === 'percentage') {
            calculatedPrice = basePrice - (basePrice * selectedDiscount.value / 100);
          } else if (selectedDiscount.type === 'fixed') {
            calculatedPrice = basePrice - selectedDiscount.value;
          }
          
          calculatedPrice = Math.max(calculatedPrice, 0);
          
          setForm(prev => ({
            ...prev,
            sellingPrice: calculatedPrice.toFixed(2)
          }));
          
          if (!form.compareAtPrice || parseFloat(form.compareAtPrice) < basePrice) {
            setForm(prev => ({
              ...prev,
              compareAtPrice: basePrice.toFixed(2)
            }));
          }
          
          notify.success(`Discount applied: ${selectedDiscount.type === 'percentage' ? `${selectedDiscount.value}%` : `₹${selectedDiscount.value}`}`);
        }
      } catch (error) {
        console.error('Error calculating discount:', error);
        notify.error('Failed to apply discount');
      }
    }
  };

  /* ================= CALCULATE DISCOUNT ================= */
  const calculateDiscount = () => {
    if (!form.discount || !form.basePrice) {
      notify.warning('Please select a discount and set base price first');
      return;
    }
    
    const selectedDiscount = discounts.find(d => d._id === form.discount);
    if (!selectedDiscount) {
      notify.error('Selected discount not found');
      return;
    }
    
    const basePrice = parseFloat(form.basePrice);
    let calculatedPrice = basePrice;
    
    if (selectedDiscount.type === 'percentage') {
      calculatedPrice = basePrice - (basePrice * selectedDiscount.value / 100);
    } else if (selectedDiscount.type === 'fixed') {
      calculatedPrice = basePrice - selectedDiscount.value;
    }
    
    calculatedPrice = Math.max(calculatedPrice, 0);
    
    setForm(prev => ({
      ...prev,
      sellingPrice: calculatedPrice.toFixed(2),
      compareAtPrice: basePrice.toFixed(2),
      isOnSale: true
    }));
    
    notify.success('Discount calculated and applied');
  };

  /* ================= HANDLE MAIN IMAGE UPLOAD ================= */
  const handleMainImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      notify.error('Invalid file type. Please upload JPEG, PNG, WebP, or GIF images.');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      notify.error('File size too large. Maximum size is 10MB.');
      return;
    }

    setImageFile(file);
    setMainImagePreview(URL.createObjectURL(file));
    setForm(prev => ({ ...prev, mainImage: '' }));
    
    notify.success('Main image uploaded successfully!');
    
    // Clear image error
    if (errors.mainImage || errors.imageFile) {
      setErrors(prev => ({ 
        ...prev, 
        mainImage: '', 
        imageFile: '' 
      }));
    }
  };

  /* ================= FORMAT WEIGHT DISPLAY ================= */
  const formatWeight = () => {
    if (!form.specifications.weight?.value) return 'Not specified';
    
    const unitLabels = {
      'g': 'g',
      'kg': 'kg',
      'lb': 'lb',
      'oz': 'oz',
      'mg': 'mg'
    };
    
    const value = parseFloat(form.specifications.weight.value);
    const unit = form.specifications.weight.unit || 'g';
    
    return `${value.toLocaleString()} ${unitLabels[unit] || unit}`;
  };

  /* ================= REMOVE MAIN IMAGE ================= */
  const removeMainImage = () => {
    setImageFile(null);
    setMainImagePreview('');
    setForm(prev => ({ ...prev, mainImage: '' }));
    notify.info('Main image removed');
  };

  /* ================= HANDLE GALLERY UPLOAD ================= */
  const handleGalleryUpload = (e) => {
    const files = Array.from(e.target.files);
    
    if (files.length === 0) return;
    
    // Validate each file
    const validFiles = [];
    const invalidFiles = [];
    
    files.forEach(file => {
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      
      if (!validTypes.includes(file.type)) {
        invalidFiles.push(file.name);
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        invalidFiles.push(`${file.name} (too large)`);
        return;
      }

      validFiles.push(file);
    });

    if (invalidFiles.length > 0) {
      notify.warning(
        `${invalidFiles.length} file(s) were rejected. Only JPEG, PNG, WebP, or GIF files under 10MB are allowed.`
      );
    }

    if (validFiles.length > 0) {
      setGalleryFiles([...galleryFiles, ...validFiles]);
      
      // Create previews for new files
      const newPreviews = validFiles.map(file => URL.createObjectURL(file));
      setGalleryPreviews([...galleryPreviews, ...newPreviews]);
      
      notify.success(`${validFiles.length} image(s) added to gallery`);
    }
  };

  const removeGalleryFile = (index) => {
    const newFiles = galleryFiles.filter((_, i) => i !== index);
    const newPreviews = galleryPreviews.filter((_, i) => i !== index);
    setGalleryFiles(newFiles);
    setGalleryPreviews(newPreviews);
    notify.info('Gallery image removed');
  };

  /* ================= HANDLE BLUR ================= */
  const handleBlur = (e) => {
    const { name, value } = e.target;
    
    setTouched(prev => ({
      ...prev,
      [name]: true
    }));

    const error = validateField(name, value);
    setErrors(prev => ({
      ...prev,
      [name]: error
    }));
  };

  /* ================= VALIDATE ALL FIELDS ================= */
  const validateForm = () => {
    const newErrors = {};
    const newTouched = {};
    let isValid = true;

    // Basic required fields
    const requiredFields = [
      'title', 'mainSku', 'category', 'hsnCode', 'tax', 
      'basePrice', 'sellingPrice'
    ];
    
    if (form.productType === 'simple') {
      requiredFields.push('stockQuantity');
    }
    
    requiredFields.forEach(field => {
      newTouched[field] = true;
      const error = validateField(field, form[field]);
      if (error) {
        newErrors[field] = error;
        isValid = false;
      }
    });

    // Validate category attributes for simple products
    if (form.productType === 'simple' && form.categoryAttributes && form.categoryAttributes.length > 0) {
      form.categoryAttributes.forEach((attr, index) => {
        if (attr.isRequired && (!attr.value || attr.value.trim() === '')) {
          newErrors[`category_attr_${index}`] = `${attr.attributeName} is required`;
          isValid = false;
        }
      });
    }

    // Validate variants for variable products
    if (form.productType === 'variable') {
      variants.forEach((variant, index) => {
        if (!variant.variantSku || variant.variantSku.trim() === '') {
          newErrors[`variantSku_${index}`] = 'Variant SKU is required';
          isValid = false;
        }
        if (!variant.price || isNaN(variant.price) || parseFloat(variant.price) < 0) {
          newErrors[`variantPrice_${index}`] = 'Valid variant price is required';
          isValid = false;
        }
        
        // Validate variant category attributes
        if (variant.categoryAttributes && variant.categoryAttributes.length > 0) {
          variant.categoryAttributes.forEach((attr, attrIndex) => {
            if (attr.isRequired && (!attr.value || attr.value.trim() === '')) {
              newErrors[`variant_attr_${index}_${attrIndex}`] = `${attr.attributeName} is required for variant ${index + 1}`;
              isValid = false;
            }
          });
        }
      });
    }

    // Check main image
    if (!imageFile && !mainImagePreview && (!form.mainImage || form.mainImage.trim() === '')) {
      newErrors.mainImage = 'Product image is required (upload file or provide URL)';
      isValid = false;
    }

    setErrors(newErrors);
    setTouched(prev => ({ ...prev, ...newTouched }));
    
    return isValid;
  };

  /* ================= SUBMIT FORM ================= */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      notify.warning('Please fix the validation errors before submitting.');
      
      const firstErrorField = document.querySelector('.is-invalid');
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstErrorField.focus();
      }
      return;
    }

    try {
      setSubmitting(true);
      
      notify.info(isEditMode ? 'Updating product...' : 'Creating product...');
      
      const formData = new FormData();

      // Add basic text fields
      const textFields = [
        'title', 'mainSku', 'productType', 'brand', 'category', 'parentCategory',
        'hsnCode', 'tax', 'discount', 'currency', 'description', 'shortDescription',
        'thumbnail', 'status', 'metaTitle', 'metaDescription', 'stockStatus'
      ];

      textFields.forEach(field => {
        if (form[field] !== undefined && form[field] !== null && form[field] !== '') {
          formData.append(field, String(form[field]).trim());
        }
      });

      // Handle number fields
      const numberFields = ['basePrice', 'sellingPrice', 'compareAtPrice', 'stockQuantity'];
      numberFields.forEach(field => {
        const value = form[field];
        if (value !== undefined && value !== null && value !== '') {
          const numValue = parseFloat(value);
          if (!isNaN(numValue)) {
            formData.append(field, numValue.toString());
          } else if (field === 'compareAtPrice') {
            // compareAtPrice can be empty
          } else {
            formData.append(field, '0');
          }
        }
      });

      // Handle boolean fields
      const booleanFields = ['manageStock', 'isFeatured', 'isOnSale'];
      booleanFields.forEach(field => {
        const value = form[field];
        formData.append(field, value === true || value === 'true' ? 'true' : 'false');
      });

      // Add category hierarchy as JSON
      if (form.categoryHierarchy && form.categoryHierarchy.length > 0) {
        formData.append('categoryHierarchy', JSON.stringify(form.categoryHierarchy));
      }

      // Handle category attributes based on product type
      if (form.productType === 'simple') {
        // Simple product: use form-level attributes
        if (form.categoryAttributes && form.categoryAttributes.length > 0) {
          const validAttributes = form.categoryAttributes.filter(
            attr => attr.value !== undefined && attr.value !== null && attr.value !== ''
          );
          
          if (validAttributes.length > 0) {
            const formattedAttributes = validAttributes.map(attr => ({
              attributeId: attr.attributeId,
              attributeName: attr.attributeName,
              label: attr.label || attr.attributeName,
              type: attr.type || 'text',
              value: attr.value,
              options: attr.options || [],
              unit: attr.unit || ''
            }));
            
            formData.append('categoryAttributes', JSON.stringify(formattedAttributes));
          }
        }
      } else {
        // Variable product: clear form-level attributes
        formData.append('categoryAttributes', JSON.stringify([]));
      }

      // Add specifications (excluding category attributes)
      const processSpecifications = () => {
      const specs = {
        weight: form.specifications.weight || { value: '', unit: 'g' },
        dimensions: form.specifications.dimensions || { 
          length: '', 
          width: '', 
          height: '', 
          unit: 'cm' 
        },
        warrantyPeriod: form.specifications.warrantyPeriod || '1 Year',
        isReturnable: form.specifications.isReturnable ?? true,
        returnWindow: parseInt(form.specifications.returnWindow) || 7,
        shippingClass: form.specifications.shippingClass || 'standard'
      };
      
      // Convert numeric values
      if (specs.weight.value) {
        specs.weight.value = parseFloat(specs.weight.value);
      }
      
      ['length', 'width', 'height'].forEach(dim => {
        if (specs.dimensions[dim]) {
          specs.dimensions[dim] = parseFloat(specs.dimensions[dim]);
        }
      });
      
      return specs;
    };

    formData.append('specifications', JSON.stringify(processSpecifications()));

      // Add highlights as JSON
      const validHighlights = highlights.filter(h => h && h.trim() !== '');
      if (validHighlights.length > 0) {
        formData.append('highlights', JSON.stringify(validHighlights.map(h => h.trim())));
      }

      // Add main image
      if (imageFile) {
        formData.append('mainImage', imageFile);
      } else if (form.mainImage && form.mainImage.trim() !== '') {
        formData.append('mainImage', form.mainImage.trim());
      } else if (mainImagePreview && !mainImagePreview.startsWith('blob:')) {
        formData.append('mainImage', form.mainImage || '');
      }

      // Add gallery images
      galleryFiles.forEach((file, index) => {
        formData.append('gallery', file);
      });

      // For existing gallery images
      if (galleryPreviews.some(preview => !preview.startsWith('blob:'))) {
        const existingGallery = galleryPreviews
          .filter(preview => !preview.startsWith('blob:'))
          .map(preview => ({ 
            url: preview.replace('http://localhost:8000', '') 
          }));
        
        if (existingGallery.length > 0) {
          formData.append('gallery', JSON.stringify(existingGallery));
        }
      }

      // Add variants for variable products
      if (form.productType === 'variable') {
        const processedVariants = variants.map(variant => {
          const processedVariant = { ...variant };
          
          const variantNumberFields = ['price', 'discountedPrice', 'stockQuantity'];
          variantNumberFields.forEach(field => {
            if (processedVariant[field] !== undefined && processedVariant[field] !== '') {
              const numValue = parseFloat(processedVariant[field]);
              if (!isNaN(numValue)) {
                processedVariant[field] = numValue;
              } else {
                processedVariant[field] = 0;
              }
            } else {
              processedVariant[field] = 0;
            }
          });
          
          processedVariant.variantName = String(processedVariant.variantName || '').trim();
          processedVariant.variantSku = String(processedVariant.variantSku || '').trim();
          
          // Process variant category attributes
          if (processedVariant.categoryAttributes && processedVariant.categoryAttributes.length > 0) {
            processedVariant.categoryAttributes = processedVariant.categoryAttributes
              .filter(attr => attr.value !== undefined && attr.value !== null && attr.value !== '')
              .map(attr => ({
                attributeId: attr.attributeId,
                attributeName: attr.attributeName,
                label: attr.label || attr.attributeName,
                type: attr.type || 'text',
                value: attr.value,
                options: attr.options || [],
                unit: attr.unit || ''
              }));
          } else {
            processedVariant.categoryAttributes = [];
          }
          
          // Remove old fields that are no longer needed
          delete processedVariant.color;
          delete processedVariant.size;
          delete processedVariant.storage;
          delete processedVariant.ram;
          delete processedVariant.material;
          
          processedVariant.isDefault = processedVariant.isDefault === true || processedVariant.isDefault === 'true';
          processedVariant.isActive = processedVariant.isActive !== false;
          
          return processedVariant;
        });
        
        formData.append('variants', JSON.stringify(processedVariants));
      }

      // Submit to backend
      let response;
      if (isEditMode) {
        response = await axios.put(
          `http://localhost:8000/api/products/${id}`,
          formData,
          { 
            headers: { 
              'Content-Type': 'multipart/form-data',
              Authorization: `Bearer ${localStorage.getItem('token')}`
            },
            timeout: 30000
          }
        );
      } else {
        response = await axios.post(
          'http://localhost:8000/api/products',
          formData,
          { 
            headers: { 
              'Content-Type': 'multipart/form-data' 
            },
            timeout: 30000
          }
        );
      }

      if (response.data.success) {
        const successMessage = isEditMode 
          ? 'Product updated successfully!'
          : 'Product created successfully!';
        
        notify.success(successMessage);
        
        setTimeout(() => {
          navigate('/dashboard/products');
        }, 1500);
      }
    } catch (error) {
      console.error('Error saving product:', error);
      let errorMessage = `Failed to ${isEditMode ? 'update' : 'create'} product. Please check your data.`;
      
      if (error.response) {
        errorMessage = error.response.data?.message || error.response.data?.error || errorMessage;
        
        if (error.response.data?.errors) {
          const serverErrors = error.response.data.errors;
          Object.keys(serverErrors).forEach(key => {
            notify.error(`${key}: ${serverErrors[key]}`);
          });
          errorMessage = 'Please fix the errors highlighted above.';
        } else if (error.response.data?.message?.includes('Cast to string failed')) {
          errorMessage = 'There was an issue with the image upload. Please check that you\'re not mixing image URLs and file uploads incorrectly.';
        }
      } else if (error.request) {
        errorMessage = 'No response from server. Please check your connection.';
      } else {
        errorMessage = error.message || errorMessage;
      }
      
      notify.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  /* ================= GET FIELD CLASSES ================= */
  const getFieldClasses = (fieldName) => {
    let classes = 'form-control';
    if (errors[fieldName] && touched[fieldName]) {
      classes += ' is-invalid';
    } else if (!errors[fieldName] && touched[fieldName]) {
      classes += ' is-valid';
    }
    return classes;
  };

  /* ================= GET SELECT CLASSES ================= */
  const getSelectClasses = (fieldName) => {
    let classes = 'form-select';
    if (errors[fieldName] && touched[fieldName]) {
      classes += ' is-invalid';
    } else if (!errors[fieldName] && touched[fieldName]) {
      classes += ' is-valid';
    }
    return classes;
  };

  /* ================= CHECK IF THERE ARE ANY ERRORS ================= */
  const hasErrors = () => {
    return Object.values(errors).some(error => error !== '');
  };

  /* ================= TAB PANELS ================= */
  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: 'fa-info-circle' },
    { id: 'pricing', label: 'Pricing', icon: 'fa-tag' },
    { id: 'inventory', label: 'Inventory', icon: 'fa-warehouse' },
    { 
      id: 'attributes', 
      label: 'Attributes', 
      icon: 'fa-list',
      // Optional: Add badge for category attributes count
      badge: form.productType === 'simple' && form.categoryAttributes?.length > 0 
        ? form.categoryAttributes.length 
        : null
    },
    { id: 'media', label: 'Media', icon: 'fa-images' },
    { id: 'seo', label: 'SEO', icon: 'fa-search' }
  ];

  const pageTitle = isEditMode ? 'Edit Product' : 'Add New Product';
  const submitText = isEditMode ? 'Update Product' : 'Save Product';

  // Loading state
  if (loading || fetching) {
    return (
      <div className="content-area">
        <div className="container-fluid">
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3">Loading product form...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="content-area" style={{ overflow: 'auto' }}>
      {/* Toast Container */}
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
      
      <div className="container-fluid">
        {/* Main Page Breadcrumbs */}
        <nav aria-label="breadcrumb" className="mb-3">
          <ol className="breadcrumb mb-0 p-3 bg-white rounded">
            <li className="breadcrumb-item">
              <Link to="/dashboard" className="text-decoration-none d-flex align-items-center gap-2">
                <FaHome size={16} />
                <span>Dashboard</span>
              </Link>
            </li>
            <li className="breadcrumb-item">
              <Link to="/dashboard/products" className="text-decoration-none d-flex align-items-center gap-2">
                <FaAngleRight size={14} className="text-muted" />
                <span>Products</span>
              </Link>
            </li>
            <li className="breadcrumb-item active d-flex align-items-center gap-2" aria-current="page">
              <FaAngleRight size={14} className="text-muted" />
              <span>{pageTitle}</span>
            </li>
          </ol>
        </nav>

        <div className="row">
          {/* MAIN FORM COLUMN */}
          <div className={showHelp ? "col-lg-8 col-12" : "col-12"}>
            <div className="card">
              <div className="card-header d-flex justify-content-between align-items-center">
                <h5 className="mb-0">{pageTitle}</h5>
                <button 
                  type="button" 
                  className="btn btn-outline-info btn-sm"
                  onClick={() => setShowHelp(!showHelp)}
                >
                  {showHelp ? (
                    <>
                      <FaTimes className="me-1" /> Hide Help
                    </>
                  ) : (
                    <>
                      <i className="fas fa-question-circle me-1"></i> Show Help
                    </>
                  )}
                </button>
              </div>
              
              {/* TAB NAVIGATION */}
              <div className="card-header border-bottom bg-light">
                <ul className="nav nav-tabs card-header-tabs">
                  {tabs.map(tab => (
                    <li className="nav-item" key={tab.id}>
                      <button
                        className={`nav-link ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                      >
                        <i className={`fas ${tab.icon} me-1`}></i>
                        {tab.label}
                        {tab.badge && (
                          <span className="badge bg-success ms-1">{tab.badge}</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card-body">
                {hasErrors() && (
                  <div className="alert alert-danger alert-dismissible fade show" role="alert">
                    <i className="fas fa-exclamation-triangle me-2"></i>
                    Please fix the errors below before submitting the form.
                    <button 
                      type="button" 
                      className="btn-close" 
                      onClick={() => setErrors({})}
                      aria-label="Close"
                    ></button>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="form-light-border" noValidate>
                  
                  {/* BASIC INFO TAB */}
                  {activeTab === 'basic' && (
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label">Product Title *</label>
                        <input
                          className={getFieldClasses('title')}
                          name="title"
                          value={form.title}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="e.g., Apple iPhone 14 Pro 256GB"
                          maxLength={200}
                        />
                        {errors.title && touched.title && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.title}
                          </div>
                        )}
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">SKU *</label>
                        <input
                          className={getFieldClasses('mainSku')}
                          name="mainSku"
                          value={form.mainSku}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="e.g., APPLE-IPHONE14PRO-256"
                        />
                        {errors.mainSku && touched.mainSku && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.mainSku}
                          </div>
                        )}
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Product Type</label>
                        <select
                          className="form-select"
                          name="productType"
                          value={form.productType}
                          onChange={handleChange}
                        >
                          <option value="simple">Simple Product</option>
                          <option value="variable">Variable Product (with variants)</option>
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Brand</label>
                        <select
                          className="form-select"
                          name="brand"
                          value={form.brand}
                          onChange={handleChange}
                        >
                          <option value="">-- Select Brand --</option>
                          {brands.map(b => (
                            <option key={b._id} value={b._id}>{b.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* SEPARATE CATEGORY FIELDS */}
                      <div className="col-md-12">
                        <div className="category-section-header border-bottom pb-2 mb-3">
                          <h6 className="mb-0">
                            <i className="fas fa-sitemap me-2 text-primary"></i>
                            Category Hierarchy *
                          </h6>
                          <small className="text-muted">Select categories sequentially from top to bottom</small>
                        </div>
                        
                        {renderCategoryDropdowns()}
                        {form.productType === 'simple' && renderCategoryAttributes()}
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">HSN Code *</label>
                        <input
                          className={getFieldClasses('hsnCode')}
                          name="hsnCode"
                          value={form.hsnCode}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="e.g., 85171200"
                        />
                        {errors.hsnCode && touched.hsnCode && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.hsnCode}
                          </div>
                        )}
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Tax Rate *</label>
                        <select
                          className={getSelectClasses('tax')}
                          name="tax"
                          value={form.tax}
                          onChange={handleChange}
                          onBlur={handleBlur}
                        >
                          <option value="">-- Select Tax Rate --</option>
                          {taxes.map(t => (
                            <option key={t._id} value={t._id}>
                              {t.name} ({t.rate}%)
                            </option>
                          ))}
                        </select>
                        {errors.tax && touched.tax && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.tax}
                          </div>
                        )}
                      </div>

                      <div className="col-md-12">
                        <label className="form-label">Short Description</label>
                        <textarea
                          className="form-control"
                          name="shortDescription"
                          rows="2"
                          value={form.shortDescription}
                          onChange={handleChange}
                          placeholder="Brief description (max 500 characters)"
                          maxLength={500}
                        />
                        <small className="text-muted">
                          {form.shortDescription.length}/500 characters
                        </small>
                      </div>

                      <div className="col-md-12">
                        <label className="form-label">Full Description</label>
                        <textarea
                          className="form-control"
                          name="description"
                          rows="4"
                          value={form.description}
                          onChange={handleChange}
                          placeholder="Detailed product description..."
                        />
                      </div>
                    </div>
                  )}

                  {/* PRICING TAB */}
                  {activeTab === 'pricing' && (
                    <div className="row g-3">
                      <div className="col-md-4">
                        <label className="form-label">Base Price (MRP) *</label>
                        <input
                          type="number"
                          className={getFieldClasses('basePrice')}
                          name="basePrice"
                          value={form.basePrice}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="99999"
                          min="0"
                          step="1"
                        />
                        {errors.basePrice && touched.basePrice && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.basePrice}
                          </div>
                        )}
                      </div>

                      <div className="col-md-4">
                        <label className="form-label">Selling Price *</label>
                        <div className="input-group">
                          <input
                            type="number"
                            className={getFieldClasses('sellingPrice')}
                            name="sellingPrice"
                            value={form.sellingPrice}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="89999"
                            min="0"
                            step="1"
                          />
                          {form.discount && form.basePrice && (
                            <button
                              type="button"
                              className="btn btn-outline-primary"
                              onClick={calculateDiscount}
                              title="Apply selected discount"
                            >
                              <FaPercent />
                            </button>
                          )}
                        </div>
                        {errors.sellingPrice && touched.sellingPrice && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.sellingPrice}
                          </div>
                        )}
                        
                        {form.discount && form.basePrice && form.sellingPrice && (
                          <div className="mt-1">
                            <small className="text-muted">
                              <i className="fas fa-tag me-1"></i>
                              Discount applied: ₹{(parseFloat(form.basePrice) - parseFloat(form.sellingPrice)).toFixed(2)}
                            </small>
                          </div>
                        )}
                      </div>

                      <div className="col-md-4">
                        <label className="form-label">Compare At Price</label>
                        <input
                          type="number"
                          className="form-control"
                          name="compareAtPrice"
                          value={form.compareAtPrice}
                          onChange={handleChange}
                          placeholder="129999"
                          min="0"
                          step="1"
                        />
                        <small className="text-muted">Original price for discount display</small>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Currency</label>
                        <select
                          className="form-select"
                          name="currency"
                          value={form.currency}
                          onChange={handleChange}
                        >
                          <option value="INR">Indian Rupee (₹)</option>
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Discount</label>
                        <div className="input-group">
                          <select
                            className="form-select"
                            name="discount"
                            value={form.discount}
                            onChange={handleDiscountChange}
                          >
                            <option value="">-- Select Discount --</option>
                            {discounts.map(d => (
                              <option key={d._id} value={d._id}>
                                {d.name} ({d.type === 'percentage' ? `${d.value}%` : `₹${d.value}`})
                              </option>
                            ))}
                          </select>
                          {form.discount && (
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => {
                                setForm(prev => ({ ...prev, discount: '', isOnSale: false }));
                                if (form.basePrice) {
                                  setForm(prev => ({ 
                                    ...prev, 
                                    sellingPrice: form.basePrice 
                                  }));
                                }
                                notify.info('Discount removed');
                              }}
                              title="Remove discount"
                            >
                              <FaTimes />
                            </button>
                          )}
                        </div>
                        
                        {/* Selected Discount Info */}
                        {form.discount && (
                          <div className="mt-2">
                            <small className="text-success">
                              <i className="fas fa-check-circle me-1"></i>
                              Selected: {
                                discounts.find(d => d._id === form.discount)?.name
                              } - {
                                discounts.find(d => d._id === form.discount)?.type === 'percentage' 
                                  ? `${discounts.find(d => d._id === form.discount)?.value}% off`
                                  : `₹${discounts.find(d => d._id === form.discount)?.value} off`
                              }
                            </small>
                          </div>
                        )}
                      </div>

                      <div className="col-md-12">
                        <div className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            name="isOnSale"
                            checked={form.isOnSale}
                            onChange={handleChange}
                            id="saleCheck"
                          />
                          <label className="form-check-label" htmlFor="saleCheck">
                            Mark as on sale
                          </label>
                        </div>
                      </div>
                      
                      {/* Discount Summary Card */}
                      {form.discount && form.basePrice && form.sellingPrice && (
                        <div className="col-md-12">
                          <div className="card border-success">
                            <div className="card-body p-3">
                              <h6 className="text-success mb-2">
                                <i className="fas fa-calculator me-2"></i>
                                Discount Calculation
                              </h6>
                              <div className="row small">
                                <div className="col-md-4">
                                  <div>Base Price: <strong>₹{parseFloat(form.basePrice).toFixed(2)}</strong></div>
                                </div>
                                <div className="col-md-4">
                                  <div>Discount: <strong className="text-danger">
                                    {
                                      discounts.find(d => d._id === form.discount)?.type === 'percentage'
                                        ? `${discounts.find(d => d._id === form.discount)?.value}%`
                                        : `₹${discounts.find(d => d._id === form.discount)?.value}`
                                    }
                                  </strong></div>
                                </div>
                                <div className="col-md-4">
                                  <div>Selling Price: <strong className="text-success">₹{parseFloat(form.sellingPrice).toFixed(2)}</strong></div>
                                </div>
                                <div className="col-md-12 mt-2">
                                  <div className="bg-light p-2 rounded">
                                    You save: <strong className="text-success">
                                      ₹{(parseFloat(form.basePrice) - parseFloat(form.sellingPrice)).toFixed(2)}
                                    </strong>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* INVENTORY TAB */}
                  {activeTab === 'inventory' && (
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label">Stock Quantity *</label>
                        <input
                          type="number"
                          className={getFieldClasses('stockQuantity')}
                          name="stockQuantity"
                          value={form.stockQuantity}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="100"
                          min="0"
                          disabled={form.productType === 'variable'}
                        />
                        {errors.stockQuantity && touched.stockQuantity && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.stockQuantity}
                          </div>
                        )}
                        {form.productType === 'variable' && (
                          <small className="text-muted">Stock managed at variant level for variable products</small>
                        )}
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Stock Status</label>
                        <select
                          className="form-select"
                          name="stockStatus"
                          value={form.stockStatus}
                          onChange={handleChange}
                        >
                          <option value="in_stock">In Stock</option>
                          <option value="out_of_stock">Out of Stock</option>
                          <option value="backorder">Available on Backorder</option>
                        </select>
                      </div>

                      <div className="col-md-12">
                        <div className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            name="manageStock"
                            checked={form.manageStock}
                            onChange={handleChange}
                            id="manageStock"
                          />
                          <label className="form-check-label" htmlFor="manageStock">
                            Manage stock levels
                          </label>
                        </div>
                      </div>

                      {/* VARIANT MANAGEMENT */}
                      {form.productType === 'variable' && (
                        <div className="col-md-12 mt-4">
                          <h6 className="border-bottom pb-2 mb-3">
                            <i className="fas fa-cubes me-2"></i>
                            Product Variants
                          </h6>
                          
                          {variants.map((variant, index) => (
                            <div key={index} className="card mb-3">
                              <div className="card-header d-flex justify-content-between align-items-center">
                                <span>
                                  Variant #{index + 1}
                                  {variant.isDefault && (
                                    <span className="badge bg-success ms-2">Default</span>
                                  )}
                                </span>
                                <div>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-primary me-2"
                                    onClick={() => setDefaultVariant(index)}
                                    disabled={variant.isDefault}
                                  >
                                    Set as Default
                                  </button>
                                  {variants.length > 1 && (
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-danger"
                                      onClick={() => removeVariant(index)}
                                    >
                                      <FaTrash />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="card-body">
                                <div className="row g-3">
                                  <div className="col-md-6">
                                    <label className="form-label">Variant SKU *</label>
                                    <input
                                      type="text"
                                      className={`form-control ${errors[`variantSku_${index}`] ? 'is-invalid' : ''}`}
                                      value={variant.variantSku}
                                      onChange={(e) => handleVariantChange(index, 'variantSku', e.target.value)}
                                      placeholder="e.g., IPHONE14-BLACK-256"
                                    />
                                    {errors[`variantSku_${index}`] && (
                                      <div className="invalid-feedback">
                                        {errors[`variantSku_${index}`]}
                                      </div>
                                    )}
                                  </div>
                                  
                                  <div className="col-md-6">
                                    <label className="form-label">Variant Name</label>
                                    <input
                                      type="text"
                                      className="form-control"
                                      value={variant.variantName}
                                      onChange={(e) => handleVariantChange(index, 'variantName', e.target.value)}
                                      placeholder="e.g., Black, 256GB"
                                    />
                                  </div>
                                  
                                  <div className="col-md-6">
                                    <label className="form-label">Price *</label>
                                    <input
                                      type="number"
                                      className={`form-control ${errors[`variantPrice_${index}`] ? 'is-invalid' : ''}`}
                                      value={variant.price}
                                      onChange={(e) => handleVariantChange(index, 'price', e.target.value)}
                                      placeholder="89999"
                                      min="0"
                                      step="1"
                                    />
                                    {errors[`variantPrice_${index}`] && (
                                      <div className="invalid-feedback">
                                        {errors[`variantPrice_${index}`]}
                                      </div>
                                    )}
                                  </div>
                                  
                                  <div className="col-md-6">
                                    <label className="form-label">Discounted Price</label>
                                    <input
                                      type="number"
                                      className="form-control"
                                      value={variant.discountedPrice}
                                      onChange={(e) => handleVariantChange(index, 'discountedPrice', e.target.value)}
                                      placeholder="84999"
                                      min="0"
                                      step="1"
                                    />
                                  </div>
                                  
                                  <div className="col-md-6">
                                    <label className="form-label">Stock Quantity</label>
                                    <input
                                      type="number"
                                      className="form-control"
                                      value={variant.stockQuantity}
                                      onChange={(e) => handleVariantChange(index, 'stockQuantity', e.target.value)}
                                      placeholder="50"
                                      min="0"
                                    />
                                  </div>
                                  
                                  <div className="col-md-6">
                                    <div className="form-check mt-4">
                                      <input
                                        type="checkbox"
                                        className="form-check-input"
                                        checked={variant.isActive}
                                        onChange={(e) => handleVariantChange(index, 'isActive', e.target.checked)}
                                        id={`active_${index}`}
                                      />
                                      <label className="form-check-label" htmlFor={`active_${index}`}>
                                        Active
                                      </label>
                                    </div>
                                  </div>
                                  
                                  {/* VARIANT CATEGORY ATTRIBUTES */}
                                  {variant.categoryAttributes && variant.categoryAttributes.length > 0 && (
                                    <div className="col-md-12 mt-3">
                                      <div className="card border-info">
                                        <div className="card-header bg-info text-white py-1 d-flex justify-content-between">
                                          <small>
                                            <i className="fas fa-tags me-1"></i>
                                            Category Attributes for this Variant
                                          </small>
                                          <small className="badge bg-light text-dark">
                                            {variant.categoryAttributes.length} attribute(s)
                                          </small>
                                        </div>
                                        <div className="card-body py-2">
                                          
                                          <div className="row g-2">
                                            {variant.categoryAttributes.map((attr, attrIndex) => (
                                              <div key={attrIndex} className="col-md-6">
                                                <label className="form-label small mb-1">
                                                  {attr.attributeName}
                                                  {attr.isRequired && <span className="text-danger ms-1">*</span>}
                                                  <small className="text-muted ms-2">
                                                    ({attr.type})
                                                  </small>
                                                </label>
                                                {renderVariantAttributeInput(variant, index, attr, attrIndex)}
                                                {attr.isRequired && !attr.value && (
                                                  <div className="text-danger small mt-1">
                                                    <i className="fas fa-exclamation-circle me-1"></i>
                                                    {attr.attributeName} is required
                                                  </div>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                          
                          <button
                            type="button"
                            className="btn btn-outline-success"
                            onClick={addVariant}
                          >
                            <i className="fas fa-plus me-1"></i> Add Variant
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ATTRIBUTES TAB */}
                  {activeTab === 'attributes' && (
                    <div className="row g-3">
                      <div className="col-md-12">
                        <h6 className="border-bottom pb-2 mb-3">
                          <i className="fas fa-bullhorn me-2"></i>
                          Product Highlights
                        </h6>
                        {highlights.map((highlight, index) => (
                          <div key={index} className="input-group mb-2">
                            <input
                              type="text"
                              className="form-control"
                              value={highlight}
                              onChange={(e) => handleHighlightChange(index, e.target.value)}
                              placeholder={`Highlight #${index + 1}`}
                            />
                            {highlights.length > 1 && (
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                onClick={() => removeHighlight(index)}
                              >
                                <FaTrash />
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={addHighlight}
                        >
                          <i className="fas fa-plus me-1"></i> Add Highlight
                        </button>
                      </div>

                      <div className="col-md-12 mt-4">
                        <h6 className="border-bottom pb-2 mb-3">
                          <i className="fas fa-cogs me-2"></i>
                          Specifications & Additional Info
                        </h6>
                        <div className="row g-3">
                          {/* WEIGHT SECTION */}
                          <div className="card mb-3">
                            <div className="card-header bg-light">
                              <h6 className="mb-0">Weight</h6>
                            </div>
                            <div className="card-body">
                              <div className="row g-3">
                                <div className="col-md-6">
                                  <label className="form-label">Weight Value</label>
                                  <input
                                    type="number"
                                    className="form-control"
                                    name="weight.value"
                                    value={form.specifications.weight?.value || ''}
                                    onChange={handleSpecificationChange}
                                    placeholder="e.g., 1500"
                                    min="0"
                                    step="0.01"
                                  />
                                </div>
                                <div className="col-md-6">
                                  <label className="form-label">Weight Unit</label>
                                  <select
                                    className="form-select"
                                    name="weightUnit"
                                    value={form.specifications.weight?.unit || 'g'}
                                    onChange={handleSpecificationChange}
                                  >
                                    {weightUnits.map(unit => (
                                      <option key={unit.value} value={unit.value}>
                                        {unit.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                
                                {/* Weight Conversion Preview */}
                                {form.specifications?.weight?.value && (
                                  <div className="col-md-12">
                                    <div className="alert alert-info small p-2">
                                      <i className="fas fa-exchange-alt me-1"></i>
                                      <strong>Weight Conversion:</strong>
                                      <div className="row mt-1">
                                        {weightUnits.map(unit => {
                                          // Skip if it's the current unit
                                          if (unit.value === form.specifications.weight?.unit) return null;
                                          
                                          // Safely get the values
                                          const weightValue = form.specifications.weight?.value || 0;
                                          const weightUnit = form.specifications.weight?.unit || 'g';
                                          
                                          // Only show if we have valid values
                                          if (!weightValue || weightValue === '' || isNaN(parseFloat(weightValue))) {
                                            return null;
                                          }
                                          
                                          const converted = convertWeight(weightValue, weightUnit, unit.value);
                                          
                                          return (
                                            <div key={unit.value} className="col-md-3 col-6">
                                              <small>{converted.toFixed(2)} {unit.value}</small>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          {/* DIMENSIONS SECTION */}
                          <div className="card mb-3">
                            <div className="card-header bg-light">
                              <h6 className="mb-0">Dimensions</h6>
                            </div>
                            <div className="card-body">
                              <div className="row g-3">
                                <div className="col-md-3">
                                  <label className="form-label">Length</label>
                                  <input
                                    type="number"
                                    className="form-control"
                                    name="dimensions.length"
                                    value={form.specifications.dimensions?.length || ''}
                                    onChange={handleSpecificationChange}
                                    placeholder="Length"
                                    min="0"
                                    step="0.1"
                                  />
                                </div>
                                <div className="col-md-3">
                                  <label className="form-label">Width</label>
                                  <input
                                    type="number"
                                    className="form-control"
                                    name="dimensions.width"
                                    value={form.specifications.dimensions?.width || ''}
                                    onChange={handleSpecificationChange}
                                    placeholder="Width"
                                    min="0"
                                    step="0.1"
                                  />
                                </div>
                                <div className="col-md-3">
                                  <label className="form-label">Height</label>
                                  <input
                                    type="number"
                                    className="form-control"
                                    name="dimensions.height"
                                    value={form.specifications.dimensions?.height || ''}
                                    onChange={handleSpecificationChange}
                                    placeholder="Height"
                                    min="0"
                                    step="0.1"
                                  />
                                </div>
                                <div className="col-md-3">
                                  <label className="form-label">Unit</label>
                                  <select
                                    className="form-select"
                                    name="dimensionUnit"
                                    value={form.specifications.dimensions?.unit || 'cm'}
                                    onChange={handleSpecificationChange}
                                  >
                                    {dimensionUnits.map(unit => (
                                      <option key={unit.value} value={unit.value}>
                                        {unit.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                
                                {/* Dimensions Conversion Preview */}
                                {form.specifications.dimensions?.length && 
                                form.specifications.dimensions?.width && 
                                form.specifications.dimensions?.height && (
                                  <div className="col-md-12">
                                    <div className="alert alert-info small p-2">
                                      <i className="fas fa-ruler-combined me-1"></i>
                                      <strong>Dimensions Preview:</strong>
                                      <div className="row mt-1">
                                        {dimensionUnits.map(unit => {
                                          if (unit.value === form.specifications.dimensions?.unit) return null;
                                          return (
                                            <div key={unit.value} className="col-md-4">
                                              <small>
                                                {convertDimension(form.specifications.dimensions?.length, 
                                                  form.specifications.dimensions?.unit, unit.value).toFixed(2)} {unit.value} ×
                                                {convertDimension(form.specifications.dimensions?.width, 
                                                  form.specifications.dimensions?.unit, unit.value).toFixed(2)} {unit.value} ×
                                                {convertDimension(form.specifications.dimensions?.height, 
                                                  form.specifications.dimensions?.unit, unit.value).toFixed(2)} {unit.value}
                                              </small>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          <div className="col-md-6">
                            <label className="form-label">Warranty Period</label>
                            <input
                              type="text"
                              className="form-control"
                              name="warrantyPeriod"
                              value={form.specifications.warrantyPeriod}
                              onChange={handleSpecificationChange}
                              placeholder="e.g., 1 Year"
                            />
                          </div>
                          
                          <div className="col-md-6">
                            <label className="form-label">Return Window (days)</label>
                            <input
                              type="number"
                              className="form-control"
                              name="returnWindow"
                              value={form.specifications.returnWindow}
                              onChange={handleSpecificationChange}
                              placeholder="7"
                              min="0"
                            />
                          </div>
                          
                          <div className="col-md-6">
                            <div className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                name="isReturnable"
                                checked={form.specifications.isReturnable}
                                onChange={(e) => handleSpecificationChange({
                                  target: { 
                                    name: 'isReturnable', 
                                    value: e.target.checked 
                                  }
                                })}
                                id="returnableCheck"
                              />
                              <label className="form-check-label" htmlFor="returnableCheck">
                                Product is returnable
                              </label>
                            </div>
                          </div>
                          
                          <div className="col-md-6">
                            <label className="form-label">Shipping Class</label>
                            <select
                              className="form-select"
                              name="shippingClass"
                              value={form.specifications.shippingClass}
                              onChange={handleSpecificationChange}
                            >
                              <option value="standard">Standard</option>
                              <option value="express">Express</option>
                              <option value="bulk">Bulk</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* MEDIA TAB */}
                  {activeTab === 'media' && (
                    <div className="row g-3">
                      <div className="col-md-12">
                        <label className="form-label">Main Product Image *</label>
                        
                        {/* Existing Image Preview */}
                        {mainImagePreview && (
                          <div className="mb-3">
                            <div className="d-flex align-items-center gap-3">
                              <img
                                src={mainImagePreview}
                                alt="Main product"
                                className="border rounded"
                                style={{ 
                                  width: '150px', 
                                  height: '150px',
                                  objectFit: 'cover'
                                }}
                              />
                              <div>
                                <p className="mb-1">
                                  <strong>Current Image:</strong>
                                </p>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={removeMainImage}
                                >
                                  <FaTrash className="me-1" /> Remove
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {/* Upload New Image */}
                        <div className="mb-3">
                          <input
                            type="file"
                            accept="image/*"
                            className={`form-control ${errors.imageFile ? 'is-invalid' : ''}`}
                            onChange={handleMainImageUpload}
                          />
                          <small className="text-muted">
                            {mainImagePreview ? 'Upload a new image to replace current' : 'Upload image file'}
                          </small>
                        </div>
                        
                        {/* Or Provide URL */}
                        <div className="mb-3">
                          <label className="form-label">Or provide image URL</label>
                          <input
                            type="text"
                            className="form-control"
                            name="mainImage"
                            value={form.mainImage}
                            onChange={(e) => {
                              setForm(prev => ({ ...prev, mainImage: e.target.value }));
                              setImageFile(null);
                              setMainImagePreview('');
                              if (e.target.value) {
                                setErrors(prev => ({ ...prev, mainImage: '', imageFile: '' }));
                              }
                            }}
                            placeholder="https://example.com/image.jpg"
                            disabled={!!mainImagePreview}
                          />
                          <small className="text-muted">
                            {mainImagePreview ? 'Clear current image first to use URL' : 'Provide direct image URL'}
                          </small>
                        </div>
                        
                        {errors.mainImage && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.mainImage}
                          </div>
                        )}
                      </div>

                      <div className="col-md-12">
                        <label className="form-label">Gallery Images</label>
                        
                        {/* Existing Gallery Images */}
                        {galleryPreviews.length > 0 && (
                          <div className="row mb-3">
                            {galleryPreviews.map((preview, index) => (
                              <div key={index} className="col-md-3 mb-3">
                                <div className="position-relative">
                                  <img
                                    src={preview}
                                    alt={`gallery-${index}`}
                                    className="img-thumbnail"
                                    style={{ width: '100%', height: '100px', objectFit: 'cover' }}
                                  />
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-danger position-absolute top-0 end-0"
                                    onClick={() => removeGalleryFile(index)}
                                    >
                                      <FaTimes />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        
                        {/* Upload New Gallery Images */}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="form-control"
                          onChange={handleGalleryUpload}
                        />
                        <small className="text-muted">Select multiple images for product gallery</small>
                      </div>
                    </div>
                  )}

                  {/* SEO TAB */}
                  {activeTab === 'seo' && (
                    <div className="row g-3">
                      <div className="col-md-12">
                        <label className="form-label">Meta Title</label>
                        <input
                          type="text"
                          className="form-control"
                          name="metaTitle"
                          value={form.metaTitle}
                          onChange={handleChange}
                          placeholder="SEO title for search engines"
                          maxLength={70}
                        />
                        <small className="text-muted">
                          {form.metaTitle.length}/70 characters (Recommended: 50-60)
                        </small>
                      </div>

                      <div className="col-md-12">
                        <label className="form-label">Meta Description</label>
                        <textarea
                          className="form-control"
                          name="metaDescription"
                          rows="3"
                          value={form.metaDescription}
                          onChange={handleChange}
                          placeholder="SEO description for search results"
                          maxLength={160}
                        />
                        <small className="text-muted">
                          {form.metaDescription.length}/160 characters (Recommended: 150-160)
                        </small>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">Status</label>
                        <select
                          className="form-select"
                          name="status"
                          value={form.status}
                          onChange={handleChange}
                        >
                          <option value="draft">Draft</option>
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </div>

                      <div className="col-md-6">
                        <div className="form-check mt-4">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            name="isFeatured"
                            checked={form.isFeatured}
                            onChange={handleChange}
                            id="featuredCheck"
                          />
                          <label className="form-check-label" htmlFor="featuredCheck">
                            Feature this product
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* NAVIGATION BUTTONS */}
                  <div className="mt-4 pt-3 border-top d-flex justify-content-between">
                    <div>
                      {activeTab !== 'basic' && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary me-2"
                          onClick={() => {
                            const currentIndex = tabs.findIndex(tab => tab.id === activeTab);
                            setActiveTab(tabs[currentIndex - 1].id);
                          }}
                        >
                          <i className="fas fa-arrow-left me-1"></i> Previous
                        </button>
                      )}
                      {activeTab !== 'seo' && (
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          onClick={() => {
                            const currentIndex = tabs.findIndex(tab => tab.id === activeTab);
                            setActiveTab(tabs[currentIndex + 1].id);
                          }}
                        >
                          Next <i className="fas fa-arrow-right ms-1"></i>
                        </button>
                      )}
                    </div>
                    
                    <div>
                      <button
                        type="button"
                        className="btn btn-outline-secondary me-2"
                        onClick={() => {
                          if (window.confirm('Are you sure? All unsaved changes will be lost.')) {
                            navigate('/dashboard/products');
                          }
                        }}
                        disabled={submitting}
                      >
                        <FaTimes className="me-1" /> Cancel
                      </button>
                      <button type="submit" className="btn btn-success px-4" disabled={submitting}>
                        {submitting ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                            Saving...
                          </>
                        ) : (
                          <>
                            <FaSave className="me-1" /> {submitText}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* HELP SIDEBAR */}
          {showHelp && (
            <div className="col-lg-4 col-12 mt-lg-0 mt-3">
              <div className="card border-primary shadow-sm help-sidebar">
                <div className="card-header bg-primary text-white py-2">
                  <h6 className="mb-0">
                    <i className="fas fa-question-circle me-2"></i>
                    Product {isEditMode ? 'Edit' : 'Creation'} Guide
                  </h6>
                </div>
                <div className="card-body small" style={{ maxHeight: 'calc(100vh - 150px)', overflowY: 'auto' }}>
                  
                  <div className="alert alert-info py-2 mb-3">
                    <i className="fas fa-lightbulb me-2"></i>
                    <strong>Current Tab:</strong> {tabs.find(t => t.id === activeTab)?.label}
                  </div>

                  {activeTab === 'basic' && (
                    <>
                      <h6 className="text-primary border-bottom pb-1 mb-2">
                        <i className="fas fa-sitemap me-1"></i> Dynamic Category Selection
                      </h6>
                      <ul className="list-unstyled mb-3">
                        <li className="mb-2">
                          <span className="badge bg-primary me-2">1</span>
                          <strong>Start with Main Category:</strong> Only level 0 categories shown
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-info me-2">2</span>
                          <strong>Dynamic Levels:</strong> New dropdown appears when you select a category
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-success me-2">3</span>
                          <strong>Unlimited Depth:</strong> Continue until no subcategories exist
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-warning me-2">4</span>
                          <strong>Final Category:</strong> Last selected category ID is saved
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-danger me-2">5</span>
                          <strong>Attributes:</strong> Each category's attributes are loaded dynamically
                        </li>
                      </ul>
                      
                      <div className="alert alert-warning small mb-0 py-2">
                        <h6 className="mb-1">
                          <i className="fas fa-exclamation-triangle me-1"></i> Important
                        </h6>
                        <ul className="mb-0 ps-3">
                          <li>Categories load sequentially - you can't skip levels</li>
                          <li>Required attributes must be filled for selected categories</li>
                          <li>Use "Reset All" to start over with category selection</li>
                          <li>The last selected category becomes the product's category</li>
                        </ul>
                      </div>
                    </>
                  )}

                  {activeTab === 'inventory' && form.productType === 'variable' && (
                    <div className="alert alert-info small mb-0 py-2">
                      <h6 className="mb-1">
                        <i className="fas fa-cubes me-1"></i> Variable Product Attributes
                      </h6>
                      <ul className="mb-0 ps-3">
                        <li>Category attributes appear under each variant</li>
                        <li>Each variant can have different attribute values</li>
                        <li>When you add a new variant, it automatically gets category attributes</li>
                        <li>Required attributes must be filled for each variant</li>
                      </ul>
                    </div>
                  )}

                  {activeTab === 'media' && (
                    <div className="alert alert-info small mb-0 py-2">
                      <h6 className="mb-1">
                        <i className="fas fa-images me-1"></i> Media Management
                      </h6>
                      <ul className="mb-0 ps-3">
                        <li>You can upload new images or provide URLs</li>
                        <li>Existing images can be removed or replaced</li>
                        <li>Gallery images support multiple uploads</li>
                        <li>Supported formats: JPEG, PNG, WebP, GIF</li>
                        <li>Max file size: 10MB per image</li>
                      </ul>
                    </div>
                  )}
                  
                  <div className="alert alert-info small mt-3 py-2">
                    <h6 className="mb-1">
                      <i className="fas fa-question me-1"></i> Need Help?
                    </h6>
                    <p className="mb-0">
                      Fields with <span className="badge bg-danger">*</span> are required. 
                      Fill all required fields before submitting.
                    </p>
                  </div>
                </div>
                <div className="card-footer py-2 text-center">
                  <button 
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => setShowHelp(false)}
                  >
                    <i className="fas fa-eye-slash me-1"></i> Hide Help
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddProduct;