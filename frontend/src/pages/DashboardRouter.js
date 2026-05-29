import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Dashboard Router Component
 * Redirects users to their appropriate dashboard based on user type
 */
const DashboardRouter = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userType = localStorage.getItem('userType');

    if (!token) {
      // Not logged in, redirect to login
      navigate('/login');
      return;
    }

    // Redirect based on user type
    switch (userType) {
      case 'tourist':
        navigate('/dashboard/tourist');
        break;
      case 'vendor':
        navigate('/dashboard/vendor');
        break;
      case 'admin':
        navigate('/dashboard/admin');
        break;
      default:
        // Unknown user type, redirect to login
        navigate('/login');
    }
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
};

export default DashboardRouter;
