// src/pages/Admin/AdminDashboard.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import api from '../../services/api';

const Sidebar = ({ user, onLogout }) => {
    const location = useLocation();
    const isActive = (path) => location.pathname === path;
    const navItems = [
        { path: '/admin/dashboard', icon: '📊', label: 'Dashboard' },
        { path: '/admin/users',     icon: '👥', label: 'User Management' },
        { path: '/admin/services',  icon: '📋', label: 'Service Catalog' },
        { path: '/barber/schedule', icon: '📅', label: 'Barber Schedules' },
    ];
    return (
        <aside style={s.sidebar}>
            <div style={s.brand}>
                <div style={s.logo}><span>✂️</span></div>
                <div><h2 style={s.brandText}>BMS Admin</h2><p style={s.brandSub}>Management Portal</p></div>
            </div>
            <nav style={s.nav}>
                {navItems.map(item => (
                    <Link key={item.path} to={item.path}
                        style={{...s.navItem, ...(isActive(item.path) ? s.navActive : {})}}>
                        <span style={s.navIcon}>{item.icon}</span>{item.label}
                    </Link>
                ))}
            </nav>
            <div style={s.sidebarFooter}>
                <div style={s.userInfo}>
                    <div style={s.avatarSm}>{user?.email?.charAt(0).toUpperCase() || 'A'}</div>
                    <div><p style={s.userName}>{user?.email || 'Admin'}</p><p style={s.userRole}>Administrator</p></div>
                </div>
                <button onClick={onLogout} style={s.logoutBtn}>🚪 Logout</button>
            </div>
        </aside>
    );
};

const StatCard = ({ icon, label, value, color, trend }) => (
    <div style={s.statCard}>
        <div style={s.statTop}>
            <div style={{...s.statIcon, background: `${color}22`}}>{icon}</div>
            <span style={{...s.trend, color}}>{trend}</span>
        </div>
        <h3 style={s.statNum}>{value}</h3>
        <p style={s.statLabel}>{label}</p>
        <div style={s.bar}><div style={{...s.barFill, background: color, width:'70%'}} /></div>
    </div>
);

const AdminDashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState({ users: 0, barbers: 0, customers: 0, services: 0, appointments: 0 });
    const [recentUsers, setRecentUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const [u, b, c, sv, ap] = await Promise.all([
                    api.get('/users?size=5&sortBy=id&sortDir=desc'),
                    api.get('/barbers?size=1'),
                    api.get('/customers?size=1'),
                    api.get('/services?size=1'),
                    api.get('/appointments?size=1'),
                ]);
                setStats({
                    users: u.data.totalItems,
                    barbers: b.data.totalItems,
                    customers: c.data.totalItems,
                    services: sv.data.totalItems,
                    appointments: ap.data.totalItems,
                });
                setRecentUsers(u.data.content || []);
            } catch (e) { console.error(e); }
            finally { setLoading(false); }
        };
        load();
    }, []);

    const handleLogout = () => { logout(); navigate('/login'); };

    const roleColor = { ADMIN: '#f59e0b', BARBER: '#3b82f6', CUSTOMER: '#10b981' };

    return (
        <div style={s.page}>
            <Sidebar user={user} onLogout={handleLogout} />
            <main style={s.main}>
                {/* Header */}
                <div style={s.header}>
                    <div>
                        <h1 style={s.pageTitle}>Dashboard Overview</h1>
                        <p style={s.pageSub}>Welcome back, {user?.email}!</p>
                    </div>
                    <div style={s.avatarLg}>{user?.email?.charAt(0).toUpperCase() || 'A'}</div>
                </div>

                {/* Stats */}
                <div style={s.statsGrid}>
                    <StatCard icon="👥" label="Total Users"    value={loading ? '…' : stats.users}        color="#3b82f6" trend="All roles" />
                    <StatCard icon="✂️" label="Barbers"        value={loading ? '…' : stats.barbers}      color="#ec4899" trend="Active" />
                    <StatCard icon="🧑" label="Customers"      value={loading ? '…' : stats.customers}    color="#10b981" trend="Registered" />
                    <StatCard icon="📋" label="Services"       value={loading ? '…' : stats.services}     color="#f59e0b" trend="Available" />
                    <StatCard icon="📅" label="Appointments"   value={loading ? '…' : stats.appointments} color="#8b5cf6" trend="Total" />
                </div>

                {/* Quick Actions */}
                <div style={s.section}>
                    <h3 style={s.sectionTitle}>Quick Actions</h3>
                    <div style={s.actionGrid}>
                        {[
                            { to:'/admin/users',    icon:'👥', title:'Manage Users',    desc:'View, create, edit and delete users', color:'#3b82f6' },
                            { to:'/admin/services', icon:'📋', title:'Service Catalog', desc:'Manage services, prices and durations', color:'#10b981' },
                            { to:'/barber/schedule',icon:'📅', title:'Appointments',    desc:'View and manage all appointments',    color:'#f59e0b' },
                        ].map(a => (
                            <Link key={a.to} to={a.to} style={s.actionCard}>
                                <div style={{...s.actionIcon, background:`${a.color}22`}}>{a.icon}</div>
                                <h4 style={s.actionTitle}>{a.title}</h4>
                                <p style={s.actionDesc}>{a.desc}</p>
                                <span style={{...s.actionArrow, color: a.color}}>→</span>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Recent Users */}
                <div style={s.section}>
                    <div style={s.sectionRow}>
                        <h3 style={s.sectionTitle}>Recent Users</h3>
                        <Link to="/admin/users" style={s.viewAll}>View All →</Link>
                    </div>
                    <div style={s.table}>
                        <div style={s.tableHead}>
                            <span>Name</span><span>Email</span><span>Role</span><span>Phone</span>
                        </div>
                        {loading ? (
                            <div style={s.tableRow}><span style={{color:'#888'}}>Loading...</span></div>
                        ) : recentUsers.length === 0 ? (
                            <div style={s.tableRow}><span style={{color:'#888'}}>No users found</span></div>
                        ) : recentUsers.map(u => (
                            <div key={u.id} style={s.tableRow}>
                                <span style={{fontWeight:'600'}}>{u.fullName || '—'}</span>
                                <span style={{color:'#a3a3a3'}}>{u.email}</span>
                                <span style={{...s.roleBadge, background:`${roleColor[u.role] || '#888'}22`, color: roleColor[u.role] || '#888'}}>{u.role}</span>
                                <span style={{color:'#a3a3a3'}}>{u.phoneNumber || '—'}</span>
                            </div>
                        ))}
                    </div>
                </div>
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
    navItem: { padding:'12px 14px', borderRadius:'8px', textDecoration:'none', color:'#a3a3a3', fontSize:'14px', display:'flex', alignItems:'center', gap:'10px', fontWeight:'500', border:'1px solid transparent', transition:'all 0.2s' },
    navIcon: { fontSize:'16px', width:'18px' },
    navActive: { backgroundColor:'rgba(255,193,7,0.12)', color:'#ffc107', borderColor:'rgba(255,193,7,0.2)', fontWeight:'600' },
    sidebarFooter: { marginTop:'auto', paddingTop:'20px', borderTop:'1px solid rgba(255,255,255,0.06)' },
    userInfo: { display:'flex', alignItems:'center', gap:'10px', marginBottom:'12px', padding:'10px', borderRadius:'8px', backgroundColor:'rgba(255,255,255,0.02)' },
    avatarSm: { width:'36px', height:'36px', borderRadius:'8px', background:'linear-gradient(135deg,#ffc107,#ff9800)', color:'#121212', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'700', fontSize:'15px', flexShrink:0 },
    userName: { margin:0, fontSize:'13px', fontWeight:'600', color:'#fff' },
    userRole: { margin:0, fontSize:'11px', color:'#666' },
    logoutBtn: { width:'100%', padding:'12px', backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'8px', cursor:'pointer', fontWeight:'600', fontSize:'14px' },
    main: { flex:1, padding:'32px 40px', overflowY:'auto' },
    header: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'32px' },
    pageTitle: { fontSize:'28px', fontWeight:'800', margin:'0 0 4px 0', color:'#fff' },
    pageSub: { fontSize:'14px', color:'#888', margin:0 },
    avatarLg: { width:'48px', height:'48px', borderRadius:'12px', background:'linear-gradient(135deg,#ffc107,#ff9800)', color:'#121212', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'700', fontSize:'18px' },
    statsGrid: { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:'16px', marginBottom:'32px' },
    statCard: { backgroundColor:'rgba(255,255,255,0.03)', padding:'20px', borderRadius:'14px', border:'1px solid rgba(255,255,255,0.06)' },
    statTop: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px' },
    statIcon: { width:'40px', height:'40px', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'20px' },
    trend: { fontSize:'11px', fontWeight:'600' },
    statNum: { fontSize:'30px', fontWeight:'800', margin:'0 0 4px 0', color:'#fff' },
    statLabel: { color:'#888', fontSize:'13px', margin:'0 0 10px 0' },
    bar: { width:'100%', height:'3px', borderRadius:'2px', backgroundColor:'rgba(255,255,255,0.05)' },
    barFill: { height:'100%', borderRadius:'2px' },
    section: { marginBottom:'32px' },
    sectionRow: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'16px' },
    sectionTitle: { fontSize:'18px', fontWeight:'700', margin:'0 0 16px 0', color:'#fff' },
    viewAll: { color:'#ffc107', textDecoration:'none', fontSize:'14px', fontWeight:'600' },
    actionGrid: { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:'16px' },
    actionCard: { backgroundColor:'rgba(255,255,255,0.03)', padding:'20px', borderRadius:'14px', textDecoration:'none', color:'#fff', border:'1px solid rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', position:'relative', transition:'all 0.2s' },
    actionIcon: { width:'48px', height:'48px', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'24px', marginBottom:'12px' },
    actionTitle: { fontSize:'16px', fontWeight:'700', margin:'0 0 6px 0' },
    actionDesc: { fontSize:'13px', color:'#888', margin:0, lineHeight:'1.5' },
    actionArrow: { position:'absolute', top:'20px', right:'20px', fontSize:'18px' },
    table: { backgroundColor:'rgba(255,255,255,0.02)', borderRadius:'12px', border:'1px solid rgba(255,255,255,0.06)', overflow:'hidden' },
    tableHead: { display:'grid', gridTemplateColumns:'1fr 2fr 1fr 1fr', padding:'12px 20px', backgroundColor:'rgba(255,255,255,0.04)', fontSize:'12px', fontWeight:'600', color:'#888', textTransform:'uppercase', letterSpacing:'0.5px' },
    tableRow: { display:'grid', gridTemplateColumns:'1fr 2fr 1fr 1fr', padding:'14px 20px', borderTop:'1px solid rgba(255,255,255,0.04)', fontSize:'14px', alignItems:'center' },
    roleBadge: { display:'inline-block', padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:'700', textTransform:'uppercase' },
};

export default AdminDashboard;
