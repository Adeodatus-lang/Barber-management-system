// src/pages/Barber/BarberSchedule.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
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

const NEXT_STATUSES = {
    PENDING:     ['SCHEDULED','CANCELLED'],
    SCHEDULED:   ['CONFIRMED','CANCELLED'],
    CONFIRMED:   ['IN_PROGRESS','CANCELLED'],
    IN_PROGRESS: ['COMPLETED','NO_SHOW'],
    COMPLETED:   [],
    CANCELLED:   [],
    NO_SHOW:     [],
};

const Sidebar = ({ user, onLogout }) => {
    const location = useLocation();
    const isActive = (p) => location.pathname === p;
    const isAdmin = user?.role === 'ADMIN';
    const navItems = isAdmin ? [
        { path:'/admin/dashboard', icon:'📊', label:'Dashboard' },
        { path:'/admin/users',     icon:'👥', label:'User Management' },
        { path:'/admin/services',  icon:'📋', label:'Service Catalog' },
        { path:'/barber/schedule', icon:'📅', label:'Barber Schedules' },
    ] : [
        { path:'/barber/schedule', icon:'📅', label:'My Schedule' },
    ];
    return (
        <aside style={s.sidebar}>
            <div style={s.brand}>
                <div style={s.logo}><span>✂️</span></div>
                <div><h2 style={s.brandText}>{isAdmin ? 'BMS Admin' : 'BMS Barber'}</h2><p style={s.brandSub}>{isAdmin ? 'Management Portal' : 'Barber Portal'}</p></div>
            </div>
            <nav style={s.nav}>
                {navItems.map(item => (
                    <Link key={item.path} to={item.path}
                        style={{...s.navItem, ...(isActive(item.path) ? s.navActive : {})}}>
                        <span>{item.icon}</span>{item.label}
                    </Link>
                ))}
            </nav>
            <div style={s.sidebarFooter}>
                <div style={s.userInfo}>
                    <div style={s.avatarSm}>{user?.email?.charAt(0).toUpperCase() || 'B'}</div>
                    <div><p style={s.userName}>{user?.email}</p><p style={s.userRole}>{user?.role}</p></div>
                </div>
                <button onClick={onLogout} style={s.logoutBtn}>🚪 Logout</button>
            </div>
        </aside>
    );
};

