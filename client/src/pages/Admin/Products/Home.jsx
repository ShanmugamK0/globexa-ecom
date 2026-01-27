import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { 
  FaChevronLeft, 
  FaChevronRight, 
  FaSearch, 
  FaTimes,
  FaTrash,
  FaEdit,
  FaCheck,
  FaHome,
  FaAngleRight,
  FaImage,
  FaChevronRight as FaArrowRight
} from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import '../../../components/css/Home.css';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  useEffect(() => {
    fetchData();
  }, [page, limit, search]);

  useEffect(() => {
    setSelectedProducts([]);
    setSelectAll(false);
  }, [products, page]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(
        'http://localhost:8000/api/products',
        {
          params: {
            page,
            limit,
            search
          },
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      if (res.data.success) {
        setProducts(res.data.data);
        setPage(res.data.pagination.page);
        setTotalPages(res.data.pagination.pages);
        setTotalRecords(res.data.pagination.total);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load products!', {
        position: "top-right",
        autoClose: 3000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Helper function to format category hierarchy path
  const formatCategoryPath = (categoryHierarchy) => {
    if (!categoryHierarchy || !Array.isArray(categoryHierarchy) || categoryHierarchy.length === 0) {
      return '-';
    }
    
    // Extract names from hierarchy
    const pathNames = categoryHierarchy.map(cat => cat.name);
    
    // Join with separator
    return pathNames.join(' > ');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    return (
      <>
        <div>{d.toLocaleDateString()}</div>
        <small className="text-muted">{d.toLocaleTimeString()}</small>
      </>
    );
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearch('');
    setPage(1);
  };

  const handleSelectProduct = (productId) => {
    setSelectedProducts(prev => {
      if (prev.includes(productId)) {
        return prev.filter(id => id !== productId);
      } else {
        return [...prev, productId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedProducts([]);
    } else {
      const allIds = products.map(product => product._id);
      setSelectedProducts(allIds);
    }
    setSelectAll(!selectAll);
  };

  const handleDeleteProduct = async (productId, productName) => {
    // Use toast with promise for confirmation
    const confirmToastId = toast.info(
      <div>
        <div className="fw-bold">Confirm Deletion</div>
        <div>Are you sure you want to delete "{productName}"?</div>
        <div className="mt-2 d-flex gap-2">
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => {
              toast.dismiss(confirmToastId);
              proceedWithDelete(productId, productName);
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

  const proceedWithDelete = async (productId, productName) => {
    const deletePromise = axios.delete(
      `http://localhost:8000/api/products/${productId}`,
      { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
    );

    toast.promise(
      deletePromise,
      {
        pending: {
          render: 'Deleting product...',
          position: "top-right",
        },
        success: {
          render: `"${productName}" deleted successfully!`,
          type: "success", // Explicitly set type to success
          position: "top-right",
          autoClose: 3000,
          icon: '✅',
          onClose: () => {
            setSelectedProducts(prev => prev.filter(id => id !== productId));
            fetchData();
          }
        },
        error: {
          render({ data }) {
            return `Failed to delete product. ${data?.response?.data?.message || 'Please try again.'}`;
          },
          type: "error", // Explicitly set type to error
          position: "top-right",
          autoClose: 3000,
          icon: '❌'
        }
      }
    );
  };

  const handleBulkDelete = async () => {
    if (selectedProducts.length === 0) {
      toast.warn('Please select at least one product to delete.', {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    const productNames = products
      .filter(p => selectedProducts.includes(p._id))
      .map(p => p.title)
      .join(', ');

    const productCount = selectedProducts.length;
    
    // Custom confirmation toast
    const confirmToastId = toast.info(
      <div>
        <div className="fw-bold">Confirm Bulk Deletion</div>
        <div>Are you sure you want to delete {productCount} selected product(s)?</div>
        <div className="mt-2 small text-muted">
          Products: {productNames.length > 100 ? productNames.substring(0, 100) + '...' : productNames}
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
    const deletePromises = selectedProducts.map(productId =>
      axios.delete(`http://localhost:8000/api/products/${productId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      })
    );

    const bulkDeletePromise = Promise.all(deletePromises);

    toast.promise(
      bulkDeletePromise,
      {
        pending: {
          render: `Deleting ${selectedProducts.length} product(s)...`,
          position: "top-right",
        },
        success: {
          render: `Successfully deleted ${selectedProducts.length} product(s)!`,
          type: "success", // Explicitly set type to success
          position: "top-right",
          autoClose: 3000,
          icon: '✅',
          onClose: () => {
            setSelectedProducts([]);
            setSelectAll(false);
            fetchData();
          }
        },
        error: {
          render({ data }) {
            return `Failed to delete some products. ${data?.response?.data?.message || 'Please try again.'}`;
          },
          type: "error", // Explicitly set type to error
          position: "top-right",
          autoClose: 3000,
          icon: '❌'
        }
      }
    );
  };

  const selectedCount = selectedProducts.length;

  return (
    <div className="container-fluid px-3 home-container">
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
        theme="light"
        toastStyle={{
          borderRadius: '8px',
          fontSize: '14px',
          fontFamily: 'inherit'
        }}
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
            <span>Products</span>
          </li>
        </ol>
      </nav>

      {/* Toolbar with Bulk Actions */}
      <div className="toolbar-container mb-3">
        <div className="d-flex justify-content-between align-items-center p-3 bg-white rounded">
          <div className="d-flex align-items-center gap-3">
            <Link 
              to="/dashboard/add-product" 
              className="btn btn-success px-4"
              style={{ height: '40px', display: 'flex', alignItems: 'center' }}
            >
              + Add Product
            </Link>
            
            {selectedCount > 0 && (
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted">
                  {selectedCount} product(s) selected
                </span>
                <button
                  className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2"
                  onClick={handleBulkDelete}
                  title="Delete selected products"
                >
                  <FaTrash size={12} />
                  Delete Selected
                </button>
              </div>
            )}
          </div>
          
          <div className="input-group" style={{ width: '320px' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search products..."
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

      {/* TABLE Container */}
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
                      disabled={products.length === 0}
                      style={{ cursor: 'pointer' }}
                    />
                  </div>
                </div>
              </th>
              <th style={{ width: '50px' }}>#</th>
              <th style={{ width: '70px' }}>Image</th>
              <th style={{ minWidth: '150px' }}>Title</th>
              <th style={{ minWidth: '120px' }}>SKU</th>
              <th style={{ minWidth: '200px' }}>Description</th>
              <th style={{ width: '100px' }}>Brand</th>
              <th style={{ minWidth: '250px' }}>Category Path</th>
              <th style={{ width: '80px' }}>Price</th>
              <th style={{ width: '80px' }}>Stock</th>
              <th style={{ width: '90px' }}>Status</th>
              <th style={{ width: '90px' }}>Featured</th>
              <th style={{ width: '120px' }}>Created</th>
              <th style={{ width: '120px' }}>Updated</th>
              <th style={{ width: '140px' }} className="action-buttons">Actions</th>
            </tr>
          </thead>

          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="15" className="text-center py-4">
                  <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <div className="mt-2 text-muted">Loading products...</div>
                </td>
              </tr>
            ) : products.length ? (
              products.map((product, index) => {
                const isSelected = selectedProducts.includes(product._id);
                const categoryPath = formatCategoryPath(product.categoryHierarchy);
                
                return (
                  <tr 
                    key={product._id}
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
                            onChange={() => handleSelectProduct(product._id)}
                            style={{ cursor: 'pointer' }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>{(page - 1) * limit + index + 1}</td>
                    
                    {/* Image Column */}
                    <td className="img-col">
                      <div className="table-img-wrapper">
                        {product.mainImage ? (
                          <img
                            src={`http://localhost:8000${product.mainImage}`}
                            alt={product.title}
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
                    
                    <td className="text-ellipsis" title={product.title}>{product.title}</td>
                    <td className="text-ellipsis" title={product.mainSku}>{product.mainSku}</td>
                    <td className="text-ellipsis" title={product.description}>{product.description}</td>
                    <td>{product.brand?.name || '-'}</td>
                    
                    {/* Category Path Column */}
                    <td className="category-path-cell" title={categoryPath}>
                      {categoryPath !== '-' ? (
                        <div className="d-flex align-items-center gap-1 flex-wrap">
                          {product.categoryHierarchy && product.categoryHierarchy.length > 0 ? (
                            <>
                              <span className="text-ellipsis" style={{ maxWidth: '220px' }}>
                                {categoryPath}
                              </span>
                              <span className="badge bg-secondary" style={{ fontSize: '11px' }}>
                                {product.categoryHierarchy.length} level{product.categoryHierarchy.length > 1 ? 's' : ''}
                              </span>
                            </>
                          ) : (
                            <span className="text-muted">-</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    
                    <td>₹{product.sellingPrice}</td>
                    <td>
                      <span className={`badge ${product.stockQuantity < 10 ? 'bg-warning' : 'bg-success'}`}>
                        {product.stockQuantity}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${
                        product.status === 'active' ? 'bg-success' : 
                        product.status === 'inactive' ? 'bg-secondary' : 
                        'bg-warning'
                      }`}>
                        {product.status}
                      </span>
                    </td>
                    <td>
                      {product.isFeatured ? (
                        <span className="badge bg-primary">Yes</span>
                      ) : (
                        <span className="badge bg-secondary">No</span>
                      )}
                    </td>
                    <td className="date-cell">
                      {formatDate(product.createdAt)}
                    </td>
                    <td className="date-cell">
                      {formatDate(product.updatedAt)}
                    </td>
                    <td className="d-flex gap-2 action-buttons">
                      <Link
                        to={`/dashboard/edit-product/${product._id}`}
                        className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1 px-2"
                        title="Edit product"
                      >
                        <FaEdit size={12} />
                        Edit
                      </Link>
                      <button
                        className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1 px-2"
                        onClick={() => handleDeleteProduct(product._id, product.title)}
                        title="Delete product"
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
                <td colSpan="15" className="text-center empty-state-cell">
                  <div className="empty-state-content py-4">
                    <div className="text-muted mb-2" style={{ fontSize: '1.1rem' }}>
                      No products found
                    </div>
                    {search ? (
                      <>
                        <div className="text-muted mb-3">
                          No products match "<strong>{search}</strong>"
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
                          Get started by adding your first product
                        </div>
                        <Link 
                          to="/dashboard/add-product" 
                          className="btn btn-primary btn-sm"
                        >
                          Add Your First Product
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
                    {selectedCount} product(s) selected
                  </span>
                </div>
                <button
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => {
                    setSelectedProducts([]);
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

      {/* PAGINATION */}
      {products.length > 0 && !isLoading && (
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
              className="btn btn-outline-secondary btn-sm d-flex align-items-center justify-content-center"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              title="Previous page"
              style={{ width: '36px', height: '36px' }}
            >
              <FaChevronLeft size={14} />
            </button>

            <div className="d-flex gap-1 align-items-center">
              <small className="text-muted">
                Page {page} of {totalPages}
              </small>
            </div>

            <button
              className="btn btn-outline-secondary btn-sm d-flex align-items-center justify-content-center"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
              title="Next page"
              style={{ width: '36px', height: '36px' }}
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

export default Home;