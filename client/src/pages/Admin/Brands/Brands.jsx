import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { 
  FaSearch, 
  FaTimes,
  FaTrash,
  FaEdit,
  FaEye,
  FaCheck,
  FaTimes as FaTimesCircle,
  FaHome,
  FaAngleRight,
  FaImage,
  FaChevronLeft,
  FaChevronRight,
  FaPlus,
  FaStar,
  FaGlobe,
  FaFlag
} from 'react-icons/fa';

const Brands = () => {
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [showInactive, setShowInactive] = useState(false);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  useEffect(() => {
    fetchBrands();
  }, [page, limit, search, showInactive, sortBy, sortOrder]);

  useEffect(() => {
    setSelectedBrands([]);
    setSelectAll(false);
  }, [brands, page]);

  const fetchBrands = async () => {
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

      const res = await axios.get('http://localhost:8000/api/brands', {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (res.data.success) {
        setBrands(res.data.data);
        setPage(res.data.pagination?.page || 1);
        setTotalPages(res.data.pagination?.pages || 1);
        setTotalRecords(res.data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching brands:', error);
      alert('Failed to fetch brands. Please try again.');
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

  const handleSelectBrand = (brandId) => {
    setSelectedBrands(prev => {
      if (prev.includes(brandId)) {
        return prev.filter(id => id !== brandId);
      } else {
        return [...prev, brandId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedBrands([]);
    } else {
      const allIds = brands.map(brand => brand._id);
      setSelectedBrands(allIds);
    }
    setSelectAll(!selectAll);
  };

  const handleDeleteBrand = async (brandId, brandName) => {
    if (!window.confirm(`Are you sure you want to delete "${brandName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await axios.delete(
        `http://localhost:8000/api/brands/${brandId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setSelectedBrands(prev => prev.filter(id => id !== brandId));
      fetchBrands();
      alert('Brand deleted successfully!');
    } catch (error) {
      console.error(error);
      alert('Failed to delete brand. Please try again.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedBrands.length === 0) {
      alert('Please select at least one brand to delete.');
      return;
    }

    const brandNames = brands
      .filter(b => selectedBrands.includes(b._id))
      .map(b => b.name)
      .join(', ');

    if (!window.confirm(`Are you sure you want to delete ${selectedBrands.length} selected brand(s)?\n\nBrands: ${brandNames}`)) {
      return;
    }

    try {
      const deletePromises = selectedBrands.map(brandId =>
        axios.delete(`http://localhost:8000/api/brands/${brandId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        })
      );

      await Promise.all(deletePromises);
      setSelectedBrands([]);
      setSelectAll(false);
      fetchBrands();
      alert(`Successfully deleted ${selectedBrands.length} brand(s)!`);
    } catch (error) {
      console.error(error);
      alert('Failed to delete some brands. Please try again.');
    }
  };

  const handleToggleFeatured = async (brandId, currentStatus) => {
    try {
      await axios.put(
        `http://localhost:8000/api/brands/${brandId}`,
        { isFeatured: !currentStatus },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      fetchBrands();
      alert(`Brand ${!currentStatus ? 'added to' : 'removed from'} featured list!`);
    } catch (error) {
      console.error(error);
      alert('Failed to update brand status.');
    }
  };

  const handleToggleActive = async (brandId, currentStatus) => {
    try {
      await axios.put(
        `http://localhost:8000/api/brands/${brandId}`,
        { isActive: !currentStatus },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      fetchBrands();
      alert(`Brand ${!currentStatus ? 'activated' : 'deactivated'}!`);
    } catch (error) {
      console.error(error);
      alert('Failed to update brand status.');
    }
  };

  const selectedCount = selectedBrands.length;

  return (
    <div className="container-fluid px-3 brands-container">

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
            <span>Brands</span>
          </li>
        </ol>
      </nav>

      {/* Toolbar with Filters */}
      <div className="toolbar-container mb-3">
        <div className="d-flex justify-content-between align-items-center p-3 bg-white rounded">
          <div className="d-flex align-items-center gap-3">
            <Link 
              to="/dashboard/add-brand" 
              className="btn btn-success px-4 d-flex align-items-center gap-2"
              style={{ height: '40px' }}
            >
              <FaPlus />
              Add Brand
            </Link>
            
            {selectedCount > 0 && (
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted">
                  {selectedCount} brand(s) selected
                </span>
                <button
                  className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2"
                  onClick={handleBulkDelete}
                  title="Delete selected brands"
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
                <option value="createdAt">Sort by Date</option>
                <option value="sortOrder">Sort by Order</option>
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
                placeholder="Search brands..."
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

      {/* Brands Table */}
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
                      disabled={brands.length === 0}
                      style={{ cursor: 'pointer' }}
                    />
                  </div>
                </div>
              </th>
              <th style={{ width: '50px' }}>#</th>
              <th style={{ width: '70px' }}>Logo</th>
              <th style={{ minWidth: '150px' }}>Name</th>
              <th style={{ minWidth: '120px' }}>Slug</th>
              <th style={{ minWidth: '200px' }}>Description</th>
              <th style={{ width: '100px' }}>Country</th>
              <th style={{ width: '80px' }}>Website</th>
              <th style={{ width: '80px' }}>Status</th>
              <th style={{ width: '90px' }}>Featured</th>
              <th style={{ width: '90px' }}>Sort Order</th>
              <th style={{ width: '120px' }}>Created</th>
              <th style={{ width: '120px' }}>Updated</th>
              <th style={{ width: '180px' }} className="action-buttons">Actions</th>
            </tr>
          </thead>

          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="14" className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <div className="mt-2 text-muted">Loading brands...</div>
                </td>
              </tr>
            ) : brands.length ? (
              brands.map((brand, index) => {
                const isSelected = selectedBrands.includes(brand._id);
                
                return (
                  <tr 
                    key={brand._id}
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
                            onChange={() => handleSelectBrand(brand._id)}
                            style={{ cursor: 'pointer' }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>{(page - 1) * limit + index + 1}</td>
                    
                    {/* Logo Column */}
                    <td className="img-col">
                      <div className="brand-logo-wrapper">
                        {brand.logo ? (
                          <img
                            src={`http://localhost:8000${brand.logo}`}
                            alt={brand.name}
                            className="brand-logo"
                            loading="lazy"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.parentElement.innerHTML = `
                                <div class="brand-logo-placeholder">
                                  <FaImage size={20} />
                                </div>
                              `;
                            }}
                          />
                        ) : (
                          <div className="brand-logo-placeholder">
                            <FaImage size={20} className="text-muted" />
                          </div>
                        )}
                      </div>
                    </td>
                    
                    <td>
                      <div className="d-flex flex-column">
                        <strong>{brand.name}</strong>
                        {brand.slug && (
                          <small className="text-muted">/{brand.slug}</small>
                        )}
                      </div>
                    </td>
                    <td>
                      <code>{brand.slug}</code>
                    </td>
                    <td className="text-ellipsis" title={brand.description}>
                      {brand.description || '-'}
                    </td>
                    <td>
                      {brand.countryOfOrigin ? (
                        <span className="d-flex align-items-center gap-1">
                          <FaFlag size={12} />
                          {brand.countryOfOrigin}
                        </span>
                      ) : '-'}
                    </td>
                    <td>
                      {brand.website ? (
                        <a 
                          href={brand.website} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-decoration-none d-flex align-items-center gap-1"
                        >
                          <FaGlobe size={12} />
                          Visit
                        </a>
                      ) : '-'}
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${brand.isActive ? 'btn-success' : 'btn-danger'}`}
                        onClick={() => handleToggleActive(brand._id, brand.isActive)}
                        title={brand.isActive ? 'Click to deactivate' : 'Click to activate'}
                      >
                        {brand.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${brand.isFeatured ? 'btn-warning' : 'btn-secondary'}`}
                        onClick={() => handleToggleFeatured(brand._id, brand.isFeatured)}
                        title={brand.isFeatured ? 'Remove from featured' : 'Add to featured'}
                      >
                        {brand.isFeatured ? (
                          <span className="d-flex align-items-center gap-1">
                            <FaStar size={12} />
                            Featured
                          </span>
                        ) : 'Regular'}
                      </button>
                    </td>
                    <td>
                      <span className="badge bg-info">{brand.sortOrder || 0}</span>
                    </td>
                    <td className="date-cell">
                      {formatDate(brand.createdAt)}
                    </td>
                    <td className="date-cell">
                      {formatDate(brand.updatedAt)}
                    </td>
                    <td className="d-flex gap-2 action-buttons">
                      <Link
                        to={`/dashboard/edit-brand/${brand._id}`}
                        className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1 px-2"
                        title="Edit brand"
                      >
                        <FaEdit size={12} />
                        Edit
                      </Link>
                      <button
                        className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1 px-2"
                        onClick={() => handleDeleteBrand(brand._id, brand.name)}
                        title="Delete brand"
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
                <td colSpan="14" className="text-center empty-state-cell">
                  <div className="empty-state-content py-4">
                    <div className="text-muted mb-2" style={{ fontSize: '1.1rem' }}>
                      No brands found
                    </div>
                    {search ? (
                      <>
                        <div className="text-muted mb-3">
                          No brands match "<strong>{search}</strong>"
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
                          Get started by adding your first brand
                        </div>
                        <Link 
                          to="/dashboard/add-brand" 
                          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
                        >
                          <FaPlus size={12} />
                          Add Your First Brand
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
                    {selectedCount} brand(s) selected
                  </span>
                </div>
                <button
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => {
                    setSelectedBrands([]);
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
      {brands.length > 0 && !isLoading && (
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

export default Brands;