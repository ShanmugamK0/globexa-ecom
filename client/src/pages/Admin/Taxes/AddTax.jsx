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
  FaInfoCircle,
  FaPercentage,
  FaCalculator,
  FaCheck,
  FaExclamationTriangle,
  FaShieldAlt,
  FaBalanceScale,
  FaTrash,
  FaEdit
} from 'react-icons/fa';

const AddTax = () => {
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
    rate: '',
    cgst: '',
    sgst: '',
    igst: '',
    isActive: true
  });

  const [calculatedFields, setCalculatedFields] = useState({
    totalStateTax: 0,
    isCgstSgstEqual: true,
    isStateIgstEqual: true
  });

  // Tab configuration
  const tabs = [
    { id: 'basic', label: 'Tax Details', icon: FaPercentage },
    { id: 'validation', label: 'Validation & Rules', icon: FaShieldAlt }
  ];

  useEffect(() => {
    if (isEditMode) {
      fetchTax();
    }
  }, [id]);

  useEffect(() => {
    // Calculate derived fields when form values change
    const cgst = parseFloat(form.cgst) || 0;
    const sgst = parseFloat(form.sgst) || 0;
    const igst = parseFloat(form.igst) || 0;
    
    const totalStateTax = cgst + sgst;
    const isCgstSgstEqual = Math.abs(cgst - sgst) < 0.01;
    const isStateIgstEqual = Math.abs(totalStateTax - igst) < 0.01;

    setCalculatedFields({
      totalStateTax,
      isCgstSgstEqual,
      isStateIgstEqual
    });
  }, [form.cgst, form.sgst, form.igst]);

  const fetchTax = async () => {
    setFetching(true);
    try {
      const res = await axios.get(`http://localhost:8000/api/taxes/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (res.data.success) {
        const tax = res.data.data;
        setForm({
          name: tax.name || '',
          rate: tax.rate || '',
          cgst: tax.cgst || '',
          sgst: tax.sgst || '',
          igst: tax.igst || '',
          isActive: tax.isActive ?? true
        });
        toast.success('Tax data loaded successfully!', {
          position: "top-right",
          autoClose: 2000,
        });
      }
    } catch (error) {
      console.error('Error fetching tax:', error);
      toast.error('Failed to fetch tax details. Please try again.', {
        position: "top-right",
        autoClose: 3000,
      });
    } finally {
      setFetching(false);
    }
  };

  // Validation
  const validateField = (name, value) => {
    let error = '';
    
    switch (name) {
      case 'name':
        if (!value || value.trim() === '') error = 'Tax name is required';
        else if (value.length < 2) error = 'Tax name must be at least 2 characters';
        else if (value.length > 100) error = 'Tax name cannot exceed 100 characters';
        break;
      
      case 'rate':
        if (!value || value === '') error = 'Total tax rate is required';
        else if (isNaN(value) || parseFloat(value) < 0) error = 'Rate must be a positive number';
        else if (parseFloat(value) > 100) error = 'Rate cannot exceed 100%';
        break;
      
      case 'cgst':
      case 'sgst':
      case 'igst':
        if (!value || value === '') error = 'This field is required';
        else if (isNaN(value) || parseFloat(value) < 0) error = 'Must be a positive number';
        else if (parseFloat(value) > 100) error = 'Cannot exceed 100%';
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

    // Auto-calculate related fields
    if (name === 'rate' && newValue !== '') {
      const rate = parseFloat(newValue);
      const halfRate = (rate / 2).toFixed(2);
      
      setForm(prev => ({
        ...prev,
        cgst: halfRate,
        sgst: halfRate,
        igst: rate.toFixed(2)
      }));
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

  const validateForm = () => {
    const newErrors = {};
    const newTouched = {};
    let isValid = true;

    // Required fields
    const requiredFields = ['name', 'rate', 'cgst', 'sgst', 'igst'];
    
    requiredFields.forEach(field => {
      newTouched[field] = true;
      const error = validateField(field, form[field]);
      if (error) {
        newErrors[field] = error;
        isValid = false;
      }
    });

    // Validate GST rules
    const cgst = parseFloat(form.cgst) || 0;
    const sgst = parseFloat(form.sgst) || 0;
    const igst = parseFloat(form.igst) || 0;
    const totalStateTax = cgst + sgst;

    if (Math.abs(cgst - sgst) > 0.01) {
      newErrors.gstRule = 'CGST and SGST must be equal as per Indian GST rules';
      isValid = false;
    }

    if (Math.abs(totalStateTax - igst) > 0.01) {
      newErrors.gstRule = 'CGST + SGST must equal IGST';
      isValid = false;
    }

    setErrors(newErrors);
    setTouched(prev => ({ ...prev, ...newTouched }));
    
    return isValid;
  };

  const showValidationErrors = () => {
    if (Object.keys(errors).some(key => errors[key])) {
      toast.error(
        <div>
          <div className="fw-bold">Please fix the following errors:</div>
          <ul className="mb-0 mt-1 ps-3">
            {Object.entries(errors).map(([field, error]) => 
              error && <li key={field}>{error}</li>
            )}
          </ul>
        </div>,
        {
          position: "top-center",
          autoClose: 5000,
          closeOnClick: false,
          draggable: false,
        }
      );
    }
  };

  const handleCancel = () => {
    const confirmToastId = toast.info(
      <div>
        <div className="fw-bold">Confirm Cancel</div>
        <div>Are you sure you want to cancel? All unsaved changes will be lost.</div>
        <div className="mt-3 d-flex gap-2">
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => {
              toast.dismiss(confirmToastId);
              navigate('/dashboard/taxes');
            }}
          >
            Yes, Cancel
          </button>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => toast.dismiss(confirmToastId)}
          >
            Continue Editing
          </button>
        </div>
      </div>,
      {
        position: "top-center",
        autoClose: false,
        closeOnClick: false,
        draggable: false,
        closeButton: false,
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      showValidationErrors();
      const firstErrorField = document.querySelector('.is-invalid');
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstErrorField.focus();
      }
      return;
    }

    setLoading(true);
    try {
      const taxData = {
        name: form.name,
        rate: parseFloat(form.rate),
        cgst: parseFloat(form.cgst),
        sgst: parseFloat(form.sgst),
        igst: parseFloat(form.igst),
        isActive: form.isActive
      };

      const savePromise = isEditMode
        ? axios.put(`http://localhost:8000/api/taxes/${id}`, taxData, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
          })
        : axios.post('http://localhost:8000/api/taxes', taxData, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
          });

      toast.promise(
        savePromise,
        {
          pending: {
            render: `${isEditMode ? 'Updating' : 'Creating'} tax slab...`,
            position: "top-right",
          },
          success: {
            render: `Tax "${form.name}" ${isEditMode ? 'updated' : 'created'} successfully!`,
            type: "success",
            position: "top-right",
            autoClose: 3000,
            icon: '✅',
            onClose: () => {
              navigate('/dashboard/taxes');
            }
          },
          error: {
            render({ data }) {
              const errorMsg = data?.response?.data?.message || 
                             data?.response?.data?.error ||
                             `Failed to ${isEditMode ? 'update' : 'create'} tax. Please try again.`;
              return (
                <div>
                  <div className="fw-bold">Error!</div>
                  <div>{errorMsg}</div>
                </div>
              );
            },
            type: "error",
            position: "top-right",
            autoClose: 5000,
            icon: '❌'
          }
        }
      );

    } catch (error) {
      console.error('Error saving tax:', error);
      // Error is handled in toast.promise
    } finally {
      setLoading(false);
    }
  };

  const pageTitle = isEditMode ? 'Edit Tax Slab' : 'Add New Tax Slab';
  const submitText = isEditMode ? 'Update Tax' : 'Create Tax';

  if (fetching) {
    return (
      <div className="content-area">
        <div className="container-fluid">
          <ToastContainer />
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3">Loading tax form...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="content-area" style={{ overflow: 'auto' }}>
      <div className="container-fluid">
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />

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
              <Link to="/dashboard/taxes" className="text-decoration-none d-flex align-items-center gap-2">
                <FaAngleRight size={14} className="text-muted" />
                <span>Taxes</span>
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
                        <tab.icon className="me-1" />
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
                    <FaExclamationTriangle className="me-2" />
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
                          Tax Name <span className="text-danger">*</span>
                        </label>
                        <input
                          type="text"
                          className={getFieldClasses('name')}
                          name="name"
                          value={form.name}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          placeholder="e.g., GST 5%, GST 12%, GST 18%"
                          required
                        />
                        {errors.name && touched.name && (
                          <div className="invalid-feedback d-block">
                            <FaExclamationTriangle className="me-1" />
                            {errors.name}
                          </div>
                        )}
                        <small className="text-muted">
                          Descriptive name for the tax slab
                        </small>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">
                          Total Tax Rate (%) <span className="text-danger">*</span>
                        </label>
                        <div className="input-group">
                          <input
                            type="number"
                            className={getFieldClasses('rate')}
                            name="rate"
                            value={form.rate}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="e.g., 18.00"
                            min="0"
                            max="100"
                            step="0.01"
                            required
                          />
                          <span className="input-group-text">%</span>
                        </div>
                        {errors.rate && touched.rate && (
                          <div className="invalid-feedback d-block">
                            <FaExclamationTriangle className="me-1" />
                            {errors.rate}
                          </div>
                        )}
                        <small className="text-muted">
                          Total tax rate. CGST & SGST will be auto-calculated as half of this.
                        </small>
                      </div>

                      <div className="col-md-4">
                        <label className="form-label">
                          CGST (%) <span className="text-danger">*</span>
                        </label>
                        <div className="input-group">
                          <input
                            type="number"
                            className={getFieldClasses('cgst')}
                            name="cgst"
                            value={form.cgst}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="e.g., 9.00"
                            min="0"
                            max="100"
                            step="0.01"
                            required
                          />
                          <span className="input-group-text">%</span>
                        </div>
                        {errors.cgst && touched.cgst && (
                          <div className="invalid-feedback d-block">
                            <FaExclamationTriangle className="me-1" />
                            {errors.cgst}
                          </div>
                        )}
                        <small className="text-muted">
                          Central GST (for intra-state)
                        </small>
                      </div>

                      <div className="col-md-4">
                        <label className="form-label">
                          SGST (%) <span className="text-danger">*</span>
                        </label>
                        <div className="input-group">
                          <input
                            type="number"
                            className={getFieldClasses('sgst')}
                            name="sgst"
                            value={form.sgst}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="e.g., 9.00"
                            min="0"
                            max="100"
                            step="0.01"
                            required
                          />
                          <span className="input-group-text">%</span>
                        </div>
                        {errors.sgst && touched.sgst && (
                          <div className="invalid-feedback d-block">
                            <FaExclamationTriangle className="me-1" />
                            {errors.sgst}
                          </div>
                        )}
                        <small className="text-muted">
                          State GST (for intra-state)
                        </small>
                      </div>

                      <div className="col-md-4">
                        <label className="form-label">
                          IGST (%) <span className="text-danger">*</span>
                        </label>
                        <div className="input-group">
                          <input
                            type="number"
                            className={getFieldClasses('igst')}
                            name="igst"
                            value={form.igst}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            placeholder="e.g., 18.00"
                            min="0"
                            max="100"
                            step="0.01"
                            required
                          />
                          <span className="input-group-text">%</span>
                        </div>
                        {errors.igst && touched.igst && (
                          <div className="invalid-feedback d-block">
                            <FaExclamationTriangle className="me-1" />
                            {errors.igst}
                          </div>
                        )}
                        <small className="text-muted">
                          Integrated GST (for inter-state)
                        </small>
                      </div>

                      {/* Calculation Summary */}
                      <div className="col-12 mt-3">
                        <div className="card border-info">
                          <div className="card-header bg-info text-white py-2">
                            <h6 className="mb-0">
                              <FaCalculator className="me-2" />
                              Calculation Summary
                            </h6>
                          </div>
                          <div className="card-body">
                            <div className="row">
                              <div className="col-md-4">
                                <div className="d-flex justify-content-between mb-2">
                                  <span>CGST:</span>
                                  <strong className={calculatedFields.isCgstSgstEqual ? 'text-success' : 'text-danger'}>
                                    {form.cgst || 0}%
                                    {!calculatedFields.isCgstSgstEqual && <FaExclamationTriangle className="ms-1" />}
                                  </strong>
                                </div>
                              </div>
                              <div className="col-md-4">
                                <div className="d-flex justify-content-between mb-2">
                                  <span>SGST:</span>
                                  <strong className={calculatedFields.isCgstSgstEqual ? 'text-success' : 'text-danger'}>
                                    {form.sgst || 0}%
                                    {!calculatedFields.isCgstSgstEqual && <FaExclamationTriangle className="ms-1" />}
                                  </strong>
                                </div>
                              </div>
                              <div className="col-md-4">
                                <div className="d-flex justify-content-between mb-2">
                                  <span>CGST + SGST:</span>
                                  <strong className={calculatedFields.isStateIgstEqual ? 'text-success' : 'text-danger'}>
                                    {calculatedFields.totalStateTax.toFixed(2)}%
                                    {!calculatedFields.isStateIgstEqual && <FaExclamationTriangle className="ms-1" />}
                                  </strong>
                                </div>
                              </div>
                              <div className="col-md-6">
                                <div className="d-flex justify-content-between mb-2">
                                  <span>IGST:</span>
                                  <strong className={calculatedFields.isStateIgstEqual ? 'text-success' : 'text-danger'}>
                                    {form.igst || 0}%
                                    {!calculatedFields.isStateIgstEqual && <FaExclamationTriangle className="ms-1" />}
                                  </strong>
                                </div>
                              </div>
                              <div className="col-md-6">
                                <div className="d-flex justify-content-between mb-2">
                                  <span>Total Tax Rate:</span>
                                  <strong className="text-primary">
                                    {form.rate || 0}%
                                  </strong>
                                </div>
                              </div>
                            </div>
                            
                            {(!calculatedFields.isCgstSgstEqual || !calculatedFields.isStateIgstEqual) && (
                              <div className="alert alert-warning mt-2 py-2 mb-0">
                                <FaExclamationTriangle className="me-2" />
                                <strong>Validation Issues:</strong>
                                {!calculatedFields.isCgstSgstEqual && <div>• CGST and SGST must be equal</div>}
                                {!calculatedFields.isStateIgstEqual && <div>• CGST + SGST must equal IGST</div>}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* VALIDATION TAB */}
                  {activeTab === 'validation' && (
                    <div className="row g-3">
                      <div className="col-12">
                        <div className="card">
                          <div className="card-header bg-light py-2">
                            <h6 className="mb-0">
                              <FaShieldAlt className="me-2" />
                              GST Validation Rules
                            </h6>
                          </div>
                          <div className="card-body">
                            <div className="alert alert-info">
                              <h6 className="alert-heading">
                                <FaInfoCircle className="me-2" />
                                Indian GST Rules
                              </h6>
                              <ul className="mb-0">
                                <li>CGST (Central GST) and SGST (State GST) must always be equal</li>
                                <li>CGST + SGST must equal IGST (Integrated GST)</li>
                                <li>Total Tax Rate = CGST + SGST = IGST</li>
                                <li>For example: 18% GST = 9% CGST + 9% SGST = 18% IGST</li>
                              </ul>
                            </div>

                            {errors.gstRule && (
                              <div className="alert alert-danger">
                                <FaExclamationTriangle className="me-2" />
                                {errors.gstRule}
                              </div>
                            )}

                            <div className="row mt-3">
                              <div className="col-md-6">
                                <div className="card h-100">
                                  <div className="card-header bg-light py-2">
                                    <h6 className="mb-0">Intra-State (Within State)</h6>
                                  </div>
                                  <div className="card-body">
                                    <div className="text-center mb-3">
                                      <h1 className="text-primary">{form.rate || 0}%</h1>
                                      <div className="text-muted">Total Tax</div>
                                    </div>
                                    <div className="d-flex justify-content-between">
                                      <div className="text-center">
                                        <div className="fw-bold">{form.cgst || 0}%</div>
                                        <div className="text-muted small">CGST</div>
                                      </div>
                                      <div className="text-center">
                                        <div className="fw-bold">+</div>
                                      </div>
                                      <div className="text-center">
                                        <div className="fw-bold">{form.sgst || 0}%</div>
                                        <div className="text-muted small">SGST</div>
                                      </div>
                                      <div className="text-center">
                                        <div className="fw-bold">=</div>
                                      </div>
                                      <div className="text-center">
                                        <div className="fw-bold">{calculatedFields.totalStateTax.toFixed(2)}%</div>
                                        <div className="text-muted small">Total</div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="col-md-6">
                                <div className="card h-100">
                                  <div className="card-header bg-light py-2">
                                    <h6 className="mb-0">Inter-State (Between States)</h6>
                                  </div>
                                  <div className="card-body">
                                    <div className="text-center mb-3">
                                      <h1 className="text-primary">{form.rate || 0}%</h1>
                                      <div className="text-muted">Total Tax</div>
                                    </div>
                                    <div className="d-flex justify-content-center">
                                      <div className="text-center">
                                        <div className="fw-bold">{form.igst || 0}%</div>
                                        <div className="text-muted small">IGST</div>
                                      </div>
                                    </div>
                                    <div className="text-center mt-3">
                                      <small className="text-muted">
                                        IGST = CGST + SGST
                                      </small>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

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
                                  Inactive taxes won't be available for products
                                </small>
                              </label>
                            </div>

                            <div className="alert alert-warning small py-2">
                              <strong>Note:</strong> Deactivating a tax will remove it from 
                              dropdown selections but won't affect existing products using it.
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div className="card h-100">
                          <div className="card-header bg-light py-2">
                            <h6 className="mb-0">
                              <FaBalanceScale className="me-2" />
                              Common Tax Rates
                            </h6>
                          </div>
                          <div className="card-body small">
                            <ul className="list-unstyled mb-0">
                              <li className="mb-2">
                                <strong>5% GST:</strong> 2.5% CGST + 2.5% SGST = 5% IGST
                              </li>
                              <li className="mb-2">
                                <strong>12% GST:</strong> 6% CGST + 6% SGST = 12% IGST
                              </li>
                              <li className="mb-2">
                                <strong>18% GST:</strong> 9% CGST + 9% SGST = 18% IGST
                              </li>
                              <li className="mb-2">
                                <strong>28% GST:</strong> 14% CGST + 14% SGST = 28% IGST
                              </li>
                              <li>
                                <strong>0% GST:</strong> 0% CGST + 0% SGST = 0% IGST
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
                          <FaTimes className="me-1" /> Previous
                        </button>
                      )}
                      {activeTab !== 'validation' && (
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          onClick={() => setActiveTab('validation')}
                        >
                          Next <FaAngleRight className="ms-1" />
                        </button>
                      )}
                    </div>
                    
                    <div>
                      <button
                        type="button"
                        className="btn btn-outline-secondary me-2"
                        onClick={handleCancel}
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
                    Tax Management Guide
                  </h6>
                </div>
                <div className="card-body small" style={{ maxHeight: 'calc(100vh - 150px)', overflowY: 'auto' }}>
                  
                  <div className="alert alert-info py-2 mb-3">
                    <FaInfoCircle className="me-2" />
                    <strong>Current Tab:</strong> {tabs.find(t => t.id === activeTab)?.label}
                  </div>

                  {activeTab === 'basic' && (
                    <>
                      <h6 className="text-primary border-bottom pb-1 mb-2">
                        <FaPercentage className="me-2" /> Tax Details
                      </h6>
                      <ul className="list-unstyled mb-3">
                        <li className="mb-2">
                          <span className="badge bg-primary me-2">1</span>
                          <strong>Tax Name:</strong> Descriptive name like "GST 18%"
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-info me-2">2</span>
                          <strong>Total Rate:</strong> Entering this auto-calculates CGST/SGST
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-success me-2">3</span>
                          <strong>CGST/SGST:</strong> Automatically set to half of total rate
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-warning me-2">4</span>
                          <strong>IGST:</strong> Automatically set to total rate
                        </li>
                        <li className="mb-2">
                          <span className="badge bg-danger me-2">5</span>
                          <strong>Validation:</strong> Real-time validation of GST rules
                        </li>
                      </ul>
                    </>
                  )}

                  {activeTab === 'validation' && (
                    <>
                      <h6 className="text-primary border-bottom pb-1 mb-2">
                        <FaShieldAlt className="me-2" /> GST Rules & Examples
                      </h6>
                      <div className="mb-3">
                        <div className="alert alert-success small py-2 mb-2">
                          <strong>Correct Examples:</strong>
                          <ul className="mb-0 ps-3">
                            <li>5% = 2.5% CGST + 2.5% SGST = 5% IGST</li>
                            <li>12% = 6% CGST + 6% SGST = 12% IGST</li>
                            <li>18% = 9% CGST + 9% SGST = 18% IGST</li>
                          </ul>
                        </div>
                        
                        <div className="alert alert-danger small py-2">
                          <strong>Incorrect Examples:</strong>
                          <ul className="mb-0 ps-3">
                            <li>18% ≠ 8% CGST + 10% SGST (not equal)</li>
                            <li>18% ≠ 9% CGST + 9% SGST ≠ 17% IGST (sum mismatch)</li>
                          </ul>
                        </div>
                      </div>
                    </>
                  )}
                  
                  <div className="alert alert-info small mt-3 py-2">
                    <h6 className="mb-1">
                      <FaInfoCircle className="me-1" /> Quick Tips
                    </h6>
                    <ul className="mb-0 ps-3">
                      <li>Enter Total Rate first for auto-calculation</li>
                      <li>CGST and SGST must always be equal</li>
                      <li>IGST must equal CGST + SGST</li>
                      <li>Use common tax rates for consistency</li>
                      <li>Deactivate instead of delete to preserve history</li>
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
  );
};

export default AddTax;