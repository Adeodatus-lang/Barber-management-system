// src/pages/Customer/CustomerAppointments.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import api from '../../services/api';

const STATUS_COLORS = {
    PENDING:     { bg:'rgba(245,158,11,0.15)',  text:'#f59e0b' },
    SCHEDULED:   { bg:'rgba(59,130,246,0.15)',  text:'#3b82f6' },
    CONFIRMED:   { bg:'rgba(16,185,129,0.15)',  text:'#10b981' },
    IN_PROGRESS: { bg:'rgba(139,92,246,0.15)',  text:'#8b5cf6' },
    COMPLETED:   { bg:'rgba(34,197,94,0.15)',   text:'#22c55e' },
    CANCELLED:   { bg:'rgba(239,68,68,0.1)',    text:'#ef4444' },
    NO_SHOW:     { bg:'rgba(107,114,128,0.15)', text:'#6b7280' },
};

const CustomerNav = ({ user, onLogout }) => (
    <header style={s.header}>
        <div style={s.brand}><span>✂️</span><span style={s.brandText}>BMS Customer</span></div>
        <nav style={s.nav}>
            <Link to="/customer/booking"      style={s.navLink}>📅 Book</Link>
            <Link to="/customer/appointments" style={{...s.navLink, ...s.navActive}}>📋 My Appointments</Link>
            <Link to="/customer/profile"      style={s.navLink}>👤 Profile</Link>
            <Link to="/customer/loyalty"      style={s.navLink}>⭐ Loyalty</Link>
        </nav>
        <div style={s.headerRight}>
            <span style={s.userEmail}>{user?.email}</span>
            <button onClick={onLogout} style={s.logoutBtn}>Logout</button>
        </div>
    </header>
);

