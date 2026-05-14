// src/pages/Auth/Signup.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';

const Signup = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1=form, 2=otp
    const [form, setForm] = useState({
        fullName: '', email: '', password: '', confirmPassword: '',
        phoneNumber: '', role: 'CUSTOMER',
    });
    const [otp, setOtp] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setError('');
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setError(''); setMessage('');
        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match.'); return;
        }
        if (form.password.length < 6) {
            setError('Password must be at least 6 characters.'); return;
        }
        setIsLoading(true);
        try {
            await api.post('/auth/register', {
                fullName: form.fullName,
                email: form.email,
                password: form.password,
                phoneNumber: form.phoneNumber,
                role: form.role,
            });
            // After register, trigger OTP via login
            await api.post('/auth/login', { email: form.email, password: form.password });
            setMessage('Account created! Check the server console for your OTP code.');
            setStep(2);
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data || 'Registration failed.';
            setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError(''); setMessage('');
        setIsLoading(true);
        try {
            const resp = await api.post('/auth/verify-otp', { email: form.email, otp });
            setMessage('Email verified! Redirecting to login...');
            setTimeout(() => navigate('/login'), 1500);
        } catch (err) {
            const msg = err.response?.data || 'Invalid or expired OTP.';
            setError(typeof msg === 'string' ? msg : 'Invalid or expired OTP.');
        } finally {
            setIsLoading(false);
        }
    };

    if (step === 2) {
        return (
            <div style={s.container}>
                <form onSubmit={handleVerifyOtp} style={s.form}>
                    <div style={s.headerGroup}>
                        <div style={s.icon}>✉️</div>
                        <h2 style={s.header}>Verify Your Email</h2>
                        <p style={s.subHeader}>Enter the 6-digit code from the server console for <strong style={{color:'#ffc107'}}>{form.email}</strong></p>
                    </div>
                    {message && <p style={s.success}>{message}</p>}
                    {error && <p style={s.error}>{error}</p>}
                    <div style={s.inputGroup}>
                        <input
                            type="text" placeholder="6-digit OTP code"
                            value={otp} onChange={e => setOtp(e.target.value)}
                            maxLength={6} required style={{...s.input, textAlign:'center', fontSize:'24px', letterSpacing:'8px'}}
                        />
                    </div>
                    <button type="submit" disabled={isLoading} style={isLoading ? s.btnDisabled : s.btn}>
                        {isLoading ? 'Verifying...' : 'Verify & Continue'}
                    </button>
                    <p style={{textAlign:'center', marginTop:'16px', color:'#888', fontSize:'14px'}}>
                        <span style={{color:'#ffc107', cursor:'pointer'}} onClick={() => setStep(1)}>← Back</span>
                    </p>
                </form>
            </div>
        );
    }

    return (
        <div style={s.container}>
            <form onSubmit={handleRegister} style={s.form}>
                <div style={s.headerGroup}>
                    <div style={s.emblem}><span style={{fontSize:'32px'}}>✂️</span></div>
                    <h2 style={s.header}>Create Account</h2>
                    <p style={s.subHeader}>Join the Barbershop Management System</p>
                </div>

                {error && <p style={s.error}>{error}</p>}
                {message && <p style={s.success}>{message}</p>}

                {/* Role selector */}
                <div style={s.roleRow}>
                    {['CUSTOMER', 'BARBER'].map(r => (
                        <button key={r} type="button"
                            onClick={() => setForm({...form, role: r})}
                            style={form.role === r ? s.roleActive : s.roleBtn}>
                            {r === 'CUSTOMER' ? '👤 Customer' : '✂️ Barber'}
                        </button>
                    ))}
                </div>

                <div style={s.row}>
                    <div style={s.inputGroup}>
                        <label style={s.label}>Full Name *</label>
                        <input name="fullName" type="text" placeholder="John Doe"
                            value={form.fullName} onChange={handleChange} required style={s.input} />
                    </div>
                    <div style={s.inputGroup}>
                        <label style={s.label}>Phone Number</label>
                        <input name="phoneNumber" type="tel" placeholder="+250 780 000 000"
                            value={form.phoneNumber} onChange={handleChange} style={s.input} />
                    </div>
                </div>

                <div style={s.inputGroup}>
                    <label style={s.label}>Email Address *</label>
                    <input name="email" type="email" placeholder="you@example.com"
                        value={form.email} onChange={handleChange} required style={s.input} />
                </div>

                <div style={s.row}>
                    <div style={s.inputGroup}>
                        <label style={s.label}>Password *</label>
                        <input name="password" type="password" placeholder="Min. 6 characters"
                            value={form.password} onChange={handleChange} required style={s.input} />
                    </div>
                    <div style={s.inputGroup}>
                        <label style={s.label}>Confirm Password *</label>
                        <input name="confirmPassword" type="password" placeholder="Repeat password"
                            value={form.confirmPassword} onChange={handleChange} required style={s.input} />
                    </div>
                </div>

                <button type="submit" disabled={isLoading} style={isLoading ? s.btnDisabled : s.btn}>
                    {isLoading ? 'Creating Account...' : 'Create Account'}
                </button>

                <p style={s.footer}>
                    Already have an account?{' '}
                    <Link to="/login" style={s.link}>Sign In</Link>
                </p>
            </form>
        </div>
    );
};

