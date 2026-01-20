import React from 'react';
import {
  createBrowserRouter,
  RouterProvider,
  Navigate
} from 'react-router-dom';

import Layout from './components/Layout';
import Login from './pages/Admin/Users/Login';
import Dashboard from './pages/Admin/Dashboard/Dashboard';
import Home from './pages/Admin/Products/Home';
import AddProduct from './pages/Admin/Products/AddProduct';
import ForgotPassword from './pages/Admin/Users/ForgotPassword';
import OtpVerify from './pages/Admin/Users/OtpVerify';
import ChangePassword from './pages/Admin/Users/ChangePassword';
import UserProfile from './pages/Admin/Users/UserProfile'; // Add this if you have it
import Brands from './pages/Admin/Brands/Brands';
import AddBrand from './pages/Admin/Brands/AddBrand';
import Categories from './pages/Admin/Categories/Categories';
import AddCategory from './pages/Admin/Categories/AddCategory';
import Taxes from './pages/Admin/Taxes/Taxes';
import AddTax from './pages/Admin/Taxes/AddTax';
import Discounts from './pages/Admin/Discounts/Discounts';
import AddDiscount from './pages/Admin/Discounts/AddDiscount';

import ProtectedRoute from './routes/ProtectedRoute';
import PublicRoute from './routes/PublicRoute';

const router = createBrowserRouter([
  // Root redirect
  {
    path: "/",
    element: <Navigate to="/login" replace />
  },

  // 🔓 PUBLIC ROUTES (BLOCKED AFTER LOGIN)
  {
    path: "/login",
    element: (
      <PublicRoute>
        <Login />
      </PublicRoute>
    )
  },
  {
    path: "/forgot-password",
    element: (
      <PublicRoute>
        <ForgotPassword />
      </PublicRoute>
    )
  },
  {
    path: "/otp-verify/:email",
    element: (
      <PublicRoute>
        <OtpVerify />
      </PublicRoute>
    )
  },
  {
    path: "/change-password/:email",
    element: (
      <PublicRoute>
        <ChangePassword />
      </PublicRoute>
    )
  },

  // 🔐 PROTECTED ROUTES
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: "products", element: <Home /> },
      { path: "add-product", element: <AddProduct /> },
      { path: "edit-product/:id", element: <AddProduct /> },

      { path: "brands", element: <Brands /> },
      { path: "add-brand", element: <AddBrand /> },
      { path: "edit-brand/:id", element: <AddBrand /> },

      { path: "categories", element: <Categories /> },
      { path: "add-category", element: <AddCategory /> },
      { path: "edit-category/:id", element: <AddCategory /> },

      { path: "taxes", element: <Taxes /> },
      { path: "add-tax", element: <AddTax /> },
      { path: "edit-tax/:id", element: <AddTax /> },

      { path: "discounts", element: <Discounts /> },
      { path: "add-discount", element: <AddDiscount /> },
      { path: "edit-discount/:id", element: <AddDiscount /> },

      { path: "profile", element: <UserProfile /> }, // Add this route
      { path: "change-password", element: <ChangePassword /> } // Add this for in-app password change
    ]
  },

  // Catch-all
  {
    path: "*",
    element: <Navigate to="/login" replace />
  }
]);

const App = () => {
  return <RouterProvider router={router} />;
};

export default App;