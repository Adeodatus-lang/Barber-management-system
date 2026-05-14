// src/pages/Admin/UserManagement.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import api from '../../services/api';

const Sidebar = ({ user, onLogout }) => {
    const location = useLocation();
    const isActive = (p) => location.pathname === p;
    const navItems = [
        { path:'/admin/dashboard', icon:'📊', label:'Dashboard' },
        { path:'/admin/users',     icon:'👥', label:'User Management' },
        { path:'/admin/services',  icon:'📋', label:'Service Catalog' },
        { path:'/barber/schedule', icon:'📅', label:'Barber Schedules' },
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
                        <span>{item.icon}</span>{item.label}
                    </Link>
                ))}
            </nav>
            <div style={s.sidebarFooter}>
                <div style={s.userInfo}>
                    <div style={s.avatarSm}>{user?.email?.charAt(0).toUpperCase() || 'A'}</div>
                    <div><p style={s.userName}>{user?.email}</p><p style={s.userRole}>Administrator</p></div>
                </div>
                <button onClick={onLogout} style={s.logoutBtn}>🚪 Logout</button>
            </div>
        </aside>
    );
};

const ROLES = ['CUSTOMER', 'BARBER', 'ADMIN'];
const roleColor = { ADMIN:'#f59e0b', BARBER:'#3b82f6', CUSTOMER:'#10b981' };

const emptyForm = { fullName:'', email:'', password:'', phoneNumber:'', role:'CUSTOMER' };