const BarberSchedule = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [barbers, setBarbers] = useState([]);
    const [selectedBarber, setSelectedBarber] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);
    const [error, setError] = useState('');

    // Load barbers list (admin sees all, barber sees self)
    useEffect(() => {
        const loadBarbers = async () => {
            try {
                const res = await api.get('/barbers?size=100');
                const list = res.data.content || [];
                setBarbers(list);
                // If barber role, auto-select their own profile
                if (user?.role === 'BARBER' && list.length > 0) {
                    const mine = list.find(b => b.userEmail === user.email);
                    if (mine) setSelectedBarber(String(mine.id));
                }
            } catch (e) { console.error(e); }
        };
        loadBarbers();
    }, [user]);

    const loadAppointments = useCallback(async () => {
        setLoading(true); setError('');
        try {
            let res;
            if (selectedBarber) {
                res = await api.get(`/appointments/barber/${selectedBarber}`);
                let list = res.data.appointments || [];
                if (filterStatus) list = list.filter(a => a.status === filterStatus);
                setAppointments(list);
            } else if (user?.role === 'ADMIN') {
                res = await api.get('/appointments?size=100');
                let list = res.data.content || [];
                if (filterStatus) list = list.filter(a => a.status === filterStatus);
                setAppointments(list);
            } else {
                setAppointments([]);
            }
        } catch (e) {
            console.error('Failed to load appointments:', e);
            setError('Failed to load appointments: ' + (e.response?.data || e.message));
            setAppointments([]);
        } finally { setLoading(false); }
    }, [selectedBarber, filterStatus, user]);

    useEffect(() => { loadAppointments(); }, [loadAppointments]);

    const updateStatus = async (apptId, newStatus) => {
        setUpdating(apptId);
        try {
            await api.put(`/appointments/${apptId}/status`, { status: newStatus });
            loadAppointments();
        } catch (e) {
            setError('Failed to update status: ' + (e.response?.data || e.message));
        } finally { setUpdating(null); }
    };

    const formatDate = (d) => {
        if (!d) return '—';
        return new Date(d).toLocaleString('en-US', { dateStyle:'medium', timeStyle:'short' });
    };

    const stats = {
        total: appointments.length,
        pending: appointments.filter(a => a.status === 'PENDING').length,
        confirmed: appointments.filter(a => ['CONFIRMED','SCHEDULED'].includes(a.status)).length,
        completed: appointments.filter(a => a.status === 'COMPLETED').length,
    };

    return (
        <div style={s.page}>
            <Sidebar user={user} onLogout={() => { logout(); navigate('/login'); }} />
            <main style={s.main}>
                <div style={s.header}>
                    <div>
                        <h1 style={s.pageTitle}>Appointment Schedule</h1>
                        <p style={s.pageSub}>{stats.total} appointments loaded</p>
                    </div>
                    <button onClick={loadAppointments} style={s.refreshBtn}>↻ Refresh</button>
                </div>

                {/* Mini stats */}
                <div style={s.miniStats}>
                    {[
                        { label:'Total', value: stats.total, color:'#3b82f6' },
                        { label:'Pending', value: stats.pending, color:'#f59e0b' },
                        { label:'Confirmed', value: stats.confirmed, color:'#10b981' },
                        { label:'Completed', value: stats.completed, color:'#22c55e' },
                    ].map(st => (
                        <div key={st.label} style={s.miniStat}>
                            <span style={{...s.miniNum, color: st.color}}>{st.value}</span>
                            <span style={s.miniLabel}>{st.label}</span>
                        </div>
                    ))}
                </div>

                {/* Filters */}
                <div style={s.filters}>
                    {user?.role === 'ADMIN' && (
                        <select value={selectedBarber} onChange={e => setSelectedBarber(e.target.value)} style={s.select}>
                            <option value="">All Barbers</option>
                            {barbers.map(b => <option key={b.id} value={b.id}>{b.userFullName || b.userEmail}</option>)}
                        </select>
                    )}
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={s.select}>
                        <option value="">All Statuses</option>
                        {Object.keys(STATUS_COLORS).map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                </div>

                {error && <div style={s.errorBox}>{error}</div>}

                {/* Appointments list */}
                {loading ? (
                    <div style={s.empty}>Loading appointments…</div>
                ) : appointments.length === 0 ? (
                    <div style={s.empty}>No appointments found.</div>
                ) : (
                    <div style={s.list}>
                        {appointments.map(appt => {
                            const sc = STATUS_COLORS[appt.status] || STATUS_COLORS.PENDING;
                            const nextStatuses = NEXT_STATUSES[appt.status] || [];
                            return (
                                <div key={appt.id} style={s.card}>
                                    <div style={s.cardLeft}>
                                        <div style={{...s.statusDot, backgroundColor: sc.text}} />
                                    </div>
                                    <div style={s.cardBody}>
                                        <div style={s.cardTop}>
                                            <div>
                                                <span style={s.apptId}>#{appt.id}</span>
                                                <span style={{...s.statusBadge, background: sc.bg, color: sc.text}}>{appt.status}</span>
                                            </div>
                                            <span style={s.dateText}>{formatDate(appt.appointmentDate)}</span>
                                        </div>
                                        <div style={s.cardInfo}>
                                            <div style={s.infoItem}><span style={s.infoLabel}>Service</span><span style={s.infoVal}>{appt.serviceName || '—'}</span></div>
                                            <div style={s.infoItem}><span style={s.infoLabel}>Price</span><span style={{...s.infoVal, color:'#ffc107'}}>${appt.price?.toFixed(2) || '—'}</span></div>
                                            <div style={s.infoItem}><span style={s.infoLabel}>Customer ID</span><span style={s.infoVal}>#{appt.customerId}</span></div>
                                            {appt.notes && <div style={s.infoItem}><span style={s.infoLabel}>Notes</span><span style={s.infoVal}>{appt.notes}</span></div>}
                                        </div>
                                        {nextStatuses.length > 0 && (
                                            <div style={s.statusActions}>
                                                <span style={s.updateLabel}>Update status:</span>
                                                {nextStatuses.map(ns => {
                                                    const nsc = STATUS_COLORS[ns];
                                                    return (
                                                        <button key={ns} disabled={updating === appt.id}
                                                            onClick={() => updateStatus(appt.id, ns)}
                                                            style={{...s.statusBtn, background: nsc.bg, color: nsc.text, borderColor: nsc.text + '44'}}>
                                                            {updating === appt.id ? '…' : ns}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
};

const s = {
    page: { display:'flex', minHeight:'100vh', backgroundColor:'#0f0f0f', color:'#fff', fontFamily:"'Inter',sans-serif" },
    sidebar: { width:'260px', backgroundColor:'#1a1a1a', borderRight:'1px solid rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', padding:'24px', position:'sticky', top:0, height:'100vh', overflowY:'auto' },
    brand: { display:'flex', alignItems:'center', gap:'12px', marginBottom:'32px', paddingBottom:'24px', borderBottom:'1px solid rgba(255,255,255,0.06)' },
    logo: { width:'44px', height:'44px', borderRadius:'10px', background:'linear-gradient(135deg,#ffc107,#ff9800)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'22px' },
    brandText: { fontSize:'17px', fontWeight:'700', color:'#fff', margin:0 },
    brandSub: { fontSize:'11px', color:'#666', margin:0 },
    nav: { display:'flex', flexDirection:'column', gap:'4px', flex:1 },
    navItem: { padding:'12px 14px', borderRadius:'8px', textDecoration:'none', color:'#a3a3a3', fontSize:'14px', display:'flex', alignItems:'center', gap:'10px', fontWeight:'500', border:'1px solid transparent' },
    navActive: { backgroundColor:'rgba(255,193,7,0.12)', color:'#ffc107', borderColor:'rgba(255,193,7,0.2)', fontWeight:'600' },
    sidebarFooter: { marginTop:'auto', paddingTop:'20px', borderTop:'1px solid rgba(255,255,255,0.06)' },
    userInfo: { display:'flex', alignItems:'center', gap:'10px', marginBottom:'12px', padding:'10px', borderRadius:'8px', backgroundColor:'rgba(255,255,255,0.02)' },
    avatarSm: { width:'36px', height:'36px', borderRadius:'8px', background:'linear-gradient(135deg,#ffc107,#ff9800)', color:'#121212', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'700', fontSize:'15px', flexShrink:0 },
    userName: { margin:0, fontSize:'13px', fontWeight:'600', color:'#fff' },
    userRole: { margin:0, fontSize:'11px', color:'#666' },
    logoutBtn: { width:'100%', padding:'12px', backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'8px', cursor:'pointer', fontWeight:'600', fontSize:'14px' },
    main: { flex:1, padding:'32px 40px', overflowY:'auto' },
    header: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'24px' },
    pageTitle: { fontSize:'26px', fontWeight:'800', margin:'0 0 4px 0' },
    pageSub: { fontSize:'14px', color:'#888', margin:0 },
    refreshBtn: { padding:'10px 20px', backgroundColor:'rgba(255,255,255,0.05)', color:'#a3a3a3', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', cursor:'pointer', fontSize:'14px' },
    miniStats: { display:'flex', gap:'16px', marginBottom:'24px', flexWrap:'wrap' },
    miniStat: { backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'10px', padding:'16px 24px', border:'1px solid rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', minWidth:'100px' },
    miniNum: { fontSize:'28px', fontWeight:'800' },
    miniLabel: { fontSize:'12px', color:'#888', fontWeight:'600', textTransform:'uppercase' },
    filters: { display:'flex', gap:'12px', marginBottom:'20px', flexWrap:'wrap' },
    select: { padding:'10px 16px', backgroundColor:'#1a1a1a', color:'#fff', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', fontSize:'14px', outline:'none', cursor:'pointer' },
    errorBox: { padding:'12px 16px', backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444', borderRadius:'8px', marginBottom:'16px', border:'1px solid rgba(239,68,68,0.2)' },
    empty: { padding:'60px', textAlign:'center', color:'#666', fontSize:'16px' },
    list: { display:'flex', flexDirection:'column', gap:'12px' },
    card: { backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'12px', border:'1px solid rgba(255,255,255,0.06)', display:'flex', overflow:'hidden' },
    cardLeft: { width:'4px', flexShrink:0, display:'flex', alignItems:'stretch' },
    statusDot: { width:'4px', flex:1 },
    cardBody: { flex:1, padding:'16px 20px', display:'flex', flexDirection:'column', gap:'10px' },
    cardTop: { display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'8px' },
    apptId: { fontSize:'13px', color:'#666', marginRight:'10px', fontWeight:'600' },
    statusBadge: { padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:'700', textTransform:'uppercase' },
    dateText: { fontSize:'13px', color:'#a3a3a3' },
    cardInfo: { display:'flex', gap:'20px', flexWrap:'wrap' },
    infoItem: { display:'flex', flexDirection:'column', gap:'2px' },
    infoLabel: { fontSize:'11px', color:'#666', textTransform:'uppercase', fontWeight:'600' },
    infoVal: { fontSize:'14px', color:'#fff', fontWeight:'600' },
    statusActions: { display:'flex', alignItems:'center', gap:'8px', flexWrap:'wrap', paddingTop:'8px', borderTop:'1px solid rgba(255,255,255,0.05)' },
    updateLabel: { fontSize:'12px', color:'#666', fontWeight:'600' },
    statusBtn: { padding:'5px 14px', borderRadius:'6px', border:'1px solid', cursor:'pointer', fontSize:'12px', fontWeight:'700', textTransform:'uppercase' },
};

export default BarberSchedule;
