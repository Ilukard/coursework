// File: src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const ProtectedRoute = () => {
  const token = localStorage.getItem('token');

  // Если токен есть, показываем дочерний компонент (страницу), иначе - редирект на /auth
  return token ? <Outlet /> : <Navigate to="/auth" />;
};

export default ProtectedRoute;
