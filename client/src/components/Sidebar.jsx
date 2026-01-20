import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FaTachometerAlt,
  FaBoxOpen,
  FaPlusCircle,
  FaChevronLeft,
  FaChevronRight,
  FaTrademark,
  FaSitemap,
  FaPercentage
} from 'react-icons/fa';

const Sidebar = ({ isCollapsed, onToggle, isMobileOpen = false }) => {
  const location = useLocation();
  const [logoError, setLogoError] = useState(false);

  const isActive = (path) => location.pathname === path ? 'active' : '';

  const menuItems = [
    { path: '/dashboard', icon: <FaTachometerAlt />, label: 'Dashboard', title: 'Dashboard' },
    { path: '/dashboard/products', icon: <FaBoxOpen />, label: 'Products', title: 'Products' },
    { path: '/dashboard/brands', icon: <FaTrademark />, label: 'Brands', title: 'Brands' },
    { path: '/dashboard/categories', icon: <FaSitemap />, label: 'Categories', title: 'Categories' },
    { path: '/dashboard/taxes', icon: <FaPercentage />, label: 'Taxes', title: 'Taxes' },
    { path: '/dashboard/discounts', icon: <FaPercentage />, label: 'Discounts', title: 'Discounts' }
  ];

  return (
    <>
      <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>
        {/* Sidebar Header */}
        <div className="sidebar-header">
          <div className="sidebar-logo">
            {!logoError ? (
              <img
                src="/logo.png"
                alt="Logo"
                onError={() => setLogoError(true)}
              />
            ) : (
              <h5>Admin Panel</h5>
            )}
          </div>
          
          <button 
            className="sidebar-toggle-btn"
            onClick={onToggle}
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <FaChevronRight /> : <FaChevronLeft />}
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="sidebar-nav">
          <ul className="nav flex-column">
            {menuItems.map((item) => (
              <li key={item.path} className="nav-item">
                <Link
                  to={item.path}
                  className={`nav-link ${isActive(item.path)}`}
                  title={item.label}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;