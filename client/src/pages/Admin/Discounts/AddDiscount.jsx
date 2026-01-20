import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import {
  FaSave,
  FaTimes,
  FaHome,
  FaAngleRight,
  FaInfoCircle,
  FaPercent,
  FaCalendarAlt,
  FaRupeeSign,
  FaCalculator,
  FaCheck,
  FaExclamationTriangle,
  FaClock,
  FaCalendarPlus,
  FaCalendarMinus
} from 'react-icons/fa';

const AddDiscount = () => {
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
    type: 'percentage',
    value: '',
    startDate: '',
    endDate: '',
    isActive: true
  });

  // Tab configuration
  const tabs = [
    { id: 'basic', label: 'Discount Details', icon: 'fa-percent' },
    { id: 'schedule', label: 'Schedule & Validation', icon: 'fa-calendar-alt' }
  ];

  useEffect(() => {
    if (isEditMode) {
      fetchDiscount();
    }
  }, [id]);

  useEffect(() => {
    // Validate dates when they change
    if (form.startDate && form.endDate) {
      const start = new Date(form.startDate);
      const end = new Date(form.endDate);
      const now = new Date();
      
      if (start >= end) {
        setErrors(prev => ({ 
          ...prev, 
          dateRange: 'Start date must be before end date' 
        }));
      } else if (end < now) {
        setErrors(prev => ({ 
          ...prev, 
          dateRange: 'End date cannot be in the past' 
        }));
      } else {
        setErrors(prev => ({ ...prev, dateRange: '' }));
      }
    }
  }, [form.startDate, form.endDate]);

  const fetchDiscount = async () => {
    setFetching(true);
    try {
      const res = await axios.get(`http://localhost:8000/api/discounts/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (res.data.success) {
        const discount = res.data.data;
        setForm({
          name: discount.name || '',
          type: discount.type || 'percentage',
          value: discount.value || '',
          startDate: discount.startDate ? new Date(discount.startDate).toISOString().split('T')[0] : '',
          endDate: discount.endDate ? new Date(discount.endDate).toISOString().split('T')[0] : '',
          isActive: discount.isActive ?? true
        });
      }
    } catch (error) {
      console.error('Error fetching discount:', error);
      alert('Failed to fetch discount details.');
    } finally {
      setFetching(false);
    }
  };

  // Validation
  const validateField = (name, value) => {
    let error = '';
    
    switch (name) {
      case 'name':
        if (!value || value.trim() === '') error = 'Discount name is required';
        else if (value.length < 2) error = 'Name must be at least 2 characters';
        else if (value.length > 100) error = 'Name cannot exceed 100 characters';
        break;
      
      case 'value':
        if (!value || value === '') error = 'Value is required';
        else if (isNaN(value) || parseFloat(value) < 0) error = 'Value must be a positive number';
        else if (form.type === 'percentage' && parseFloat(value) > 100) {
          error = 'Percentage value cannot exceed 100%';
        }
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

    // Clear percentage error if switching to fixed
    if (name === 'type' && value === 'fixed' && errors.value?.includes('Percentage')) {
      setErrors(prev => ({ ...prev, value: '' }));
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

  const getFieldClasses = (fieldName) => {
    let classes = 'form-control';
    if (errors[fieldName] && touched[fieldName]) {
      classes += ' is-invalid';
    } else if (!errors[fieldName] && touched[fieldName]) {
      classes += ' is-valid';
    }
    return classes;
  };

  const calculateDuration = () => {
    if (!form.startDate || !form.endDate) return null;
    
    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  };

  const validateForm = () => {
    const newErrors = {};
    const newTouched = {};
    let isValid = true;

    // Required fields
    const requiredFields = ['name', 'value'];
    
    requiredFields.forEach(field => {
      newTouched[field] = true;
      const error = validateField(field, form[field]);
      if (error) {
        newErrors[field] = error;
        isValid = false;
      }
    });

    // Validate date range
    if (form.startDate && form.endDate) {
      const start = new Date(form.startDate);
      const end = new Date(form.endDate);
      const now = new Date();
      
      if (start >= end) {
        newErrors.dateRange = 'Start date must be before end date';
        isValid = false;
      }
      
      if (end < now) {
        newErrors.dateRange = 'End date cannot be in the past';
        isValid = false;
      }
    }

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
      const discountData = {
        name: form.name,
        type: form.type,
        value: parseFloat(form.value),
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        isActive: form.isActive
      };

      let response;
      if (isEditMode) {
        response = await axios.put(
          `http://localhost:8000/api/discounts/${id}`,
          discountData,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
      } else {
        response = await axios.post(
          'http://localhost:8000/api/discounts',
          discountData,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
      }

      if (response.data.success) {
        alert(`Discount ${isEditMode ? 'updated' : 'created'} successfully!`);
        navigate('/dashboard/discounts');
      }
    } catch (error) {
      console.error('Error saving discount:', error);
      
      if (error.response?.data?.message) {
        alert(error.response.data.message);
      } else {
        alert(`Failed to ${isEditMode ? 'update' : 'create'} discount. Please try again.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const pageTitle = isEditMode ? 'Edit Discount' : 'Add New Discount';
  const submitText = isEditMode ? 'Update Discount' : 'Create Discount';

  if (fetching) {
    return (
      <div className="content-area">
        <div className="container-fluid">
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3">Loading discount form...</p>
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
              <Link to="/dashboard/discounts" className="text-decoration-none d-flex align-items-center gap-2">
                <FaAngleRight size={14} className="text-muted" />
                <span>Discounts</span>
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
                          Discount Name <span className="text-danger">*</span>
                        </label>
                        <input
                          type="text"
                          className={getFieldClasses('name')}
                          name="name"
                          value={form.name}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="e.g., Summer Sale, Diwali Discount, Clearance"
                          required
                        />
                        {errors.name && touched.name && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.name}
                          </div>
                        )}
                        <small className="text-muted">
                          Descriptive name for the discount campaign
                        </small>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">
                          Discount Type <span className="text-danger">*</span>
                        </label>
                        <div className="d-flex gap-3">
                          <div className="form-check">
                            <input
                              className="form-check-input"
                              type="radio"
                              name="type"
                              id="typePercentage"
                              value="percentage"
                              checked={form.type === 'percentage'}
                              onChange={handleChange}
                            />
                            <label className="form-check-label" htmlFor="typePercentage">
                              <FaPercent className="me-1" />
                              Percentage (%)
                            </label>
                          </div>
                          <div className="form-check">
                            <input
                              className="form-check-input"
                              type="radio"
                              name="type"
                              id="typeFixed"
                              value="fixed"
                              checked={form.type === 'fixed'}
                              onChange={handleChange}
                            />
                            <label className="form-check-label" htmlFor="typeFixed">
                              <FaRupeeSign className="me-1" />
                              Fixed Amount (₹)
                            </label>
                          </div>
                        </div>
                        <small className="text-muted">
                          Choose whether discount is percentage-based or fixed amount
                        </small>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">
                          Discount Value <span className="text-danger">*</span>
                        </label>
                        <div className="input-group">
                          <span className="input-group-text">
                            {form.type === 'percentage' ? <FaPercent /> : <FaRupeeSign />}
                          </span>
                          <input
                            type="number"
                            className={getFieldClasses('value')}
                            name="value"
                            value={form.value}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder={form.type === 'percentage' ? "e.g., 20" : "e.g., 500"}
                            min="0"
                            max={form.type === 'percentage' ? "100" : undefined}
                            step="0.01"
                            required
                          />
                          {form.type === 'percentage' && (
                            <span className="input-group-text">%</span>
                          )}
                        </div>
                        {errors.value && touched.value && (
                          <div className="invalid-feedback d-block">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.value}
                          </div>
                        )}
                        <small className="text-muted">
                          {form.type === 'percentage' 
                            ? 'Enter percentage value (0-100%)' 
                            : 'Enter fixed amount in ₹'}
                        </small>
                      </div>

                      {/* Value Preview */}
                      <div className="col-md-6">
                        <div className="card h-100">
                          <div className="card-header bg-light py-2">
                            <h6 className="mb-0">
                              <FaCalculator className="me-2" />
                              Value Preview
                            </h6>
                          </div>
                          <div className="card-body">
                            {form.value ? (
                              <div className="text-center">
                                <h3 className={`mb-2 ${form.type === 'percentage' ? 'text-primary' : 'text-success'}`}>
                                  {form.type === 'percentage' ? (
                                    <>{form.value}% OFF</>
                                  ) : (
                                    <>₹{form.value} OFF</>
                                  )}
                                </h3>
                                <small className="text-muted">
                                  Example: A ₹1,000 product would cost{' '}
                                  {form.type === 'percentage' ? (
                                    <>₹{1000 - (1000 * form.value / 100)}</>
                                  ) : (
                                    <>₹{1000 - form.value}</>
                                  )}
                                </small>
                              </div>
                            ) : (
                              <div className="text-center text-muted">
                                Enter a value to see preview
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SCHEDULE TAB */}
                  {activeTab === 'schedule' && (
                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label">
                          <FaCalendarPlus className="me-2" />
                          Start Date (Optional)
                        </label>
                        <div className="input-group">
                          <span className="input-group-text">
                            <FaCalendarAlt />
                          </span>
                          <input
                            type="date"
                            className="form-control"
                            name="startDate"
                            value={form.startDate}
                            onChange={handleChange}
                            min={new Date().toISOString().split('T')[0]}
                          />
                        </div>
                        <small className="text-muted">
                          Leave empty to start immediately
                        </small>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">
                          <FaCalendarMinus className="me-2" />
                          End Date (Optional)
                        </label>
                        <div className="input-group">
                          <span className="input-group-text">
                            <FaCalendarAlt />
                          </span>
                          <input
                            type="date"
                            className="form-control"
                            name="endDate"
                            value={form.endDate}
                            onChange={handleChange}
                            min={form.startDate || new Date().toISOString().split('T')[0]}
                          />
                        </div>
                        <small className="text-muted">
                          Leave empty for no expiration
                        </small>
                      </div>

                      {errors.dateRange && (
                        <div className="col-12">
                          <div className="alert alert-danger py-2">
                            <FaExclamationTriangle className="me-2" />
                            {errors.dateRange}
                          </div>
                        </div>
                      )}

                      {/* Duration Summary */}
                      {form.startDate && form.endDate && (
                        <div className="col-12">
                          <div className="card border-info">
                            <div className="card-header bg-info text-white py-2">
                              <h6 className="mb-0">
                                <FaClock className="me-2" />
                                Duration Summary
                              </h6>
                            </div>
                            <div className="card-body">
                              <div className="row">
                                <div className="col-md-4">
                                  <div className="text-center">
                                    <div className="fw-bold">Start Date</div>
                                    <div className="text-primary">
                                      {new Date(form.startDate).toLocaleDateString('en-IN', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                      })}
                                    </div>
                                  </div>
                                </div>
                                <div className="col-md-4">
                                  <div className="text-center">
                                    <div className="fw-bold">End Date</div>
                                    <div className="text-primary">
                                      {new Date(form.endDate).toLocaleDateString('en-IN', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                      })}
                                    </div>
                                  </div>
                                </div>
                                <div className="col-md-4">
                                  <div className="text-center">
                                    <div className="fw-bold">Total Duration</div>
                                    <div className="text-success" style={{ fontSize: '1.5rem' }}>
                                      {calculateDuration()} days
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="col-md-6">
                        <div className="card h-100">
                          <div className="card-header bg-light py-2">
                            <h6 className="mb-0">
                              <FaCheck className="me-2" />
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
                                  Inactive discounts won't be available for selection
                                </small>
                              </label>
                            </div>

                            <div className="alert alert-warning small py-2">
                              <strong>Note:</strong> Discounts with future start dates will 
                              automatically become active when the date arrives.
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div className="card h-100">
                          <div className="card-header bg-light py-2">
                            <h6 className="mb-0">
                              <FaInfoCircle className="me-2" />
                              Schedule Options
                            </h6>
                          </div>
                          <div className="card-body small">
                            <ul className="list-unstyled mb-0">
                              <li className="mb-2">
                                <strong>No Dates:</strong> Discount is always active
                              </li>
                              <li className="mb-2">
                                <strong>Start Date Only:</strong> Active from start date onwards
                              </li>
                              <li className="mb-2">
                                <strong>End Date Only:</strong> Active until end date
                              </li>
                              <li>
                                <strong>Both Dates:</strong> Active for specific period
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
                          onClick={() => setActiveTab('basic')}
                        >
                          <i className="fas fa-arrow-left me-1"></i> Previous
                        </button>
                      )}
                      {activeTab !== 'schedule' && (
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          onClick={() => setActiveTab('schedule')}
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
                            navigate('/dashboard/discounts');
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
                    Discount Creation Guide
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
                        <FaPercent className="me-2" /> Discount Basics
                      </h6>
                      <ul className="list-unstyled mb-3">
                        <li className="mb-2">
                          <span className="badge bg-primary me-2">1</span>
                          <strong>Discount Name:</strong> Clear, descriptive name for campaigns
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-info me-2">2</span>
                          <strong>Discount Type:</strong>
                          <div className="ms-3">
                            • <strong>Percentage:</strong> e.g., 20% off<br />
                            • <strong>Fixed Amount:</strong> e.g., ₹500 off
                          </div>
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-success me-2">3</span>
                          <strong>Discount Value:</strong>
                          <div className="ms-3">
                            • Percentage: 0-100%<br />
                            • Fixed: Any positive amount
                          </div>
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-warning me-2">4</span>
                          <strong>Preview:</strong> See how discount affects prices
                        </li>
                      </ul>
                    </>
                  )}

                  {activeTab === 'schedule' && (
                    <>
                      <h6 className="text-primary border-bottom pb-1 mb-2">
                        <FaCalendarAlt className="me-2" /> Scheduling & Validity
                      </h6>
                      <div className="mb-3">
                        <div className="alert alert-success small py-2 mb-2">
                          <strong>Date Options:</strong>
                          <ul className="mb-0 ps-3">
                            <li><strong>No dates:</strong> Always active</li>
                            <li><strong>Start date only:</strong> Active from date onwards</li>
                            <li><strong>End date only:</strong> Active until date</li>
                            <li><strong>Both dates:</strong> Specific time period</li>
                          </ul>
                        </div>
                        
                        <div className="alert alert-warning small py-2">
                          <strong>Important Notes:</strong>
                          <ul className="mb-0 ps-3">
                            <li>Start date cannot be after end date</li>
                            <li>End date cannot be in the past</li>
                            <li>Leave both empty for permanent discount</li>
                            <li>System automatically manages active status</li>
                          </ul>
                        </div>
                      </div>
                    </>
                  )}
                  
                  <div className="alert alert-info small mt-3 py-2">
                    <h6 className="mb-1">
                      <FaInfoCircle className="me-1" /> Best Practices
                    </h6>
                    <ul className="mb-0 ps-3">
                      <li>Use clear, campaign-specific names</li>
                      <li>For sales, set appropriate start/end dates</li>
                      <li>Percentage discounts are better for variable prices</li>
                      <li>Fixed discounts work well for clearance items</li>
                      <li>Test discounts before making them public</li>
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

export default AddDiscount;