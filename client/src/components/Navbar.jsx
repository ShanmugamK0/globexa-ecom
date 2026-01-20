import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaUserCircle,
  FaUser,
  FaKey,
  FaSignOutAlt,
  FaBars
} from 'react-icons/fa';

const Navbar = ({ onSidebarToggle }) => {
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  const user = JSON.parse(localStorage.getItem('user'));

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const profileImageUrl = user?.profileImage
    ? `http://localhost:8000/${user.profileImage.replace(/\\/g, '/')}`
    : null;

  return (
    <nav className="page-header">
      <div className="navbar navbar-expand">
        <div className="container-fluid px-0">
          {/* Left Side: Brand & Mobile Toggle */}
          <div className="d-flex align-items-center">
            <button 
              className="mobile-toggle-btn"
              onClick={onSidebarToggle}
              title="Toggle Sidebar"
            >
              <FaBars />
            </button>
          </div>

          {/* Right Side: User Profile */}
          {user && (
            <div className="position-relative" ref={dropdownRef}>
              <div 
                className="user-profile d-flex align-items-center gap-2"
                onClick={() => setIsProfileOpen(!isProfileOpen)}
              >
                {profileImageUrl ? (
                  <img 
                    src={profileImageUrl} 
                    alt="Profile" 
                    className="profile-img"
                  />
                ) : (
                  <FaUserCircle size={36} color="#6c757d" />
                )}
                
                <div className="d-none d-md-block">
                  <span className="user-name fw-semibold text-dark">
                    {user.firstName} {user.lastName}
                  </span>
                  <br />
                  <small className="text-muted">{user.role}</small>
                </div>
              </div>

              {/* Profile Dropdown */}
              {isProfileOpen && (
                <div className="profile-dropdown dropdown-menu show position-absolute end-0 mt-2">
                  <div className="px-3 py-2 border-bottom">
                    <div className="fw-bold">{user.firstName} {user.lastName}</div>
                    <small className="text-muted">{user.role}</small>
                  </div>
                  
                  <button 
                    className="dropdown-item d-flex align-items-center gap-2"
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigate('/dashboard/profile');
                    }}
                  >
                    <FaUser /> My Profile
                  </button>
                  
                  <button 
                    className="dropdown-item d-flex align-items-center gap-2"
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigate('/dashboard/change-password');
                    }}
                  >
                    <FaKey /> Change Password
                  </button>
                  
                  <div className="dropdown-divider"></div>
                  
                  <button 
                    className="dropdown-item d-flex align-items-center gap-2 text-danger"
                    onClick={handleLogout}
                  >
                    <FaSignOutAlt /> Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;