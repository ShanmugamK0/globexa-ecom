import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  FaSave,
  FaTimes,
  FaHome,
  FaAngleRight,
  FaUpload,
  FaInfoCircle,
  FaStar,
  FaFolder,
  FaSitemap,
  FaList,
  FaCog,
  FaTag,
  FaBox,
  FaPlus,
  FaTrash,
  FaExclamationCircle,
  FaLightbulb,
  FaChevronRight,
  FaFolderOpen,
  FaLeaf,
  FaCheckCircle
} from 'react-icons/fa';

const AddCategory = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  // State for tabs
  const [activeTab, setActiveTab] = useState('basic');
  const [showHelp, setShowHelp] = useState(true);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [slugPreview, setSlugPreview] = useState('');
  const [attributeInputValues, setAttributeInputValues] = useState({});

  // Dynamic category levels state
  const [categoryLevels, setCategoryLevels] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [showCategoryDropdowns, setShowCategoryDropdowns] = useState(true);

  // Form state
  const [form, setForm] = useState({
    name: '',
    description: '',
    parentCategory: '',
    categoryHierarchy: [],
    isFeatured: false,
    isActive: true,
    metaTitle: '',
    metaDescription: '',
    sortOrder: 0
  });

  const [attributes, setAttributes] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [iconFile, setIconFile] = useState(null);
  const [iconPreview, setIconPreview] = useState('');

  // Tab configuration
  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: FaInfoCircle },
    { id: 'attributes', label: 'Attributes', icon: FaTag },
    { id: 'media', label: 'Media', icon: FaUpload },
    { id: 'seo', label: 'SEO & Settings', icon: FaCog }
  ];

  // Attribute types
  const attributeTypes = [
    { value: 'text', label: 'Text' },
    { value: 'number', label: 'Number' },
    { value: 'select', label: 'Select (Dropdown)' },
    { value: 'color', label: 'Color' },
    { value: 'size', label: 'Size' }
  ];

  // Toast notification functions
  const showToast = {
    success: (message) => toast.success(message, {
      position: "top-right",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
      theme: "colored",
    }),
    error: (message) => toast.error(message, {
      position: "top-right",
      autoClose: 4000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
      theme: "colored",
    }),
    warning: (message) => toast.warning(message, {
      position: "top-right",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
      theme: "colored",
    }),
    info: (message) => toast.info(message, {
      position: "top-right",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
      theme: "colored",
    })
  };

  /* ================= INITIAL DATA FETCH ================= */
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);
        const categoriesRes = await axios.get('http://localhost:8000/api/categories', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        });

        const categoriesData = categoriesRes.data.data || [];
        setAllCategories(categoriesData);

        // Get top-level categories (level 0)
        const topLevelCategories = categoriesData.filter(cat => 
          !cat.parentCategory || cat.level === 0
        );

        // Initialize with level 1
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

        // If edit mode, fetch category data
        if (isEditMode) {
          await fetchCategory();
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        showToast.error('Failed to load categories');
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [id]);

  /* ================= FETCH CATEGORY FOR EDIT ================= */
  const fetchCategory = async () => {
    setFetching(true);
    try {
      const res = await axios.get(`http://localhost:8000/api/categories/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (res.data.success) {
        const category = res.data.data;
        
        // Extract parent ID safely
        const parentId = category.parentCategory
          ? (typeof category.parentCategory === 'object' 
              ? category.parentCategory._id 
              : category.parentCategory)
          : '';
        
        setForm({
          name: category.name || '',
          description: category.description || '',
          parentCategory: parentId,
          categoryHierarchy: category.categoryHierarchy || [],
          isFeatured: category.isFeatured || false,
          isActive: category.isActive ?? true,
          metaTitle: category.metaTitle || '',
          metaDescription: category.metaDescription || '',
          sortOrder: category.sortOrder || 0
        });

        // Set attributes
        if (category.attributes && category.attributes.length > 0) {
          const formattedAttributes = category.attributes.map(attr => ({
            ...attr,
            values: Array.isArray(attr.values) ? attr.values : []
          }));
          setAttributes(formattedAttributes);
          
          const inputValues = {};
          formattedAttributes.forEach((attr, index) => {
            inputValues[index] = attr.values.join(', ');
          });
          setAttributeInputValues(inputValues);
        }

        // Set image previews
        if (category.image) {
          setImagePreview(`http://localhost:8000${category.image}`);
        }
        if (category.icon) {
          setIconPreview(`http://localhost:8000${category.icon}`);
        }

        // Process category hierarchy if exists
        if (category.categoryHierarchy && category.categoryHierarchy.length > 0) {
          await processCategoryHierarchy(category.categoryHierarchy, category);
        } else if (parentId) {
          // If no hierarchy but parent exists, try to build it
          await buildParentHierarchy(parentId);
        }
      }
    } catch (error) {
      console.error('Error fetching category:', error);
      showToast.error('Failed to fetch category details.');
    } finally {
      setFetching(false);
    }
  };

  /* ================= PROCESS CATEGORY HIERARCHY FOR EDIT ================= */
  const processCategoryHierarchy = async (hierarchy, categoryData) => {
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
          correctedHierarchy.push({
            categoryId: category._id,
            name: category.name,
            slug: category.slug,
            level: category.level,
            categoryData: category
          });
        }
      }
      
      // Sort by level ascending
      const sortedHierarchy = [...correctedHierarchy].sort((a, b) => a.level - b.level);
      
      const updatedLevels = [];
      
      // Process each level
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
        
        const isLeafCategory = i === sortedHierarchy.length - 1;
        
        updatedLevels.push({
          id: `level${i + 1}`,
          name: i === 0 ? 'Main Category' : `Sub Category ${i}`,
          selectedCategory: category,
          categories: categoriesToShow,
          loading: false,
          isVisible: false, // Already selected, so hide dropdown
          isLeaf: isLeafCategory
        });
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
      
      // Update form with corrected hierarchy
      const selectedCategories = updatedLevels
        .filter(level => level.selectedCategory)
        .map(level => level.selectedCategory);
      
      if (selectedCategories.length > 0) {
        // For EDIT mode: Parent should be the LAST category in hierarchy
        const parentCategory = selectedCategories.length > 0 
          ? selectedCategories[selectedCategories.length - 1]
          : null;

        const formattedHierarchy = selectedCategories.map((cat, idx) => ({
          categoryId: cat._id,
          name: cat.name,
          slug: cat.slug,
          level: cat.level
        }));

        setForm(prev => ({
          ...prev,
          parentCategory: parentCategory ? parentCategory._id : '',
          categoryHierarchy: formattedHierarchy
        }));
      }
    } catch (error) {
      console.error('Error processing category hierarchy:', error);
      showToast.error('Failed to process category hierarchy');
    }
  };

  /* ================= BUILD PARENT HIERARCHY ================= */
  const buildParentHierarchy = async (parentId) => {
    try {
      const response = await axios.get(`http://localhost:8000/api/categories/parent-chain/${parentId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.data.success) {
        const hierarchy = response.data.data;
        await processCategoryHierarchy(hierarchy);
      }
    } catch (error) {
      console.error('Error building parent hierarchy:', error);
      // Fallback to simple parent selection
      setForm(prev => ({ ...prev, parentCategory: parentId }));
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
      updateFormCategory(updatedLevels.filter(l => l.selectedCategory));
      showToast.info('Category selection cleared.');
      return;
    }

    const selectedCategory = findCategoryById(categoryId);
    if (!selectedCategory) {
      showToast.error('Selected category not found.');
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
    
    if (isLeafCategory) {
      showToast.success(`Selected leaf category: ${selectedCategory.name}`);
    }
  };

  /* ================= UPDATE FORM WITH SELECTED CATEGORY ================= */
  const updateFormCategory = (selectedCategories) => {
    if (selectedCategories.length === 0) {
      setForm(prev => ({
        ...prev,
        parentCategory: '',
        categoryHierarchy: []
      }));
      return;
    }

    // The parent for the NEW category being created should be:
    // - The LAST selected category in the hierarchy
    const parentCategory = selectedCategories[selectedCategories.length - 1];
    
    setForm(prev => ({
      ...prev,
      parentCategory: parentCategory._id,
      categoryHierarchy: selectedCategories.map((cat, idx) => ({
        categoryId: cat._id,
        name: cat.name,
        slug: cat.slug,
        level: cat.level !== undefined ? cat.level : idx
      }))
    }));

    console.log('=== PARENT CATEGORY UPDATE ===');
    console.log('Parent set to:', parentCategory.name);
    console.log('Parent ID:', parentCategory._id);
    console.log('Full path:', selectedCategories.map(cat => cat.name).join(' → '));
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

    setForm(prev => ({
      ...prev,
      parentCategory: '',
      categoryHierarchy: []
    }));

    showToast.info('Category selection reset. Please select a new category.');
  };

  /* ================= RENDER CATEGORY DROPDOWNS ================= */
  const renderCategoryDropdowns = () => {
    if (!categoryLevels || categoryLevels.length === 0) {
      return (
        <div className="category-selection-wrapper">
          <div className="alert alert-info">
            <FaInfoCircle className="me-2" />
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
                <FaSitemap className="me-2" />
                Selected Category Path:
              </h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                onClick={() => {
                  setShowCategoryDropdowns(true);
                  const updatedLevels = [...categoryLevels];
                  if (updatedLevels.length > 0) {
                    updatedLevels[updatedLevels.length - 1].isVisible = true;
                    setCategoryLevels(updatedLevels);
                  }
                }}
              >
                <FaFolderOpen className="me-1" /> Change Category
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
                        <FaChevronRight />
                      </span>
                    )}
                    <span className={`badge ${isLeaf ? 'bg-success' : 'bg-primary'} fs-6 py-2 px-3`}>
                      <FaFolder className="me-1" />
                      {cat.name}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
            
            {/* Category Info */}
            <div className="category-info small text-muted">
              <div className="d-flex justify-content-between">
                <div>
                  <FaInfoCircle className="me-1" />
                  {selectedCategories.length} level(s) selected
                  {isLeafReached && ' - Leaf category reached!'}
                </div>
                <div>
                  Parent ID: {form.parentCategory || 'None (Root Category)'}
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
                <FaSitemap className="me-2" />
                Selected Category Path:
              </h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => resetCategorySelection()}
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
                        <FaChevronRight />
                      </span>
                    )}
                    <span className={`badge ${isLeaf ? 'bg-success' : 'bg-primary'} fs-6 py-2 px-3`}>
                      <FaFolder className="me-1" />
                      {cat.name}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
            
            {/* Category Info */}
            <div className="category-info small text-muted">
              <div className="d-flex justify-content-between">
                <div>
                  <FaInfoCircle className="me-1" />
                  {selectedCategories.length} level(s) selected
                  {isLeafReached && ' - Leaf category reached!'}
                </div>
                <div>
                  <strong>Parent:</strong> {form.parentCategory ? 'Set' : 'None (Root)'}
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
                  className={`form-select ${errors.parentCategory && !form.parentCategory ? 'is-invalid' : ''}`}
                  value={categoryLevels[activeDropdownIndex]?.selectedCategory?._id || ""}
                  onChange={(e) => handleCategoryChange(activeDropdownIndex, e.target.value)}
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
                    <FaTimes className="me-1" />
                    Select the previous category level first
                  </>
                ) : (categoryLevels[activeDropdownIndex].categories && 
                    categoryLevels[activeDropdownIndex].categories.length === 0) ? (
                  <>
                    <FaLeaf className="me-1" />
                    No subcategories available - this is a leaf category
                  </>
                ) : (
                  <>
                    <FaFolder className="me-1" />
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
                <FaCheckCircle className="me-2" />
                Category Selection Complete!
              </h6>
              <div className="row small">
                <div className="col-md-6">
                  <div className="mb-1">
                    <strong>Total Levels:</strong> {selectedCategories.length}
                  </div>
                  <div className="mb-1">
                    <strong>Parent Category:</strong> 
                    <span className="badge bg-primary ms-2">
                      {selectedCategories.length > 0 ? selectedCategories[selectedCategories.length - 1]?.name : 'None (Root)'}
                    </span>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="alert alert-info small py-1 mb-0">
                    <FaLightbulb className="me-1" />
                    This category will be created under "{selectedCategories.length > 0 ? selectedCategories[selectedCategories.length - 1]?.name : 'Root'}"
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : selectedCategories.length > 0 ? (
          <div className="alert alert-info small py-2">
            <FaInfoCircle className="me-2" />
            Continue selecting from the dropdown above to extend the category path.
            Click "Change Category" to modify existing selections.
          </div>
        ) : null}
      </div>
    );
  };

  /* ================= ATTRIBUTE INPUT HANDLERS ================= */
  const handleAttributeInputChange = (index, value) => {
    setAttributeInputValues(prev => ({
      ...prev,
      [index]: value
    }));
  };

  const handleAttributeInputBlur = (index) => {
    const inputValue = attributeInputValues[index] || '';
    const values = inputValue.split(',')
      .map(v => v.trim())
      .filter(v => v !== '');
    
    // Update the actual attribute values
    const newAttributes = [...attributes];
    newAttributes[index] = {
      ...newAttributes[index],
      values: values
    };
    setAttributes(newAttributes);
  };

  /* ================= VALIDATION ================= */
  useEffect(() => {
    // Auto-generate slug preview when name changes
    if (form.name) {
      const slug = form.name
        .toLowerCase()
        .replace(/[^\w\s]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
      setSlugPreview(slug);
      
      // Auto-fill meta title if empty
      if (!form.metaTitle) {
        setForm(prev => ({
          ...prev,
          metaTitle: form.name.substring(0, 70)
        }));
      }
    }
  }, [form.name]);

  const validateField = (name, value) => {
    let error = '';
    
    switch (name) {
      case 'name':
        if (!value || value.trim() === '') error = 'Category name is required';
        else if (value.length < 2) error = 'Category name must be at least 2 characters';
        else if (value.length > 100) error = 'Category name cannot exceed 100 characters';
        break;
      
      case 'sortOrder':
        if (value !== '' && (isNaN(value) || parseInt(value) < 0)) {
          error = 'Sort order must be a positive number';
        }
        break;
      
      case 'metaTitle':
        if (value.length > 70) error = 'Meta title cannot exceed 70 characters';
        break;
      
      case 'metaDescription':
        if (value.length > 160) error = 'Meta description cannot exceed 160 characters';
        break;
      
      default:
        break;
    }
    
    return error;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    
    setForm(prev => ({
      ...prev,
      [name]: newValue
    }));

    // Validate on change if field has been touched
    if (touched[name]) {
      const error = validateField(name, newValue);
      setErrors(prev => ({
        ...prev,
        [name]: error
      }));
    }
  };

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

  /* ================= ATTRIBUTE HANDLERS ================= */
  const handleAttributeChange = (index, field, value) => {
    const newAttributes = [...attributes];
    newAttributes[index] = {
      ...newAttributes[index],
      [field]: value
    };
    setAttributes(newAttributes);
  };

  const addAttribute = () => {
    const newIndex = attributes.length;
    setAttributes([
      ...attributes,
      {
        name: '',
        type: 'text',
        values: [],
        isRequired: false,
        sortOrder: newIndex
      }
    ]);
  };

  const removeAttribute = (index) => {
    const newAttributes = attributes.filter((_, i) => i !== index);
    setAttributes(newAttributes);
    
    // Also remove from input values
    const newInputValues = { ...attributeInputValues };
    delete newInputValues[index];
    
    // Re-index the remaining input values
    const reindexedValues = {};
    newAttributes.forEach((attr, newIndex) => {
      const oldIndex = attributes.findIndex(a => a === attr);
      if (oldIndex in newInputValues) {
        reindexedValues[newIndex] = newInputValues[oldIndex];
      }
    });
    
    setAttributeInputValues(reindexedValues);
  };

  /* ================= IMAGE HANDLERS ================= */
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showToast.error('Please upload a valid image file (JPEG, PNG, or WebP)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast.error('Image file size should be less than 5MB');
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    showToast.success('Image uploaded successfully!');
  };

  const handleIconUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      showToast.error('Please upload a valid image file (JPEG, PNG, WebP, or SVG)');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast.error('Icon file size should be less than 2MB');
      return;
    }

    setIconFile(file);
    setIconPreview(URL.createObjectURL(file));
    showToast.success('Icon uploaded successfully!');
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview('');
    showToast.info('Image removed');
  };

  const removeIcon = () => {
    setIconFile(null);
    setIconPreview('');
    showToast.info('Icon removed');
  };

  const getFieldClasses = (fieldName) => {
    let classes = 'form-control';
    if (errors[fieldName] && touched[fieldName]) {
      classes += ' is-invalid';
    } else if (!errors[fieldName] && touched[fieldName]) {
      classes += ' is-valid';
    }
    return classes;
  };

  /* ================= DEBUG HELPER ================= */
  const debugCategorySelection = () => {
    console.log('=== DEBUG CATEGORY SELECTION ===');
    console.log('Category Levels:', categoryLevels);
    console.log('Selected Categories:', categoryLevels
      .filter(level => level.selectedCategory)
      .map(level => level.selectedCategory.name));
    console.log('Form parentCategory:', form.parentCategory);
    console.log('Form categoryHierarchy:', form.categoryHierarchy);
    
    if (categoryLevels && categoryLevels.length > 0) {
      const selectedLevels = categoryLevels.filter(level => level.selectedCategory);
      if (selectedLevels.length > 0) {
        console.log('Parent should be (LAST selected):', selectedLevels[selectedLevels.length - 1].selectedCategory.name);
        console.log('Parent ID should be:', selectedLevels[selectedLevels.length - 1].selectedCategory._id);
      }
    }
  };

  /* ================= FORM VALIDATION ================= */
  const validateForm = () => {
    const newErrors = {};
    const newTouched = {};
    let isValid = true;

    // Required fields
    const requiredFields = ['name'];
    
    requiredFields.forEach(field => {
      newTouched[field] = true;
      const error = validateField(field, form[field]);
      if (error) {
        newErrors[field] = error;
        isValid = false;
      }
    });

    // Validate attributes
    attributes.forEach((attr, index) => {
      if (!attr.name || attr.name.trim() === '') {
        newErrors[`attribute_name_${index}`] = 'Attribute name is required';
        isValid = false;
      }
      if (attr.type === 'select' && (!attr.values || attr.values.length === 0)) {
        newErrors[`attribute_values_${index}`] = 'Select type requires at least one value';
        isValid = false;
      }
    });

    setErrors(newErrors);
    setTouched(prev => ({ ...prev, ...newTouched }));
    
    return isValid;
  };

  /* ================= FORM SUBMISSION ================= */
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      showToast.error('Please fix the errors before submitting');
      const firstErrorField = document.querySelector('.is-invalid');
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstErrorField.focus();
      }
      return;
    }

    setLoading(true);
    try {
      // Debug: Log what we're sending
      console.log('=== FORM SUBMISSION DEBUG ===');
      console.log('Category Name:', form.name);
      console.log('Parent Category ID:', form.parentCategory);
      console.log('Category Hierarchy:', form.categoryHierarchy);
      console.log('Number of attributes:', attributes.length);
      
      if (form.categoryHierarchy.length > 0) {
        const lastCategory = form.categoryHierarchy[form.categoryHierarchy.length - 1];
        console.log('Last category in hierarchy:', lastCategory.name);
        console.log('Last category ID:', lastCategory.categoryId);
        console.log('Full path:', form.categoryHierarchy.map(cat => cat.name).join(' → '));
      }

      // Prepare form data
      const formData = new FormData();
      
      // Append form data
      Object.keys(form).forEach(key => {
        if (form[key] !== undefined && form[key] !== null) {
          const value = typeof form[key] === 'boolean' 
            ? form[key].toString() 
            : form[key];
          formData.append(key, value);
        }
      });
      
      // Append attributes as JSON string
      if (attributes.length > 0) {
        const validAttributes = attributes.filter(attr => attr.name && attr.name.trim() !== '');
        if (validAttributes.length > 0) {
          formData.append('attributes', JSON.stringify(validAttributes));
        }
      }
      
      // Append files
      if (imageFile) {
        formData.append('image', imageFile);
      }
      
      if (iconFile) {
        formData.append('icon', iconFile);
      }

      const endpoint = isEditMode 
        ? `http://localhost:8000/api/categories/${id}`
        : 'http://localhost:8000/api/categories';
      
      const method = isEditMode ? 'put' : 'post';

      console.log('Sending to:', endpoint);
      console.log('Method:', method);

      const response = await axios({
        method,
        url: endpoint,
        data: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.data.success) {
        showToast.success(`Category ${isEditMode ? 'updated' : 'created'} successfully!`);
        setTimeout(() => {
          navigate('/dashboard/categories');
        }, 1500);
      } else {
        throw new Error(response.data.message || 'Operation failed');
      }
    } catch (error) {
      console.error('Error saving category:', error);
      
      if (error.response?.data?.message) {
        showToast.error(error.response.data.message);
      } else if (error.response?.data?.error) {
        showToast.error(error.response.data.error);
      } else {
        showToast.error(`Failed to ${isEditMode ? 'update' : 'create'} category. Please try again.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const pageTitle = isEditMode ? 'Edit Category' : 'Add New Category';
  const submitText = isEditMode ? 'Update Category' : 'Create Category';

  if (fetching) {
    return (
      <div className="content-area">
        <div className="container-fluid">
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3">Loading category form...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Toast Container */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
      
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
                <Link to="/dashboard/categories" className="text-decoration-none d-flex align-items-center gap-2">
                  <FaAngleRight size={14} className="text-muted" />
                  <span>Categories</span>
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
                        <FaInfoCircle className="me-1" /> Show Help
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
                          <tab.icon className="me-1" size={14} />
                          {tab.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="card-body">
                  {/* Error Alert */}
                  {Object.keys(errors).some(key => errors[key]) && (
                    <div className="alert alert-danger alert-dismissible fade show" role="alert">
                      <FaExclamationCircle className="me-2" />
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
                          <label className="form-label">
                            Category Name <span className="text-danger">*</span>
                          </label>
                          <input
                            type="text"
                            className={getFieldClasses('name')}
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="e.g., Electronics, Clothing, Home Appliances"
                            required
                          />
                          {errors.name && touched.name && (
                            <div className="invalid-feedback d-block">
                              <FaExclamationCircle className="me-1" />
                              {errors.name}
                            </div>
                          )}
                          {form.name && (
                            <div className="mt-1">
                              <small className="text-muted">
                                URL Slug Preview: <code>{slugPreview}</code>
                              </small>
                            </div>
                          )}
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Sort Order</label>
                          <input
                            type="number"
                            className={getFieldClasses('sortOrder')}
                            name="sortOrder"
                            value={form.sortOrder}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="0"
                            min="0"
                            step="1"
                          />
                          {errors.sortOrder && touched.sortOrder && (
                            <div className="invalid-feedback d-block">
                              <FaExclamationCircle className="me-1" />
                              {errors.sortOrder}
                            </div>
                          )}
                          <small className="text-muted">
                            Lower numbers appear first in listings. Default is 0.
                          </small>
                        </div>

                        <div className="col-12">
                          <label className="form-label">Description</label>
                          <textarea
                            className="form-control"
                            name="description"
                            rows="4"
                            value={form.description}
                            onChange={handleChange}
                            placeholder="Enter category description..."
                          />
                          <small className="text-muted">
                            A brief description of the category. This may be used for SEO.
                          </small>
                        </div>

                        {/* DYNAMIC CATEGORY SELECTION */}
                        <div className="col-md-12">
                          <div className="category-section-header border-bottom pb-2 mb-3">
                            <h6 className="mb-0">
                              <FaSitemap className="me-2 text-primary" />
                              Parent Category Selection
                            </h6>
                            <small className="text-muted">Select parent category sequentially from top to bottom</small>
                          </div>
                          
                          {renderCategoryDropdowns()}
                          
                          {/* Debug Button - Remove in production */}
                          <div className="mt-3">
                            <button 
                              type="button" 
                              className="btn btn-sm btn-warning"
                              onClick={debugCategorySelection}
                            >
                              Debug Selection
                            </button>
                            <small className="text-muted ms-2">
                              (Development only - shows console logs)
                            </small>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ATTRIBUTES TAB */}
                    {activeTab === 'attributes' && (
                      <div className="row g-3">
                        <div className="col-12">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="mb-0">
                              <FaTag className="me-2" />
                              Category Attributes
                            </h6>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={addAttribute}
                            >
                              <FaPlus className="me-1" /> Add Attribute
                            </button>
                          </div>
                          <p className="text-muted mb-4">
                            Attributes are properties that products in this category can have. 
                            For example, for "Electronics" category: Color, Storage, RAM, etc.
                          </p>

                          {attributes.length === 0 ? (
                            <div className="text-center py-4 border rounded bg-light">
                              <FaList size={32} className="text-muted mb-3" />
                              <h6 className="text-muted">No attributes added yet</h6>
                              <p className="text-muted small mb-0">
                                Click "Add Attribute" to start defining category attributes
                              </p>
                            </div>
                          ) : (
                            <div className="attributes-list">
                              {attributes.map((attr, index) => (
                                <div key={index} className="card mb-3">
                                  <div className="card-header bg-light d-flex justify-content-between align-items-center">
                                    <span className="fw-semibold">
                                      Attribute #{index + 1}
                                    </span>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-danger"
                                      onClick={() => removeAttribute(index)}
                                    >
                                      <FaTrash />
                                    </button>
                                  </div>
                                  <div className="card-body">
                                    <div className="row g-3">
                                      <div className="col-md-4">
                                        <label className="form-label">
                                          Attribute Name <span className="text-danger">*</span>
                                        </label>
                                        <input
                                          type="text"
                                          className={`form-control ${errors[`attribute_name_${index}`] ? 'is-invalid' : ''}`}
                                          value={attr.name}
                                          onChange={(e) => handleAttributeChange(index, 'name', e.target.value)}
                                          placeholder="e.g., Color, Size, Storage"
                                        />
                                        {errors[`attribute_name_${index}`] && (
                                          <div className="invalid-feedback">
                                            {errors[`attribute_name_${index}`]}
                                          </div>
                                        )}
                                      </div>
                                      
                                      <div className="col-md-3">
                                        <label className="form-label">Type</label>
                                        <select
                                          className="form-select"
                                          value={attr.type}
                                          onChange={(e) => handleAttributeChange(index, 'type', e.target.value)}
                                        >
                                          {attributeTypes.map(type => (
                                            <option key={type.value} value={type.value}>
                                              {type.label}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                      
                                      <div className="col-md-2">
                                        <label className="form-label">Sort Order</label>
                                        <input
                                          type="number"
                                          className="form-control"
                                          value={attr.sortOrder}
                                          onChange={(e) => handleAttributeChange(index, 'sortOrder', parseInt(e.target.value))}
                                          min="0"
                                        />
                                      </div>
                                      
                                      <div className="col-md-3">
                                        <div className="form-check mt-4">
                                          <input
                                            type="checkbox"
                                            className="form-check-input"
                                            checked={attr.isRequired}
                                            onChange={(e) => handleAttributeChange(index, 'isRequired', e.target.checked)}
                                            id={`required_${index}`}
                                          />
                                          <label className="form-check-label" htmlFor={`required_${index}`}>
                                            Required
                                          </label>
                                        </div>
                                      </div>
                                      
                                      {/* Values input for select type */}
                                      {attr.type === 'select' && (
                                        <div className="col-12 mt-2">
                                          <label className="form-label">
                                            Values (comma-separated) <span className="text-danger">*</span>
                                          </label>
                                          <input
                                            type="text"
                                            className={`form-control ${errors[`attribute_values_${index}`] ? 'is-invalid' : ''}`}
                                            value={attributeInputValues[index] || ''}
                                            onChange={(e) => handleAttributeInputChange(index, e.target.value)}
                                            onBlur={() => handleAttributeInputBlur(index)}
                                            placeholder="e.g., Red, Blue, Green, Black"
                                          />
                                          {errors[`attribute_values_${index}`] && (
                                            <div className="invalid-feedback">
                                              {errors[`attribute_values_${index}`]}
                                            </div>
                                          )}
                                          <small className="text-muted">
                                            Enter values separated by commas.
                                          </small>
                                          {attr.values?.length > 0 && (
                                            <div className="mt-2">
                                              <small className="text-success">
                                                <strong>Current values:</strong> {attr.values.join(', ')}
                                              </small>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                      
                                      {/* Values input for color type */}
                                      {attr.type === 'color' && (
                                        <div className="col-12 mt-2">
                                          <label className="form-label">Color Values (Optional)</label>
                                          <input
                                            type="text"
                                            className="form-control"
                                            value={attr.values?.join(', ') || ''}
                                            onChange={(e) => {
                                              const values = e.target.value.split(',')
                                                .map(v => v.trim())
                                                .filter(v => v !== '');
                                              handleAttributeChange(index, 'values', values);
                                            }}
                                            placeholder="e.g., Red, Blue, Green, Black"
                                          />
                                          <small className="text-muted">
                                            Optional: Predefined color values.
                                          </small>
                                        </div>
                                      )}

                                      {/* Values input for size type */}
                                      {attr.type === 'size' && (
                                        <div className="col-12 mt-2">
                                          <label className="form-label">Size Values (Optional)</label>
                                          <input
                                            type="text"
                                            className="form-control"
                                            value={attr.values?.join(', ') || ''}
                                            onChange={(e) => {
                                              const values = e.target.value.split(',')
                                                .map(v => v.trim())
                                                .filter(v => v !== '');
                                              handleAttributeChange(index, 'values', values);
                                            }}
                                            placeholder="e.g., S, M, L, XL, XXL"
                                          />
                                          <small className="text-muted">
                                            Optional: Predefined size values.
                                          </small>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* MEDIA TAB */}
                    {activeTab === 'media' && (
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label">Category Image</label>
                          <small className="text-muted d-block mb-2">
                            Recommended: 400×400px, JPG or PNG format. Max 5MB.
                          </small>
                          
                          <div className="upload-area mb-3">
                            {imagePreview ? (
                              <div className="preview-container position-relative d-inline-block">
                                <img
                                  src={imagePreview}
                                  alt="Category preview"
                                  className="preview-image rounded"
                                  style={{ maxWidth: '200px', maxHeight: '200px' }}
                                />
                                <button
                                  type="button"
                                  className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1"
                                  onClick={removeImage}
                                  style={{ zIndex: 1 }}
                                >
                                  <FaTimes />
                                </button>
                              </div>
                            ) : (
                              <label className="upload-placeholder border rounded p-4 text-center d-block cursor-pointer">
                                <FaUpload size={24} className="mb-2 text-muted" />
                                <span className="d-block text-muted">Click to upload image</span>
                                <input
                                  type="file"
                                  className="d-none"
                                  accept="image/jpeg,image/png,image/webp"
                                  onChange={handleImageUpload}
                                />
                              </label>
                            )}
                          </div>
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Category Icon (Optional)</label>
                          <small className="text-muted d-block mb-2">
                            Recommended: 100×100px, PNG or SVG format. Max 2MB.
                          </small>
                          
                          <div className="upload-area mb-3">
                            {iconPreview ? (
                              <div className="preview-container position-relative d-inline-block">
                                <img
                                  src={iconPreview}
                                  alt="Icon preview"
                                  className="preview-image rounded"
                                  style={{ maxWidth: '200px', maxHeight: '200px' }}
                                />
                                <button
                                  type="button"
                                  className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1"
                                  onClick={removeIcon}
                                  style={{ zIndex: 1 }}
                                >
                                  <FaTimes />
                              </button>
                              </div>
                            ) : (
                              <label className="upload-placeholder border rounded p-4 text-center d-block cursor-pointer">
                                <FaUpload size={24} className="mb-2 text-muted" />
                                <span className="d-block text-muted">Click to upload icon</span>
                                <input
                                  type="file"
                                  className="d-none"
                                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                                  onChange={handleIconUpload}
                                />
                              </label>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SEO TAB */}
                    {activeTab === 'seo' && (
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label">Meta Title</label>
                          <input
                            type="text"
                            className={getFieldClasses('metaTitle')}
                            name="metaTitle"
                            value={form.metaTitle}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="SEO title for search engines"
                            maxLength={70}
                          />
                          {errors.metaTitle && touched.metaTitle && (
                            <div className="invalid-feedback d-block">
                              <FaExclamationCircle className="me-1" />
                              {errors.metaTitle}
                            </div>
                          )}
                          <small className="text-muted">
                            {form.metaTitle.length}/70 characters (Recommended: 50-60)
                          </small>
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Meta Description</label>
                          <textarea
                            className={getFieldClasses('metaDescription')}
                            name="metaDescription"
                            rows="3"
                            value={form.metaDescription}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="SEO description for search results"
                            maxLength={160}
                          />
                          {errors.metaDescription && touched.metaDescription && (
                            <div className="invalid-feedback d-block">
                              <FaExclamationCircle className="me-1" />
                              {errors.metaDescription}
                            </div>
                          )}
                          <small className="text-muted">
                            {form.metaDescription.length}/160 characters (Recommended: 150-160)
                          </small>
                        </div>

                        <div className="col-md-6">
                          <div className="card h-100">
                            <div className="card-header bg-light py-2">
                              <h6 className="mb-0">
                                <FaCog className="me-2" />
                                Status Settings
                              </h6>
                            </div>
                            <div className="card-body">
                              <div className="form-check form-switch mb-3">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  id="isActive"
                                  name="isActive"
                                  checked={form.isActive}
                                  onChange={handleChange}
                                />
                                <label className="form-check-label" htmlFor="isActive">
                                  <strong>Active</strong>
                                  <small className="text-muted d-block">
                                    Inactive categories won't be shown to customers.
                                  </small>
                                </label>
                              </div>

                              <div className="form-check form-switch mb-3">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  id="isFeatured"
                                  name="isFeatured"
                                  checked={form.isFeatured}
                                  onChange={handleChange}
                                />
                                <label className="form-check-label" htmlFor="isFeatured">
                                  <strong>
                                    <FaStar size={14} className="text-warning me-1" />
                                    Featured Category
                                  </strong>
                                  <small className="text-muted d-block">
                                    Featured categories will be highlighted on the website.
                                  </small>
                                </label>
                              </div>
                            </div>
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
                            <FaAngleRight className="me-1" /> Previous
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
                            Next <FaAngleRight className="ms-1" />
                          </button>
                        )}
                      </div>
                      
                      <div>
                        <button
                          type="button"
                          className="btn btn-outline-secondary me-2"
                          onClick={() => {
                            if (window.confirm('Are you sure? All unsaved changes will be lost.')) {
                              navigate('/dashboard/categories');
                            }
                          }}
                          disabled={loading}
                        >
                          <FaTimes className="me-1" /> Cancel
                        </button>
                        <button type="submit" className="btn btn-success px-4" disabled={loading}>
                          {loading ? (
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
                      <FaInfoCircle className="me-2" />
                      Category {isEditMode ? 'Edit' : 'Creation'} Guide
                    </h6>
                  </div>
                  <div className="card-body small" style={{ maxHeight: 'calc(100vh - 150px)', overflowY: 'auto' }}>
                    
                    <div className="alert alert-info py-2 mb-3">
                      <FaLightbulb className="me-2" />
                      <strong>Current Tab:</strong> {tabs.find(t => t.id === activeTab)?.label}
                    </div>

                    {activeTab === 'basic' && (
                      <>
                        <h6 className="text-primary border-bottom pb-1 mb-2">
                          <FaSitemap className="me-2" /> Dynamic Parent Category Selection
                        </h6>
                        <ul className="list-unstyled mb-3">
                          <li className="mb-2">
                            <span className="badge bg-primary me-2">1</span>
                            <strong>Start with Main Category:</strong> Only root categories shown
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
                            <strong>Final Selection:</strong> Last selected category becomes parent
                          </li>
                          <li className="mb-2">
                            <span className="badge bg-danger me-2">5</span>
                            <strong>No Selection:</strong> Creates a root category (no parent)
                          </li>
                        </ul>
                        
                        <div className="alert alert-warning small mb-0 py-2">
                          <h6 className="mb-1">
                            <FaExclamationCircle className="me-1" /> Important
                          </h6>
                          <ul className="mb-0 ps-3">
                            <li>Categories load sequentially - you can't skip levels</li>
                            <li>Use "Clear All" to start over with category selection</li>
                            <li>The LAST selected category becomes the parent</li>
                            <li>If no category selected, it will be a root category</li>
                          </ul>
                        </div>
                      </>
                    )}

                    {activeTab === 'attributes' && (
                      <>
                        <h6 className="text-primary border-bottom pb-1 mb-2">
                          <FaTag className="me-2" /> Category Attributes
                        </h6>
                        <div className="mb-3">
                          <div className="alert alert-info small py-2 mb-2">
                            <strong>What are attributes?</strong>
                            <p className="mb-1">Attributes are properties that products in this category can have. Examples:</p>
                            <ul className="mb-0 ps-3">
                              <li>Electronics → Color, Storage, RAM, Processor</li>
                              <li>Clothing → Size, Color, Material, Fit</li>
                              <li>Furniture → Color, Material, Dimensions</li>
                            </ul>
                          </div>
                          
                          <div className="alert alert-warning small py-2">
                            <strong>Attribute Types:</strong>
                            <ul className="mb-0 ps-3">
                              <li><strong>Text:</strong> Free text input</li>
                              <li><strong>Number:</strong> Numeric values only</li>
                              <li><strong>Select:</strong> Dropdown with predefined options</li>
                              <li><strong>Color:</strong> Color selection</li>
                              <li><strong>Size:</strong> Size options</li>
                            </ul>
                          </div>
                        </div>
                      </>
                    )}

                    {activeTab === 'media' && (
                      <>
                        <h6 className="text-primary border-bottom pb-1 mb-2">
                          <FaUpload className="me-2" /> Media Guidelines
                        </h6>
                        <ul className="list-unstyled mb-3">
                          <li className="mb-2">
                            <strong>Category Image:</strong>
                            <div className="text-muted small">
                              • Main image for the category<br />
                              • Displayed in category listings<br />
                              • Recommended size: 400×400px<br />
                              • Formats: JPG, PNG, WebP
                            </div>
                          </li>
                          <li className="mb-2">
                            <strong>Category Icon:</strong>
                            <div className="text-muted small">
                              • Optional small icon<br />
                              • Used in menus and mobile views<br />
                              • Recommended size: 100×100px<br />
                              • Formats: PNG, SVG preferred
                            </div>
                          </li>
                        </ul>
                      </>
                    )}

                    {activeTab === 'seo' && (
                      <>
                        <h6 className="text-primary border-bottom pb-1 mb-2">
                          <FaCog className="me-2" /> SEO Best Practices
                        </h6>
                        <ul className="list-unstyled mb-3">
                          <li className="mb-2">
                            <strong>Meta Title:</strong>
                            <div className="text-muted small">
                              • Include category name and keywords<br />
                              • Keep under 60 characters<br />
                              • Make it compelling and clear
                            </div>
                          </li>
                          <li className="mb-2">
                            <strong>Meta Description:</strong>
                            <div className="text-muted small">
                              • Summarize category content<br />
                              • Include main keywords<br />
                              • Keep under 160 characters<br />
                              • Encourage clicks
                            </div>
                          </li>
                        </ul>
                      </>
                    )}
                    
                    <div className="alert alert-info small mt-3 py-2">
                      <h6 className="mb-1">
                        <FaInfoCircle className="me-1" /> Quick Tips
                      </h6>
                      <ul className="mb-0 ps-3">
                        <li>Fields with <span className="badge bg-danger">*</span> are required</li>
                        <li>Use consistent naming conventions</li>
                        <li>Plan your category hierarchy carefully</li>
                        <li>Define attributes before adding products</li>
                        <li>Save frequently to avoid data loss</li>
                      </ul>
                    </div>
                  </div>
                  <div className="card-footer py-2 text-center">
                    <button 
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => setShowHelp(false)}
                    >
                      <FaTimes className="me-1" /> Hide Help
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AddCategory;