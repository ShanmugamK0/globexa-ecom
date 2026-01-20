import React, { useState, useEffect } from 'react';
import axios from 'axios';

const UserProfile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:8000/api/auth/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUser(response.data);
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, []);

  if (loading) {
    return <div>Loading profile...</div>;
  }

  return (
    <div className="container mt-4">
      <div className="card">
        <div className="card-header">
          <h4>My Profile</h4>
        </div>
        <div className="card-body">
          {user && (
            <div className="row">
              <div className="col-md-4">
                {user.profileImage ? (
                  <img 
                    src={`http://localhost:8000/${user.profileImage}`} 
                    alt="Profile" 
                    className="img-fluid rounded-circle"
                    style={{ width: '200px', height: '200px', objectFit: 'cover' }}
                  />
                ) : (
                  <div className="text-center">
                    <i className="fas fa-user-circle fa-10x text-secondary"></i>
                  </div>
                )}
              </div>
              <div className="col-md-8">
                <h5>Personal Information</h5>
                <table className="table">
                  <tbody>
                    <tr>
                      <th>First Name</th>
                      <td>{user.firstName}</td>
                    </tr>
                    <tr>
                      <th>Last Name</th>
                      <td>{user.lastName}</td>
                    </tr>
                    <tr>
                      <th>Email</th>
                      <td>{user.email}</td>
                    </tr>
                    <tr>
                      <th>Role</th>
                      <td>{user.role}</td>
                    </tr>
                    <tr>
                      <th>Account Created</th>
                      <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserProfile;