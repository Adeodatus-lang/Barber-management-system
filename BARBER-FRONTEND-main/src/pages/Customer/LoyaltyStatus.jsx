// src/pages/Customer/LoyaltyStatus.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import api from '../../services/api';

const TIERS = [
    { name:'Bronze',   min:0,    max:99,   color:'#cd7f32', icon:'🥉', perks:['5% discount on services', 'Birthday bonus points'] },
    { name:'Silver',   min:100,  max:499,  color:'#c0c0c0', icon:'🥈', perks:['10% discount on services', 'Priority booking', 'Birthday bonus points'] },
    { name:'Gold',     min:500,  max:999,  color:'#ffd700', icon:'🥇', perks:['15% discount on services', 'Priority booking', 'Free monthly trim', 'Birthday bonus points'] },
    { name:'Platinum', min:1000, max:Infinity, color:'#e5e4e2', icon:'💎', perks:['20% discount on services', 'VIP priority booking', 'Free monthly trim', 'Dedicated barber', 'Birthday bonus points'] },
];

const getTier = (pts) => TIERS.find(t => pts >= t.min && pts <= t.max) || TIERS[0];
const getNextTier = (pts) => {
    const idx = TIERS.findIndex(t => pts >= t.min && pts <= t.max);
    return idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
};

const CustomerNav = ({ user, onLogout }) => (
    <header style={s.header}>
        <div style={s.brand}><span>✂️</span><span style={s.brandText}>BMS Customer</span></div>
        <nav style={s.nav}>
            <Link to="/customer/booking"      style={s.navLink}>📅 Book</Link>
            <Link to="/customer/appointments" style={s.navLink}>📋 My Appointments</Link>
            <Link to="/customer/profile"      style={s.navLink}>👤 Profile</Link>
            <Link to="/customer/loyalty"      style={{...s.navLink, ...s.navActive}}>⭐ Loyalty</Link>
        </nav>
        <div style={s.headerRight}>
            <span style={s.userEmail}>{user?.email}</span>
            <button onClick={onLogout} style={s.logoutBtn}>Logout</button>
        </div>
    </header>
);

