// src/pages/Admin/ServiceCatalog.jsx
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

const emptyForm = { name:'', description:'', price:'', durationMinutes:'', isActive: true };

const ServiceCatalog = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [services, setServices] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(null);
    const [selected, setSelected] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);
    const [filterActive, setFilterActive] = useState('');

    const loadServices = useCallback(async () => {
        setLoading(true);
        try {
            const url = filterActive !== '' ? `/services?active=${filterActive}&size=50` : '/services?size=50';
            const res = await api.get(url);
            setServices(res.data.content || []);
            setTotal(res.data.totalItems);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [filterActive]);

    useEffect(() => { loadServices(); }, [loadServices]);

    const openCreate = () => { setForm(emptyForm); setFormError(''); setModal('create'); };
    const openEdit = (svc) => {
        setSelected(svc);
        setForm({ name: svc.name||'', description: svc.description||'', price: svc.price||'', durationMinutes: svc.durationMinutes||'', isActive: svc.isActive !== false });
        setFormError(''); setModal('edit');
    };
    const openDelete = (svc) => { setSelected(svc); setModal('delete'); };
    const closeModal = () => { setModal(null); setSelected(null); setFormError(''); };

    const handleSave = async (e) => {
        e.preventDefault(); setFormError(''); setSaving(true);
        try {
            const payload = {
                name: form.name,
                description: form.description,
                price: parseFloat(form.price),
                durationMinutes: parseInt(form.durationMinutes),
                isActive: form.isActive,
            };
            if (modal === 'create') await api.post('/services', payload);
            else await api.put(`/services/${selected.id}`, payload);
            closeModal(); loadServices();
        } catch (err) {
            const msg = err.response?.data || 'Operation failed.';
            setFormError(typeof msg === 'string' ? msg : JSON.stringify(msg));
        } finally { setSaving(false); }
    };

    const handleDelete = async () => {
        setSaving(true);
        try {
            await api.delete(`/services/${selected.id}`);
            closeModal(); loadServices();
        } catch (err) {
            setFormError('Delete failed: ' + (err.response?.data || err.message));
        } finally { setSaving(false); }
    };

    const toggleActive = async (svc) => {
        try {
            await api.put(`/services/${svc.id}`, { ...svc, isActive: !svc.isActive });
            loadServices();
        } catch (e) { console.error(e); }
    };

    return (
        <div style={s.page}>
            <Sidebar user={user} onLogout={() => { logout(); navigate('/login'); }} />
            <main style={s.main}>
                <div style={s.header}>
                    <div>
                        <h1 style={s.pageTitle}>Service Catalog</h1>
                        <p style={s.pageSub}>{total} services configured</p>
                    </div>
                    <button onClick={openCreate} style={s.createBtn}>+ Add Service</button>
                </div>

                {/* Filter */}
                <div style={s.filters}>
                    <select value={filterActive} onChange={e => setFilterActive(e.target.value)} style={s.select}>
                        <option value="">All Services</option>
                        <option value="true">Active Only</option>
                    </select>
                    <button onClick={loadServices} style={s.refreshBtn}>↻ Refresh</button>
                </div>

                {/* Cards Grid */}
                {loading ? (
                    <div style={s.empty}>Loading services…</div>
                ) : services.length === 0 ? (
                    <div style={s.empty}>No services found. Add your first service!</div>
                ) : (
                    <div style={s.grid}>
                        {services.map(svc => (
                            <div key={svc.id} style={s.card}>
                                <div style={s.cardTop}>
                                    <div style={s.serviceIcon}>✂️</div>
                                    <span style={{...s.statusBadge, ...(svc.isActive ? s.active : s.inactive)}}>
                                        {svc.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                </div>
                                <h4 style={s.cardTitle}>{svc.name}</h4>
                                <p style={s.cardDesc}>{svc.description || 'No description provided.'}</p>
                                <div style={s.cardMeta}>
                                    <div style={s.metaItem}>
                                        <span style={s.metaLabel}>Price</span>
                                        <span style={s.metaValue}>${svc.price?.toFixed(2)}</span>
                                    </div>
                                    <div style={s.metaItem}>
                                        <span style={s.metaLabel}>Duration</span>
                                        <span style={s.metaValue}>{svc.durationMinutes} min</span>
                                    </div>
                                </div>
                                <div style={s.cardActions}>
                                    <button onClick={() => openEdit(svc)} style={s.editBtn}>Edit</button>
                                    <button onClick={() => toggleActive(svc)} style={svc.isActive ? s.deactivateBtn : s.activateBtn}>
                                        {svc.isActive ? 'Deactivate' : 'Activate'}
                                    </button>
                                    <button onClick={() => openDelete(svc)} style={s.deleteBtn}>🗑</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* Create / Edit Modal */}
            {modal && modal !== 'delete' && (
                <div style={s.overlay} onClick={closeModal}>
                    <div style={s.modal} onClick={e => e.stopPropagation()}>
                        <h3 style={s.modalTitle}>{modal === 'create' ? 'Add New Service' : 'Edit Service'}</h3>
                        {formError && <p style={s.formError}>{formError}</p>}
                        <form onSubmit={handleSave} style={s.modalForm}>
                            <div style={s.formGroup}>
                                <label style={s.label}>Service Name *</label>
                                <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} style={s.input} required placeholder="e.g. Classic Haircut" />
                            </div>
                            <div style={s.formGroup}>
                                <label style={s.label}>Description</label>
                                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} style={{...s.input, minHeight:'80px', resize:'vertical'}} placeholder="Brief description of the service…" />
                            </div>
                            <div style={s.formRow}>
                                <div style={s.formGroup}>
                                    <label style={s.label}>Price (USD) *</label>
                                    <input type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({...form, price: e.target.value})} style={s.input} required placeholder="15.00" />
                                </div>
                                <div style={s.formGroup}>
                                    <label style={s.label}>Duration (minutes) *</label>
                                    <input type="number" min="1" value={form.durationMinutes} onChange={e => setForm({...form, durationMinutes: e.target.value})} style={s.input} required placeholder="30" />
                                </div>
                            </div>
                            <div style={s.formGroup}>
                                <label style={{...s.label, display:'flex', alignItems:'center', gap:'10px', cursor:'pointer'}}>
                                    <input type="checkbox" checked={form.isActive} onChange={e => setForm({...form, isActive: e.target.checked})} />
                                    Active (visible to customers)
                                </label>
                            </div>
                            <div style={s.modalActions}>
                                <button type="button" onClick={closeModal} style={s.cancelBtn}>Cancel</button>
                                <button type="submit" disabled={saving} style={s.saveBtn}>{saving ? 'Saving…' : 'Save Service'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirm */}
            {modal === 'delete' && (
                <div style={s.overlay} onClick={closeModal}>
                    <div style={{...s.modal, maxWidth:'400px'}} onClick={e => e.stopPropagation()}>
                        <h3 style={s.modalTitle}>Deactivate Service</h3>
                        <p style={{color:'#a3a3a3', marginBottom:'8px'}}>This will deactivate:</p>
                        <p style={{color:'#fff', fontWeight:'700', marginBottom:'24px'}}>{selected?.name}</p>
                        {formError && <p style={s.formError}>{formError}</p>}
                        <div style={s.modalActions}>
                            <button onClick={closeModal} style={s.cancelBtn}>Cancel</button>
                            <button onClick={handleDelete} disabled={saving} style={{...s.saveBtn, backgroundColor:'#ef4444'}}>{saving ? 'Deleting…' : 'Confirm'}</button>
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
    filters: { display:'flex', gap:'12px', marginBottom:'24px' },
    select: { padding:'10px 16px', backgroundColor:'#1a1a1a', color:'#fff', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', fontSize:'14px', outline:'none', cursor:'pointer' },
    refreshBtn: { padding:'10px 16px', backgroundColor:'rgba(255,255,255,0.05)', color:'#a3a3a3', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', cursor:'pointer', fontSize:'14px' },
    empty: { padding:'60px', textAlign:'center', color:'#666', fontSize:'16px' },
    grid: { display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:'20px' },
    card: { backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'14px', padding:'24px', border:'1px solid rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', gap:'12px' },
    cardTop: { display:'flex', justifyContent:'space-between', alignItems:'center' },
    serviceIcon: { width:'44px', height:'44px', borderRadius:'10px', backgroundColor:'rgba(255,193,7,0.1)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'22px' },
    statusBadge: { padding:'4px 12px', borderRadius:'20px', fontSize:'11px', fontWeight:'700', textTransform:'uppercase' },
    active: { backgroundColor:'rgba(16,185,129,0.15)', color:'#10b981' },
    inactive: { backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444' },
    cardTitle: { fontSize:'17px', fontWeight:'700', margin:0, color:'#fff' },
    cardDesc: { fontSize:'13px', color:'#888', margin:0, lineHeight:'1.5', flex:1 },
    cardMeta: { display:'flex', gap:'16px', padding:'12px', backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'8px' },
    metaItem: { display:'flex', flexDirection:'column', gap:'2px' },
    metaLabel: { fontSize:'11px', color:'#666', textTransform:'uppercase', fontWeight:'600' },
    metaValue: { fontSize:'16px', fontWeight:'700', color:'#ffc107' },
    cardActions: { display:'flex', gap:'8px', marginTop:'4px' },
    editBtn: { flex:1, padding:'8px', backgroundColor:'rgba(59,130,246,0.15)', color:'#3b82f6', border:'1px solid rgba(59,130,246,0.3)', borderRadius:'6px', cursor:'pointer', fontSize:'12px', fontWeight:'600' },
    deactivateBtn: { flex:1, padding:'8px', backgroundColor:'rgba(245,158,11,0.1)', color:'#f59e0b', border:'1px solid rgba(245,158,11,0.2)', borderRadius:'6px', cursor:'pointer', fontSize:'12px', fontWeight:'600' },
    activateBtn: { flex:1, padding:'8px', backgroundColor:'rgba(16,185,129,0.1)', color:'#10b981', border:'1px solid rgba(16,185,129,0.2)', borderRadius:'6px', cursor:'pointer', fontSize:'12px', fontWeight:'600' },
    deleteBtn: { padding:'8px 12px', backgroundColor:'rgba(239,68,68,0.1)', color:'#ef4444', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'6px', cursor:'pointer', fontSize:'14px' },
    overlay: { position:'fixed', inset:0, backgroundColor:'rgba(0,0,0,0.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:'20px' },
    modal: { backgroundColor:'#1a1a1a', borderRadius:'16px', padding:'32px', width:'100%', maxWidth:'520px', border:'1px solid rgba(255,255,255,0.1)' },
    modalTitle: { fontSize:'20px', fontWeight:'700', margin:'0 0 20px 0', color:'#fff' },
    formError: { color:'#ff4d4d', fontSize:'13px', marginBottom:'16px', padding:'10px', backgroundColor:'rgba(255,77,77,0.1)', borderRadius:'6px' },
    modalForm: { display:'flex', flexDirection:'column', gap:'16px' },
    formRow: { display:'flex', gap:'16px' },
    formGroup: { flex:1, display:'flex', flexDirection:'column', gap:'6px' },
    label: { fontSize:'13px', fontWeight:'600', color:'#a3a3a3' },
    input: { padding:'10px 14px', backgroundColor:'#262626', color:'#fff', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', fontSize:'14px', outline:'none', width:'100%', boxSizing:'border-box', fontFamily:'inherit' },
    modalActions: { display:'flex', gap:'12px', justifyContent:'flex-end', marginTop:'8px' },
    cancelBtn: { padding:'10px 24px', backgroundColor:'rgba(255,255,255,0.05)', color:'#a3a3a3', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', cursor:'pointer', fontWeight:'600', fontSize:'14px' },
    saveBtn: { padding:'10px 24px', backgroundColor:'#ffc107', color:'#121212', border:'none', borderRadius:'8px', cursor:'pointer', fontWeight:'700', fontSize:'14px' },
};

export default ServiceCatalog;
