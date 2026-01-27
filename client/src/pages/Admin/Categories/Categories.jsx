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
  FaBox,
  FaFolder
} from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [showInactive, setShowInactive] = useState(false);
  const [sortBy, setSortBy] = useState('sortOrder');
  const [sortOrder, setSortOrder] = useState('asc');

  useEffect(() => {
    fetchCategories();
  }, [page, limit, search, showInactive, sortBy, sortOrder]);

  useEffect(() => {
    setSelectedCategories([]);
    setSelectAll(false);
  }, [categories, page]);

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const params = {
        page,
        limit,
        search,
        isActive: showInactive ? undefined : true,
        sortBy,
        sortOrder,
        includeChildren: false
      };

      const res = await axios.get('http://localhost:8000/api/categories', {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (res.data.success) {
        setCategories(res.data.data);
        setPage(res.data.pagination?.page || 1);
        setTotalPages(res.data.pagination?.pages || 1);
        setTotalRecords(res.data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      toast.error('Failed to fetch categories. Please try again.', {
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

  const renderCategoryName = (category) => {
    return (
      <div className="d-flex align-items-center">
        <FaFolder className={`me-2 ${category.level === 0 ? 'text-warning' : 'text-secondary'}`} />
        <div>
          <div className="fw-semibold">{category.name}</div>
          {category.isFeatured && (
            <small className="badge bg-warning">
              <FaStar size={10} /> Featured
            </small>
          )}
        </div>
      </div>
    );
  };

  const renderCategoryPath = (category) => {
    if (!category.ancestors || category.ancestors.length === 0) {
      return <span className="text-muted">Root Category</span>;
    }
    
    const path = category.ancestors.map(anc => anc.name).join(' > ');
    return (
      <div className="category-path" title={path + ' > ' + category.name}>
        <span className="text-muted">{path}</span>
        <FaAngleRight size={10} className="mx-1 text-muted" />
        <strong>{category.name}</strong>
      </div>
    );
  };

  const getLevelBadge = (level) => {
    let color = 'bg-secondary';
    let label = `Level ${level}`;
    
    if (level === 0) {
      color = 'bg-success';
      label = 'Root';
    } else if (level === 1) {
      color = 'bg-primary';
    } else if (level === 2) {
      color = 'bg-info';
    } else if (level >= 3) {
      color = 'bg-warning';
    }
    
    return <span className={`badge ${color}`}>{label}</span>;
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearch('');
    setPage(1);
  };

  const handleSelectCategory = (categoryId) => {
    setSelectedCategories(prev => {
      if (prev.includes(categoryId)) {
        return prev.filter(id => id !== categoryId);
      } else {
        return [...prev, categoryId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedCategories([]);
    } else {
      const allIds = categories.map(category => category._id);
      setSelectedCategories(allIds);
    }
    setSelectAll(!selectAll);
  };

  const handleDeleteCategory = async (categoryId, categoryName) => {
    // Custom confirmation toast
    const confirmToastId = toast.info(
      <div>
        <div className="fw-bold">Confirm Deletion</div>
        <div>Are you sure you want to delete "{categoryName}"?</div>
        <div className="mt-2 d-flex gap-2">
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => {
              toast.dismiss(confirmToastId);
              proceedWithDelete(categoryId, categoryName);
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

  const proceedWithDelete = async (categoryId, categoryName) => {
    const deletePromise = axios.delete(
      `http://localhost:8000/api/categories/${categoryId}`,
      { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
    );

    toast.promise(
      deletePromise,
      {
        pending: {
          render: 'Deleting category...',
          position: "top-right",
        },
        success: {
          render: `"${categoryName}" deleted successfully!`,
          type: "success",
          position: "top-right",
          autoClose: 3000,
          icon: '✅',
          onClose: () => {
            setSelectedCategories(prev => prev.filter(id => id !== categoryId));
            fetchCategories();
          }
        },
        error: {
          render({ data }) {
            return `Failed to delete category. ${data?.response?.data?.message || 'Please try again.'}`;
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
    if (selectedCategories.length === 0) {
      toast.warn('Please select at least one category to delete.', {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    const categoryNames = categories
      .filter(c => selectedCategories.includes(c._id))
      .map(c => c.name)
      .join(', ');

    const categoryCount = selectedCategories.length;
    
    // Custom confirmation toast
    const confirmToastId = toast.info(
      <div>
        <div className="fw-bold">Confirm Bulk Deletion</div>
        <div>Are you sure you want to delete {categoryCount} selected category(s)?</div>
        <div className="mt-2 small text-muted">
          Categories: {categoryNames.length > 100 ? categoryNames.substring(0, 100) + '...' : categoryNames}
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
    const deletePromises = selectedCategories.map(categoryId =>
      axios.delete(`http://localhost:8000/api/categories/${categoryId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })
    );

    const bulkDeletePromise = Promise.all(deletePromises);

    toast.promise(
      bulkDeletePromise,
      {
        pending: {
          render: `Deleting ${selectedCategories.length} category(s)...`,
          position: "top-right",
        },
        success: {
          render: `Successfully deleted ${selectedCategories.length} category(s)!`,
          type: "success",
          position: "top-right",
          autoClose: 3000,
          icon: '✅',
          onClose: () => {
            setSelectedCategories([]);
            setSelectAll(false);
            fetchCategories();
          }
        },
        error: {
          render({ data }) {
            return `Failed to delete some categories. ${data?.response?.data?.message || 'Please try again.'}`;
          },
          type: "error",
          position: "top-right",
          autoClose: 3000,
          icon: '❌'
        }
      }
    );
  };

  const handleToggleFeatured = async (categoryId, currentStatus) => {
    try {
      await axios.put(
        `http://localhost:8000/api/categories/${categoryId}`,
        { isFeatured: !currentStatus },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      fetchCategories();
      toast.success(`Category ${!currentStatus ? 'added to' : 'removed from'} featured list!`, {
        position: "top-right",
        autoClose: 3000,
      });
    } catch (error) {
      console.error(error);
      toast.error('Failed to update category status.', {
        position: "top-right",
        autoClose: 3000,
      });
    }
  };

  const handleToggleActive = async (categoryId, currentStatus) => {
    try {
      await axios.put(
        `http://localhost:8000/api/categories/${categoryId}`,
        { isActive: !currentStatus },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      fetchCategories();
      toast.success(`Category ${!currentStatus ? 'activated' : 'deactivated'}!`, {
        position: "top-right",
        autoClose: 3000,
      });
    } catch (error) {
      console.error(error);
      toast.error('Failed to update category status.', {
        position: "top-right",
        autoClose: 3000,
      });
    }
  };

  const selectedCount = selectedCategories.length;

  return (
    <div className="container-fluid px-3 categories-container">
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
            <span>Categories</span>
          </li>
        </ol>
      </nav>

      {/* Toolbar with Filters */}
      <div className="toolbar-container mb-3">
        <div className="d-flex justify-content-between align-items-center p-3 bg-white rounded">
          <div className="d-flex align-items-center gap-3">
            <Link 
              to="/dashboard/add-category" 
              className="btn btn-success px-4 d-flex align-items-center gap-2"
              style={{ height: '40px' }}
            >
              <FaPlus />
              Add Category
            </Link>
            
            {selectedCount > 0 && (
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted">
                  {selectedCount} category(s) selected
                </span>
                <button
                  className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2"
                  onClick={handleBulkDelete}
                  title="Delete selected categories"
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
                style={{ width: '140px' }}
              >
                <option value="name">Sort by Name</option>
                <option value="createdAt">Sort by Date</option>
                <option value="sortOrder">Sort by Order</option>
                <option value="level">Sort by Level</option>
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
                placeholder="Search categories..."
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

      {/* Categories Table */}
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
                      disabled={categories.length === 0}
                      style={{ cursor: 'pointer' }}
                    />
                  </div>
                </div>
              </th>
              <th style={{ width: '50px' }}>#</th>
              <th style={{ minWidth: '200px' }}>Category Name</th>
              <th style={{ minWidth: '150px' }}>Slug</th>
              <th style={{ minWidth: '250px' }}>Full Path</th>
              <th style={{ width: '80px' }}>Level</th>
              <th style={{ width: '80px' }}>Products</th>
              <th style={{ width: '80px' }}>Image</th>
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
                  <div className="mt-2 text-muted">Loading categories...</div>
                </td>
              </tr>
            ) : categories.length ? (
              categories.map((category, index) => {
                const isSelected = selectedCategories.includes(category._id);
                
                return (
                  <tr 
                    key={category._id}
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
                            onChange={() => handleSelectCategory(category._id)}
                            style={{ cursor: 'pointer' }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>{(page - 1) * limit + index + 1}</td>
                    
                    {/* Category Name */}
                    <td>
                      {renderCategoryName(category)}
                    </td>
                    
                    {/* Slug */}
                    <td>
                      <code className="text-truncate d-block" style={{ maxWidth: '150px' }} title={category.slug}>
                        {category.slug}
                      </code>
                    </td>
                    
                    {/* Full Path */}
                    <td className="text-ellipsis" title={renderCategoryPath(category).props.title}>
                      {renderCategoryPath(category)}
                    </td>
                    
                    {/* Level */}
                    <td>
                      {getLevelBadge(category.level || 0)}
                    </td>
                    
                    {/* Product Count */}
                    <td>
                      <span className="badge bg-secondary">
                        <FaBox size={10} className="me-1" />
                        {category.productCount || 0}
                      </span>
                    </td>
                    
                    {/* Image Column */}
                    <td className="img-col">
                      <div className="table-img-wrapper">
                        {category.image ? (
                          <img
                            src={`http://localhost:8000${category.image}`}
                            alt={category.name}
                            className="table-img"
                            loading="lazy"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.parentElement.innerHTML = `
                                <div class="table-img-placeholder">
                                  <FaImage size={16} />
                                </div>
                              `;
                            }}
                          />
                        ) : (
                          <div className="table-img-placeholder">
                            <FaImage size={16} className="text-muted" />
                          </div>
                        )}
                      </div>
                    </td>
                    
                    {/* Status */}
                    <td>
                      <button
                        className={`btn btn-sm ${category.isActive ? 'btn-success' : 'btn-danger'}`}
                        onClick={() => handleToggleActive(category._id, category.isActive)}
                        title={category.isActive ? 'Click to deactivate' : 'Click to activate'}
                      >
                        {category.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    
                    {/* Featured */}
                    <td>
                      <button
                        className={`btn btn-sm ${category.isFeatured ? 'btn-warning' : 'btn-secondary'}`}
                        onClick={() => handleToggleFeatured(category._id, category.isFeatured)}
                        title={category.isFeatured ? 'Remove from featured' : 'Add to featured'}
                      >
                        {category.isFeatured ? (
                          <span className="d-flex align-items-center gap-1">
                            <FaStar size={12} />
                            Featured
                          </span>
                        ) : 'Regular'}
                      </button>
                    </td>
                    
                    {/* Sort Order */}
                    <td>
                      <span className="badge bg-dark">{category.sortOrder || 0}</span>
                    </td>
                    
                    {/* Created Date */}
                    <td className="date-cell">
                      {formatDate(category.createdAt)}
                    </td>
                    
                    {/* Updated Date */}
                    <td className="date-cell">
                      {formatDate(category.updatedAt)}
                    </td>
                    
                    {/* Actions */}
                    <td className="d-flex gap-2 action-buttons">
                      <Link
                        to={`/dashboard/edit-category/${category._id}`}
                        className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1 px-2"
                        title="Edit category"
                      >
                        <FaEdit size={12} />
                        Edit
                      </Link>
                      <button
                        className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1 px-2"
                        onClick={() => handleDeleteCategory(category._id, category.name)}
                        title="Delete category"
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
                      No categories found
                    </div>
                    {search ? (
                      <>
                        <div className="text-muted mb-3">
                          No categories match "<strong>{search}</strong>"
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
                          Get started by adding your first category
                        </div>
                        <Link 
                          to="/dashboard/add-category" 
                          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
                        >
                          <FaPlus size={12} />
                          Add Your First Category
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
                    {selectedCount} category(s) selected
                  </span>
                </div>
                <button
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => {
                    setSelectedCategories([]);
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
      {categories.length > 0 && !isLoading && (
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

export default Categories;