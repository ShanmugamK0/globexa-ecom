import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { 
  FaSearch, 
  FaTimes,
  FaTrash,
  FaEdit,
  FaCheck,
  FaHome,
  FaAngleRight,
  FaChevronLeft,
  FaChevronRight,
  FaPlus,
  FaToggleOn,
  FaToggleOff,
  FaSortAmountDown,
  FaSortAmountUp
} from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const Taxes = () => {
  const [taxes, setTaxes] = useState([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTaxes, setSelectedTaxes] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [showInactive, setShowInactive] = useState(false);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  useEffect(() => {
    fetchTaxes();
  }, [page, limit, search, showInactive, sortBy, sortOrder]);

  useEffect(() => {
    setSelectedTaxes([]);
    setSelectAll(false);
  }, [taxes, page]);

  const fetchTaxes = async () => {
    setIsLoading(true);
    try {
      const params = {
        page,
        limit,
        search,
        isActive: showInactive ? undefined : true,
        sortBy,
        sortOrder
      };

      const res = await axios.get('http://localhost:8000/api/taxes', {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (res.data.success) {
        setTaxes(res.data.data);
        setPage(res.data.pagination?.page || 1);
        setTotalPages(res.data.pagination?.pages || 1);
        setTotalRecords(res.data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching taxes:', error);
      toast.error('Failed to fetch taxes. Please try again.', {
        position: "top-right",
        autoClose: 3000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    return d.toLocaleDateString();
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearch('');
    setPage(1);
  };

  const handleSelectTax = (taxId) => {
    setSelectedTaxes(prev => {
      if (prev.includes(taxId)) {
        return prev.filter(id => id !== taxId);
      } else {
        return [...prev, taxId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedTaxes([]);
    } else {
      const allIds = taxes.map(tax => tax._id);
      setSelectedTaxes(allIds);
    }
    setSelectAll(!selectAll);
  };

  const handleDeleteTax = async (taxId, taxName) => {
    // Custom confirmation toast
    const confirmToastId = toast.info(
      <div>
        <div className="fw-bold">Confirm Deletion</div>
        <div>Are you sure you want to delete "{taxName}"?</div>
        <div className="mt-2 d-flex gap-2">
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => {
              toast.dismiss(confirmToastId);
              proceedWithDelete(taxId, taxName);
            }}
          >
            Yes, Delete
          </button>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => toast.dismiss(confirmToastId)}
          >
            Cancel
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

  const proceedWithDelete = async (taxId, taxName) => {
    const deletePromise = axios.delete(
      `http://localhost:8000/api/taxes/${taxId}`,
      { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
    );

    toast.promise(
      deletePromise,
      {
        pending: {
          render: 'Deleting tax...',
          position: "top-right",
        },
        success: {
          render: `"${taxName}" deleted successfully!`,
          type: "success",
          position: "top-right",
          autoClose: 3000,
          icon: '✅',
          onClose: () => {
            setSelectedTaxes(prev => prev.filter(id => id !== taxId));
            fetchTaxes();
          }
        },
        error: {
          render({ data }) {
            return `Failed to delete tax. ${data?.response?.data?.message || 'Please try again.'}`;
          },
          type: "error",
          position: "top-right",
          autoClose: 3000,
          icon: '❌'
        }
      }
    );
  };

  const handleBulkDelete = async () => {
    if (selectedTaxes.length === 0) {
      toast.warn('Please select at least one tax to delete.', {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    const taxNames = taxes
      .filter(t => selectedTaxes.includes(t._id))
      .map(t => t.name)
      .join(', ');

    const taxCount = selectedTaxes.length;
    
    // Custom confirmation toast
    const confirmToastId = toast.info(
      <div>
        <div className="fw-bold">Confirm Bulk Deletion</div>
        <div>Are you sure you want to delete {taxCount} selected tax(es)?</div>
        <div className="mt-2 small text-muted">
          Taxes: {taxNames.length > 100 ? taxNames.substring(0, 100) + '...' : taxNames}
        </div>
        <div className="mt-3 d-flex gap-2">
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => {
              toast.dismiss(confirmToastId);
              proceedWithBulkDelete();
            }}
          >
            Yes, Delete All
          </button>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => toast.dismiss(confirmToastId)}
          >
            Cancel
          </button>
        </div>
      </div>,
      {
        position: "top-center",
        autoClose: false,
        closeOnClick: false,
        draggable: false,
        closeButton: false,
        style: { maxWidth: '500px' }
      }
    );
  };

  const proceedWithBulkDelete = async () => {
    const bulkDeletePromise = axios.post(
      'http://localhost:8000/api/taxes/bulk-delete',
      { taxIds: selectedTaxes },
      { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
    );

    toast.promise(
      bulkDeletePromise,
      {
        pending: {
          render: `Deleting ${selectedTaxes.length} tax(es)...`,
          position: "top-right",
        },
        success: {
          render: `Successfully deleted ${selectedTaxes.length} tax(es)!`,
          type: "success",
          position: "top-right",
          autoClose: 3000,
          icon: '✅',
          onClose: () => {
            setSelectedTaxes([]);
            setSelectAll(false);
            fetchTaxes();
          }
        },
        error: {
          render({ data }) {
            return `Failed to delete taxes. ${data?.response?.data?.message || 'Please try again.'}`;
          },
          type: "error",
          position: "top-right",
          autoClose: 3000,
          icon: '❌'
        }
      }
    );
  };

  const handleToggleActive = async (taxId, currentStatus, taxName) => {
    const newStatus = !currentStatus;
    
    const togglePromise = axios.put(
      `http://localhost:8000/api/taxes/${taxId}`,
      { isActive: newStatus },
      { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
    );

    toast.promise(
      togglePromise,
      {
        pending: {
          render: `${newStatus ? 'Activating' : 'Deactivating'} tax...`,
          position: "top-right",
        },
        success: {
          render: `"${taxName}" ${newStatus ? 'activated' : 'deactivated'} successfully!`,
          type: "success",
          position: "top-right",
          autoClose: 3000,
          icon: '✅',
          onClose: () => {
            fetchTaxes();
          }
        },
        error: {
          render({ data }) {
            return `Failed to update tax status. ${data?.response?.data?.message || 'Please try again.'}`;
          },
          type: "error",
          position: "top-right",
          autoClose: 3000,
          icon: '❌'
        }
      }
    );
  };

  const handleSortToggle = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const selectedCount = selectedTaxes.length;

  return (
    <div className="container-fluid px-3 taxes-container">
      {/* Toast Container */}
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

      {/* Breadcrumbs */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb mb-0 p-3 bg-white rounded">
          <li className="breadcrumb-item">
            <Link to="/dashboard" className="text-decoration-none d-flex align-items-center gap-2">
              <FaHome size={16} />
              <span>Dashboard</span>
            </Link>
          </li>
          <li className="breadcrumb-item active d-flex align-items-center gap-2" aria-current="page">
            <FaAngleRight size={14} className="text-muted" />
            <span>Tax Management</span>
          </li>
        </ol>
      </nav>

      {/* Toolbar with Filters */}
      <div className="toolbar-container mb-3">
        <div className="d-flex justify-content-between align-items-center p-3 bg-white rounded">
          <div className="d-flex align-items-center gap-3">
            <Link 
              to="/dashboard/add-tax" 
              className="btn btn-success px-4 d-flex align-items-center gap-2"
              style={{ height: '40px' }}
            >
              <FaPlus />
              Add Tax
            </Link>
            
            {selectedCount > 0 && (
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted">
                  {selectedCount} tax(es) selected
                </span>
                <button
                  className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2"
                  onClick={handleBulkDelete}
                  title="Delete selected taxes"
                >
                  <FaTrash size={12} />
                  Delete Selected
                </button>
              </div>
            )}
          </div>
          
          <div className="d-flex align-items-center gap-3">
            {/* Filters */}
            <div className="d-flex align-items-center gap-2">
              <div className="form-check form-switch">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="showInactive"
                  checked={showInactive}
                  onChange={() => setShowInactive(!showInactive)}
                />
                <label className="form-check-label" htmlFor="showInactive">
                  Show Inactive
                </label>
              </div>
            </div>

            {/* Sort Options */}
            <div className="d-flex align-items-center gap-2">
              <button
                className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
                onClick={() => handleSortToggle('name')}
                title="Sort by name"
              >
                <FaSortAmountDown size={12} />
                Name
                {sortBy === 'name' && (
                  <span className="small ms-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                )}
              </button>
              
              <button
                className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
                onClick={() => handleSortToggle('rate')}
                title="Sort by rate"
              >
                <FaSortAmountDown size={12} />
                Rate
                {sortBy === 'rate' && (
                  <span className="small ms-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                )}
              </button>
            </div>

            {/* Search */}
            <div className="input-group" style={{ width: '280px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Search taxes..."
                value={search}
                onChange={handleSearchChange}
                style={{ height: '40px' }}
              />
              {search && (
                <button
                  className="btn btn-outline-secondary"
                  onClick={handleClearSearch}
                  style={{ height: '40px' }}
                  title="Clear search"
                >
                  <FaTimes />
                </button>
              )}
              <span 
                className="input-group-text" 
                style={{ height: '40px', display: 'flex', alignItems: 'center' }}
              >
                <FaSearch size={16} />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Taxes Table */}
      <div className="table-wrapper">
        <table className="table table-bordered table-hover custom-table mb-0">
          <thead>
            <tr>
              <th style={{ width: '45px', textAlign: 'center' }}>
                <div className="d-flex justify-content-center align-items-center">
                  <div className="form-check mb-0" style={{ minHeight: 'auto' }}>
                    <input
                      type="checkbox"
                      className="form-check-input"
                      checked={selectAll}
                      onChange={handleSelectAll}
                      disabled={taxes.length === 0}
                      style={{ cursor: 'pointer' }}
                    />
                  </div>
                </div>
              </th>
              <th style={{ width: '50px' }}>#</th>
              <th style={{ width: '100px' }}>Tax Name</th>
              <th style={{ width: '100px' }}>Rate</th>
              <th style={{ width: '90px' }}>CGST</th>
              <th style={{ width: '90px' }}>SGST</th>
              <th style={{ width: '90px' }}>IGST</th>
              <th style={{ width: '100px' }}>Total Tax</th>
              <th style={{ width: '100px' }}>Status</th>
              <th style={{ width: '120px' }}>Created</th>
              <th style={{ width: '120px' }}>Updated</th>
              <th style={{ width: '180px' }} className="action-buttons">Actions</th>
            </tr>
          </thead>

          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="12" className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <div className="mt-2 text-muted">Loading taxes...</div>
                </td>
              </tr>
            ) : taxes.length ? (
              taxes.map((tax, index) => {
                const isSelected = selectedTaxes.includes(tax._id);
                const totalTax = tax.rate;
                
                return (
                  <tr 
                    key={tax._id}
                    className={isSelected ? 'table-primary' : ''}
                    style={isSelected ? { backgroundColor: 'rgba(13, 110, 253, 0.1)' } : {}}
                  >
                    <td style={{ textAlign: 'center' }}>
                      <div className="d-flex justify-content-center align-items-center">
                        <div className="form-check" style={{ minHeight: 'auto' }}>
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={isSelected}
                            onChange={() => handleSelectTax(tax._id)}
                            style={{ cursor: 'pointer' }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>{(page - 1) * limit + index + 1}</td>
                    
                    <td>
                      <div className="d-flex flex-column">
                        <strong>{tax.name}</strong>
                        {tax.description && (
                          <small className="text-muted">{tax.description}</small>
                        )}
                      </div>
                    </td>
                    
                    <td>
                      <span className="badge bg-primary fs-6">
                        {tax.rate}%
                      </span>
                    </td>
                    
                    <td>
                      <span className="badge bg-info">
                        {tax.cgst || 0}%
                      </span>
                    </td>
                    
                    <td>
                      <span className="badge bg-info">
                        {tax.sgst || 0}%
                      </span>
                    </td>
                    
                    <td>
                      <span className="badge bg-warning">
                        {tax.igst || 0}%
                      </span>
                    </td>
                    
                    <td>
                      <strong className="text-success">
                        {totalTax}%
                      </strong>
                    </td>
                    
                    <td>
                      <button
                        className={`btn btn-sm ${tax.isActive ? 'btn-success' : 'btn-danger'} d-flex align-items-center gap-1`}
                        onClick={() => handleToggleActive(tax._id, tax.isActive, tax.name)}
                        title={tax.isActive ? 'Click to deactivate' : 'Click to activate'}
                      >
                        {tax.isActive ? (
                          <>
                            <FaToggleOn size={16} />
                            Active
                          </>
                        ) : (
                          <>
                            <FaToggleOff size={16} />
                            Inactive
                          </>
                        )}
                      </button>
                    </td>
                    
                    <td className="date-cell">
                      {formatDate(tax.createdAt)}
                    </td>
                    
                    <td className="date-cell">
                      {formatDate(tax.updatedAt)}
                    </td>
                    
                    <td className="d-flex gap-2 action-buttons">
                      <Link
                        to={`/dashboard/edit-tax/${tax._id}`}
                        className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1 px-2"
                        title="Edit tax"
                      >
                        <FaEdit size={12} />
                        Edit
                      </Link>
                      <button
                        className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1 px-2"
                        onClick={() => handleDeleteTax(tax._id, tax.name)}
                        title="Delete tax"
                      >
                        <FaTrash size={12} />
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="12" className="text-center empty-state-cell">
                  <div className="empty-state-content py-4">
                    <div className="text-muted mb-2" style={{ fontSize: '1.1rem' }}>
                      No taxes found
                    </div>
                    {search ? (
                      <>
                        <div className="text-muted mb-3">
                          No taxes match "<strong>{search}</strong>"
                        </div>
                        <button 
                          className="btn btn-outline-primary btn-sm d-flex align-items-center gap-2"
                          onClick={handleClearSearch}
                        >
                          <FaTimes size={12} />
                          Clear Search
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="text-muted mb-3">
                          Get started by adding your first tax slab
                        </div>
                        <Link 
                          to="/dashboard/add-tax" 
                          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
                        >
                          <FaPlus size={12} />
                          Add Your First Tax
                        </Link>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Bulk Action Bar */}
      {selectedCount > 0 && (
        <div className="bulk-action-bar fixed-bottom bg-white border-top shadow-lg p-3">
          <div className="container-fluid">
            <div className="d-flex justify-content-between align-items-center">
              <div className="d-flex align-items-center gap-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center" 
                    style={{ width: '24px', height: '24px' }}>
                    <FaCheck size={12} />
                  </div>
                  <span className="fw-semibold">
                    {selectedCount} tax(es) selected
                  </span>
                </div>
                <button
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => {
                    setSelectedTaxes([]);
                    setSelectAll(false);
                  }}
                >
                  Clear Selection
                </button>
              </div>
              <div className="d-flex gap-2">
                <button
                  className="btn btn-danger d-flex align-items-center gap-2"
                  onClick={handleBulkDelete}
                >
                  <FaTrash />
                  Delete Selected
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pagination */}
      {taxes.length > 0 && !isLoading && (
        <div className="pagination-container d-flex justify-content-between align-items-center mt-3">
          <div className="d-flex align-items-center gap-2">
            <small className="text-muted">
              Showing {(page - 1) * limit + 1}–
              {Math.min(page * limit, totalRecords)} of {totalRecords}
            </small>
            {selectedCount > 0 && (
              <small className="text-primary fw-semibold">
                ({selectedCount} selected)
              </small>
            )}
          </div>

          <div className="d-flex gap-3 align-items-center">
            <button
              className="btn btn-outline-secondary btn-sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              title="Previous page"
            >
              <FaChevronLeft size={14} />
            </button>

            <div className="d-flex gap-1 align-items-center">
              <small className="text-muted">
                Page {page} of {totalPages}
              </small>
            </div>

            <button
              className="btn btn-outline-secondary btn-sm"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
              title="Next page"
            >
              <FaChevronRight size={14} />
            </button>

            <div className="d-flex align-items-center gap-2">
              <small className="text-muted">Show:</small>
              <select
                className="form-select form-select-sm"
                style={{ width: '80px' }}
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Taxes;