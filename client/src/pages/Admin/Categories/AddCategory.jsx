import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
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
  FaBox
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

  // Form state
  const [form, setForm] = useState({
    name: '',
    description: '',
    parentCategory: '',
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

  // Parent categories for dropdown
  const [parentCategories, setParentCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);

  // Tab configuration
  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: 'fa-info-circle' },
    { id: 'attributes', label: 'Attributes', icon: 'fa-tags' },
    { id: 'media', label: 'Media', icon: 'fa-images' },
    { id: 'seo', label: 'SEO & Settings', icon: 'fa-search' }
  ];

  // Attribute types
  const attributeTypes = [
    { value: 'text', label: 'Text' },
    { value: 'number', label: 'Number' },
    { value: 'select', label: 'Select (Dropdown)' },
    { value: 'color', label: 'Color' },
    { value: 'size', label: 'Size' }
  ];

  useEffect(() => {
    fetchParentCategories();
    
    if (isEditMode) {
      fetchCategory();
    }
  }, [id]);

  const fetchParentCategories = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/categories/tree', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (res.data.success) {
        // Flatten the tree for dropdown
        const flattenTree = (nodes, level = 0) => {
          let flatList = [];
          nodes.forEach(node => {
            flatList.push({
              ...node,
              displayName: '— '.repeat(level) + node.name,
              level
            });
            if (node.children && node.children.length > 0) {
              flatList = [...flatList, ...flattenTree(node.children, level + 1)];
            }
          });
          return flatList;
        };

        const flatCategories = flattenTree(res.data.data || []);
        setAllCategories(flatCategories);
        
        // Filter out the current category if editing (to prevent circular reference)
        let filtered = flatCategories;
        if (isEditMode) {
          filtered = flatCategories.filter(cat => cat._id !== id);
        }
        
        setParentCategories(filtered);
      }
    } catch (error) {
      console.error('Error fetching parent categories:', error);
    }
  };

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
        setForm({
          name: category.name || '',
          description: category.description || '',
          parentCategory: category.parentCategory?._id || category.parentCategory || '',
          isFeatured: category.isFeatured || false,
          isActive: category.isActive ?? true,
          metaTitle: category.metaTitle || '',
          metaDescription: category.metaDescription || '',
          sortOrder: category.sortOrder || 0
        });

        // Set attributes
        if (category.attributes && category.attributes.length > 0) {
          setAttributes(category.attributes);
        }

        // Set image previews
        if (category.image) {
          setImagePreview(`http://localhost:8000${category.image}`);
        }
        if (category.icon) {
          setIconPreview(`http://localhost:8000${category.icon}`);
        }
      }
    } catch (error) {
      console.error('Error fetching category:', error);
      alert('Failed to fetch category details.');
    } finally {
      setFetching(false);
    }
  };

  // Validation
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

  // Attribute handlers
  const handleAttributeChange = (index, field, value) => {
    const newAttributes = [...attributes];
    newAttributes[index] = {
      ...newAttributes[index],
      [field]: value
    };
    setAttributes(newAttributes);
  };

  const handleAttributeValuesChange = (index, valuesString) => {
    const values = valuesString.split(',').map(v => v.trim()).filter(v => v);
    handleAttributeChange(index, 'values', values);
  };

  const addAttribute = () => {
    setAttributes([
      ...attributes,
      {
        name: '',
        type: 'text',
        values: [],
        isRequired: false,
        sortOrder: attributes.length
      }
    ]);
  };

  const removeAttribute = (index) => {
    const newAttributes = attributes.filter((_, i) => i !== index);
    setAttributes(newAttributes);
  };

  // Image handlers
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPEG, PNG, or WebP)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image file size should be less than 5MB');
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleIconUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPEG, PNG, WebP, or SVG)');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Icon file size should be less than 2MB');
      return;
    }

    setIconFile(file);
    setIconPreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview('');
  };

  const removeIcon = () => {
    setIconFile(null);
    setIconPreview('');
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

    setLoading(true);
    try {
      const formData = new FormData();
      
      // Append form data
      Object.keys(form).forEach(key => {
        if (form[key] !== undefined && form[key] !== null && form[key] !== '') {
          formData.append(key, form[key]);
        }
      });
      
      // Append attributes
      if (attributes.length > 0) {
        formData.append('attributes', JSON.stringify(attributes));
      }
      
      // Append files
      if (imageFile) {
        formData.append('image', imageFile);
      }
      
      if (iconFile) {
        formData.append('icon', iconFile);
      }

      let response;
      if (isEditMode) {
        response = await axios.put(
          `http://localhost:8000/api/categories/${id}`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
              Authorization: `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
      } else {
        response = await axios.post(
          'http://localhost:8000/api/categories',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
              Authorization: `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
      }

      if (response.data.success) {
        alert(`Category ${isEditMode ? 'updated' : 'created'} successfully!`);
        navigate('/dashboard/categories');
      }
    } catch (error) {
      console.error('Error saving category:', error);
      
      if (error.response?.data?.error) {
        alert(error.response.data.error);
      } else {
        alert(`Failed to ${isEditMode ? 'update' : 'create'} category. Please try again.`);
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
                        <i className={`fas ${tab.icon} me-1`}></i>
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
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.name}
                          </div>
                        )}
                        <small className="text-muted">
                          The category name will be used to auto-generate the URL slug
                        </small>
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
                            <i className="fas fa-exclamation-circle me-1"></i>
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

                      <div className="col-md-6">
                        <label className="form-label">Parent Category</label>
                        <select
                          className="form-select"
                          name="parentCategory"
                          value={form.parentCategory}
                          onChange={handleChange}
                        >
                          <option value="">-- Select Parent Category (Optional) --</option>
                          <option value="null">-- Root Category (No Parent) --</option>
                          {parentCategories.map(cat => (
                            <option key={cat._id} value={cat._id}>
                              {cat.displayName}
                              {cat.level > 0 && ` (Level ${cat.level})`}
                            </option>
                          ))}
                        </select>
                        <small className="text-muted">
                          Leave empty to create a root category
                        </small>
                      </div>

                      <div className="col-md-6">
                        <div className="card h-100">
                          <div className="card-body">
                            <div className="alert alert-info small mb-0">
                              <FaInfoCircle className="me-2" />
                              <strong>Note:</strong> When you select a parent category, this category will become a subcategory.
                              The hierarchy helps organize your products better.
                            </div>
                          </div>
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
                            <i className="fas fa-plus me-1"></i> Add Attribute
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
                                    <i className="fas fa-trash"></i>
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
                                      <div className="col-12">
                                        <label className="form-label">
                                          Values (comma-separated) <span className="text-danger">*</span>
                                        </label>
                                        <input
                                          type="text"
                                          className={`form-control ${errors[`attribute_values_${index}`] ? 'is-invalid' : ''}`}
                                          value={attr.values.join(', ')}
                                          onChange={(e) => handleAttributeValuesChange(index, e.target.value)}
                                          placeholder="e.g., Red, Blue, Green, Black"
                                        />
                                        {errors[`attribute_values_${index}`] && (
                                          <div className="invalid-feedback">
                                            {errors[`attribute_values_${index}`]}
                                          </div>
                                        )}
                                        <small className="text-muted">
                                          Enter values separated by commas. These will appear in a dropdown for products.
                                        </small>
                                      </div>
                                    )}
                                    
                                    {/* Values input for color type */}
                                    {attr.type === 'color' && (
                                      <div className="col-12">
                                        <label className="form-label">Color Values (Optional)</label>
                                        <input
                                          type="text"
                                          className="form-control"
                                          value={attr.values.join(', ')}
                                          onChange={(e) => handleAttributeValuesChange(index, e.target.value)}
                                          placeholder="e.g., Red, Blue, Green, Black"
                                        />
                                        <small className="text-muted">
                                          Optional: Predefined color values. If empty, free text will be allowed.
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
                            <div className="preview-container">
                              <img
                                src={imagePreview}
                                alt="Category preview"
                                className="preview-image rounded"
                                style={{ maxWidth: '200px', maxHeight: '200px' }}
                              />
                              <button
                                type="button"
                                className="btn btn-sm btn-danger remove-btn"
                                onClick={removeImage}
                              >
                                <FaTimes />
                              </button>
                            </div>
                          ) : (
                            <label className="upload-placeholder">
                              <FaUpload size={24} className="mb-2" />
                              <span>Click to upload image</span>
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
                            <div className="preview-container">
                              <img
                                src={iconPreview}
                                alt="Icon preview"
                                className="preview-image rounded"
                                style={{ maxWidth: '200px', maxHeight: '200px' }}
                              />
                              <button
                                type="button"
                                className="btn btn-sm btn-danger remove-btn"
                                onClick={removeIcon}
                              >
                                <FaTimes />
                              </button>
                            </div>
                          ) : (
                            <label className="upload-placeholder">
                              <FaUpload size={24} className="mb-2" />
                              <span>Click to upload icon</span>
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

                      <div className="col-12">
                        <div className="card">
                          <div className="card-header bg-light py-2">
                            <h6 className="mb-0">Media Guidelines</h6>
                          </div>
                          <div className="card-body small">
                            <ul className="mb-0">
                              <li>Image: Used as banner/thumbnail for the category</li>
                              <li>Icon: Small icon for UI elements and mobile displays</li>
                              <li>Use high-quality, relevant images</li>
                              <li>Maintain consistent styling across categories</li>
                              <li>Optimize images for web performance</li>
                            </ul>
                          </div>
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
                            <i className="fas fa-exclamation-circle me-1"></i>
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
                            <i className="fas fa-exclamation-circle me-1"></i>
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

                      <div className="col-md-6">
                        <div className="card h-100">
                          <div className="card-header bg-light py-2">
                            <h6 className="mb-0">
                              <FaInfoCircle className="me-2" />
                              SEO Information
                            </h6>
                          </div>
                          <div className="card-body small">
                            <ul className="list-unstyled mb-0">
                              <li className="mb-2">
                                <strong>Meta Title:</strong> Appears in browser tabs and search results
                              </li>
                              <li className="mb-2">
                                <strong>Meta Description:</strong> Brief summary in search results
                              </li>
                              <li className="mb-2">
                                <strong>Category Name:</strong> Used to auto-generate SEO-friendly URLs
                              </li>
                              <li>
                                <strong>Description:</strong> Used for rich snippets and internal search
                              </li>
                            </ul>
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
                    <i className="fas fa-question-circle me-2"></i>
                    Category {isEditMode ? 'Edit' : 'Creation'} Guide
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
                        <FaFolder className="me-2" /> Basic Information
                      </h6>
                      <ul className="list-unstyled mb-3">
                        <li className="mb-2">
                          <span className="badge bg-primary me-2">1</span>
                          <strong>Category Name:</strong> Required. Should be unique and descriptive
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-info me-2">2</span>
                          <strong>Parent Category:</strong> Optional. Creates hierarchical structure
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-success me-2">3</span>
                          <strong>Description:</strong> Helps customers understand the category
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-warning me-2">4</span>
                          <strong>Sort Order:</strong> Controls display order. Lower = first
                        </li>
                      </ul>
                      
                      <div className="alert alert-warning small py-2">
                        <strong>Parent Category Tips:</strong>
                        <ul className="mb-0 ps-3">
                          <li>Root categories have no parent</li>
                          <li>Subcategories inherit parent attributes</li>
                          <li>Hierarchy helps organize large catalogs</li>
                          <li>Maximum depth is unlimited</li>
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

                  {activeTab === 'seo' && (
                    <>
                      <h6 className="text-primary border-bottom pb-1 mb-2">
                        <FaInfoCircle className="me-2" /> SEO Best Practices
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
                        <li className="mb-2">
                          <strong>Status Settings:</strong>
                          <div className="text-muted small">
                            • Active = visible to customers<br />
                            • Featured = highlighted on site<br />
                            • Inactive = not visible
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
                    </ul>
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

export default AddCategory;