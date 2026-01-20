import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { 
  FaSearch, 
  FaTimes,
  FaTrash,
  FaEdit,
  FaCheck,
  FaTimes as FaTimesCircle,
  FaHome,
  FaAngleRight,
  FaChevronLeft,
  FaChevronRight,
  FaPlus,
  FaToggleOn,
  FaToggleOff,
  FaChartBar,
  FaFilter
} from 'react-icons/fa';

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
  const [sortBy, setSortBy] = useState('rate');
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
      alert('Failed to fetch taxes. Please try again.');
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
    if (!window.confirm(`Are you sure you want to delete "${taxName}"?`)) {
      return;
    }

    try {
      await axios.delete(
        `http://localhost:8000/api/taxes/${taxId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setSelectedTaxes(prev => prev.filter(id => id !== taxId));
      fetchTaxes();
      alert('Tax deleted successfully!');
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to delete tax.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedTaxes.length === 0) {
      alert('Please select at least one tax to delete.');
      return;
    }

    const taxNames = taxes
      .filter(t => selectedTaxes.includes(t._id))
      .map(t => t.name)
      .join(', ');

    if (!window.confirm(`Delete ${selectedTaxes.length} selected tax(es)?\n\n${taxNames}`)) {
      return;
    }

    try {
      await axios.post(
        'http://localhost:8000/api/taxes/bulk-delete',
        { taxIds: selectedTaxes },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setSelectedTaxes([]);
      setSelectAll(false);
      fetchTaxes();
      alert(`Successfully deleted ${selectedTaxes.length} tax(es)!`);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to delete taxes.');
    }
  };

  const handleToggleActive = async (taxId, currentStatus) => {
    try {
      await axios.put(
        `http://localhost:8000/api/taxes/${taxId}`,
        { isActive: !currentStatus },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      fetchTaxes();
      alert(`Tax ${!currentStatus ? 'activated' : 'deactivated'}!`);
    } catch (error) {
      console.error(error);
      alert('Failed to update tax status.');
    }
  };

  const selectedCount = selectedTaxes.length;

  return (
    <div className="container-fluid px-3 taxes-container">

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
                <option value="rate">Sort by Rate</option>
                <option value="createdAt">Sort by Date</option>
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
                placeholder="Search taxes by name or rate..."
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
              <th style={{ minWidth: '150px' }}>Tax Name</th>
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
                        {/* <small className="text-muted">ID: {tax._id.substring(0, 8)}...</small> */}
                      </div>
                    </td>
                    
                    <td>
                      <span className="badge bg-primary fs-6">
                        {tax.rate}%
                      </span>
                    </td>
                    
                    <td>
                      <span className="badge bg-info">
                        {tax.cgst}%
                      </span>
                    </td>
                    
                    <td>
                      <span className="badge bg-info">
                        {tax.sgst}%
                      </span>
                    </td>
                    
                    <td>
                      <span className="badge bg-warning">
                        {tax.igst}%
                      </span>
                    </td>
                    
                    <td>
                      <strong className="text-success">
                        {totalTax}%
                      </strong>
                    </td>
                    
                    <td>
                      <button
                        className={`btn btn-sm ${tax.isActive ? 'btn-success' : 'btn-danger'}`}
                        onClick={() => handleToggleActive(tax._id, tax.isActive)}
                        title={tax.isActive ? 'Click to deactivate' : 'Click to activate'}
                      >
                        {tax.isActive ? (
                          <>
                            <FaToggleOn className="me-1" />
                            Active
                          </>
                        ) : (
                          <>
                            <FaToggleOff className="me-1" />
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