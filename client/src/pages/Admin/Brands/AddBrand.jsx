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
  FaGlobe,
  FaFlag,
  FaInfoCircle,
  FaStar,
  FaImage,
  FaSearch,
  FaCog,
  FaTrash,
  FaExclamationCircle,
  FaLightbulb,
  FaChevronRight,
  FaPlus,
  FaBox,
  FaCheckCircle,
  FaSpinner,
  FaEye,
  FaEyeSlash,
  FaArrowLeft,
  FaArrowRight,
  FaEdit,
  FaPlusCircle
} from 'react-icons/fa';

const AddBrand = () => {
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
    website: '',
    countryOfOrigin: '',
    isFeatured: false,
    isActive: true,
    metaTitle: '',
    metaDescription: '',
    sortOrder: 0
  });

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');

  // Tab configuration
  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: FaInfoCircle },
    { id: 'media', label: 'Brand Media', icon: FaImage },
    { id: 'seo', label: 'SEO & Settings', icon: FaCog }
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

  /* ================= FETCH BRAND FOR EDIT ================= */
  useEffect(() => {
    if (isEditMode) {
      fetchBrand();
    }
  }, [id]);

  const fetchBrand = async () => {
    setFetching(true);
    try {
      const res = await axios.get(`http://localhost:8000/api/brands/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (res.data.success) {
        const brand = res.data.data;
        
        setForm({
          name: brand.name || '',
          description: brand.description || '',
          website: brand.website || '',
          countryOfOrigin: brand.countryOfOrigin || '',
          isFeatured: brand.isFeatured || false,
          isActive: brand.isActive ?? true,
          metaTitle: brand.metaTitle || '',
          metaDescription: brand.metaDescription || '',
          sortOrder: brand.sortOrder || 0
        });
        
        // Set image previews
        if (brand.logo) {
          setLogoPreview(`http://localhost:8000${brand.logo}`);
        }
        if (brand.bannerImage) {
          setBannerPreview(`http://localhost:8000${brand.bannerImage}`);
        }
        
        showToast.success('Brand data loaded successfully!');
      }
    } catch (error) {
      console.error('Error fetching brand:', error);
      showToast.error('Failed to fetch brand details. Please try again.');
    } finally {
      setFetching(false);
    }
  };

  /* ================= VALIDATION ================= */
  useEffect(() => {
    // Auto-fill meta title if empty
    if (!form.metaTitle && form.name) {
      setForm(prev => ({
        ...prev,
        metaTitle: form.name.substring(0, 70)
      }));
    }
  }, [form.name]);

  const validateField = (name, value) => {
    let error = '';
    
    switch (name) {
      case 'name':
        if (!value || value.trim() === '') error = 'Brand name is required';
        else if (value.length < 2) error = 'Brand name must be at least 2 characters';
        else if (value.length > 100) error = 'Brand name cannot exceed 100 characters';
        break;
      
      case 'sortOrder':
        if (value !== '' && (isNaN(value) || parseInt(value) < 0)) {
          error = 'Sort order must be a positive number';
        }
        break;
      
      case 'website':
        if (value && !/^https?:\/\/.+/.test(value)) {
          error = 'Please enter a valid URL (http:// or https://)';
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

  /* ================= IMAGE HANDLERS ================= */
  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      showToast.error('Please upload a valid image file (JPEG, PNG, WebP, or SVG)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast.error('Logo file size should be less than 5MB');
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    showToast.success('Logo uploaded successfully!');
  };

  const handleBannerUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showToast.error('Please upload a valid image file (JPEG, PNG, or WebP)');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast.error('Banner file size should be less than 10MB');
      return;
    }

    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
    showToast.success('Banner uploaded successfully!');
  };

  const removeLogo = () => {
    if (logoPreview && logoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreview);
    }
    setLogoFile(null);
    setLogoPreview('');
    showToast.info('Logo removed');
  };

  const removeBanner = () => {
    if (bannerPreview && bannerPreview.startsWith('blob:')) {
      URL.revokeObjectURL(bannerPreview);
    }
    setBannerFile(null);
    setBannerPreview('');
    showToast.info('Banner removed');
  };

  /* ================= FORM VALIDATION ================= */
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

    // Check if at least one image is provided (only for new brands)
    if (!isEditMode && !logoFile && !logoPreview) {
      newErrors.logo = 'Brand logo is required';
      isValid = false;
    }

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
      
      // Append files
      if (logoFile) {
        formData.append('logo', logoFile);
      }
      
      if (bannerFile) {
        formData.append('bannerImage', bannerFile);
      }

      const endpoint = isEditMode 
        ? `http://localhost:8000/api/brands/${id}`
        : 'http://localhost:8000/api/brands';
      
      const method = isEditMode ? 'put' : 'post';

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
        showToast.success(`Brand ${isEditMode ? 'updated' : 'created'} successfully!`);
        setTimeout(() => {
          navigate('/dashboard/brands');
        }, 1500);
      } else {
        throw new Error(response.data.message || 'Operation failed');
      }
    } catch (error) {
      console.error('Error saving brand:', error);
      
      if (error.response?.data?.message) {
        showToast.error(error.response.data.message);
      } else if (error.response?.data?.error) {
        showToast.error(error.response.data.error);
      } else {
        showToast.error(`Failed to ${isEditMode ? 'update' : 'create'} brand. Please try again.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const pageTitle = isEditMode ? 'Edit Brand' : 'Add New Brand';
  const submitText = isEditMode ? 'Update Brand' : 'Create Brand';

  if (fetching) {
    return (
      <div className="content-area">
        <div className="container-fluid">
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3">Loading brand form...</p>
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
                <Link to="/dashboard/brands" className="text-decoration-none d-flex align-items-center gap-2">
                  <FaAngleRight size={14} className="text-muted" />
                  <span>Brands</span>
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
                  <h5 className="mb-0">
                    {isEditMode ? <FaEdit className="me-2" /> : <FaPlusCircle className="me-2" />}
                    {pageTitle}
                  </h5>
                  <button 
                    type="button" 
                    className="btn btn-outline-info btn-sm"
                    onClick={() => setShowHelp(!showHelp)}
                  >
                    {showHelp ? (
                      <>
                        <FaEyeSlash className="me-1" /> Hide Help
                      </>
                    ) : (
                      <>
                        <FaEye className="me-1" /> Show Help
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
                            Brand Name <span className="text-danger">*</span>
                          </label>
                          <input
                            type="text"
                            className={getFieldClasses('name')}
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="e.g., Apple, Nike, Samsung"
                            required
                          />
                          {errors.name && touched.name && (
                            <div className="invalid-feedback d-block">
                              <FaExclamationCircle className="me-1" />
                              {errors.name}
                            </div>
                          )}
                          <small className="text-muted">
                            Choose a unique and descriptive brand name.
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
                            placeholder="Enter brand description..."
                          />
                          <small className="text-muted">
                            A detailed description of the brand, its history, and products.
                          </small>
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Website URL</label>
                          <div className="input-group">
                            <span className="input-group-text">
                              <FaGlobe />
                            </span>
                            <input
                              type="text"
                              className={getFieldClasses('website')}
                              name="website"
                              value={form.website}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              placeholder="https://www.example.com"
                            />
                          </div>
                          {errors.website && touched.website && (
                            <div className="invalid-feedback d-block">
                              <FaExclamationCircle className="me-1" />
                              {errors.website}
                            </div>
                          )}
                          <small className="text-muted">
                            Official brand website (optional).
                          </small>
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Country of Origin</label>
                          <div className="input-group">
                            <span className="input-group-text">
                              <FaFlag />
                            </span>
                            <input
                              type="text"
                              className="form-control"
                              name="countryOfOrigin"
                              value={form.countryOfOrigin}
                              onChange={handleChange}
                              placeholder="e.g., United States"
                            />
                          </div>
                          <small className="text-muted">
                            Country where the brand originates (optional).
                          </small>
                        </div>
                      </div>
                    )}

                    {/* MEDIA TAB */}
                    {activeTab === 'media' && (
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label">
                            Brand Logo {!isEditMode && <span className="text-danger">*</span>}
                          </label>
                          <small className="text-muted d-block mb-2">
                            Recommended: 300×300px, PNG or SVG format. Max 5MB.
                          </small>
                          
                          <div className="upload-area mb-3">
                            {logoPreview ? (
                              <div className="preview-container position-relative d-inline-block">
                                <img
                                  src={logoPreview}
                                  alt="Logo preview"
                                  className="preview-image rounded"
                                  style={{ maxWidth: '200px', maxHeight: '200px' }}
                                />
                                <button
                                  type="button"
                                  className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1"
                                  onClick={removeLogo}
                                  style={{ zIndex: 1 }}
                                >
                                  <FaTimes />
                                </button>
                              </div>
                            ) : (
                              <label className="upload-placeholder border rounded p-4 text-center d-block cursor-pointer">
                                <FaUpload size={24} className="mb-2 text-muted" />
                                <span className="d-block text-muted">Click to upload logo</span>
                                <input
                                  type="file"
                                  className="d-none"
                                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                                  onChange={handleLogoUpload}
                                />
                              </label>
                            )}
                          </div>
                          
                          {errors.logo && (
                            <div className="invalid-feedback d-block">
                              <FaExclamationCircle className="me-1" />
                              {errors.logo}
                            </div>
                          )}
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Banner Image (Optional)</label>
                          <small className="text-muted d-block mb-2">
                            Recommended: 1200×300px, JPG or PNG format. Max 10MB.
                          </small>
                          
                          <div className="upload-area mb-3">
                            {bannerPreview ? (
                              <div className="preview-container position-relative d-inline-block">
                                <img
                                  src={bannerPreview}
                                  alt="Banner preview"
                                  className="preview-image rounded"
                                  style={{ maxWidth: '300px', maxHeight: '150px' }}
                                />
                                <button
                                  type="button"
                                  className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1"
                                  onClick={removeBanner}
                                  style={{ zIndex: 1 }}
                                >
                                  <FaTimes />
                                </button>
                              </div>
                            ) : (
                              <label className="upload-placeholder border rounded p-4 text-center d-block cursor-pointer">
                                <FaImage size={24} className="mb-2 text-muted" />
                                <span className="d-block text-muted">Click to upload banner</span>
                                <input
                                  type="file"
                                  className="d-none"
                                  accept="image/jpeg,image/png,image/webp"
                                  onChange={handleBannerUpload}
                                />
                              </label>
                            )}
                          </div>
                        </div>

                        <div className="col-12">
                          <div className="card border-warning">
                            <div className="card-header bg-warning bg-opacity-10">
                              <h6 className="mb-0">
                                <FaInfoCircle className="me-2" />
                                Image Guidelines
                              </h6>
                            </div>
                            <div className="card-body">
                              <div className="row">
                                <div className="col-md-6">
                                  <h6>Logo Requirements:</h6>
                                  <ul className="small text-muted">
                                    <li>Square aspect ratio (1:1)</li>
                                    <li>Transparent background preferred</li>
                                    <li>High resolution (min 300×300px)</li>
                                    <li>Formats: PNG, JPG, WebP, SVG</li>
                                  </ul>
                                </div>
                                <div className="col-md-6">
                                  <h6>Banner Requirements:</h6>
                                  <ul className="small text-muted">
                                    <li>Wide format (4:1 ratio)</li>
                                    <li>High-quality brand imagery</li>
                                    <li>Optimized for web</li>
                                    <li>Formats: PNG, JPG, WebP</li>
                                  </ul>
                                </div>
                              </div>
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
                                    Inactive brands won't be shown to customers.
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
                                    Featured Brand
                                  </strong>
                                  <small className="text-muted d-block">
                                    Featured brands will be highlighted on the website.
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
                                <FaSearch className="me-2" />
                                SEO Tips
                              </h6>
                            </div>
                            <div className="card-body">
                              <ul className="list-unstyled small">
                                <li className="mb-2">
                                  <strong>Meta Title:</strong>
                                  <div className="text-muted">
                                    • Include brand name and keywords<br />
                                    • Keep under 60 characters<br />
                                    • Make it compelling
                                  </div>
                                </li>
                                <li>
                                  <strong>Meta Description:</strong>
                                  <div className="text-muted">
                                    • Summarize brand value<br />
                                    • Include keywords naturally<br />
                                    • Encourage clicks
                                  </div>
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
                            <FaArrowLeft className="me-1" /> Previous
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
                            Next <FaArrowRight className="ms-1" />
                          </button>
                        )}
                      </div>
                      
                      <div>
                        <button
                          type="button"
                          className="btn btn-outline-secondary me-2"
                          onClick={() => {
                            if (window.confirm('Are you sure? All unsaved changes will be lost.')) {
                              navigate('/dashboard/brands');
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
                      Brand {isEditMode ? 'Edit' : 'Creation'} Guide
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
                          <FaInfoCircle className="me-2" /> Brand Information
                        </h6>
                        <ul className="list-unstyled mb-3">
                          <li className="mb-2">
                            <span className="badge bg-primary me-2">1</span>
                            <strong>Brand Name:</strong> Should be unique and descriptive
                          </li>
                          <li className="mb-2">
                            <span className="badge bg-info me-2">2</span>
                            <strong>Description:</strong> Detailed info about brand history and products
                          </li>
                          <li className="mb-2">
                            <span className="badge bg-success me-2">3</span>
                            <strong>Website:</strong> Official brand website (optional)
                          </li>
                          <li className="mb-2">
                            <span className="badge bg-warning me-2">4</span>
                            <strong>Country:</strong> Origin country (optional)
                          </li>
                        </ul>
                        
                        <div className="alert alert-warning small mb-0 py-2">
                          <h6 className="mb-1">
                            <FaExclamationCircle className="me-1" /> Important
                          </h6>
                          <ul className="mb-0 ps-3">
                            <li>Brand name is required and should be unique</li>
                            <li>Description helps with SEO and customer understanding</li>
                            <li>Website URL must start with http:// or https://</li>
                          </ul>
                        </div>
                      </>
                    )}

                    {activeTab === 'media' && (
                      <>
                        <h6 className="text-primary border-bottom pb-1 mb-2">
                          <FaImage className="me-2" /> Brand Media
                        </h6>
                        <div className="mb-3">
                          <div className="alert alert-info small py-2 mb-2">
                            <strong>Logo Requirements:</strong>
                            <ul className="mb-0 ps-3">
                              <li>Square format (300×300px recommended)</li>
                              <li>Transparent background preferred</li>
                              <li>Max 5MB file size</li>
                              <li>Formats: PNG, JPG, WebP, SVG</li>
                            </ul>
                          </div>
                          
                          <div className="alert alert-warning small py-2">
                            <strong>Banner Guidelines:</strong>
                            <ul className="mb-0 ps-3">
                              <li>Wide format (1200×300px recommended)</li>
                              <li>High-quality brand imagery</li>
                              <li>Max 10MB file size</li>
                              <li>Formats: PNG, JPG, WebP</li>
                              <li>Used on brand pages and promotions</li>
                            </ul>
                          </div>
                        </div>
                      </>
                    )}

                    {activeTab === 'seo' && (
                      <>
                        <h6 className="text-primary border-bottom pb-1 mb-2">
                          <FaSearch className="me-2" /> SEO Optimization
                        </h6>
                        <ul className="list-unstyled mb-3">
                          <li className="mb-2">
                            <strong>Meta Title:</strong>
                            <div className="text-muted small">
                              • Appears in search results<br />
                              • Keep under 60 characters<br />
                              • Include brand name and keywords
                            </div>
                          </li>
                          <li className="mb-2">
                            <strong>Meta Description:</strong>
                            <div className="text-muted small">
                              • Brief summary for search results<br />
                              • Keep under 160 characters<br />
                              • Make it compelling to click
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
                        <li>Logo is required for new brands</li>
                        <li>Use consistent branding across all media</li>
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

export default AddBrand;