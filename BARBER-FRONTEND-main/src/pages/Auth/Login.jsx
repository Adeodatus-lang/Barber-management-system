// src/pages/Auth/Login.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import useAuth from '../../hooks/useAuth'; 

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otpCode, setOtpCode] = useState(''); 
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [otpSent, setOtpSent] = useState(false);

    const { loginWithToken } = useAuth(); 
    const navigate = useNavigate();

    // --- FIX: Clear Stale Tokens on Load ---
    useEffect(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }, []);

    // --- HELPER: Parse JWT Safely ---
    const parseJwt = (token) => {
        try {
            if (!token) return null;
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonPayload);
        } catch (e) {
            // FIX: Log the error so 'e' is used, satisfying the linter
            console.error("Error parsing JWT:", e);
            return null;
        }
    };

    // --- STEP 1: Handle Initial Login (Send OTP) ---
    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        setIsLoading(true);

        try {
            // Trigger OTP generation
            await api.post('/auth/login', { email, password });
            
            setOtpSent(true); 
            setMessage('A verification code has been sent to your email.');
            setError(''); 
        } catch (errorObj) {
            // Check if it's a connection error (backend not running)
            if (errorObj.code === 'ERR_NETWORK' || errorObj.message?.includes('Network Error') || errorObj.message?.includes('CONNECTION_REFUSED')) {
                setError('Cannot connect to server. Please make sure the backend is running on http://localhost:8080');
            } else {
                const msg = errorObj.response?.data?.message || errorObj.response?.data || 'Login failed. Check credentials or try again.';
                setError(typeof msg === 'string' ? msg : 'Login failed. Check credentials or try again.');
            }
            setMessage('');
        } finally {
            setIsLoading(false);
        }
    };

    // --- STEP 2: Handle OTP Verification & Redirect ---
    const handleOtpVerify = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        setIsLoading(true);
        
        try {
            // Verify code
            const response = await api.post('/auth/verify-otp', { 
                email, 
                otp: otpCode 
            });

            const { token } = response.data;
            
            // 1. Update Global Auth State using loginWithToken (returns the role)
            const userRole = loginWithToken(token);
            
            // 2. Dynamic Redirection Logic based on role
            if (userRole === 'ADMIN') {
                navigate('/admin/dashboard');
            } else if (userRole === 'BARBER') {
                navigate('/barber/schedule');
            } else {
                navigate('/customer/booking');
            }

        } catch (errorObj) {
             const msg = errorObj.response?.data || errorObj.response?.data?.message || 'Invalid or expired code.';
             setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
             setMessage('');
        } finally {
            setIsLoading(false);
        }
    };

    // --- RENDER LOGIC ---

    if (otpSent) {
        return (
            <div style={styles.container}>
                <form onSubmit={handleOtpVerify} style={styles.form}>
                    <div style={styles.headerGroup}>
                        <div style={styles.icon}>✉️</div> 
                        <h2 style={styles.header}>Verify OTP</h2>
                        <p style={styles.subHeader}>Enter the 6-digit code sent to {email}</p>
                    </div>

                    {message && <p style={styles.success}>{message}</p>}
                    {error && <p style={styles.error}>{error}</p>}
                    
                    <div style={styles.inputGroup}>
                        <input
                            type="text"
                            placeholder="Enter 6-digit OTP"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            maxLength={6}
                            required
                            style={styles.input}
                        />
                    </div>
                    
                    <button type="submit" disabled={isLoading} style={isLoading ? styles.buttonLoading : styles.button}>
                        {isLoading ? 'Verifying...' : 'Verify Code'}
                    </button>
                    
                    <div style={styles.links}>
                        <span 
                            onClick={() => setOtpSent(false)} 
                            style={{...styles.link, cursor: 'pointer'}}
                        >
                            Use different credentials
                        </span>
                    </div>
                </form>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <form onSubmit={handleLoginSubmit} style={styles.form}>
                <div style={styles.headerGroup}>
                    <div style={styles.emblemContainer}>
                       <div style={styles.icon}>✂️</div> 
                    </div>
                    <h2 style={styles.header}>BARBERSHOP BMS</h2>
                    <p style={styles.subHeader}>Management System Access</p>
                </div>
                
                {error && <p style={styles.error}>{error}</p>}
                
                <div style={styles.inputGroup}>
                    <input 
                        type="email" 
                        placeholder="Email" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        required 
                        style={styles.input} 
                    />
                </div>
                <div style={styles.inputGroup}>
                    <input 
                        type="password" 
                        placeholder="Password" 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        required 
                        style={styles.input} 
                    />
                </div>
                
                <button type="submit" disabled={isLoading} style={isLoading ? styles.buttonLoading : styles.button}>
                    {isLoading ? 'Checking...' : 'Log In'}
                </button>
                
                <div style={styles.links}>
                    <Link to="/forgot-password" style={styles.link}>Forgot Password?</Link>
                    <Link to="/signup" style={styles.link}>Sign Up</Link>
                </div>
            </form>
        </div>
    );
};

// --- STYLES ---
const styles = {
    container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#171717', padding: '1rem' },
    form: { backgroundColor: '#262626', padding: '40px', borderRadius: '16px', boxShadow: '0 20px 25px rgba(0,0,0,0.7)', width: '100%', maxWidth: '480px', border: '2px solid #333' },
    headerGroup: { textAlign: 'center', marginBottom: '40px' },
    emblemContainer: { display: 'inline-block', border: '4px solid #fff', borderRadius: '50%', padding: '10px', marginBottom: '10px', backgroundColor: '#ffc107' },
    icon: { color: '#171717', fontSize: '48px', lineHeight: '1' },
    header: { fontSize: '32px', fontWeight: '900', color: '#fff', marginBottom: '4px', marginTop: '10px' },
    subHeader: { color: '#a3a3a3', fontSize: '16px' },
    error: { color: '#ff4d4d', fontSize: '14px', marginBottom: '20px', textAlign: 'center', padding: '10px', backgroundColor: 'rgba(255, 77, 77, 0.1)', borderRadius: '6px' },
    success: { color: '#4ade80', fontSize: '14px', marginBottom: '20px', textAlign: 'center', padding: '10px', backgroundColor: 'rgba(74, 222, 128, 0.1)', borderRadius: '6px' },
    inputGroup: { marginBottom: '28px' },
    input: { width: '100%', padding: '14px 18px', backgroundColor: '#383838', color: 'white', borderRadius: '8px', border: '1px solid #525252', outline: 'none', fontSize: '16px' },
    button: { width: '100%', padding: '14px 0', borderRadius: '8px', fontSize: '18px', fontWeight: '700', backgroundColor: '#ffc107', color: '#171717', cursor: 'pointer', border: 'none', transition: 'background-color 0.2s' },
    buttonLoading: { width: '100%', padding: '14px 0', borderRadius: '8px', fontSize: '18px', fontWeight: '700', backgroundColor: '#b88f00', color: '#171717', cursor: 'not-allowed', border: 'none' },
    links: { display: 'flex', justifyContent: 'space-between', marginTop: '20px', fontSize: '14px' },
    link: { color: '#ffc107', textDecoration: 'none', transition: 'color 0.15s' }
};

export default Login;