// src/pages/Barber/BarberRegister.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import api from '../../services/api';

const BarberRegister = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        fullName: '',
        phoneNumber: '',
        specialization: '',
        yearsOfExperience: '',
        licenseNumber: '',
        isAvailable: true
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Redirect non-barbers away from registration page
    useEffect(() => {
        if (user?.role && user.role !== 'BARBER') {
            navigate('/customer/booking');
            return;
        }
    }, [user, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true); setError(''); setSuccess('');
        
        try {
            // First create user account
            const userResponse = await api.post('/users', {
                email: formData.email,
                password: formData.password,
                fullName: formData.fullName,
                phoneNumber: formData.phoneNumber,
                role: 'BARBER'
            });
            
            // Then create barber profile
            const barberResponse = await api.post('/barbers', {
                userId: userResponse.data.id,
                specialization: formData.specialization,
                yearsOfExperience: parseInt(formData.yearsOfExperience),
                licenseNumber: formData.licenseNumber,
                isAvailable: formData.isAvailable
            });
            
            setSuccess('✅ Registration successful! You can now log in and manage your appointments.');
            setFormData({
                email: '',
                password: '',
                fullName: '',
                phoneNumber: '',
                specialization: '',
                yearsOfExperience: '',
                licenseNumber: '',
                isAvailable: true
            });
            
            // Redirect to login after 3 seconds
            setTimeout(() => {
                navigate('/login');
            }, 3000);
            
        } catch (err) {
            console.error('Registration error:', err);
            setError('Registration failed: ' + (err.response?.data || err.message));
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: '#0f0f0f',
            color: '#fff',
            fontFamily: 'Inter, sans-serif',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px'
        }}>
            <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                padding: '40px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                width: '100%',
                maxWidth: '400px'
            }}>
                <h1 style={{
                    fontSize: '28px',
                    fontWeight: '800',
                    marginBottom: '24px',
                    color: '#1a1a1a',
                    textAlign: 'center'
                }}>
                    ✂️ Barber Registration
                </h1>
                
                <p style={{
                    fontSize: '16px',
                    color: '#666',
                    textAlign: 'center',
                    marginBottom: '32px'
                }}>
                    Join our team of professional barbers
                </p>

                {error && (
                    <div style={{
                        backgroundColor: '#fee2e2',
                        color: '#991b1b',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        marginBottom: '16px',
                        textAlign: 'center'
                    }}>
                        {error}
                    </div>
                )}

                {success && (
                    <div style={{
                        backgroundColor: '#d4edda',
                        color: '#155724',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        marginBottom: '16px',
                        textAlign: 'center'
                    }}>
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <label style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '4px' }}>
                            Email Address *
                        </label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={handleChange('email')}
                            required
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                fontSize: '14px',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <label style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '4px' }}>
                            Full Name *
                        </label>
                        <input
                            type="text"
                            value={formData.fullName}
                            onChange={handleChange('fullName')}
                            required
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                fontSize: '14px',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <label style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '4px' }}>
                            Phone Number *
                        </label>
                        <input
                            type="tel"
                            value={formData.phoneNumber}
                            onChange={handleChange('phoneNumber')}
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                fontSize: '14px',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <label style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '4px' }}>
                            Specialization *
                        </label>
                        <input
                            type="text"
                            value={formData.specialization}
                            onChange={handleChange('specialization')}
                            required
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                fontSize: '14px',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <label style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '4px' }}>
                            Years of Experience *
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="50"
                            value={formData.yearsOfExperience}
                            onChange={handleChange('yearsOfExperience')}
                            required
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                fontSize: '14px',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <label style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '4px' }}>
                            License Number *
                        </label>
                        <input
                            type="text"
                            value={formData.licenseNumber}
                            onChange={handleChange('licenseNumber')}
                            required
                            style={{
                                width: '100%',
                                padding: '12px 16px',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                fontSize: '14px',
                                boxSizing: 'border-box'
                            }}
                        />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                        <label style={{ fontSize: '14px', color: '#374151', marginRight: '8px' }}>
                            <input
                                type="checkbox"
                                checked={formData.isAvailable}
                                onChange={(e) => handleChange('isAvailable')(e.target.checked)}
                                style={{ marginRight: '4px' }}
                            />
                            Available for appointments
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: '14px 24px',
                            backgroundColor: loading ? '#9ca3af' : '#1a1a1a',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '16px',
                            fontWeight: '600',
                            cursor: loading ? 'not-allowed' : 'pointer'
                        }}
                    >
                        {loading ? 'Registering...' : '📝 Register as Barber'}
                    </button>
                </form>

                <div style={{
                    textAlign: 'center',
                    marginTop: '24px',
                    padding: '16px',
                    fontSize: '14px',
                    color: '#666'
                }}>
                    Already have an account?{' '}
                    <Link 
                        to="/login" 
                        style={{ 
                            color: '#1a1a1a', 
                            textDecoration: 'underline' 
                        }}
                    >
                        Log in here
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default BarberRegister;
