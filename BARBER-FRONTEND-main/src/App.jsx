// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import useAuth from './hooks/useAuth'; 

// Import all necessary pages with .jsx extension
import Login from './pages/Auth/Login.jsx';
import Signup from './pages/Auth/Signup.jsx';
import ForgotPassword from './pages/Auth/ForgotPassword.jsx'; 
import ResetPassword from './pages/Auth/ResetPassword.jsx'; 
// -------------------------

import AdminDashboard from './pages/Admin/AdminDashboard.jsx';
import UserManagement from './pages/Admin/UserManagement.jsx';
import ServiceCatalog from './pages/Admin/ServiceCatalog.jsx';
import BarberSchedule from './pages/Barber/BarberSchedule.jsx';
import CustomerBooking from './pages/Customer/CustomerBooking.jsx';
import CustomerProfile from './pages/Customer/CustomerProfile.jsx';
import CustomerAppointments from './pages/Customer/CustomerAppointments.jsx';
import LoyaltyStatus from './pages/Customer/LoyaltyStatus.jsx';

// --- Helper Component to Protect Routes and Enforce Roles ---
const ProtectedRoute = ({ children, allowedRoles }) => {
    const { isAuthenticated, user } = useAuth();
    
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }
    
    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
        const defaultPath = 
            user.role === 'ADMIN' ? '/admin/dashboard' :
            user.role === 'BARBER' ? '/barber/schedule' :
            '/customer/booking'; 
            
        return <Navigate to={defaultPath} replace />; 
    }
    
    return children;
};


const App = () => {
    return (
        <Router>
            <Routes>
                {/* -------------------- PUBLIC ROUTES -------------------- */}
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                
                {/* CRITICAL FIX: Add the Reset Password route here outside ProtectedRoute */}
                <Route path="/reset-password" element={<ResetPassword />} />
                
                {/* -------------------- ADMIN ROUTES -------------------- */}
                <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><UserManagement /></ProtectedRoute>} />
                <Route path="/admin/services" element={<ProtectedRoute allowedRoles={['ADMIN']}><ServiceCatalog /></ProtectedRoute>} />

                {/* -------------------- BARBER ROUTES -------------------- */}
                <Route path="/barber/schedule" element={<ProtectedRoute allowedRoles={['BARBER', 'ADMIN']}><BarberSchedule /></ProtectedRoute>} />

                {/* -------------------- CUSTOMER ROUTES -------------------- */}
                <Route path="/customer/booking" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerBooking /></ProtectedRoute>} />
                <Route path="/customer/profile" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerProfile /></ProtectedRoute>} />
                <Route path="/customer/appointments" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerAppointments /></ProtectedRoute>} />
                <Route path="/customer/loyalty" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><LoyaltyStatus /></ProtectedRoute>} />
                
                {/* Fallback Routes */}
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="*" element={<Navigate to="/login" replace />} />

            </Routes>
        </Router>
    );
};

export default App;