const CustomerAppointments = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [customerId, setCustomerId] = useState(null);
    const [filterStatus, setFilterStatus] = useState('');
    const [cancelling, setCancelling] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        const getCustomer = async () => {
            try {
                let userRes, custRes;
                
                try {
                    // First try JWT-based endpoint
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
                
                setCustomerId(custRes.data.id);
            } catch (e) { 
                console.error('Failed to load customer data:', e);
                setError('Failed to load customer data');
            }
        };
        if (user?.email) getCustomer();
    }, [user]);

    const loadAppointments = useCallback(async () => {
        if (!customerId) return;
        setLoading(true); setError('');
        try {
            const res = await api.get(`/appointments/customer/${customerId}`);
            let list = res.data.appointments || [];
            if (filterStatus) list = list.filter(a => a.status === filterStatus);
            // Sort newest first
            list.sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate));
            setAppointments(list);
        } catch (e) { setError('Failed to load appointments.'); }
        finally { setLoading(false); }
    }, [customerId, filterStatus]);

    useEffect(() => { loadAppointments(); }, [loadAppointments]);

    const cancelAppointment = async (id) => {
        setCancelling(id);
        try {
            await api.put(`/appointments/${id}/status`, { status: 'CANCELLED' });
            loadAppointments();
        } catch (e) {
            setError('Cancel failed: ' + (e.response?.data || e.message));
        } finally { setCancelling(null); }
    };

    const formatDate = (d) => d ? new Date(d).toLocaleString('en-US', { dateStyle:'medium', timeStyle:'short' }) : '—';

    const stats = {
        total: appointments.length,
        upcoming: appointments.filter(a => ['PENDING','SCHEDULED','CONFIRMED'].includes(a.status)).length,
        completed: appointments.filter(a => a.status === 'COMPLETED').length,
        cancelled: appointments.filter(a => a.status === 'CANCELLED').length,
    };

    return (
        <div style={s.page}>
            <CustomerNav user={user} onLogout={() => { logout(); navigate('/login'); }} />
            <main style={s.main}>
                <div style={s.container}>
                    <div style={s.topRow}>
                        <div>
                            <h1 style={s.title}>My Appointments</h1>
                            <p style={s.subtitle}>{stats.total} total appointments</p>
                        </div>
                        <Link to="/customer/booking" style={s.bookBtn}>+ Book New</Link>
                    </div>

                    {/* Stats */}
                    <div style={s.statsRow}>
                        {[
                            { label:'Upcoming', value: stats.upcoming, color:'#3b82f6' },
                            { label:'Completed', value: stats.completed, color:'#22c55e' },
                            { label:'Cancelled', value: stats.cancelled, color:'#ef4444' },
                        ].map(st => (
                            <div key={st.label} style={s.statCard}>
                                <span style={{...s.statNum, color: st.color}}>{st.value}</span>
                                <span style={s.statLabel}>{st.label}</span>
                            </div>
                        ))}
                    </div>

                    {/* Filter */}
                    <div style={s.filters}>
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={s.select}>
                            <option value="">All Statuses</option>
                            {Object.keys(STATUS_COLORS).map(st => <option key={st} value={st}>{st}</option>)}
                        </select>
                    </div>

                    {error && <div style={s.errorBox}>{error}</div>}

                    {loading ? (
                        <div style={s.empty}>Loading appointments…</div>
                    ) : appointments.length === 0 ? (
                        <div style={s.emptyState}>
                            <div style={s.emptyIcon}>📅</div>
                            <h3 style={s.emptyTitle}>No appointments yet</h3>
                            <p style={s.emptyDesc}>Book your first appointment to get started!</p>
                            <Link to="/customer/booking" style={s.bookBtn}>Book Now</Link>
                        </div>
                    ) : (
                        <div style={s.list}>
                            {appointments.map(appt => {
                                const sc = STATUS_COLORS[appt.status] || STATUS_COLORS.PENDING;
                                const canCancel = ['PENDING','SCHEDULED','CONFIRMED'].includes(appt.status);
                                return (
                                    <div key={appt.id} style={s.card}>
                                        <div style={{...s.cardAccent, backgroundColor: sc.text}} />
                                        <div style={s.cardContent}>
                                            <div style={s.cardHeader}>
                                                <div style={s.cardLeft}>
                                                    <span style={s.apptId}>Appointment #{appt.id}</span>
                                                    <span style={{...s.badge, background: sc.bg, color: sc.text}}>{appt.status}</span>
                                                </div>
                                                <span style={s.dateText}>{formatDate(appt.appointmentDate)}</span>
                                            </div>
                                            <div style={s.cardBody}>
                                                <div style={s.infoGrid}>
                                                    <div style={s.infoItem}>
                                                        <span style={s.infoLabel}>Service</span>
                                                        <span style={s.infoVal}>{appt.serviceName || '—'}</span>
                                                    </div>
                                                    <div style={s.infoItem}>
                                                        <span style={s.infoLabel}>Price</span>
                                                        <span style={{...s.infoVal, color:'#ffc107'}}>${appt.price?.toFixed(2) || '—'}</span>
                                                    </div>
                                                    <div style={s.infoItem}>
                                                        <span style={s.infoLabel}>Barber ID</span>
                                                        <span style={s.infoVal}>#{appt.barberId}</span>
                                                    </div>
                                                    {appt.notes && (
                                                        <div style={s.infoItem}>
                                                            <span style={s.infoLabel}>Notes</span>
                                                            <span style={s.infoVal}>{appt.notes}</span>
                                                        </div>
                                                    )}
                                                </div>
                                                {canCancel && (
                                                    <button disabled={cancelling === appt.id}
                                                        onClick={() => cancelAppointment(appt.id)}
                                                        style={s.cancelBtn}>
                                                        {cancelling === appt.id ? 'Cancelling…' : 'Cancel Appointment'}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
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
    main: { padding:'40px 24px' },
    container: { maxWidth:'800px', margin:'0 auto' },
    topRow: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'24px' },
    title: { fontSize:'24px', fontWeight:'800', margin:'0 0 4px 0' },
    subtitle: { fontSize:'14px', color:'#888', margin:0 },
    bookBtn: { padding:'10px 20px', backgroundColor:'#ffc107', color:'#121212', border:'none', borderRadius:'8px', cursor:'pointer', fontWeight:'700', fontSize:'14px', textDecoration:'none', display:'inline-block' },
    statsRow: { display:'flex', gap:'12px', marginBottom:'24px' },
    statCard: { flex:1, backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'10px', padding:'16px', border:'1px solid rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', alignItems:'center', gap:'4px' },
    statNum: { fontSize:'26px', fontWeight:'800' },
    statLabel: { fontSize:'12px', color:'#888', fontWeight:'600', textTransform:'uppercase' },
    filters: { marginBottom:'20px' },
    select: { padding:'10px 16px', backgroundColor:'#1a1a1a', color:'#fff', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', fontSize:'14px', outline:'none', cursor:'pointer' },
    errorBox: { padding:'12px 16px', backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444', borderRadius:'8px', marginBottom:'16px', border:'1px solid rgba(239,68,68,0.2)' },
    empty: { padding:'60px', textAlign:'center', color:'#666' },
    emptyState: { textAlign:'center', padding:'60px 20px' },
    emptyIcon: { fontSize:'48px', marginBottom:'16px' },
    emptyTitle: { fontSize:'20px', fontWeight:'700', margin:'0 0 8px 0' },
    emptyDesc: { color:'#888', marginBottom:'24px' },
    list: { display:'flex', flexDirection:'column', gap:'12px' },
    card: { backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'12px', border:'1px solid rgba(255,255,255,0.06)', display:'flex', overflow:'hidden' },
    cardAccent: { width:'4px', flexShrink:0 },
    cardContent: { flex:1, padding:'16px 20px' },
    cardHeader: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px', flexWrap:'wrap', gap:'8px' },
    cardLeft: { display:'flex', alignItems:'center', gap:'10px' },
    apptId: { fontSize:'13px', color:'#666', fontWeight:'600' },
    badge: { padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:'700', textTransform:'uppercase' },
    dateText: { fontSize:'13px', color:'#a3a3a3' },
    cardBody: { display:'flex', justifyContent:'space-between', alignItems:'flex-end', flexWrap:'wrap', gap:'12px' },
    infoGrid: { display:'flex', gap:'20px', flexWrap:'wrap' },
    infoItem: { display:'flex', flexDirection:'column', gap:'2px' },
    infoLabel: { fontSize:'11px', color:'#666', textTransform:'uppercase', fontWeight:'600' },
    infoVal: { fontSize:'14px', color:'#fff', fontWeight:'600' },
    cancelBtn: { padding:'8px 18px', backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'8px', cursor:'pointer', fontSize:'13px', fontWeight:'600' },
};

export default CustomerAppointments;