const s = {
    container: { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', backgroundColor:'#171717', padding:'1rem' },
    form: { backgroundColor:'#262626', padding:'40px', borderRadius:'16px', boxShadow:'0 20px 25px rgba(0,0,0,0.7)', width:'100%', maxWidth:'560px', border:'2px solid #333' },
    headerGroup: { textAlign:'center', marginBottom:'32px' },
    emblem: { display:'inline-flex', alignItems:'center', justifyContent:'center', width:'64px', height:'64px', borderRadius:'50%', backgroundColor:'#ffc107', marginBottom:'12px' },
    icon: { fontSize:'48px', marginBottom:'8px' },
    header: { fontSize:'28px', fontWeight:'900', color:'#fff', margin:'0 0 4px 0' },
    subHeader: { color:'#a3a3a3', fontSize:'15px', margin:0 },
    error: { color:'#ff4d4d', fontSize:'14px', marginBottom:'16px', textAlign:'center', padding:'10px', backgroundColor:'rgba(255,77,77,0.1)', borderRadius:'6px' },
    success: { color:'#4ade80', fontSize:'14px', marginBottom:'16px', textAlign:'center', padding:'10px', backgroundColor:'rgba(74,222,128,0.1)', borderRadius:'6px' },
    roleRow: { display:'flex', gap:'12px', marginBottom:'24px' },
    roleBtn: { flex:1, padding:'12px', backgroundColor:'#383838', color:'#a3a3a3', border:'1px solid #525252', borderRadius:'8px', cursor:'pointer', fontSize:'15px', fontWeight:'600' },
    roleActive: { flex:1, padding:'12px', backgroundColor:'rgba(255,193,7,0.15)', color:'#ffc107', border:'1px solid #ffc107', borderRadius:'8px', cursor:'pointer', fontSize:'15px', fontWeight:'700' },
    row: { display:'flex', gap:'16px' },
    inputGroup: { flex:1, marginBottom:'20px', display:'flex', flexDirection:'column', gap:'6px' },
    label: { fontSize:'14px', fontWeight:'600', color:'#d4d4d4' },
    input: { width:'100%', padding:'12px 16px', backgroundColor:'#383838', color:'white', borderRadius:'8px', border:'1px solid #525252', outline:'none', fontSize:'15px', boxSizing:'border-box' },
    btn: { width:'100%', padding:'14px', borderRadius:'8px', fontSize:'17px', fontWeight:'700', backgroundColor:'#ffc107', color:'#171717', cursor:'pointer', border:'none', marginTop:'8px' },
    btnDisabled: { width:'100%', padding:'14px', borderRadius:'8px', fontSize:'17px', fontWeight:'700', backgroundColor:'#b88f00', color:'#171717', cursor:'not-allowed', border:'none', marginTop:'8px' },
    footer: { textAlign:'center', marginTop:'20px', color:'#a3a3a3', fontSize:'14px' },
    link: { color:'#ffc107', textDecoration:'none', fontWeight:'600' },
};

export default Signup;
