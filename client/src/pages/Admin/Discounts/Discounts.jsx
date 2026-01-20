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
  FaFilter,
  FaCalendarAlt,
  FaPercentage,
  FaRupeeSign,
  FaClock,
  FaExclamationTriangle
} from 'react-icons/fa';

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

  const [filters, setFilters] = useState({
    type: 'all',
    status: 'all',
    isActive: undefined
  });

  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    fetchDiscounts();
  }, [page, limit, search, filters, sortBy, sortOrder]);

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
        type: filters.type !== 'all' ? filters.type : undefined,
        status: filters.status !== 'all' ? filters.status : undefined,
        isActive: filters.isActive,
        sortBy,
        sortOrder
      };

      // Remove undefined params
      Object.keys(params).forEach(key => 
        params[key] === undefined && delete params[key]
      );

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
      alert('Failed to fetch discounts. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { class: 'bg-success', text: 'Active' },
      expired: { class: 'bg-danger', text: 'Expired' },
      upcoming: { class: 'bg-warning', text: 'Upcoming' },
      inactive: { class: 'bg-secondary', text: 'Inactive' }
    };
    
    const config = statusConfig[status] || { class: 'bg-secondary', text: 'Unknown' };
    return <span className={`badge ${config.class}`}>{config.text}</span>;
  };

  const getTypeIcon = (type) => {
    return type === 'percentage' ? <FaPercentage size={12} /> : <FaRupeeSign size={12} />;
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
    if (!window.confirm(`Are you sure you want to delete "${discountName}"?`)) {
      return;
    }

    try {
      await axios.delete(
        `http://localhost:8000/api/discounts/${discountId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setSelectedDiscounts(prev => prev.filter(id => id !== discountId));
      fetchDiscounts();
      alert('Discount deleted successfully!');
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to delete discount.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedDiscounts.length === 0) {
      alert('Please select at least one discount to delete.');
      return;
    }

    const discountNames = discounts
      .filter(d => selectedDiscounts.includes(d._id))
      .map(d => d.name)
      .join(', ');

    if (!window.confirm(`Delete ${selectedDiscounts.length} selected discount(s)?\n\n${discountNames}`)) {
      return;
    }

    try {
      await axios.post(
        'http://localhost:8000/api/discounts/bulk-delete',
        { discountIds: selectedDiscounts },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setSelectedDiscounts([]);
      setSelectAll(false);
      fetchDiscounts();
      alert(`Successfully deleted ${selectedDiscounts.length} discount(s)!`);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to delete discounts.');
    }
  };

  const handleToggleActive = async (discountId, currentStatus) => {
    try {
      await axios.put(
        `http://localhost:8000/api/discounts/${discountId}`,
        { isActive: !currentStatus },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      fetchDiscounts();
      alert(`Discount ${!currentStatus ? 'activated' : 'deactivated'}!`);
    } catch (error) {
      console.error(error);
      alert('Failed to update discount status.');
    }
  };

  const selectedCount = selectedDiscounts.length;

  return (
    <div className="container-fluid px-3 discounts-container">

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
            <span>Discount Management</span>
          </li>
        </ol>
      </nav>

      {/* Toolbar with Filters */}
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
            {/* Filters */}
            <div className="d-flex align-items-center gap-2">
              <select
                className="form-select form-select-sm"
                value={filters.type}
                onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value }))}
                style={{ width: '120px' }}
              >
                <option value="all">All Types</option>
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed Amount</option>
              </select>
              
              <select
                className="form-select form-select-sm"
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                style={{ width: '120px' }}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="upcoming">Upcoming</option>
                <option value="inactive">Inactive</option>
              </select>
              
              <select
                className="form-select form-select-sm"
                value={filters.isActive}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  isActive: e.target.value === 'all' ? undefined : e.target.value === 'true' 
                }))}
                style={{ width: '100px' }}
              >
                <option value="all">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            {/* Sort Options */}
            <div className="d-flex align-items-center gap-2">
              <select
                className="form-select form-select-sm"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                style={{ width: '130px' }}
              >
                <option value="name">Sort by Name</option>
                <option value="value">Sort by Value</option>
                <option value="createdAt">Sort by Date</option>
                <option value="startDate">Sort by Start Date</option>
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
            </div>

            {/* Search */}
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

      {/* Discounts Table */}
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
              <th style={{ minWidth: '150px' }}>Discount Name</th>
              <th style={{ width: '120px' }}>Type</th>
              <th style={{ width: '120px' }}>Value</th>
              <th style={{ width: '150px' }}>Start Date</th>
              <th style={{ width: '150px' }}>End Date</th>
              <th style={{ width: '100px' }}>Duration</th>
              <th style={{ width: '100px' }}>Status</th>
              <th style={{ width: '90px' }}>Active</th>
              <th style={{ width: '120px' }}>Created</th>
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
                const isExpired = discount.status === 'expired';
                const isUpcoming = discount.status === 'upcoming';
                
                // Calculate duration
                let duration = 'No limit';
                if (discount.startDate && discount.endDate) {
                  const start = new Date(discount.startDate);
                  const end = new Date(discount.endDate);
                  const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
                  duration = `${diffDays} days`;
                } else if (discount.startDate && !discount.endDate) {
                  duration = 'From start date';
                } else if (!discount.startDate && discount.endDate) {
                  duration = 'Until end date';
                }
                
                return (
                  <tr 
                    key={discount._id}
                    className={isSelected ? 'table-primary' : ''}
                    style={{
                      ...(isSelected && { backgroundColor: 'rgba(13, 110, 253, 0.1)' }),
                      ...(isExpired && { opacity: 0.7, backgroundColor: 'rgba(220, 53, 69, 0.05)' }),
                      ...(isUpcoming && { backgroundColor: 'rgba(255, 193, 7, 0.05)' })
                    }}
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
                        <small className="text-muted">ID: {discount._id.substring(0, 8)}...</small>
                      </div>
                    </td>
                    
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        {getTypeIcon(discount.type)}
                        <span className="text-capitalize">
                          {discount.type}
                        </span>
                      </div>
                    </td>
                    
                    <td>
                      <div className={`fw-bold ${discount.type === 'percentage' ? 'text-primary' : 'text-success'}`}>
                        {discount.type === 'percentage' ? (
                          <>
                            {discount.value}%
                          </>
                        ) : (
                          <>
                            ₹{discount.value}
                          </>
                        )}
                      </div>
                    </td>
                    
                    <td>
                      <div className="d-flex flex-column">
                        {discount.startDate ? (
                          <>
                            <span className="d-flex align-items-center gap-1">
                              <FaCalendarAlt size={12} />
                              {formatDate(discount.startDate)}
                            </span>
                            <small className="text-muted">
                              {formatDateTime(discount.startDate)}
                            </small>
                          </>
                        ) : (
                          <span className="text-muted">No start date</span>
                        )}
                      </div>
                    </td>
                    
                    <td>
                      <div className="d-flex flex-column">
                        {discount.endDate ? (
                          <>
                            <span className="d-flex align-items-center gap-1">
                              <FaCalendarAlt size={12} />
                              {formatDate(discount.endDate)}
                            </span>
                            <small className="text-muted">
                              {formatDateTime(discount.endDate)}
                            </small>
                          </>
                        ) : (
                          <span className="text-muted">No end date</span>
                        )}
                      </div>
                    </td>
                    
                    <td>
                      <div className="d-flex align-items-center gap-1">
                        <FaClock size={12} className="text-muted" />
                        <span>{duration}</span>
                      </div>
                    </td>
                    
                    <td>
                      {getStatusBadge(discount.status)}
                      {discount.status === 'expired' && (
                        <small className="d-block text-danger">
                          <FaExclamationTriangle size={10} /> Expired
                        </small>
                      )}
                    </td>
                    
                    <td>
                      <button
                        className={`btn btn-sm ${discount.isActive ? 'btn-success' : 'btn-danger'}`}
                        onClick={() => handleToggleActive(discount._id, discount.isActive)}
                        title={discount.isActive ? 'Click to deactivate' : 'Click to activate'}
                      >
                        {discount.isActive ? (
                          <>
                            <FaToggleOn className="me-1" />
                            Yes
                          </>
                        ) : (
                          <>
                            <FaToggleOff className="me-1" />
                            No
                          </>
                        )}
                      </button>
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

      {/* Pagination */}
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