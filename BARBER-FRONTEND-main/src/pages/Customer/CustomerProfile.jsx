// src/pages/Customer/CustomerProfile.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import api from '../../services/api';

const CustomerNav = ({ user, onLogout }) => (
    <header style={s.header}>
        <div style={s.brand}><span>✂️</span><span style={s.brandText}>BMS Customer</span></div>
        <nav style={s.nav}>
            <Link to="/customer/booking"      style={s.navLink}>📅 Book</Link>
            <Link to="/customer/appointments" style={s.navLink}>📋 My Appointments</Link>
            <Link to="/customer/profile"      style={{...s.navLink, ...s.navActive}}>👤 Profile</Link>
            <Link to="/customer/loyalty"      style={s.navLink}>⭐ Loyalty</Link>
        </nav>
        <div style={s.headerRight}>
            <span style={s.userEmail}>{user?.email}</span>
            <button onClick={onLogout} style={s.logoutBtn}>Logout</button>
        </div>
    </header>
);

const CustomerProfile = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [customer, setCustomer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState({ fullName:'', phoneNumber:'', preferences:'', preferredPaymentMethod:'' });
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const load = async () => {
            try {
                let userRes, custRes;
                
                try {
                    // First try to use JWT-based endpoint
                    userRes = await api.get('/users/me');
                    custRes = await api.get('/customers/me');
                } catch (jwtError) {
                    console.warn('JWT auth failed, falling back to email-based lookup:', jwtError);
                    // Fallback to email-based lookup
                    if (!user?.email) {
                        throw new Error('No user email available for lookup');
                    }
                    userRes = await api.get(`/users/email/${user.email}`);
                    custRes = await api.get(`/customers/user/${userRes.data.id}`);
                }
                
                setProfile(userRes.data);
                setCustomer(custRes.data);
                setForm({
                    fullName: userRes.data.fullName || '',
                    phoneNumber: userRes.data.phoneNumber || '',
                    preferences: custRes.data.preferences || '',
                    preferredPaymentMethod: custRes.data.preferredPaymentMethod || '',
                });
            } catch (e) { 
                console.error('Failed to load profile data:', e);
                setError('Failed to load profile data: ' + (e.response?.data || e.message));
            }
            finally { setLoading(false); }
        };
        if (user?.email) load();
    }, [user]);

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true); setMessage(''); setError('');
        
        // Add null checks
        if (!profile || !profile.id) {
            setError('Profile data not loaded. Please refresh the page.');
            setSaving(false);
            return;
        }
        
        if (!customer || !customer.id) {
            setError('Customer data not loaded. Please refresh the page.');
            setSaving(false);
            return;
        }
        
        try {
            await api.put(`/users/${profile.id}`, { fullName: form.fullName, phoneNumber: form.phoneNumber });
            await api.put(`/customers/${customer.id}`, { preferences: form.preferences, preferredPaymentMethod: form.preferredPaymentMethod });
            setProfile(p => ({ ...p, fullName: form.fullName, phoneNumber: form.phoneNumber }));
            setCustomer(c => ({ ...c, preferences: form.preferences, preferredPaymentMethod: form.preferredPaymentMethod }));
            setMessage('Profile updated successfully!');
            setEditing(false);
        } catch (err) {
            setError('Update failed: ' + (err.response?.data || err.message));
        } finally { setSaving(false); }
    };

    const paymentMethods = ['Cash', 'Card', 'Mobile Money', 'Bank Transfer'];

    if (loading) return <div style={s.page}><CustomerNav user={user} onLogout={() => { logout(); navigate('/login'); }} /><div style={s.loading}>Loading profile…</div></div>;

    return (
        <div style={s.page}>
            <CustomerNav user={user} onLogout={() => { logout(); navigate('/login'); }} />
            <main style={s.main}>
                <div style={s.container}>
                    {/* Avatar & name */}
                    <div style={s.profileHero}>
                        <div style={s.avatar}>{profile?.fullName?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?'}</div>
                        <div>
                            <h1 style={s.heroName}>{profile?.fullName || 'Customer'}</h1>
                            <p style={s.heroEmail}>{profile?.email}</p>
                            <span style={s.roleBadge}>CUSTOMER</span>
                        </div>
                        <button onClick={() => { setEditing(!editing); setMessage(''); setError(''); }} style={s.editBtn}>
                            {editing ? '✕ Cancel' : '✏️ Edit Profile'}
                        </button>
                    </div>

                    {message && <div style={s.success}>{message}</div>}
                    {error && <div style={s.errorBox}>{error}</div>}

                    {editing ? (
                        <form onSubmit={handleSave} style={s.card}>
                            <h3 style={s.cardTitle}>Edit Profile</h3>
                            <div style={s.formGrid}>
                                <div style={s.formGroup}>
                                    <label style={s.label}>Full Name</label>
                                    <input value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} style={s.input} placeholder="Your full name" />
                                </div>
                                <div style={s.formGroup}>
                                    <label style={s.label}>Phone Number</label>
                                    <input value={form.phoneNumber} onChange={e => setForm({...form, phoneNumber: e.target.value})} style={s.input} placeholder="+250 780 000 000" />
                                </div>
                                <div style={s.formGroup}>
                                    <label style={s.label}>Preferred Payment</label>
                                    <select value={form.preferredPaymentMethod} onChange={e => setForm({...form, preferredPaymentMethod: e.target.value})} style={s.input}>
                                        <option value="">Select…</option>
                                        {paymentMethods.map(m => <option key={m} value={m}>{m}</option>)}
                                    </select>
                                </div>
                                <div style={{...s.formGroup, gridColumn:'1/-1'}}>
                                    <label style={s.label}>Preferences</label>
                                    <textarea value={form.preferences} onChange={e => setForm({...form, preferences: e.target.value})} style={{...s.input, minHeight:'80px', resize:'vertical'}} placeholder="e.g. Short hair, modern styles…" />
                                </div>
                            </div>
                            <div style={s.formActions}>
                                <button type="button" onClick={() => setEditing(false)} style={s.cancelBtn}>Cancel</button>
                                <button type="submit" disabled={saving} style={s.saveBtn}>{saving ? 'Saving…' : 'Save Changes'}</button>
                            </div>
                        </form>
                    ) : (
                        <div style={s.infoGrid}>
                            <div style={s.card}>
                                <h3 style={s.cardTitle}>Account Information</h3>
                                <div style={s.infoList}>
                                    <div style={s.infoRow}><span style={s.infoLabel}>Full Name</span><span style={s.infoVal}>{profile?.fullName || '—'}</span></div>
                                    <div style={s.infoRow}><span style={s.infoLabel}>Email</span><span style={s.infoVal}>{profile?.email}</span></div>
                                    <div style={s.infoRow}><span style={s.infoLabel}>Phone</span><span style={s.infoVal}>{profile?.phoneNumber || '—'}</span></div>
                                    <div style={s.infoRow}><span style={s.infoLabel}>Role</span><span style={s.infoVal}>{profile?.role}</span></div>
                                    <div style={s.infoRow}><span style={s.infoLabel}>Member Since</span><span style={s.infoVal}>{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}</span></div>
                                </div>
                            </div>
                            <div style={s.card}>
                                <h3 style={s.cardTitle}>Customer Preferences</h3>
                                <div style={s.infoList}>
                                    <div style={s.infoRow}><span style={s.infoLabel}>Loyalty Points</span><span style={{...s.infoVal, color:'#ffc107', fontWeight:'800', fontSize:'20px'}}>{customer?.loyaltyPoints ?? 0} pts</span></div>
                                    <div style={s.infoRow}><span style={s.infoLabel}>Payment Method</span><span style={s.infoVal}>{customer?.preferredPaymentMethod || '—'}</span></div>
                                    <div style={s.infoRow}><span style={s.infoLabel}>Preferences</span><span style={s.infoVal}>{customer?.preferences || '—'}</span></div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

const s = {
    page: { minHeight:'100vh', backgroundColor:'#0f0f0f', color:'#fff', fontFamily:"'Inter',sans-serif" },
    header: { backgroundColor:'#1a1a1a', borderBottom:'1px solid rgba(255,255,255,0.06)', padding:'0 32px', display:'flex', alignItems:'center', gap:'24px', height:'64px', position:'sticky', top:0, zIndex:100 },
    brand: { display:'flex', alignItems:'center', gap:'8px', marginRight:'16px', fontSize:'20px' },
    brandText: { fontSize:'16px', fontWeight:'700', color:'#fff' },
    nav: { display:'flex', gap:'4px', flex:1 },
    navLink: { padding:'8px 14px', borderRadius:'8px', textDecoration:'none', color:'#a3a3a3', fontSize:'14px', fontWeight:'500' },
    navActive: { backgroundColor:'rgba(255,193,7,0.12)', color:'#ffc107' },
    headerRight: { display:'flex', alignItems:'center', gap:'12px', marginLeft:'auto' },
    userEmail: { fontSize:'13px', color:'#888' },
    logoutBtn: { padding:'8px 16px', backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'8px', cursor:'pointer', fontSize:'13px', fontWeight:'600' },
    loading: { padding:'60px', textAlign:'center', color:'#888' },
    main: { padding:'40px 24px' },
    container: { maxWidth:'800px', margin:'0 auto' },
    profileHero: { display:'flex', alignItems:'center', gap:'20px', marginBottom:'32px', padding:'24px', backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'16px', border:'1px solid rgba(255,255,255,0.06)' },
    avatar: { width:'72px', height:'72px', borderRadius:'16px', background:'linear-gradient(135deg,#ffc107,#ff9800)', color:'#121212', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'800', fontSize:'28px', flexShrink:0 },
    heroName: { fontSize:'22px', fontWeight:'800', margin:'0 0 4px 0' },
    heroEmail: { fontSize:'14px', color:'#888', margin:'0 0 8px 0' },
    roleBadge: { padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:'700', backgroundColor:'rgba(16,185,129,0.15)', color:'#10b981' },
    editBtn: { marginLeft:'auto', padding:'10px 20px', backgroundColor:'rgba(255,193,7,0.1)', color:'#ffc107', border:'1px solid rgba(255,193,7,0.3)', borderRadius:'8px', cursor:'pointer', fontWeight:'600', fontSize:'14px' },
    success: { padding:'12px 16px', backgroundColor:'rgba(16,185,129,0.1)', color:'#10b981', borderRadius:'8px', marginBottom:'20px', border:'1px solid rgba(16,185,129,0.2)' },
    errorBox: { padding:'12px 16px', backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444', borderRadius:'8px', marginBottom:'20px', border:'1px solid rgba(239,68,68,0.2)' },
    infoGrid: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'20px' },
    card: { backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'14px', padding:'24px', border:'1px solid rgba(255,255,255,0.06)' },
    cardTitle: { fontSize:'16px', fontWeight:'700', margin:'0 0 20px 0', color:'#fff' },
    infoList: { display:'flex', flexDirection:'column', gap:'14px' },
    infoRow: { display:'flex', justifyContent:'space-between', alignItems:'center', paddingBottom:'14px', borderBottom:'1px solid rgba(255,255,255,0.04)' },
    infoLabel: { fontSize:'13px', color:'#888', fontWeight:'500' },
    infoVal: { fontSize:'14px', color:'#fff', fontWeight:'600', textAlign:'right', maxWidth:'60%' },
    formGrid: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'16px', marginBottom:'20px' },
    formGroup: { display:'flex', flexDirection:'column', gap:'6px' },
    label: { fontSize:'13px', fontWeight:'600', color:'#a3a3a3' },
    input: { padding:'10px 14px', backgroundColor:'#262626', color:'#fff', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', fontSize:'14px', outline:'none', width:'100%', boxSizing:'border-box', fontFamily:'inherit' },
    formActions: { display:'flex', gap:'12px', justifyContent:'flex-end' },
    cancelBtn: { padding:'10px 24px', backgroundColor:'rgba(255,255,255,0.05)', color:'#a3a3a3', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', cursor:'pointer', fontWeight:'600', fontSize:'14px' },
    saveBtn: { padding:'10px 24px', backgroundColor:'#ffc107', color:'#121212', border:'none', borderRadius:'8px', cursor:'pointer', fontWeight:'700', fontSize:'14px' },
};

export default CustomerProfile;
