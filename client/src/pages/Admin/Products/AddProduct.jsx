import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { FaHome, FaAngleRight, FaSave, FaTimes } from 'react-icons/fa';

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
    specifications: {
      weight: '',
      dimensions: {
        length: '',
        width: '',
        height: ''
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
      } catch (error) {
        console.error('Error fetching data:', error);
        alert('Failed to load required data. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [id]);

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
        
        // Update form with product data
        setForm({
          title: product.title || '',
          mainSku: product.mainSku || '',
          productType: product.productType || 'simple',
          brand: product.brand?._id || product.brand || '',
          category: product.category?._id || product.category || '',
          parentCategory: product.parentCategory || '',
          categoryHierarchy: product.categoryHierarchy || [],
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
            weight: product.specifications?.weight || '',
            dimensions: {
              length: product.specifications?.dimensions?.length || '',
              width: product.specifications?.dimensions?.width || '',
              height: product.specifications?.dimensions?.height || ''
            },
            warrantyPeriod: product.specifications?.warrantyPeriod || '1 Year',
            isReturnable: product.specifications?.isReturnable ?? true,
            returnWindow: product.specifications?.returnWindow || 7,
            shippingClass: product.specifications?.shippingClass || 'standard',
            ...(product.categoryAttributes || {})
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

        console.log('Loaded product for edit:', product);

        // Set main image preview
        if (product.mainImage) {
          // Check if it's already a full URL or a path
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
          // Create previews for existing gallery images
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

        // Set variants
        if (product.productType === 'variable' && product.variants && product.variants.length > 0) {
          setVariants(product.variants.map(variant => ({
            variantSku: variant.variantSku || '',
            variantName: variant.variantName || '',
            color: variant.color || '',
            size: variant.size || '',
            storage: variant.storage || '',
            ram: variant.ram || '',
            material: variant.material || '',
            price: variant.price || '',
            discountedPrice: variant.discountedPrice || '',
            stockQuantity: variant.stockQuantity || '',
            images: variant.images || [],
            thumbnail: variant.thumbnail || '',
            isDefault: variant.isDefault || false,
            isActive: variant.isActive !== false
          })));
        } else if (product.productType === 'simple') {
          // Reset to default simple variant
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
            isDefault: true,
            isActive: true
          }]);
        }

        // Process category selection if category hierarchy exists
        if (product.categoryHierarchy && product.categoryHierarchy.length > 0) {
          await processCategoryHierarchy(product.categoryHierarchy);
        } else if (product.category) {
          // If no hierarchy but category exists, try to build it
          try {
            // Fetch category details to get hierarchy
            const categoryResponse = await axios.get(`http://localhost:8000/api/categories/${product.category}`);
            if (categoryResponse.data.success) {
              const category = categoryResponse.data.data;
              // Build simple hierarchy
              const simpleHierarchy = [{
                categoryId: category._id,
                name: category.name,
                slug: category.slug,
                level: category.level || 0
              }];
              await processCategoryHierarchy(simpleHierarchy);
            }
          } catch (error) {
            console.warn('Could not fetch category details:', error);
          }
        }

        // Load any category attributes from the product data
        if (product.categoryAttributes) {
          // We need to find the category and its attributes
          const selectedCategories = categoryLevels
            .filter(level => level.selectedCategory)
            .map(level => level.selectedCategory);
            
          selectedCategories.forEach(category => {
            if (product.categoryAttributes[category._id]) {
              setCategoryAttributes(prev => ({
                ...prev,
                [category._id]: product.categoryAttributes[category._id]
              }));
            }
          });
        }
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
      
      alert(errorMessage);
      navigate('/dashboard/products');
    } finally {
      setFetching(false);
    }
  };

  /* ================= PROCESS CATEGORY HIERARCHY FOR EDIT ================= */
  const processCategoryHierarchy = async (hierarchy) => {
    try {
      console.log('Processing category hierarchy:', hierarchy);
      
      // Check if hierarchy is in reverse order (levels 2,1,0)
      if (hierarchy.length > 0 && hierarchy[0].level === 2) {
        console.log('Hierarchy is in reverse order, fixing...');
        // Reverse the array to get correct order (0,1,2)
        hierarchy = [...hierarchy].reverse();
        console.log('Reversed hierarchy:', hierarchy);
      }
      
      const updatedLevels = [];
      
      for (let i = 0; i < hierarchy.length; i++) {
        const categoryInfo = hierarchy[i];
        
        // Try to find category in allCategories first
        let category = findCategoryById(categoryInfo.categoryId);
        
        // If not found, fetch it from API
        if (!category) {
          console.log(`Category ${categoryInfo.categoryId} not found in allCategories, fetching...`);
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
              // Add to allCategories for future reference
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
          console.log(`Found category ${i}:`, category.name, 'level:', category.level);
          
          let categoriesToShow = [];
          
          if (i === 0) {
            // First level (should be level 0 - top category)
            if (category.level === 0) {
              // Show all top-level categories
              categoriesToShow = allCategories.filter(cat => cat.level === 0);
            } else {
              // If first category is not level 0, find its parent chain
              console.warn('First category is not level 0:', category.name);
              categoriesToShow = allCategories.filter(cat => cat.level === 0);
            }
          } else {
            // Subsequent levels: Get subcategories of previous selected category
            const parentCategory = updatedLevels[i - 1].selectedCategory;
            if (parentCategory) {
              categoriesToShow = getSubCategories(parentCategory._id);
            }
          }
          
          updatedLevels.push({
            id: `level${i + 1}`,
            name: i === 0 ? 'Main Category' : `Sub Category ${i}`,
            selectedCategory: category,
            categories: categoriesToShow,
            loading: false,
            isVisible: true
          });

          // Load attributes for this category
          if (category.attributes && category.attributes.length > 0) {
            setCategoryAttributes(prev => ({
              ...prev,
              [category._id]: category.attributes
            }));
          }
        }
      }

      if (updatedLevels.length > 0) {
        console.log('Setting category levels:', updatedLevels);
        setCategoryLevels(updatedLevels);
        
        // Show selected categories in display mode
        setShowCategoryDropdowns(false);
      }
    } catch (error) {
      console.error('Error processing category hierarchy:', error);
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
    console.log('Category change:', levelIndex, categoryId);
    
    if (!categoryId) {
      // If clearing selection, remove all subsequent levels
      const updatedLevels = categoryLevels.slice(0, levelIndex - 1);
      setCategoryLevels(updatedLevels);
      updateFormCategory([]);
      return;
    }

    const selectedCategory = findCategoryById(categoryId);
    if (!selectedCategory) {
      console.log('Category not found:', categoryId);
      return;
    }

    // Update existing levels: mark previous levels as not visible for dropdowns
    const updatedLevels = categoryLevels.map((level, index) => {
      if (index < levelIndex - 1) { // Previous levels
        return {
          ...level,
          isVisible: false // Hide previous levels from dropdown view
        };
      }
      return level;
    });

    // Update the current level with selected category (and hide it)
    if (levelIndex - 1 < updatedLevels.length) {
      updatedLevels[levelIndex - 1] = {
        ...updatedLevels[levelIndex - 1],
        selectedCategory,
        isVisible: false // Hide current level after selection
      };
    }

    // Get subcategories for the selected category
    const subCategories = getSubCategories(categoryId);

    if (subCategories.length > 0) {
      // Add next level dropdown (show it)
      updatedLevels.push({
        id: `level${levelIndex + 1}`,
        name: `Sub Category ${levelIndex}`,
        selectedCategory: null,
        categories: subCategories,
        loading: false,
        isVisible: true // Show next level
      });
    }

    setCategoryLevels(updatedLevels);

    // Build category hierarchy from selected categories
    const selectedCategories = [];
    updatedLevels.forEach(level => {
      if (level && level.selectedCategory) {
        selectedCategories.push(level.selectedCategory);
      }
    });

    updateFormCategory(selectedCategories);
    
    // Load attributes for the selected category
    if (selectedCategory.attributes && selectedCategory.attributes.length > 0) {
      setCategoryAttributes(prev => ({
        ...prev,
        [selectedCategory._id]: selectedCategory.attributes
      }));
      
      // Initialize empty values for new attributes
      selectedCategory.attributes.forEach((attr, index) => {
        const fieldName = `category_${selectedCategory._id}_attr_${index}`;
        if (!form.specifications[fieldName]) {
          setForm(prev => ({
            ...prev,
            specifications: {
              ...prev.specifications,
              [fieldName]: ''
            }
          }));
        }
      });
    }
  };

  /* ================= UPDATE FORM WITH SELECTED CATEGORY ================= */
  const updateFormCategory = (categoryHierarchy) => {
    if (categoryHierarchy.length === 0) {
      setForm(prev => ({
        ...prev,
        category: '',
        parentCategory: '',
        categoryHierarchy: []
      }));
      return;
    }

    // Get leaf category (last in array)
    const leafCategory = categoryHierarchy[categoryHierarchy.length - 1];
    const parentCategory = categoryHierarchy.length > 1 
      ? categoryHierarchy[categoryHierarchy.length - 2] 
      : null;

    // Create hierarchy array with proper levels
    const formattedHierarchy = categoryHierarchy.map((cat, idx) => ({
      categoryId: cat._id,
      name: cat.name,
      slug: cat.slug,
      level: cat.level !== undefined ? cat.level : idx // Use category.level if available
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
    
    console.log('Updated form category:', {
      category: leafCategory._id,
      parentCategory: parentCategory ? parentCategory._id : null,
      hierarchyLevels: formattedHierarchy.length
    });
  };

  /* ================= RESET CATEGORY SELECTION ================= */
  const resetCategorySelection = () => {
    // Show only the first dropdown
    setShowCategoryDropdowns(true);
    
    // Get top-level categories again
    const topLevelCategories = allCategories.filter(cat => 
      cat.level === 0
    );

    // Reset to just the first level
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

    setCategoryAttributes({});

    // Clear all category attribute fields from form
    const cleanedSpecifications = { ...form.specifications };
    Object.keys(cleanedSpecifications).forEach(key => {
      if (key.startsWith('category_')) {
        delete cleanedSpecifications[key];
      }
    });

    setForm(prev => ({
      ...prev,
      category: '',
      parentCategory: '',
      categoryHierarchy: [],
      specifications: cleanedSpecifications
    }));
  };

  /* ================= RENDER CATEGORY DROPDOWNS ================= */
  const renderCategoryDropdowns = () => {
    // Check if categoryLevels is defined and not empty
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

    const selectedCategories = categoryLevels
      .filter(level => level && level.selectedCategory)
      .map(level => level.selectedCategory);

    // If categories are selected and we're not showing dropdowns, display only the selection
    if (selectedCategories.length > 0 && !showCategoryDropdowns) {
      return (
        <div className="category-selection-wrapper">
          {/* Selected categories display - readonly mode */}
          <div className="selected-categories-display mb-3 p-3 border rounded bg-light">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="text-success mb-0">
                <i className="fas fa-sitemap me-2"></i>
                Selected Category Path:
              </h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={resetCategorySelection}
              >
                <i className="fas fa-edit me-1"></i> Change Category
              </button>
            </div>
            <div className="category-path">
              {selectedCategories.map((cat, index) => {
                // Display categories in the correct order (root to leaf)
                const displayIndex = selectedCategories.length - 1 - index;
                const displayCat = selectedCategories[displayIndex];
                
                return (
                  <React.Fragment key={displayCat._id}>
                    {displayIndex < selectedCategories.length - 1 && (
                      <span className="text-muted mx-2">
                        <i className="fas fa-chevron-right"></i>
                      </span>
                    )}
                    <span className={`badge ${displayIndex === 0 ? 'bg-success' : 'bg-primary'}`}>
                      {displayCat.name}
                      {displayIndex === 0 && (
                        <i className="fas fa-check ms-1"></i>
                      )}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
            <div className="mt-2">
              <small className="text-muted">
                <i className="fas fa-info-circle me-1"></i>
                Final category: <strong>{selectedCategories[0]?.name}</strong>
              </small>
            </div>
            <div className="alert alert-info small mt-3 mb-0 py-2">
              <i className="fas fa-info-circle me-2"></i>
              Click "Change Category" above to modify the category selection.
            </div>
          </div>
          
          {/* Render Category Attributes */}
          {renderCategoryAttributes()}
        </div>
      );
    }

    // Otherwise, show the full dropdown interface
    return (
      <div className="category-selection-wrapper">
        {/* Selected categories display */}
        {selectedCategories.length > 0 && (
          <div className="selected-categories-display mb-3 p-3 border rounded bg-light">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="text-success mb-0">
                <i className="fas fa-sitemap me-2"></i>
                Selected Category Path:
              </h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={resetCategorySelection}
              >
                <i className="fas fa-redo me-1"></i> Reset All
              </button>
            </div>
            <div className="category-path">
              {selectedCategories.map((cat, index) => {
                // Display categories in the correct order (root to leaf)
                const displayIndex = selectedCategories.length - 1 - index;
                const displayCat = selectedCategories[displayIndex];
                
                return (
                  <React.Fragment key={displayCat._id}>
                    {displayIndex < selectedCategories.length - 1 && (
                      <span className="text-muted mx-2">
                        <i className="fas fa-chevron-right"></i>
                      </span>
                    )}
                    <span className={`badge ${displayIndex === 0 ? 'bg-success' : 'bg-primary'}`}>
                      {displayCat.name}
                      {displayIndex === 0 && (
                        <i className="fas fa-check ms-1"></i>
                      )}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
            <small className="text-muted mt-2 d-block">
              <i className="fas fa-info-circle me-1"></i>
              Final category ID: {form.category} | Levels: {selectedCategories.length}
            </small>
          </div>
        )}

        {/* Dynamic Category Dropdowns - only visible when showCategoryDropdowns is true */}
        <div className="category-dropdowns-container">
          <div className="row g-3">
            {categoryLevels.map((level, index) => {
              // Check if level is defined
              if (!level) return null;
              
              return (
                <div className="col-md-6 col-lg-12" key={level.id || `level-${index}`}>
                  <div className="category-dropdown-card p-3 border rounded mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <label className="form-label fw-semibold mb-0">
                        {level.name || `Level ${index + 1}`}
                        {index === 0 && <span className="text-danger ms-1">*</span>}
                      </label>
                      {index > 0 && (
                        <span className="badge bg-light text-dark">
                          Step {index + 1}
                        </span>
                      )}
                    </div>
                    
                    <div className="input-group">
                      <select
                        className={`form-select ${errors.category && touched.category && !form.category && index === 0 ? 'is-invalid' : ''}`}
                        value={level.selectedCategory ? level.selectedCategory._id : ''}
                        onChange={(e) => handleCategoryChange(index + 1, e.target.value)}
                        onBlur={() => handleBlur({ target: { name: 'category', value: form.category } })}
                        disabled={index > 0 && (!categoryLevels[index - 1] || !categoryLevels[index - 1].selectedCategory)}
                      >
                        <option value="">
                          {index > 0 && (!categoryLevels[index - 1] || !categoryLevels[index - 1].selectedCategory) 
                            ? `-- Select ${categoryLevels[index - 1]?.name || 'previous category'} First --`
                            : `-- Select ${level.name || 'category'} --`
                          }
                        </option>
                        {level.categories && Array.isArray(level.categories) && level.categories.map(cat => {
                          if (!cat) return null;
                          const subCount = cat._id ? getSubCategories(cat._id).length : 0;
                          const optionText = subCount > 0 
                            ? `${cat.name || 'Unknown'} (${subCount} subcategories available)`
                            : `${cat.name || 'Unknown'} ✓ Leaf node`;
                          
                          return (
                            <option key={cat._id || `cat-${Math.random()}`} value={cat._id}>
                              {optionText}
                            </option>
                          );
                        })}
                      </select>
                      {level.loading && (
                        <span className="input-group-text">
                          <span className="spinner-border spinner-border-sm" role="status">
                            <span className="visually-hidden">Loading...</span>
                          </span>
                        </span>
                      )}
                    </div>
                    
                    <small className="text-muted mt-1 d-block">
                      {index > 0 && (!categoryLevels[index - 1] || !categoryLevels[index - 1].selectedCategory) ? (
                        <>
                          <i className="fas fa-lock me-1"></i>
                          Select the previous category level first
                        </>
                      ) : (level.categories && level.categories.length === 0 && index > 0) ? (
                        <>
                          <i className="fas fa-info-circle me-1"></i>
                          No subcategories available for this selection
                        </>
                      ) : (
                        <>
                          <i className="fas fa-layer-group me-1"></i>
                          {level.categories?.length || 0} option(s) available
                        </>
                      )}
                    </small>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Render Category Attributes */}
        {renderCategoryAttributes()}

        {/* Category selection status */}
        {showCategoryDropdowns && (
          <div className="category-status mt-3 p-3 border rounded">
            <h6 className="border-bottom pb-2 mb-2">
              <i className="fas fa-chart-bar me-2"></i>
              Category Selection Status
            </h6>
            <div className="row">
              <div className="col-md-6">
                <div className="d-flex align-items-center mb-2">
                  <div className={`status-indicator me-2 ${form.category ? 'bg-success' : 'bg-danger'}`}></div>
                  <span className="small">
                    <strong>Final Category:</strong> {form.category ? 'Selected ✓' : 'Not Selected ✗'}
                  </span>
                </div>
                <div className="d-flex align-items-center mb-2">
                  <div className="status-indicator me-2 bg-info"></div>
                  <span className="small">
                    <strong>Hierarchy Levels:</strong> {form.categoryHierarchy.length}
                  </span>
                </div>
              </div>
              <div className="col-md-6">
                <div className="alert alert-info small mb-0 py-2">
                  <i className="fas fa-lightbulb me-2"></i>
                  <strong>Tip:</strong> Select sequentially from top to bottom. Each selection enables the next level.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Category validation error */}
        {errors.category && touched.category && (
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
    // Get all selected categories
    const selectedCategories = categoryLevels
      .filter(level => level.selectedCategory)
      .map(level => level.selectedCategory);

    if (selectedCategories.length === 0) return null;

    return (
      <div className="category-attributes-section mt-4">
        <h6 className="border-bottom pb-2 mb-3">
          <i className="fas fa-tags me-2 text-primary"></i>
          Category Specific Attributes
        </h6>
        
        <div className="row g-3">
          {selectedCategories.map((category, catIndex) => {
            if (!categoryAttributes[category._id] || categoryAttributes[category._id].length === 0) {
              return null;
            }

            return (
              <div key={category._id} className="col-12 mb-4">
                <div className="card">
                  <div className="card-header bg-light py-2">
                    <h6 className="mb-0">
                      <i className="fas fa-layer-group me-2"></i>
                      {category.name} Attributes
                    </h6>
                  </div>
                  <div className="card-body">
                    <div className="row g-3">
                      {categoryAttributes[category._id].map((attr, attrIndex) => (
                        <div key={`${category._id}-${attrIndex}`} className="col-md-6">
                          <label className="form-label">
                            {attr.name}
                            {attr.isRequired && <span className="text-danger ms-1">*</span>}
                            <small className="text-muted ms-2">
                              ({attr.type})
                            </small>
                          </label>
                          
                          {renderAttributeInput(attr, category._id, attrIndex)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  /* ================= RENDER ATTRIBUTE INPUT ================= */
  const renderAttributeInput = (attr, categoryId, attrIndex) => {
    const fieldName = `category_${categoryId}_attr_${attrIndex}`;
    const fieldValue = form.specifications?.[fieldName] || '';

    switch (attr.type) {
      case 'select':
        return (
          <select
            className={`form-select ${attr.isRequired && !fieldValue ? 'is-invalid' : ''}`}
            name={fieldName}
            value={fieldValue}
            onChange={(e) => handleAttributeChange(fieldName, e.target.value)}
            required={attr.isRequired}
          >
            <option value="">-- Select {attr.name} --</option>
            {attr.values.map((value, index) => (
              <option key={index} value={value}>{value}</option>
            ))}
          </select>
        );

      case 'color':
        return (
          <div>
            <select
              className={`form-select ${attr.isRequired && !fieldValue ? 'is-invalid' : ''}`}
              name={fieldName}
              value={fieldValue}
              onChange={(e) => handleAttributeChange(fieldName, e.target.value)}
              required={attr.isRequired}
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
              <div className="mt-2">
                <span 
                  className="color-preview d-inline-block rounded-circle border"
                  style={{
                    width: '24px',
                    height: '24px',
                    backgroundColor: fieldValue.toLowerCase(),
                    verticalAlign: 'middle',
                    marginRight: '8px'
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
            className={`form-control ${attr.isRequired && !fieldValue ? 'is-invalid' : ''}`}
            name={fieldName}
            value={fieldValue}
            onChange={(e) => handleAttributeChange(fieldName, e.target.value)}
            placeholder={`Enter ${attr.name}`}
            required={attr.isRequired}
            min="0"
          />
        );

      case 'text':
      default:
        return (
          <input
            type="text"
            className={`form-control ${attr.isRequired && !fieldValue ? 'is-invalid' : ''}`}
            name={fieldName}
            value={fieldValue}
            onChange={(e) => handleAttributeChange(fieldName, e.target.value)}
            placeholder={`Enter ${attr.name}`}
            required={attr.isRequired}
          />
        );
    }
  };

  /* ================= HANDLE ATTRIBUTE CHANGE ================= */
  const handleAttributeChange = (fieldName, value) => {
    setForm(prev => ({
      ...prev,
      specifications: {
        ...prev.specifications,
        [fieldName]: value
      }
    }));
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
          // If dropdowns are hidden but no category is selected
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
    if (name === 'productType' && value === 'simple') {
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
        isDefault: true,
        isActive: true
      }]);
      
      setForm(prev => ({ ...prev, stockQuantity: '' }));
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
  };

  const removeHighlight = (index) => {
    if (highlights.length > 1) {
      const newHighlights = highlights.filter((_, i) => i !== index);
      setHighlights(newHighlights);
    }
  };

  /* ================= HANDLE VARIANTS CHANGE ================= */
  const handleVariantChange = (index, field, value) => {
    const newVariants = [...variants];
    newVariants[index] = {
      ...newVariants[index],
      [field]: value
    };
    setVariants(newVariants);
  };

  const addVariant = () => {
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
        isDefault: false,
        isActive: true
      }
    ]);
  };

  const removeVariant = (index) => {
    if (variants.length > 1) {
      const newVariants = variants.filter((_, i) => i !== index);
      
      if (variants[index].isDefault && newVariants.length > 0) {
        newVariants[0].isDefault = true;
      }
      
      setVariants(newVariants);
    }
  };

  const setDefaultVariant = (index) => {
    const newVariants = variants.map((variant, i) => ({
      ...variant,
      isDefault: i === index
    }));
    setVariants(newVariants);
  };

  /* ================= HANDLE DISCOUNT SELECTION WITH CALCULATION ================= */
  const handleDiscountChange = async (e) => {
    const { value } = e.target;
    
    // Update form with discount ID
    setForm(prev => ({
      ...prev,
      discount: value
    }));
    
    // If a discount is selected and we have base price, calculate new selling price
    if (value && form.basePrice) {
      try {
        // Find the selected discount from discounts array
        const selectedDiscount = discounts.find(d => d._id === value);
        
        if (selectedDiscount) {
          const basePrice = parseFloat(form.basePrice);
          let calculatedPrice = basePrice;
          
          if (selectedDiscount.type === 'percentage') {
            // Percentage discount
            calculatedPrice = basePrice - (basePrice * selectedDiscount.value / 100);
          } else if (selectedDiscount.type === 'fixed') {
            // Fixed amount discount
            calculatedPrice = basePrice - selectedDiscount.value;
          }
          
          // Ensure price doesn't go below 0
          calculatedPrice = Math.max(calculatedPrice, 0);
          
          // Update selling price
          setForm(prev => ({
            ...prev,
            sellingPrice: calculatedPrice.toFixed(2)
          }));
          
          // Also update the compare at price if it's empty or less than base price
          if (!form.compareAtPrice || parseFloat(form.compareAtPrice) < basePrice) {
            setForm(prev => ({
              ...prev,
              compareAtPrice: basePrice.toFixed(2)
            }));
          }
        }
      } catch (error) {
        console.error('Error calculating discount:', error);
      }
    }
  };

  /* ================= CALCULATE DISCOUNT ================= */
  const calculateDiscount = () => {
    if (!form.discount || !form.basePrice) {
      alert('Please select a discount and enter base price first');
      return;
    }
    
    const selectedDiscount = discounts.find(d => d._id === form.discount);
    if (!selectedDiscount) return;
    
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
      isOnSale: true // Automatically mark as on sale
    }));
    
    alert(`Applied ${selectedDiscount.type === 'percentage' ? `${selectedDiscount.value}%` : `₹${selectedDiscount.value}`} discount! New price: ₹${calculatedPrice.toFixed(2)}`);
  };

  /* ================= HANDLE MAIN IMAGE UPLOAD ================= */
  const handleMainImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPEG, PNG, WebP, or GIF)');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('Image file size should be less than 10MB');
      return;
    }

    setImageFile(file);
    setMainImagePreview(URL.createObjectURL(file));
    setForm(prev => ({ ...prev, mainImage: '' }));
    
    // Clear image error
    if (errors.mainImage || errors.imageFile) {
      setErrors(prev => ({ 
        ...prev, 
        mainImage: '', 
        imageFile: '' 
      }));
    }
  };

  /* ================= REMOVE MAIN IMAGE ================= */
  const removeMainImage = () => {
    setImageFile(null);
    setMainImagePreview('');
    setForm(prev => ({ ...prev, mainImage: '' }));
  };

  /* ================= HANDLE GALLERY UPLOAD ================= */
  const handleGalleryUpload = (e) => {
    const files = Array.from(e.target.files);
    
    // Validate each file
    const validFiles = [];
    files.forEach(file => {
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!validTypes.includes(file.type)) {
        alert(`Skipping ${file.name}: Invalid file type. Please upload JPEG, PNG, WebP, or GIF files.`);
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        alert(`Skipping ${file.name}: File size should be less than 10MB`);
        return;
      }

      validFiles.push(file);
    });

    setGalleryFiles([...galleryFiles, ...validFiles]);
    
    // Create previews for new files
    const newPreviews = validFiles.map(file => URL.createObjectURL(file));
    setGalleryPreviews([...galleryPreviews, ...newPreviews]);
  };

  const removeGalleryFile = (index) => {
    const newFiles = galleryFiles.filter((_, i) => i !== index);
    const newPreviews = galleryPreviews.filter((_, i) => i !== index);
    setGalleryFiles(newFiles);
    setGalleryPreviews(newPreviews);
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

    // Validate category attributes
    const selectedCategories = categoryLevels
      .filter(level => level.selectedCategory)
      .map(level => level.selectedCategory);

    selectedCategories.forEach(category => {
      if (categoryAttributes[category._id]) {
        categoryAttributes[category._id].forEach((attr, index) => {
          if (attr.isRequired) {
            const fieldName = `category_${category._id}_attr_${index}`;
            const fieldValue = form.specifications?.[fieldName] || '';
            
            if (!fieldValue || fieldValue.trim() === '') {
              newErrors[fieldName] = `${attr.name} is required`;
              isValid = false;
            }
          }
        });
      }
    });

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
      const firstErrorField = document.querySelector('.is-invalid');
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstErrorField.focus();
      }
      return;
    }

    try {
      setSubmitting(true);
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

      // Add category hierarchy
      if (form.categoryHierarchy && form.categoryHierarchy.length > 0) {
        formData.append('categoryHierarchy', JSON.stringify(form.categoryHierarchy));
      }

      // Add specifications (excluding category attributes)
      const cleanSpecifications = { ...form.specifications };
      Object.keys(cleanSpecifications).forEach(key => {
        if (key.startsWith('category_')) {
          delete cleanSpecifications[key];
        }
      });
      
      // Ensure all specification fields exist
      const defaultSpecifications = {
        weight: '',
        dimensions: { length: '', width: '', height: '' },
        warrantyPeriod: '1 Year',
        isReturnable: true,
        returnWindow: 7,
        shippingClass: 'standard'
      };
      
      const finalSpecifications = {
        ...defaultSpecifications,
        ...cleanSpecifications
      };
      
      // Convert dimensions to numbers if they exist
      if (finalSpecifications.dimensions) {
        ['length', 'width', 'height'].forEach(dim => {
          if (finalSpecifications.dimensions[dim]) {
            const num = parseFloat(finalSpecifications.dimensions[dim]);
            finalSpecifications.dimensions[dim] = isNaN(num) ? '' : num;
          }
        });
      }
      
      // Convert weight to number if it exists
      if (finalSpecifications.weight) {
        const num = parseFloat(finalSpecifications.weight);
        finalSpecifications.weight = isNaN(num) ? '' : num;
      }
      
      // Convert returnWindow to number
      if (finalSpecifications.returnWindow) {
        const num = parseInt(finalSpecifications.returnWindow);
        finalSpecifications.returnWindow = isNaN(num) ? 7 : num;
      }
      
      formData.append('specifications', JSON.stringify(finalSpecifications));

      // Add category attributes
      const selectedCategories = categoryLevels
        .filter(level => level.selectedCategory)
        .map(level => level.selectedCategory);

      const categoryAttributesData = {};
      selectedCategories.forEach(category => {
        if (categoryAttributes[category._id]) {
          categoryAttributesData[category._id] = [];
          categoryAttributes[category._id].forEach((attr, index) => {
            const fieldName = `category_${category._id}_attr_${index}`;
            const fieldValue = form.specifications?.[fieldName];
            if (fieldValue !== undefined && fieldValue !== null && fieldValue !== '') {
              categoryAttributesData[category._id].push({
                name: attr.name,
                value: String(fieldValue).trim(),
                type: attr.type
              });
            }
          });
          
          if (categoryAttributesData[category._id].length === 0) {
            delete categoryAttributesData[category._id];
          }
        }
      });

      if (Object.keys(categoryAttributesData).length > 0) {
        formData.append('categoryAttributes', JSON.stringify(categoryAttributesData));
      }

      // Add highlights
      const validHighlights = highlights.filter(h => h && h.trim() !== '');
      if (validHighlights.length > 0) {
        formData.append('highlights', JSON.stringify(validHighlights.map(h => h.trim())));
      }

      // Add main image - Handle separately
      if (imageFile) {
        // New uploaded file
        formData.append('mainImage', imageFile);
      } else if (form.mainImage && form.mainImage.trim() !== '') {
        // Existing image URL
        formData.append('mainImage', form.mainImage.trim());
      } else if (mainImagePreview && !mainImagePreview.startsWith('blob:')) {
        // If it's an existing image from server
        formData.append('mainImage', form.mainImage || '');
      }

      // Add gallery images
      galleryFiles.forEach((file, index) => {
        formData.append('galleryImages', file);
      });

      // For existing gallery images, add them as JSON array
      if (galleryPreviews.some(preview => !preview.startsWith('blob:'))) {
        const existingGallery = galleryPreviews
          .filter(preview => !preview.startsWith('blob:'))
          .map(preview => ({ url: preview.replace('http://localhost:8000', '') }));
        
        if (existingGallery.length > 0) {
          formData.append('existingGallery', JSON.stringify(existingGallery));
        }
      }

      // Add variants for variable products
      if (form.productType === 'variable') {
        const processedVariants = variants.map(variant => {
          const processedVariant = { ...variant };
          
          // Convert number fields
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
          
          // Ensure variantName is a string
          processedVariant.variantName = String(processedVariant.variantName || '').trim();
          processedVariant.variantSku = String(processedVariant.variantSku || '').trim();
          
          // Convert other string fields
          ['color', 'size', 'storage', 'ram', 'material'].forEach(field => {
            processedVariant[field] = String(processedVariant[field] || '').trim();
          });
          
          // Convert boolean fields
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
        alert(`Product ${isEditMode ? 'updated' : 'created'} successfully!`);
        navigate('/dashboard/products');
      }
    } catch (error) {
      console.error('Error saving product:', error);
      let errorMessage = `Failed to ${isEditMode ? 'update' : 'create'} product. Please check your data.`;
      
      if (error.response) {
        errorMessage = error.response.data?.message || error.response.data?.error || errorMessage;
        console.error('Response error:', error.response.data);
        
        if (error.response.data?.message?.includes('Cast to string failed')) {
          errorMessage = 'There was an issue with the image upload. Please check that you\'re not mixing image URLs and file uploads incorrectly.';
        }
      } else if (error.request) {
        errorMessage = 'No response from server. Please check your connection.';
      } else {
        errorMessage = error.message || errorMessage;
      }
      
      alert(errorMessage);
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
    { id: 'attributes', label: 'Attributes', icon: 'fa-list' },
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
                          {/* Apply Discount Button */}
                          {form.discount && form.basePrice && (
                            <button
                              type="button"
                              className="btn btn-outline-primary"
                              onClick={calculateDiscount}
                              title="Apply selected discount"
                            >
                              <i className="fas fa-percentage"></i>
                            </button>
                          )}
                        </div>
                        {errors.sellingPrice && touched.sellingPrice && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.sellingPrice}
                          </div>
                        )}
                        
                        {/* Discount Calculation Display */}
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
                                // Reset selling price to base price
                                if (form.basePrice) {
                                  setForm(prev => ({ 
                                    ...prev, 
                                    sellingPrice: form.basePrice 
                                  }));
                                }
                              }}
                              title="Remove discount"
                            >
                              <i className="fas fa-times"></i>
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
                                      <i className="fas fa-trash"></i>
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
                                  
                                  <div className="col-md-4">
                                    <label className="form-label">Color</label>
                                    <input
                                      type="text"
                                      className="form-control"
                                      value={variant.color}
                                      onChange={(e) => handleVariantChange(index, 'color', e.target.value)}
                                      placeholder="Black"
                                    />
                                  </div>
                                  
                                  <div className="col-md-4">
                                    <label className="form-label">Size</label>
                                    <input
                                      type="text"
                                      className="form-control"
                                      value={variant.size}
                                      onChange={(e) => handleVariantChange(index, 'size', e.target.value)}
                                      placeholder="M"
                                    />
                                  </div>
                                  
                                  <div className="col-md-4">
                                    <label className="form-label">Storage</label>
                                    <input
                                      type="text"
                                      className="form-control"
                                      value={variant.storage}
                                      onChange={(e) => handleVariantChange(index, 'storage', e.target.value)}
                                      placeholder="256GB"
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
                                <i className="fas fa-trash"></i>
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
                          <div className="col-md-4">
                            <label className="form-label">Weight (grams)</label>
                            <input
                              type="number"
                              className="form-control"
                              name="weight"
                              value={form.specifications.weight || ''}
                              onChange={handleSpecificationChange}
                              placeholder="e.g., 1500"
                              min="0"
                            />
                          </div>
                          <div className="col-md-8">
                            <label className="form-label">Dimensions (cm)</label>
                            <div className="row g-2">
                              <div className="col-4">
                                <input
                                  type="number"
                                  className="form-control"
                                  name="dimensions.length"
                                  value={form.specifications.dimensions?.length || ''}
                                  onChange={handleSpecificationChange}
                                  placeholder="Length"
                                  min="0"
                                />
                              </div>
                              <div className="col-4">
                                <input
                                  type="number"
                                  className="form-control"
                                  name="dimensions.width"
                                  value={form.specifications.dimensions?.width || ''}
                                  onChange={handleSpecificationChange}
                                  placeholder="Width"
                                  min="0"
                                />
                              </div>
                              <div className="col-4">
                                <input
                                  type="number"
                                  className="form-control"
                                  name="dimensions.height"
                                  value={form.specifications.dimensions?.height || ''}
                                  onChange={handleSpecificationChange}
                                  placeholder="Height"
                                  min="0"
                                />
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
                                  <i className="fas fa-trash me-1"></i> Remove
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
                                    <i className="fas fa-times"></i>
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