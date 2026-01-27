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
  FaImage,
  FaChevronLeft,
  FaChevronRight,
  FaPlus,
  FaStar,
  FaGlobe,
  FaFlag,
  FaPercentage,
  FaRupeeSign,
  FaCalendarAlt,
  FaClock,
  FaToggleOn,
  FaToggleOff
} from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const Discounts = () => {
  const [discounts, setDiscounts] = useState([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDiscounts, setSelectedDiscounts] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [showInactive, setShowInactive] = useState(false);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    fetchDiscounts();
  }, [page, limit, search, showInactive, sortBy, sortOrder]);

  useEffect(() => {
    setSelectedDiscounts([]);
    setSelectAll(false);
  }, [discounts, page]);

  const fetchDiscounts = async () => {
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

      const res = await axios.get('http://localhost:8000/api/discounts', {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (res.data.success) {
        setDiscounts(res.data.data);
        setPage(res.data.pagination?.page || 1);
        setTotalPages(res.data.pagination?.pages || 1);
        setTotalRecords(res.data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching discounts:', error);
      toast.error('Failed to fetch discounts. Please try again.', {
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

  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    return d.toLocaleString();
  };

  const getStatus = (discount) => {
    const now = new Date();
    const startDate = discount.startDate ? new Date(discount.startDate) : null;
    const endDate = discount.endDate ? new Date(discount.endDate) : null;

    if (!discount.isActive) return 'inactive';
    if (startDate && now < startDate) return 'upcoming';
    if (endDate && now > endDate) return 'expired';
    return 'active';
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearch('');
    setPage(1);
  };

  const handleSelectDiscount = (discountId) => {
    setSelectedDiscounts(prev => {
      if (prev.includes(discountId)) {
        return prev.filter(id => id !== discountId);
      } else {
        return [...prev, discountId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedDiscounts([]);
    } else {
      const allIds = discounts.map(discount => discount._id);
      setSelectedDiscounts(allIds);
    }
    setSelectAll(!selectAll);
  };

  const handleDeleteDiscount = async (discountId, discountName) => {
    const confirmToastId = toast.info(
      <div>
        <div className="fw-bold">Confirm Deletion</div>
        <div>Are you sure you want to delete "{discountName}"?</div>
        <div className="mt-2 d-flex gap-2">
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => {
              toast.dismiss(confirmToastId);
              proceedWithDelete(discountId, discountName);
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

  const proceedWithDelete = async (discountId, discountName) => {
    const deletePromise = axios.delete(
      `http://localhost:8000/api/discounts/${discountId}`,
      { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
    );

    toast.promise(
      deletePromise,
      {
        pending: {
          render: 'Deleting discount...',
          position: "top-right",
        },
        success: {
          render: `"${discountName}" deleted successfully!`,
          type: "success",
          position: "top-right",
          autoClose: 3000,
          icon: '✅',
          onClose: () => {
            setSelectedDiscounts(prev => prev.filter(id => id !== discountId));
            fetchDiscounts();
          }
        },
        error: {
          render({ data }) {
            return `Failed to delete discount. ${data?.response?.data?.message || 'Please try again.'}`;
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
    if (selectedDiscounts.length === 0) {
      toast.warn('Please select at least one discount to delete.', {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    const discountNames = discounts
      .filter(d => selectedDiscounts.includes(d._id))
      .map(d => d.name)
      .join(', ');

    const discountCount = selectedDiscounts.length;
    
    const confirmToastId = toast.info(
      <div>
        <div className="fw-bold">Confirm Bulk Deletion</div>
        <div>Are you sure you want to delete {discountCount} selected discount(s)?</div>
        <div className="mt-2 small text-muted">
          Discounts: {discountNames.length > 100 ? discountNames.substring(0, 100) + '...' : discountNames}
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
    const deletePromises = selectedDiscounts.map(discountId =>
      axios.delete(`http://localhost:8000/api/discounts/${discountId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })
    );

    const bulkDeletePromise = Promise.all(deletePromises);

    toast.promise(
      bulkDeletePromise,
      {
        pending: {
          render: `Deleting ${selectedDiscounts.length} discount(s)...`,
          position: "top-right",
        },
        success: {
          render: `Successfully deleted ${selectedDiscounts.length} discount(s)!`,
          type: "success",
          position: "top-right",
          autoClose: 3000,
          icon: '✅',
          onClose: () => {
            setSelectedDiscounts([]);
            setSelectAll(false);
            fetchDiscounts();
          }
        },
        error: {
          render({ data }) {
            return `Failed to delete some discounts. ${data?.response?.data?.message || 'Please try again.'}`;
          },
          type: "error",
          position: "top-right",
          autoClose: 3000,
          icon: '❌'
        }
      }
    );
  };

  const handleToggleActive = async (discountId, currentStatus) => {
    try {
      await axios.put(
        `http://localhost:8000/api/discounts/${discountId}`,
        { isActive: !currentStatus },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      fetchDiscounts();
      toast.success(`Discount ${!currentStatus ? 'activated' : 'deactivated'}!`, {
        position: "top-right",
        autoClose: 3000,
      });
    } catch (error) {
      console.error(error);
      toast.error('Failed to update discount status.', {
        position: "top-right",
        autoClose: 3000,
      });
    }
  };

  const selectedCount = selectedDiscounts.length;

  return (
    <div className="container-fluid px-3 discounts-container">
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
            <span>Discounts</span>
          </li>
        </ol>
      </nav>

      <div className="toolbar-container mb-3">
        <div className="d-flex justify-content-between align-items-center p-3 bg-white rounded">
          <div className="d-flex align-items-center gap-3">
            <Link 
              to="/dashboard/add-discount" 
              className="btn btn-success px-4 d-flex align-items-center gap-2"
              style={{ height: '40px' }}
            >
              <FaPlus />
              Add Discount
            </Link>
            
            {selectedCount > 0 && (
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted">
                  {selectedCount} discount(s) selected
                </span>
                <button
                  className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2"
                  onClick={handleBulkDelete}
                  title="Delete selected discounts"
                >
                  <FaTrash size={12} />
                  Delete Selected
                </button>
              </div>
            )}
          </div>
          
          <div className="d-flex align-items-center gap-3">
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

            <select
              className="form-select form-select-sm"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              style={{ width: '120px' }}
            >
              <option value="name">Sort by Name</option>
              <option value="createdAt">Sort by Date</option>
              <option value="value">Sort by Value</option>
              <option value="type">Sort by Type</option>
            </select>
            
            <select
              className="form-select form-select-sm"
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
                setPage(1);
              }}
              style={{ width: '100px' }}
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>

            <div className="input-group" style={{ width: '280px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Search discounts..."
                value={search}
                onChange={handleSearchChange}
                style={{ height: '40px' }}
              />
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
                      disabled={discounts.length === 0}
                      style={{ cursor: 'pointer' }}
                    />
                  </div>
                </div>
              </th>
              <th style={{ width: '50px' }}>#</th>
              <th style={{ width: '180px' }}>Discount Name</th>
              <th style={{ width: '100px' }}>Code</th>
              <th style={{ width: '100px' }}>Type</th>
              <th style={{ width: '100px' }}>Value</th>
              <th style={{ width: '120px' }}>Start Date</th>
              <th style={{ width: '120px' }}>End Date</th>
              <th style={{ width: '100px' }}>Status</th>
              <th style={{ width: '90px' }}>Usage Limit</th>
              <th style={{ width: '100px' }}>Created</th>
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
                  <div className="mt-2 text-muted">Loading discounts...</div>
                </td>
              </tr>
            ) : discounts.length ? (
              discounts.map((discount, index) => {
                const isSelected = selectedDiscounts.includes(discount._id);
                const status = getStatus(discount);
                
                return (
                  <tr 
                    key={discount._id}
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
                            onChange={() => handleSelectDiscount(discount._id)}
                            style={{ cursor: 'pointer' }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>{(page - 1) * limit + index + 1}</td>
                    
                    <td>
                      <div className="d-flex flex-column">
                        <strong>{discount.name}</strong>
                        {discount.description && (
                          <small className="text-muted text-ellipsis" title={discount.description}>
                            {discount.description.substring(0, 50)}
                            {discount.description.length > 50 ? '...' : ''}
                          </small>
                        )}
                      </div>
                    </td>
                    
                    <td>
                      <code className="bg-light p-1 rounded">{discount.code}</code>
                    </td>
                    
                    <td>
                      <div className="d-flex align-items-center gap-1">
                        {discount.type === 'percentage' ? (
                          <FaPercentage size={14} className="text-primary" />
                        ) : (
                          <FaRupeeSign size={14} className="text-success" />
                        )}
                        <span className="text-capitalize">
                          {discount.type}
                        </span>
                      </div>
                    </td>
                    
                    <td>
                      <div className={`fw-bold ${discount.type === 'percentage' ? 'text-primary' : 'text-success'}`}>
                        {discount.type === 'percentage' ? `${discount.value}%` : `₹${discount.value}`}
                      </div>
                    </td>
                    
                    <td>
                      {discount.startDate ? (
                        <div className="d-flex align-items-center gap-1">
                          <FaCalendarAlt size={12} />
                          {formatDate(discount.startDate)}
                        </div>
                      ) : '-'}
                    </td>
                    
                    <td>
                      {discount.endDate ? (
                        <div className="d-flex align-items-center gap-1">
                          <FaCalendarAlt size={12} />
                          {formatDate(discount.endDate)}
                        </div>
                      ) : '-'}
                    </td>
                    
                    <td>
                      <div className="d-flex flex-column">
                        <button
                          className={`btn btn-sm ${status === 'active' ? 'btn-success' : status === 'expired' ? 'btn-danger' : status === 'upcoming' ? 'btn-warning' : 'btn-secondary'}`}
                          onClick={() => handleToggleActive(discount._id, discount.isActive)}
                          title={discount.isActive ? 'Click to deactivate' : 'Click to activate'}
                        >
                          {status === 'active' ? (
                            <span className="d-flex align-items-center gap-1">
                              <FaToggleOn size={14} />
                              Active
                            </span>
                          ) : status === 'expired' ? (
                            <span className="d-flex align-items-center gap-1">
                              <FaClock size={12} />
                              Expired
                            </span>
                          ) : status === 'upcoming' ? (
                            <span className="d-flex align-items-center gap-1">
                              <FaClock size={12} />
                              Upcoming
                            </span>
                          ) : (
                            <span className="d-flex align-items-center gap-1">
                              <FaToggleOff size={14} />
                              Inactive
                            </span>
                          )}
                        </button>
                        {status === 'expired' && (
                          <small className="text-danger mt-1">
                            Ended {formatDate(discount.endDate)}
                          </small>
                        )}
                      </div>
                    </td>
                    
                    <td>
                      {discount.usageLimit ? (
                        <div className="text-center">
                          <span className="badge bg-info">{discount.usedCount || 0}/{discount.usageLimit}</span>
                          <small className="d-block text-muted">Used/Limit</small>
                        </div>
                      ) : 'Unlimited'}
                    </td>
                    
                    <td className="date-cell">
                      {formatDate(discount.createdAt)}
                    </td>
                    
                    <td className="d-flex gap-2 action-buttons">
                      <Link
                        to={`/dashboard/edit-discount/${discount._id}`}
                        className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1 px-2"
                        title="Edit discount"
                      >
                        <FaEdit size={12} />
                        Edit
                      </Link>
                      <button
                        className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1 px-2"
                        onClick={() => handleDeleteDiscount(discount._id, discount.name)}
                        title="Delete discount"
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
                      No discounts found
                    </div>
                    {search ? (
                      <>
                        <div className="text-muted mb-3">
                          No discounts match "<strong>{search}</strong>"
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
                          Get started by adding your first discount
                        </div>
                        <Link 
                          to="/dashboard/add-discount" 
                          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
                        >
                          <FaPlus size={12} />
                          Add Your First Discount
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
                    {selectedCount} discount(s) selected
                  </span>
                </div>
                <button
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => {
                    setSelectedDiscounts([]);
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

      {discounts.length > 0 && !isLoading && (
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

export default Discounts;