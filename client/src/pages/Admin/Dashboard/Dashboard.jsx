import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';

const Dashboard = () => {
  const [stats, setStats] = useState({
    summary: {
      totalProducts: 0,
      activeProducts: 0,
      inactiveProducts: 0,
      draftProducts: 0,
      featuredProducts: 0,
      totalCategories: 0,
      totalBrands: 0
    },
    stock: {
      inStock: 0,
      lowStock: 0,
      outOfStock: 0
    },
    pricing: {
      avgPrice: 0,
      maxPrice: 0,
      minPrice: 0,
      totalStockValue: 0
    }
  });
  
  const [loading, setLoading] = useState(true);
  const [productTrend, setProductTrend] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [statusData, setStatusData] = useState([]);
  const [brandData, setBrandData] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [inventoryAlerts, setInventoryAlerts] = useState([]);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82ca9d', '#ffc658', '#8dd1e1'];

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, alertsRes] = await Promise.all([
        axios.get('http://localhost:8000/api/dashboard/stats', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        axios.get('http://localhost:8000/api/dashboard/inventory-alerts', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        })
      ]);
      
      if (statsRes.data.success) {
        const data = statsRes.data.data;
        
        // Set stats
        setStats({
          summary: data.summary,
          stock: data.stock,
          pricing: data.pricing
        });
        
        // Format product trend data for chart
        const formattedTrend = data.charts.productTrend.map(item => ({
          month: item.month,
          products: item.products,
          revenue: item.products * 500 // Sample calculation
        }));
        setProductTrend(formattedTrend);
        
        // Set category data
        setCategoryData(data.charts.categoryDistribution);
        
        // Set status data
        setStatusData(data.charts.statusDistribution);
        
        // Format brand data for bar chart
        const formattedBrandData = data.charts.brandDistribution.map(brand => ({
          name: brand.name,
          products: brand.products
        }));
        setBrandData(formattedBrandData);
        
        // Set recent products
        setRecentProducts(data.lists.recentProducts);
        
        // Format top products
        const formattedTopProducts = data.lists.topStockValueProducts.map((product, index) => ({
          id: index + 1,
          name: product.title,
          sku: product.mainSku,
          stockValue: product.stockValue,
          price: product.sellingPrice,
          stock: product.stockQuantity
        }));
        setTopProducts(formattedTopProducts);
        
        // Set featured products
        setFeaturedProducts(data.lists.featuredProducts);
      }
      
      if (alertsRes.data.success) {
        // Combine low stock and out of stock alerts
        const allAlerts = [
          ...alertsRes.data.data.lowStockProducts.map(p => ({ ...p, type: 'low' })),
          ...alertsRes.data.data.outOfStockProducts.map(p => ({ ...p, type: 'out' }))
        ];
        setInventoryAlerts(allAlerts.slice(0, 5)); // Show only 5 alerts
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      
      // Fallback to sample data
      setStats({
        summary: {
          totalProducts: 120,
          activeProducts: 98,
          inactiveProducts: 15,
          draftProducts: 7,
          featuredProducts: 12,
          totalCategories: 8,
          totalBrands: 5
        },
        stock: {
          inStock: 86,
          lowStock: 8,
          outOfStock: 4
        },
        pricing: {
          avgPrice: 299.99,
          maxPrice: 1499.99,
          minPrice: 9.99,
          totalStockValue: 425000
        }
      });
      
      // Sample data for charts
      setProductTrend([
        { month: 'Jan', products: 15, revenue: 7500 },
        { month: 'Feb', products: 22, revenue: 11000 },
        { month: 'Mar', products: 18, revenue: 9000 },
        { month: 'Apr', products: 25, revenue: 12500 },
        { month: 'May', products: 20, revenue: 10000 },
        { month: 'Jun', products: 28, revenue: 14000 },
      ]);
      
      setCategoryData([
        { name: 'Electronics', value: 35, color: '#0088FE' },
        { name: 'Fashion', value: 25, color: '#00C49F' },
        { name: 'Home', value: 20, color: '#FFBB28' },
        { name: 'Books', value: 10, color: '#FF8042' },
        { name: 'Sports', value: 10, color: '#8884D8' },
      ]);
      
      setStatusData([
        { status: 'Active', count: 98, percentage: 82, color: '#10b981' },
        { status: 'Inactive', count: 15, percentage: 13, color: '#ef4444' },
        { status: 'Draft', count: 7, percentage: 5, color: '#f59e0b' }
      ]);
      
      setBrandData([
        { name: 'Apple', products: 35 },
        { name: 'Samsung', products: 28 },
        { name: 'Nike', products: 22 },
        { name: 'Adidas', products: 18 },
        { name: 'Sony', products: 15 },
      ]);
      
      setTopProducts([
        { id: 1, name: 'iPhone 15 Pro', sku: 'APPLE-IP15PRO', stockValue: 132000, price: 1099, stock: 120 },
        { id: 2, name: 'MacBook Air M2', sku: 'APPLE-MBA-M2', stockValue: 102000, price: 1199, stock: 85 },
        { id: 3, name: 'Samsung Galaxy S24', sku: 'SAMSUNG-S24', stockValue: 95000, price: 999, stock: 95 },
        { id: 4, name: 'Nike Air Max', sku: 'NIKE-AIRMAX', stockValue: 22500, price: 150, stock: 150 },
        { id: 5, name: 'Sony Headphones', sku: 'SONY-WH1000', stockValue: 40000, price: 200, stock: 200 },
      ]);
      
      setInventoryAlerts([
        { title: 'iPhone 15 Pro', stockQuantity: 5, type: 'low', sellingPrice: 1099 },
        { title: 'MacBook Air M2', stockQuantity: 8, type: 'low', sellingPrice: 1199 },
        { title: 'Samsung Galaxy S24', stockQuantity: 0, type: 'out', sellingPrice: 999 },
        { title: 'Nike Air Max', stockQuantity: 3, type: 'low', sellingPrice: 150 },
        { title: 'Sony Headphones', stockQuantity: 12, type: 'low', sellingPrice: 200 },
      ]);
      
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '70vh' }}>
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2 text-muted">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="mb-1">Dashboard Overview</h4>
          <p className="text-muted mb-0">
            Welcome back! Here's what's happening with your products today.
          </p>
        </div>
        <div className="text-end">
          <div className="text-muted small">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </div>
          <button 
            className="btn btn-sm btn-outline-primary mt-1"
            onClick={fetchDashboardData}
            disabled={loading}
          >
            <i className="fas fa-sync-alt me-1"></i>
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Stats Cards */}
      <div className="row mb-4">
        <div className="col-xl-3 col-md-6 mb-3">
          <div className="card border-start border-primary border-4 shadow-sm h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-muted mb-1">Total Products</h6>
                  <h2 className="mb-0">{stats.summary.totalProducts}</h2>
                  <div className="mt-2">
                    <span className="badge bg-primary bg-opacity-10 text-primary">
                      <i className="fas fa-box me-1"></i>
                      Products
                    </span>
                  </div>
                </div>
                <div className="bg-primary bg-opacity-10 p-3 rounded-circle">
                  <i className="fas fa-boxes text-primary fa-2x"></i>
                </div>
              </div>
              <div className="mt-3">
                <div className="d-flex justify-content-between small">
                  <span className="text-muted">Active: {stats.summary.activeProducts}</span>
                  <span className="text-success">
                    {Math.round((stats.summary.activeProducts / stats.summary.totalProducts) * 100)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-xl-3 col-md-6 mb-3">
          <div className="card border-start border-success border-4 shadow-sm h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-muted mb-1">Active Products</h6>
                  <h2 className="mb-0">{stats.summary.activeProducts}</h2>
                  <div className="mt-2">
                    <span className="badge bg-success bg-opacity-10 text-success">
                      <i className="fas fa-check-circle me-1"></i>
                      Live
                    </span>
                  </div>
                </div>
                <div className="bg-success bg-opacity-10 p-3 rounded-circle">
                  <i className="fas fa-check-circle text-success fa-2x"></i>
                </div>
              </div>
              <div className="mt-3">
                <div className="d-flex justify-content-between small">
                  <span className="text-muted">Inactive: {stats.summary.inactiveProducts}</span>
                  <span className="text-danger">
                    {Math.round((stats.summary.inactiveProducts / stats.summary.totalProducts) * 100)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-xl-3 col-md-6 mb-3">
          <div className="card border-start border-info border-4 shadow-sm h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-muted mb-1">Total Stock Value</h6>
                  <h2 className="mb-0">{formatCurrency(stats.pricing.totalStockValue)}</h2>
                  <div className="mt-2">
                    <span className="badge bg-info bg-opacity-10 text-info">
                      <i className="fas fa-dollar-sign me-1"></i>
                      Value
                    </span>
                  </div>
                </div>
                <div className="bg-info bg-opacity-10 p-3 rounded-circle">
                  <i className="fas fa-chart-line text-info fa-2x"></i>
                </div>
              </div>
              <div className="mt-3">
                <div className="d-flex justify-content-between small">
                  <span className="text-muted">Avg Price: {formatCurrency(stats.pricing.avgPrice)}</span>
                  <span className="text-info">
                    <i className="fas fa-chart-bar me-1"></i>
                    Avg
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-xl-3 col-md-6 mb-3">
          <div className="card border-start border-warning border-4 shadow-sm h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-muted mb-1">Inventory Alerts</h6>
                  <h2 className="mb-0">{stats.stock.lowStock + stats.stock.outOfStock}</h2>
                  <div className="mt-2">
                    <span className="badge bg-warning bg-opacity-10 text-warning">
                      <i className="fas fa-exclamation-triangle me-1"></i>
                      Alerts
                    </span>
                  </div>
                </div>
                <div className="bg-warning bg-opacity-10 p-3 rounded-circle">
                  <i className="fas fa-exclamation-triangle text-warning fa-2x"></i>
                </div>
              </div>
              <div className="mt-3">
                <div className="d-flex justify-content-between small">
                  <span className="text-muted">Low: {stats.stock.lowStock}</span>
                  <span className="text-danger">Out: {stats.stock.outOfStock}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="row mb-4">
        {/* Product Trend Chart */}
        <div className="col-xl-8 col-lg-7 mb-4">
          <div className="card shadow-sm h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h6 className="mb-0">
                <i className="fas fa-chart-line me-2 text-primary"></i>
                Product Growth (Last 6 Months)
              </h6>
              <div className="btn-group btn-group-sm">
                <button className="btn btn-outline-secondary active">6M</button>
                <button className="btn btn-outline-secondary">1Y</button>
                <button className="btn btn-outline-secondary">All</button>
              </div>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={productTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" stroke="#666" />
                  <YAxis stroke="#666" />
                  <Tooltip 
                    formatter={(value) => [value, 'Value']}
                    labelFormatter={(label) => `Month: ${label}`}
                  />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="products" 
                    stroke="#0088FE" 
                    fill="#0088FE"
                    fillOpacity={0.3}
                    strokeWidth={2}
                    name="New Products"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Category Distribution */}
        <div className="col-xl-4 col-lg-5 mb-4">
          <div className="card shadow-sm h-100">
            <div className="card-header">
              <h6 className="mb-0">
                <i className="fas fa-chart-pie me-2 text-success"></i>
                Category Distribution
              </h6>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value}%`, 'Percentage']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div className="row mb-4">
        {/* Status Distribution */}
        <div className="col-xl-4 col-lg-6 mb-4">
          <div className="card shadow-sm h-100">
            <div className="card-header">
              <h6 className="mb-0">
                <i className="fas fa-chart-bar me-2 text-info"></i>
                Product Status
              </h6>
            </div>
            <div className="card-body">
              <div className="row">
                {statusData.map((item, index) => (
                  <div className="col-12 mb-3" key={index}>
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <div className="d-flex align-items-center">
                        <div 
                          className="rounded-circle me-2" 
                          style={{ 
                            width: '12px', 
                            height: '12px', 
                            backgroundColor: item.color 
                          }}
                        ></div>
                        <span className="fw-semibold">{item.status}</span>
                      </div>
                      <span className="fw-bold">{item.count}</span>
                    </div>
                    <div className="progress" style={{ height: '8px' }}>
                      <div 
                        className="progress-bar" 
                        role="progressbar" 
                        style={{ 
                          width: `${item.percentage}%`,
                          backgroundColor: item.color
                        }}
                        aria-valuenow={item.percentage}
                        aria-valuemin="0"
                        aria-valuemax="100"
                      ></div>
                    </div>
                    <div className="text-end mt-1 small text-muted">
                      {item.percentage}% of total
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Brand Distribution */}
        <div className="col-xl-4 col-lg-6 mb-4">
          <div className="card shadow-sm h-100">
            <div className="card-header">
              <h6 className="mb-0">
                <i className="fas fa-tags me-2 text-warning"></i>
                Top Brands
              </h6>
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={brandData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" stroke="#666" />
                  <YAxis stroke="#666" />
                  <Tooltip formatter={(value) => [value, 'Products']} />
                  <Bar 
                    dataKey="products" 
                    fill="#FFBB28"
                    radius={[4, 4, 0, 0]}
                    name="Products"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Inventory Alerts */}
        <div className="col-xl-4 col-lg-6 mb-4">
          <div className="card shadow-sm h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h6 className="mb-0">
                <i className="fas fa-exclamation-triangle me-2 text-danger"></i>
                Inventory Alerts
              </h6>
              <span className="badge bg-danger">
                {inventoryAlerts.length} Alerts
              </span>
            </div>
            <div className="card-body p-0">
              <div className="list-group list-group-flush">
                {inventoryAlerts.length > 0 ? (
                  inventoryAlerts.map((alert, index) => (
                    <div 
                      key={index}
                      className="list-group-item list-group-item-action border-0 py-3"
                    >
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <div className="fw-semibold">{alert.title}</div>
                          <small className="text-muted">SKU: {alert.mainSku || 'N/A'}</small>
                        </div>
                        <div className="text-end">
                          <div className={`badge ${alert.type === 'out' ? 'bg-danger' : 'bg-warning'}`}>
                            {alert.type === 'out' ? 'Out of Stock' : 'Low Stock'}
                          </div>
                          <div className="text-muted small mt-1">
                            Stock: {alert.stockQuantity} units
                          </div>
                        </div>
                      </div>
                      {alert.sellingPrice && (
                        <div className="mt-2 d-flex justify-content-between">
                          <small className="text-muted">
                            Price: {formatCurrency(alert.sellingPrice)}
                          </small>
                          <Link 
                            to={`/dashboard/edit-product/${alert._id}`}
                            className="btn btn-sm btn-outline-primary"
                          >
                            Restock
                          </Link>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-5">
                    <i className="fas fa-check-circle fa-2x text-success mb-3"></i>
                    <p className="text-muted">No inventory alerts</p>
                  </div>
                )}
              </div>
              {inventoryAlerts.length > 0 && (
                <div className="card-footer">
                  <Link to="/dashboard/products" className="btn btn-sm btn-outline-primary w-100">
                    View All Alerts
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Third Row - Tables */}
      <div className="row">
        {/* Top Products by Value */}
        <div className="col-xl-6 mb-4">
          <div className="card shadow-sm h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h6 className="mb-0">
                <i className="fas fa-star me-2 text-warning"></i>
                Top Products by Stock Value
              </h6>
              <span className="badge bg-primary">Total: {formatCurrency(stats.pricing.totalStockValue)}</span>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>#</th>
                      <th>Product</th>
                      <th className="text-center">Stock</th>
                      <th className="text-end">Price</th>
                      <th className="text-end">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topProducts.map((product) => (
                      <tr key={product.id}>
                        <td className="fw-semibold">{product.id}</td>
                        <td>
                          <div className="fw-semibold">{product.name}</div>
                          <small className="text-muted">{product.sku}</small>
                        </td>
                        <td className="text-center">
                          <span className={`badge ${product.stock < 10 ? 'bg-warning' : 'bg-success'}`}>
                            {product.stock} units
                          </span>
                        </td>
                        <td className="text-end fw-semibold">
                          {formatCurrency(product.price)}
                        </td>
                        <td className="text-end fw-bold text-primary">
                          {formatCurrency(product.stockValue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Products & Quick Stats */}
        <div className="col-xl-6 mb-4">
          <div className="row h-100">
            {/* Recent Products */}
            <div className="col-12 mb-4">
              <div className="card shadow-sm h-100">
                <div className="card-header d-flex justify-content-between align-items-center">
                  <h6 className="mb-0">
                    <i className="fas fa-history me-2 text-secondary"></i>
                    Recent Products
                  </h6>
                  <Link to="/dashboard/products" className="btn btn-sm btn-outline-secondary">
                    View All
                  </Link>
                </div>
                <div className="card-body p-0">
                  <div className="list-group list-group-flush">
                    {recentProducts.slice(0, 5).map((product, index) => (
                      <div 
                        key={index}
                        className="list-group-item list-group-item-action border-0 py-2"
                      >
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <div className="fw-semibold">{product.title}</div>
                            <small className="text-muted">
                              SKU: {product.mainSku} • Added: {new Date(product.createdAt).toLocaleDateString()}
                            </small>
                          </div>
                          <div className="text-end">
                            <span className={`badge ${product.status === 'active' ? 'bg-success' : 'bg-secondary'}`}>
                              {product.status}
                            </span>
                            <div className="fw-semibold mt-1">
                              {formatCurrency(product.sellingPrice)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="col-12">
              <div className="card shadow-sm">
                <div className="card-header">
                  <h6 className="mb-0">
                    <i className="fas fa-chart-bar me-2 text-info"></i>
                    Quick Statistics
                  </h6>
                </div>
                <div className="card-body">
                  <div className="row text-center">
                    <div className="col-4">
                      <div className="p-3">
                        <div className="text-muted small mb-1">Categories</div>
                        <h4 className="mb-0">{stats.summary.totalCategories}</h4>
                      </div>
                    </div>
                    <div className="col-4 border-start">
                      <div className="p-3">
                        <div className="text-muted small mb-1">Brands</div>
                        <h4 className="mb-0">{stats.summary.totalBrands}</h4>
                      </div>
                    </div>
                    <div className="col-4 border-start">
                      <div className="p-3">
                        <div className="text-muted small mb-1">Featured</div>
                        <h4 className="mb-0">{stats.summary.featuredProducts}</h4>
                      </div>
                    </div>
                  </div>
                  <div className="row text-center border-top">
                    <div className="col-4 pt-3">
                      <div className="p-2">
                        <div className="text-muted small mb-1">Max Price</div>
                        <div className="fw-bold text-success">
                          {formatCurrency(stats.pricing.maxPrice)}
                        </div>
                      </div>
                    </div>
                    <div className="col-4 border-start pt-3">
                      <div className="p-2">
                        <div className="text-muted small mb-1">Min Price</div>
                        <div className="fw-bold text-info">
                          {formatCurrency(stats.pricing.minPrice)}
                        </div>
                      </div>
                    </div>
                    <div className="col-4 border-start pt-3">
                      <div className="p-2">
                        <div className="text-muted small mb-1">Drafts</div>
                        <div className="fw-bold text-warning">
                          {stats.summary.draftProducts}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;