const UserManagement = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterRole, setFilterRole] = useState('');
    const [modal, setModal] = useState(null); // null | 'create' | 'edit' | 'delete'
    const [selected, setSelected] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);

    const loadUsers = useCallback(async () => {
        setLoading(true);
        try {
            const url = filterRole
                ? `/users/role/${filterRole}?page=${page}&size=10`
                : `/users?page=${page}&size=10&sortBy=id&sortDir=desc`;
            const res = await api.get(url);
            let content = res.data.content || [];
            if (search) {
                content = content.filter(u =>
                    u.email?.toLowerCase().includes(search.toLowerCase()) ||
                    u.fullName?.toLowerCase().includes(search.toLowerCase())
                );
            }
            setUsers(content);
            setTotal(res.data.totalItems);
            setTotalPages(res.data.totalPages || 1);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [page, filterRole, search]);

    useEffect(() => { loadUsers(); }, [loadUsers]);

    const openCreate = () => { setForm(emptyForm); setFormError(''); setModal('create'); };
    const openEdit = (u) => { setSelected(u); setForm({ fullName: u.fullName||'', email: u.email||'', password:'', phoneNumber: u.phoneNumber||'', role: u.role||'CUSTOMER' }); setFormError(''); setModal('edit'); };
    const openDelete = (u) => { setSelected(u); setModal('delete'); };
    const closeModal = () => { setModal(null); setSelected(null); setFormError(''); };

    const handleSave = async (e) => {
        e.preventDefault();
        setFormError(''); setSaving(true);
        try {
            if (modal === 'create') {
                if (!form.password) { setFormError('Password is required.'); setSaving(false); return; }
                await api.post('/auth/register', form);
            } else {
                const payload = { fullName: form.fullName, phoneNumber: form.phoneNumber, role: form.role };
                if (form.password) payload.password = form.password;
                await api.put(`/users/${selected.id}`, payload);
            }
            closeModal(); loadUsers();
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data || 'Operation failed.';
            setFormError(typeof msg === 'string' ? msg : JSON.stringify(msg));
        } finally { setSaving(false); }
    };

    const handleDelete = async () => {
        setSaving(true);
        try {
            await api.delete(`/users/${selected.id}`);
            closeModal(); loadUsers();
        } catch (err) {
            setFormError('Delete failed: ' + (err.response?.data || err.message));
        } finally { setSaving(false); }
    };

    return (
        <div style={s.page}>
            <Sidebar user={user} onLogout={() => { logout(); navigate('/login'); }} />
            <main style={s.main}>
                <div style={s.header}>
                    <div>
                        <h1 style={s.pageTitle}>User Management</h1>
                        <p style={s.pageSub}>{total} total users in the system</p>
                    </div>
                    <button onClick={openCreate} style={s.createBtn}>+ Add User</button>
                </div>

                {/* Filters */}
                <div style={s.filters}>
                    <input placeholder="Search by name or email…" value={search}
                        onChange={e => { setSearch(e.target.value); setPage(0); }} style={s.searchInput} />
                    <select value={filterRole} onChange={e => { setFilterRole(e.target.value); setPage(0); }} style={s.select}>
                        <option value="">All Roles</option>
                        {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <button onClick={loadUsers} style={s.refreshBtn}>↻ Refresh</button>
                </div>

                {/* Table */}
                <div style={s.tableWrap}>
                    <div style={s.tableHead}>
                        <span>#</span><span>Full Name</span><span>Email</span>
                        <span>Role</span><span>Phone</span><span>Actions</span>
                    </div>
                    {loading ? (
                        <div style={s.empty}>Loading users…</div>
                    ) : users.length === 0 ? (
                        <div style={s.empty}>No users found.</div>
                    ) : users.map((u, i) => (
                        <div key={u.id} style={s.tableRow}>
                            <span style={{color:'#666'}}>{page * 10 + i + 1}</span>
                            <span style={{fontWeight:'600'}}>{u.fullName || '—'}</span>
                            <span style={{color:'#a3a3a3', fontSize:'13px'}}>{u.email}</span>
                            <span>
                                <span style={{...s.badge, background:`${roleColor[u.role]||'#888'}22`, color: roleColor[u.role]||'#888'}}>
                                    {u.role}
                                </span>
                            </span>
                            <span style={{color:'#a3a3a3', fontSize:'13px'}}>{u.phoneNumber || '—'}</span>
                            <span style={s.actions}>
                                <button onClick={() => openEdit(u)} style={s.editBtn}>Edit</button>
                                <button onClick={() => openDelete(u)} style={s.deleteBtn}>Delete</button>
                            </span>
                        </div>
                    ))}
                </div>

                {/* Pagination */}
                <div style={s.pagination}>
                    <button disabled={page === 0} onClick={() => setPage(p => p - 1)} style={s.pageBtn}>← Prev</button>
                    <span style={{color:'#888', fontSize:'14px'}}>Page {page + 1} of {totalPages}</span>
                    <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} style={s.pageBtn}>Next →</button>
                </div>
            </main>

            {/* Modal */}
            {modal && modal !== 'delete' && (
                <div style={s.overlay} onClick={closeModal}>
                    <div style={s.modal} onClick={e => e.stopPropagation()}>
                        <h3 style={s.modalTitle}>{modal === 'create' ? 'Add New User' : 'Edit User'}</h3>
                        {formError && <p style={s.formError}>{formError}</p>}
                        <form onSubmit={handleSave} style={s.modalForm}>
                            <div style={s.formRow}>
                                <div style={s.formGroup}>
                                    <label style={s.label}>Full Name</label>
                                    <input value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} style={s.input} placeholder="John Doe" />
                                </div>
                                <div style={s.formGroup}>
                                    <label style={s.label}>Phone</label>
                                    <input value={form.phoneNumber} onChange={e => setForm({...form, phoneNumber: e.target.value})} style={s.input} placeholder="+250 780 000 000" />
                                </div>
                            </div>
                            <div style={s.formGroup}>
                                <label style={s.label}>Email *</label>
                                <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} style={s.input} required disabled={modal === 'edit'} placeholder="user@example.com" />
                            </div>
                            <div style={s.formRow}>
                                <div style={s.formGroup}>
                                    <label style={s.label}>{modal === 'create' ? 'Password *' : 'New Password (optional)'}</label>
                                    <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} style={s.input} placeholder="••••••••" required={modal === 'create'} />
                                </div>
                                <div style={s.formGroup}>
                                    <label style={s.label}>Role</label>
                                    <select value={form.role} onChange={e => setForm({...form, role: e.target.value})} style={s.input}>
                                        {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div style={s.modalActions}>
                                <button type="button" onClick={closeModal} style={s.cancelBtn}>Cancel</button>
                                <button type="submit" disabled={saving} style={s.saveBtn}>{saving ? 'Saving…' : 'Save'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirm */}
            {modal === 'delete' && (
                <div style={s.overlay} onClick={closeModal}>
                    <div style={{...s.modal, maxWidth:'400px'}} onClick={e => e.stopPropagation()}>
                        <h3 style={s.modalTitle}>Delete User</h3>
                        <p style={{color:'#a3a3a3', marginBottom:'8px'}}>Are you sure you want to delete:</p>
                        <p style={{color:'#fff', fontWeight:'700', marginBottom:'24px'}}>{selected?.email}</p>
                        {formError && <p style={s.formError}>{formError}</p>}
                        <div style={s.modalActions}>
                            <button onClick={closeModal} style={s.cancelBtn}>Cancel</button>
                            <button onClick={handleDelete} disabled={saving} style={{...s.saveBtn, backgroundColor:'#ef4444', borderColor:'#ef4444'}}>{saving ? 'Deleting…' : 'Delete'}</button>
                        </div>
                    </div>
                </div>
            )}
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
    createBtn: { padding:'12px 24px', backgroundColor:'#ffc107', color:'#121212', border:'none', borderRadius:'8px', cursor:'pointer', fontWeight:'700', fontSize:'14px' },
    filters: { display:'flex', gap:'12px', marginBottom:'20px', flexWrap:'wrap' },
    searchInput: { flex:1, minWidth:'200px', padding:'10px 16px', backgroundColor:'#1a1a1a', color:'#fff', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', fontSize:'14px', outline:'none' },
    select: { padding:'10px 16px', backgroundColor:'#1a1a1a', color:'#fff', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', fontSize:'14px', outline:'none', cursor:'pointer' },
    refreshBtn: { padding:'10px 16px', backgroundColor:'rgba(255,255,255,0.05)', color:'#a3a3a3', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', cursor:'pointer', fontSize:'14px' },
    tableWrap: { backgroundColor:'rgba(255,255,255,0.02)', borderRadius:'12px', border:'1px solid rgba(255,255,255,0.06)', overflow:'hidden', marginBottom:'16px' },
    tableHead: { display:'grid', gridTemplateColumns:'40px 1fr 1.5fr 1fr 1fr 120px', padding:'12px 20px', backgroundColor:'rgba(255,255,255,0.04)', fontSize:'11px', fontWeight:'700', color:'#666', textTransform:'uppercase', letterSpacing:'0.5px', gap:'8px' },
    tableRow: { display:'grid', gridTemplateColumns:'40px 1fr 1.5fr 1fr 1fr 120px', padding:'14px 20px', borderTop:'1px solid rgba(255,255,255,0.04)', fontSize:'14px', alignItems:'center', gap:'8px' },
    empty: { padding:'40px', textAlign:'center', color:'#666' },
    badge: { padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:'700', textTransform:'uppercase' },
    actions: { display:'flex', gap:'8px' },
    editBtn: { padding:'6px 14px', backgroundColor:'rgba(59,130,246,0.15)', color:'#3b82f6', border:'1px solid rgba(59,130,246,0.3)', borderRadius:'6px', cursor:'pointer', fontSize:'12px', fontWeight:'600' },
    deleteBtn: { padding:'6px 14px', backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'6px', cursor:'pointer', fontSize:'12px', fontWeight:'600' },
    pagination: { display:'flex', justifyContent:'center', alignItems:'center', gap:'16px' },
    pageBtn: { padding:'8px 20px', backgroundColor:'rgba(255,255,255,0.05)', color:'#a3a3a3', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', cursor:'pointer', fontSize:'14px' },
    overlay: { position:'fixed', inset:0, backgroundColor:'rgba(0,0,0,0.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:'20px' },
    modal: { backgroundColor:'#1a1a1a', borderRadius:'16px', padding:'32px', width:'100%', maxWidth:'560px', border:'1px solid rgba(255,255,255,0.1)' },
    modalTitle: { fontSize:'20px', fontWeight:'700', margin:'0 0 20px 0', color:'#fff' },
    formError: { color:'#ff4d4d', fontSize:'13px', marginBottom:'16px', padding:'10px', backgroundColor:'rgba(255,77,77,0.1)', borderRadius:'6px' },
    modalForm: { display:'flex', flexDirection:'column', gap:'16px' },
    formRow: { display:'flex', gap:'16px' },
    formGroup: { flex:1, display:'flex', flexDirection:'column', gap:'6px' },
    label: { fontSize:'13px', fontWeight:'600', color:'#a3a3a3' },
    input: { padding:'10px 14px', backgroundColor:'#262626', color:'#fff', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', fontSize:'14px', outline:'none', width:'100%', boxSizing:'border-box' },
    modalActions: { display:'flex', gap:'12px', justifyContent:'flex-end', marginTop:'8px' },
    cancelBtn: { padding:'10px 24px', backgroundColor:'rgba(255,255,255,0.05)', color:'#a3a3a3', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', cursor:'pointer', fontWeight:'600', fontSize:'14px' },
    saveBtn: { padding:'10px 24px', backgroundColor:'#ffc107', color:'#121212', border:'none', borderRadius:'8px', cursor:'pointer', fontWeight:'700', fontSize:'14px' },
};

export default UserManagement;
