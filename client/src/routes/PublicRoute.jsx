import { Navigate } from 'react-router-dom';

const PublicRoute = ({ children }) => {
  const token = localStorage.getItem('token');

  // If logged in → redirect to dashboard
  return token ? <Navigate to="/dashboard" replace /> : children;
};

export default PublicRoute;
