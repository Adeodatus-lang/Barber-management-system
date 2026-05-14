// src/pages/Auth/ForgotPassword.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');
        setIsLoading(true);
        
        try {
            await api.post('/auth/forgot-password', { email });
            
            setMessage('If the email is registered, a password reset link has been sent to your inbox.');
            setError(''); 

        } catch (errorObj) { 
            const errorMessage = errorObj.response?.data?.message || 
                               'Error processing request. Please check your connection or try again later.';
            setError(errorMessage);
            setMessage('');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <form onSubmit={handleSubmit} style={styles.form}>
                <div style={styles.headerGroup}>
                    <div style={styles.icon}>✉️</div> 
                    <h2 style={styles.header}>
                        Password Recovery
                    </h2>
                    <p style={styles.subHeader}>Enter your email to receive instructions.</p>
                </div>
                
                {message && <p style={styles.success}>{message}</p>}
                {error && <p style={styles.error}>{error}</p>}

                <div style={styles.inputGroup}>
                    <input
                        type="email"
                        placeholder="Enter your email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        style={styles.input}
                    />
                </div>
                
                <button 
                    type="submit" 
                    disabled={isLoading} 
                    style={isLoading ? styles.buttonLoading : styles.button}
                >
                    {isLoading ? 'Sending Link...' : 'Send Reset Link'}
                </button>
                
                <div style={styles.links}>
                    <Link to="/login" style={styles.link}>
                        Back to Login
                    </Link>
                </div>
            </form>
        </div>
    );
};

// --- INLINE CSS STYLES (MATCHES LOGIN THEME) ---
const styles = {
    container: {
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#171717',
        padding: '1rem',
    },
    form: {
        backgroundColor: '#262626',
        padding: '40px',
        borderRadius: '16px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.7), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        width: '100%',
        maxWidth: '480px',
        border: '2px solid #333333',
    },
    headerGroup: {
        textAlign: 'center',
        marginBottom: '40px',
    },
    icon: {
        color: '#ffc107',
        fontSize: '48px',
        marginBottom: '10px',
    },
    header: {
        fontSize: '32px',
        fontWeight: '900',
        color: '#ffffff',
        marginBottom: '4px',
    },
    subHeader: {
        color: '#a3a3a3',
        fontSize: '16px',
    },
    error: {
        color: '#ff4d4d',
        fontSize: '14px',
        marginBottom: '20px',
        textAlign: 'center',
        padding: '10px',
        backgroundColor: 'rgba(255, 77, 77, 0.1)',
        borderRadius: '6px',
    },
    success: {
        color: '#4ade80', /* Green Success */
        fontSize: '14px',
        marginBottom: '20px',
        textAlign: 'center',
        padding: '10px',
        backgroundColor: 'rgba(74, 222, 128, 0.1)',
        borderRadius: '6px',
    },
    inputGroup: {
        marginBottom: '28px',
    },
    input: {
        width: '100%',
        padding: '14px 18px',
        backgroundColor: '#383838',
        color: 'white',
        borderRadius: '8px',
        border: '1px solid #525252',
        outline: 'none',
        transition: 'border-color 0.15s',
        fontSize: '16px',
    },
    button: {
        width: '100%',
        padding: '14px 0',
        borderRadius: '8px',
        fontSize: '18px',
        fontWeight: '700',
        backgroundColor: '#ffc107',
        color: '#171717',
        cursor: 'pointer',
        transition: 'background-color 0.2s, box-shadow 0.2s',
        border: 'none',
        boxShadow: '0 4px 6px rgba(255, 193, 7, 0.3)',
    },
    buttonLoading: {
        width: '100%',
        padding: '14px 0',
        borderRadius: '8px',
        fontSize: '18px',
        fontWeight: '700',
        backgroundColor: '#b88f00',
        color: '#171717',
        cursor: 'not-allowed',
        border: 'none',
    },
    links: {
        textAlign: 'center',
        marginTop: '20px',
        fontSize: '14px',
    },
    link: {
        color: '#ffc107',
        textDecoration: 'none',
        transition: 'color 0.15s',
    }
};

export default ForgotPassword;