const LoyaltyStatus = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [customer, setCustomer] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const userRes = await api.get(`/users/email/${user.email}`);
                const custRes = await api.get(`/customers/user/${userRes.data.id}`);
                setCustomer(custRes.data);
                const apptRes = await api.get(`/appointments/customer/${custRes.data.id}`);
                setAppointments(apptRes.data.appointments || []);
            } catch (e) { console.error(e); }
            finally { setLoading(false); }
        };
        if (user?.email) load();
    }, [user]);

    if (loading) return <div style={s.page}><CustomerNav user={user} onLogout={() => { logout(); navigate('/login'); }} /><div style={s.loading}>Loading…</div></div>;

    const points = customer?.loyaltyPoints ?? 0;
    const tier = getTier(points);
    const nextTier = getNextTier(points);
    const progress = nextTier ? Math.min(100, ((points - tier.min) / (nextTier.min - tier.min)) * 100) : 100;
    const completedAppts = appointments.filter(a => a.status === 'COMPLETED').length;
    const totalSpent = appointments.filter(a => a.status === 'COMPLETED').reduce((sum, a) => sum + (a.price || 0), 0);

    return (
        <div style={s.page}>
            <CustomerNav user={user} onLogout={() => { logout(); navigate('/login'); }} />
            <main style={s.main}>
                <div style={s.container}>
                    <h1 style={s.title}>Loyalty Status</h1>
                    <p style={s.subtitle}>Earn points with every completed appointment</p>

                    {/* Current tier card */}
                    <div style={{...s.tierCard, borderColor: tier.color + '44', background: `linear-gradient(135deg, ${tier.color}11, rgba(255,255,255,0.02))`}}>
                        <div style={s.tierLeft}>
                            <span style={s.tierIcon}>{tier.icon}</span>
                            <div>
                                <p style={s.tierLabel}>Current Tier</p>
                                <h2 style={{...s.tierName, color: tier.color}}>{tier.name}</h2>
                            </div>
                        </div>
                        <div style={s.tierRight}>
                            <p style={s.pointsLabel}>Total Points</p>
                            <h2 style={{...s.pointsNum, color: tier.color}}>{points.toLocaleString()}</h2>
                        </div>
                    </div>

                    {/* Progress to next tier */}
                    {nextTier && (
                        <div style={s.progressCard}>
                            <div style={s.progressHeader}>
                                <span style={s.progressLabel}>Progress to {nextTier.icon} {nextTier.name}</span>
                                <span style={s.progressPts}>{nextTier.min - points} pts needed</span>
                            </div>
                            <div style={s.progressBar}>
                                <div style={{...s.progressFill, width:`${progress}%`, backgroundColor: tier.color}} />
                            </div>
                            <div style={s.progressFooter}>
                                <span style={{color: tier.color}}>{points} pts</span>
                                <span style={{color:'#888'}}>{nextTier.min} pts</span>
                            </div>
                        </div>
                    )}

                    {/* Stats */}
                    <div style={s.statsGrid}>
                        <div style={s.statCard}>
                            <span style={s.statIcon}>📅</span>
                            <span style={s.statNum}>{completedAppts}</span>
                            <span style={s.statLabel}>Completed Visits</span>
                        </div>
                        <div style={s.statCard}>
                            <span style={s.statIcon}>💰</span>
                            <span style={s.statNum}>${totalSpent.toFixed(2)}</span>
                            <span style={s.statLabel}>Total Spent</span>
                        </div>
                        <div style={s.statCard}>
                            <span style={s.statIcon}>⭐</span>
                            <span style={s.statNum}>{points}</span>
                            <span style={s.statLabel}>Loyalty Points</span>
                        </div>
                    </div>

                    {/* Current tier perks */}
                    <div style={s.perksCard}>
                        <h3 style={s.perksTitle}>{tier.icon} {tier.name} Tier Perks</h3>
                        <div style={s.perksList}>
                            {tier.perks.map((perk, i) => (
                                <div key={i} style={s.perkItem}>
                                    <span style={{...s.perkCheck, color: tier.color}}>✓</span>
                                    <span style={s.perkText}>{perk}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* All tiers */}
                    <div style={s.allTiers}>
                        <h3 style={s.sectionTitle}>All Loyalty Tiers</h3>
                        <div style={s.tiersGrid}>
                            {TIERS.map(t => {
                                const isCurrent = t.name === tier.name;
                                return (
                                    <div key={t.name} style={{...s.tierItem, borderColor: isCurrent ? t.color : 'rgba(255,255,255,0.06)', backgroundColor: isCurrent ? `${t.color}11` : 'rgba(255,255,255,0.02)'}}>
                                        <div style={s.tierItemTop}>
                                            <span style={s.tierItemIcon}>{t.icon}</span>
                                            {isCurrent && <span style={{...s.currentBadge, backgroundColor:`${t.color}22`, color: t.color}}>Current</span>}
                                        </div>
                                        <h4 style={{...s.tierItemName, color: t.color}}>{t.name}</h4>
                                        <p style={s.tierItemRange}>{t.min === 0 ? '0' : t.min.toLocaleString()} – {t.max === Infinity ? '∞' : t.max.toLocaleString()} pts</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div style={s.cta}>
                        <p style={s.ctaText}>Earn 10 points for every completed appointment!</p>
                        <Link to="/customer/booking" style={s.ctaBtn}>Book Now to Earn Points →</Link>
                    </div>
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
    title: { fontSize:'26px', fontWeight:'800', margin:'0 0 6px 0' },
    subtitle: { fontSize:'14px', color:'#888', margin:'0 0 28px 0' },
    tierCard: { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'28px', borderRadius:'16px', border:'1px solid', marginBottom:'20px' },
    tierLeft: { display:'flex', alignItems:'center', gap:'16px' },
    tierIcon: { fontSize:'48px' },
    tierLabel: { fontSize:'12px', color:'#888', textTransform:'uppercase', fontWeight:'600', margin:'0 0 4px 0' },
    tierName: { fontSize:'28px', fontWeight:'900', margin:0 },
    tierRight: { textAlign:'right' },
    pointsLabel: { fontSize:'12px', color:'#888', textTransform:'uppercase', fontWeight:'600', margin:'0 0 4px 0' },
    pointsNum: { fontSize:'36px', fontWeight:'900', margin:0 },
    progressCard: { backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'12px', padding:'20px', border:'1px solid rgba(255,255,255,0.06)', marginBottom:'20px' },
    progressHeader: { display:'flex', justifyContent:'space-between', marginBottom:'10px' },
    progressLabel: { fontSize:'14px', fontWeight:'600', color:'#fff' },
    progressPts: { fontSize:'13px', color:'#888' },
    progressBar: { width:'100%', height:'8px', borderRadius:'4px', backgroundColor:'rgba(255,255,255,0.08)', overflow:'hidden', marginBottom:'8px' },
    progressFill: { height:'100%', borderRadius:'4px', transition:'width 0.5s ease' },
    progressFooter: { display:'flex', justifyContent:'space-between', fontSize:'12px', fontWeight:'600' },
    statsGrid: { display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'16px', marginBottom:'20px' },
    statCard: { backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'12px', padding:'20px', border:'1px solid rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', alignItems:'center', gap:'6px' },
    statIcon: { fontSize:'24px' },
    statNum: { fontSize:'22px', fontWeight:'800', color:'#ffc107' },
    statLabel: { fontSize:'12px', color:'#888', fontWeight:'600', textTransform:'uppercase', textAlign:'center' },
    perksCard: { backgroundColor:'rgba(255,255,255,0.03)', borderRadius:'12px', padding:'24px', border:'1px solid rgba(255,255,255,0.06)', marginBottom:'20px' },
    perksTitle: { fontSize:'16px', fontWeight:'700', margin:'0 0 16px 0' },
    perksList: { display:'flex', flexDirection:'column', gap:'10px' },
    perkItem: { display:'flex', alignItems:'center', gap:'10px' },
    perkCheck: { fontSize:'16px', fontWeight:'700', flexShrink:0 },
    perkText: { fontSize:'14px', color:'#d4d4d4' },
    allTiers: { marginBottom:'24px' },
    sectionTitle: { fontSize:'16px', fontWeight:'700', margin:'0 0 16px 0' },
    tiersGrid: { display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'12px' },
    tierItem: { borderRadius:'12px', padding:'16px', border:'1px solid', textAlign:'center' },
    tierItemTop: { display:'flex', justifyContent:'center', alignItems:'center', gap:'6px', marginBottom:'8px' },
    tierItemIcon: { fontSize:'28px' },
    currentBadge: { padding:'2px 8px', borderRadius:'10px', fontSize:'10px', fontWeight:'700', textTransform:'uppercase' },
    tierItemName: { fontSize:'15px', fontWeight:'700', margin:'0 0 4px 0' },
    tierItemRange: { fontSize:'11px', color:'#888', margin:0 },
    cta: { backgroundColor:'rgba(255,193,7,0.05)', borderRadius:'12px', padding:'24px', border:'1px solid rgba(255,193,7,0.15)', textAlign:'center' },
    ctaText: { fontSize:'15px', color:'#d4d4d4', margin:'0 0 16px 0' },
    ctaBtn: { display:'inline-block', padding:'12px 28px', backgroundColor:'#ffc107', color:'#121212', borderRadius:'8px', textDecoration:'none', fontWeight:'700', fontSize:'15px' },
};

export default LoyaltyStatus;
