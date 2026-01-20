import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import Footer from './Footer';
import { Outlet } from 'react-router-dom';

const Layout = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Check if mobile on mount and resize
  useEffect(() => {
    const checkIfMobile = () => {
      const mobile = window.innerWidth < 992;
      setIsMobile(mobile);
      if (!mobile) {
        setIsMobileOpen(false); // Close mobile sidebar on desktop
      }
    };

    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  // Load sidebar state from localStorage
  useEffect(() => {
    const savedState = localStorage.getItem('sidebarCollapsed');
    if (savedState !== null) {
      setSidebarCollapsed(JSON.parse(savedState));
    }
  }, []);

  // Save sidebar state to localStorage
  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', JSON.stringify(sidebarCollapsed));
  }, [sidebarCollapsed]);

  // Handle sidebar toggle
  const handleSidebarToggle = () => {
    if (isMobile) {
      // Mobile: toggle the drawer
      setIsMobileOpen(prev => !prev);
    } else {
      // Desktop: toggle collapsed state
      setSidebarCollapsed(prev => !prev);
    }
  };

  // Close mobile sidebar when clicking on overlay or navigating
  const handleCloseMobileSidebar = () => {
    if (isMobile && isMobileOpen) {
      setIsMobileOpen(false);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar 
        isCollapsed={isMobile ? false : sidebarCollapsed} // Don't collapse on mobile
        onToggle={handleSidebarToggle}
        isMobileOpen={isMobileOpen}
      />
      
      {isMobileOpen && (
        <div 
          className="sidebar-overlay" 
          onClick={handleCloseMobileSidebar}
        />
      )}
      
      <div className="main-content">
        <Navbar onSidebarToggle={handleSidebarToggle} />
        
        <main className="content-area" onClick={handleCloseMobileSidebar}>
          <Outlet />
        </main>
        
        <Footer />
      </div>
    </div>
  );
};

export default Layout;