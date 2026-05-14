// src/pages/Customer/CustomerBooking.jsx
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

const NEXT_STATUSES = {
    PENDING:     ['SCHEDULED','CANCELLED'],
    SCHEDULED:   ['CONFIRMED','CANCELLED'],
    CONFIRMED:   ['IN_PROGRESS','CANCELLED'],
    IN_PROGRESS: ['COMPLETED','NO_SHOW'],
    COMPLETED:   [],
    CANCELLED:   [],
    NO_SHOW:     [],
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

const CustomerBooking = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [services, setServices]   = useState([]);
    const [barbers, setBarbers]     = useState([]);
    const [selSvc, setSelSvc]       = useState("");
    const [selBar, setSelBar]       = useState("");
    const [date, setDate]           = useState("");
    const [time, setTime]           = useState("");
    const [notes, setNotes]          = useState("");
    const [submitErr, setSubmitErr]   = useState("");
    const [submitOk, setSubmitOk]     = useState("");
    const [booking, setBooking]       = useState(false);
    const [status, setStatus]       = useState("loading");
    const [loadMsg, setLoadMsg]       = useState("");
    const [customerId, setCustomerId] = useState(null);

    const selSvcObj = services.find(x => String(x.id) === String(selSvc)) || null;
    const selBarObj = barbers.find(x  => String(x.id) === String(selBar)) || null;
    const today     = new Date().toISOString().split("T")[0];

    // Sort barbers by newest first (new sign-ups appear first)
    const sortedBarbers = [...barbers].sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
        return dateB - dateA;
    });

    const loadData = useCallback(async () => {
        setStatus('loading'); setLoadMsg('');

        // Run all three independently — one failure must not block the others
        const [svcResult, barResult, custResult] = await Promise.allSettled([
            api.get('/services?size=100&sortBy=name&sortDir=asc'),
            api.get('/auth/barbers'),
            api.get('/customers/me'),
        ]);

        // Services
        if (svcResult.status === 'fulfilled') {
            setServices((svcResult.value.data.content || []).filter(x => x.isActive !== false));
        }

        // Barbers
        if (barResult.status === 'fulfilled') {
            setBarbers(barResult.value.data.content || []);
        }

        // Customer profile — auto-created by backend if missing
        if (custResult.status === 'fulfilled') {
            setCustomerId(custResult.value.data.id);
        } else {
            // Customer profile failed — log but don't block the form
            console.warn('Could not load customer profile:', custResult.reason?.response?.data || custResult.reason?.message);
        }

        // Decide overall status
        const networkDown = [svcResult, barResult, custResult].find(
            r => r.status === 'rejected' && !r.reason?.response
        );
        if (networkDown) {
            setStatus('offline');
            setLoadMsg('Cannot reach the backend. Make sure Spring Boot is running on http://localhost:8080');
            return;
        }

        // Even if customer profile failed, still show the form with services + barbers
        setStatus('ready');
    }, [user]);

    useEffect(() => { loadData(); }, [loadData]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitErr(''); setSubmitOk('');

        if (!selSvc || !selBar || !date || !time) {
            setSubmitErr('Please fill in all required fields.');
            return;
        }

        setBooking(true);
        try {
            // If customerId wasn't loaded at page load, try fetching it now
            let cid = customerId;
            if (!cid) {
                try {
                    const custRes = await api.get('/customers/me');
                    cid = custRes.data.id;
                    setCustomerId(cid);
                } catch (err) {
                    console.error('Customer fetch error:', err);
                    setSubmitErr('Could not find your customer profile. Please log out and log in again.');
                    setBooking(false);
                    return;
                }
            }

            // Validate that we have all required IDs
            if (!cid) {
                setSubmitErr('Customer ID not found. Please refresh page and try again.');
                setBooking(false);
                return;
            }

            // Build appointment date — combine date + time into ISO string
            // Use local time so the server receives the correct hour
            const localDt = new Date(`${date}T${time}:00`);

            // Validate appointment date is not in the past
            const now = new Date();
            if (localDt < now) {
                setSubmitErr('Cannot book appointments in the past. Please select a future date and time.');
                setBooking(false);
                return;
            }

            const appointmentData = {
                serviceId:       parseInt(selSvc),
                barberId:        parseInt(selBar),
                customerId:      cid,
                appointmentDate: localDt.toISOString(),
                appointmentTime: time,
                notes:           notes || null,
                status:          'PENDING',
            };

            console.log('Submitting appointment:', appointmentData);
            await api.post('/appointments', appointmentData);

            setSubmitOk('✅ Appointment booked successfully! Redirecting to your appointments…');
            setSelSvc(''); setSelBar(''); setDate(''); setTime(''); setNotes('');
            setTimeout(() => navigate('/customer/appointments'), 2000);

        } catch (err) {
            console.error('Booking error:', err);
            const raw = err.response?.data;
            let msg = 'Booking failed. Please try again.';
            
            if (typeof raw === 'string') {
                msg = raw;
            } else if (raw?.message) {
                msg = raw.message;
            } else if (err.response?.status === 401) {
                msg = 'Authentication expired. Please log in again.';
            } else if (err.response?.status === 403) {
                msg = 'You do not have permission to book appointments.';
            } else if (err.response?.status === 400) {
                msg = 'Invalid appointment data. Please check your selections.';
            }
            
            setSubmitErr('❌ ' + msg);
        } finally {
            setBooking(false);
        }
    };

    return (
        <div style={s.page}>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}} select:focus{border-color:#ffc107!important;outline:none}`}</style>
            <CustomerNav user={user} onLogout={() => { logout(); navigate("/login"); }} />
            <main style={s.main}>
                <div style={s.container}>
                    <div style={s.pageHead}>
                        <h1 style={s.pageTitle}>Book an Appointment</h1>
                        <p style={s.pageSub}>Choose your service, barber, and preferred time slot</p>
                    </div>

                    {status === "loading" && (
                        <div style={s.centerBox}>
                            <div style={s.spinner}/>
                            <p style={{color:"#888",marginTop:"16px",fontSize:"14px"}}>Loading services and barbers…</p>
                        </div>
                    )}

                    {status === 'offline' && (
                        <div style={s.offlineCard}>
                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>
                                {loadMsg.includes('session') || loadMsg.includes('log in') ? '🔐' : '🔌'}
                            </div>
                            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', color: '#fff' }}>
                                {loadMsg.includes('session') || loadMsg.includes('log in') ? 'Session Expired' : 'Backend is not reachable'}
                            </h3>
                            <p style={{ color: '#a3a3a3', margin: '0 0 20px 0', fontSize: '14px', lineHeight: '1.6' }}>{loadMsg}</p>

                            {loadMsg.includes('session') || loadMsg.includes('log in') ? (
                                <button onClick={() => { logout(); navigate('/login'); }} style={s.retryBtn}>
                                    → Go to Login
                                </button>
                            ) : (
                                <>
                                    <div style={s.codeBox}>
                                        <strong style={{ color: '#fff', display: 'block', marginBottom: '6px' }}>Start the backend in VS Code terminal:</strong>
                                        <code style={{ color: '#ffc107', fontFamily: 'monospace', fontSize: '14px' }}>./mvnw spring-boot:run</code>
                                    </div>
                                    <button onClick={loadData} style={s.retryBtn}>↻ Retry Connection</button>
                                </>
                            )}
                        </div>
                    )}

                    {status === 'ready' && (
                        <form onSubmit={handleSubmit} style={s.form}>
                            {submitErr && <div style={s.alertErr}>{submitErr}</div>}
                            {submitOk  && <div style={s.alertOk}>{submitOk}</div>}

                            {/* Warn if customer profile not loaded — booking will try to fetch it on submit */}
                            {!customerId && (
                                <div style={s.alertWarn}>
                                    ⚠️ Your customer profile could not be loaded automatically. You can still book — it will be fetched when you confirm.
                                    If booking fails, please <span style={{color:'#ffc107',cursor:'pointer',textDecoration:'underline'}} onClick={() => { logout(); navigate('/login'); }}>log out and log in again</span>.
                                </div>
                            )}

                            {/* STEP 1 — Service */}
                            <div style={s.section}>
                                <div style={s.stepHead}>
                                    <div style={s.badge}>1</div>
                                    <div>
                                        <h3 style={s.stepTitle}>Choose a Service</h3>
                                        <p style={s.stepSub}>{services.length} service{services.length!==1?"s":""} available</p>
                                    </div>
                                </div>
                                <div style={s.selWrap}>
                                    <select value={selSvc} onChange={e=>{setSelSvc(e.target.value);setSubmitErr("");}} required style={s.sel}>
                                        <option value="">— Select a service —</option>
                                        {services.map(sv=>(
                                            <option key={sv.id} value={sv.id}>
                                                {sv.name}{sv.price!=null?`  ·  $${parseFloat(sv.price).toFixed(2)}`:""}{sv.durationMinutes?`  ·  ${sv.durationMinutes} min`:""}
                                            </option>
                                        ))}
                                    </select>
                                    <span style={s.arr}>▾</span>
                                </div>
                                {selSvcObj && (
                                    <div style={s.card}>
                                        <div style={s.svcIco}>✂️</div>
                                        <div style={s.cardBody}>
                                            <h4 style={s.cardName}>{selSvcObj.name}</h4>
                                            {selSvcObj.description && <p style={s.cardDesc}>{selSvcObj.description}</p>}
                                            <div style={s.chips}>
                                                <span style={s.chip}>💰 <strong>${parseFloat(selSvcObj.price).toFixed(2)}</strong></span>
                                                <span style={s.chip}>⏱ <strong>{selSvcObj.durationMinutes} min</strong></span>
                                                <span style={{...s.chip,background:"rgba(16,185,129,0.12)",color:"#10b981"}}>✓ Active</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* STEP 2 — Barber */}
                            <div style={s.section}>
                                <div style={s.stepHead}>
                                    <div style={s.badge}>2</div>
                                    <div>
                                        <h3 style={s.stepTitle}>Choose a Barber</h3>
                                        <p style={s.stepSub}>{barbers.length} barber{barbers.length!==1?"s":""} registered</p>
                                        <p style={{ fontSize: '13px', color: '#666', marginTop: '8px' }}>
                                            New barbers can <Link to="/barber/register" style={{ color: '#1a1a1a', textDecoration: 'underline' }}>register here</Link> to join our team!
                                        </p>
                                    </div>
                                </div>
                                {barbers.length === 0 ? (
                                    <div style={s.emptyBox}>No barbers registered yet. An admin needs to create barber profiles first.</div>
                                ) : (
                                    <>
                                        <div style={s.selWrap}>
                                            <select value={selBar} onChange={e=>{setSelBar(e.target.value);setSubmitErr("");}} required style={s.sel}>
                                                <option value="">— Select a barber —</option>
                                                {sortedBarbers.map(b=>(
                                                    <option key={b.id} value={b.id}>
                                                        {b.userFullName||b.userEmail||`Barber #${b.id}`}{b.specialization?`  ·  ${b.specialization}`:""}{b.isAvailable===false?"  (Unavailable)":""}
                                                    </option>
                                                ))}
                                            </select>
                                            <span style={s.arr}>▾</span>
                                        </div>
                                        {selBarObj && (
                                            <div style={s.card}>
                                                <div style={s.barAva}>{(selBarObj.userFullName||selBarObj.userEmail||"B").charAt(0).toUpperCase()}</div>
                                                <div style={s.cardBody}>
                                                    <h4 style={s.cardName}>{selBarObj.userFullName}</h4>
                                                    <p style={s.cardDesc}>{selBarObj.specialization}</p>
                                                    <div style={s.chips}>
                                                        <span style={s.chip}>Rating: {selBarObj.rating || 'No rating'}⭐</span>
                                                        <span style={s.chip}>Experience: {selBarObj.yearsOfExperience} years</span>
                                                        <span style={s.chip}>{selBarObj.isAvailable ? '✅ Available' : '🔴 Unavailable'}</span>
                                                    </div>
                                                </div>
                                                <div style={s.barberStatus}>
                                                    Status: {selBarObj.isAvailable ? '🟢 Available' : '🔴 Unavailable'}
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* STEP 3 — Date & Time */}
                            <div style={s.section}>
                                <div style={s.stepHead}>
                                    <div style={s.badge}>3</div>
                                    <div>
                                        <h3 style={s.stepTitle}>Pick Date & Time</h3>
                                        <p style={s.stepSub}>Business hours: 09:00 - 18:00</p>
                                    </div>
                                </div>
                                <div style={s.row}>
                                    <div style={s.fg}>
                                        <label style={s.lbl}>Date *</label>
                                        <input type="date" value={date} min={today} onChange={e=>setDate(e.target.value)} required style={s.inp}/>
                                    </div>
                                    <div style={s.fg}>
                                        <label style={s.lbl}>Time *</label>
                                        <input type="time" value={time} min="09:00" max="18:00" onChange={e=>setTime(e.target.value)} required style={s.inp}/>
                                    </div>
                                </div>
                            </div>

                            {/* STEP 4 — Notes */}
                            <div style={s.section}>
                                <div style={s.stepHead}>
                                    <div style={{...s.badge,background:"rgba(255,255,255,0.07)",color:"#666"}}>4</div>
                                    <h3 style={s.stepTitle}>Notes <span style={{color:"#555",fontWeight:400,fontSize:"14px"}}>(optional)</span></h3>
                                </div>
                                <textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} style={s.ta} placeholder="Special requests, preferred style, etc."/>
                            </div>

                            {/* Summary */}
                            {selSvcObj && selBarObj && date && time && (
                                <div style={s.summary}>
                                    <h4 style={s.sumTitle}>📋 Booking Summary</h4>
                                    {[
                                        ["Service", selSvcObj.name],
                                        ["Barber", selBarObj.userFullName || selBarObj.userEmail],
                                        ["Date & Time", new Date(date + "T" + time).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })],
                                        ["Duration", selSvcObj.durationMinutes + " min"]
                                    ].map(([l, v]) => (
                                        <div key={l} style={s.sumRow}>
                                            <span style={s.sumLbl}>{l}</span>
                                            <span style={s.sumVal}>{v}</span>
                                        </div>
                                    ))}
                                    <div style={{ ...s.sumRow, borderBottom: "none" }}>
                                        <span style={s.sumLbl}>Price</span>
                                        <span style={{ ...s.sumVal, color: "#ffc107", fontSize: "20px", fontWeight: "800" }}>
                                            ${parseFloat(selSvcObj.price).toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            <button type="submit" disabled={booking} style={booking ? s.btnOff : s.btn}>
                                {booking ? "⏳ Booking…" : "📅 Confirm Appointment"}
                            </button>
                        </form>
                    )}
                </div>
            </main>
        </div>
    );
};

const s = {
    page:       {minHeight:"100vh",backgroundColor:"#0f0f0f",color:"#fff",fontFamily:"Inter,sans-serif"},
    header:     {backgroundColor:"#1a1a1a",borderBottom:"1px solid rgba(255,255,255,0.06)",padding:"0 32px",display:"flex",alignItems:"center",gap:"24px",height:"64px",position:"sticky",top:0,zIndex:100},
    brand:      {display:"flex",alignItems:"center",gap:"8px",marginRight:"16px"},
    brandText:  {fontSize:"16px",fontWeight:"700",color:"#fff"},
    nav:        {display:"flex",gap:"4px",flex:1},
    navLink:    {padding:"8px 14px",borderRadius:"8px",textDecoration:"none",color:"#a3a3a3",fontSize:"14px",fontWeight:"500"},
    navActive:  {backgroundColor:"rgba(255,193,7,0.12)",color:"#ffc107"},
    headerRight:{display:"flex",alignItems:"center",gap:"12px",marginLeft:"auto"},
    userEmail:  {fontSize:"13px",color:"#888"},
    logoutBtn:  {padding:"8px 16px",backgroundColor:"rgba(239,68,68,0.1)",color:"#ef4444",border:"1px solid rgba(239,68,68,0.2)",borderRadius:"8px",cursor:"pointer",fontSize:"13px",fontWeight:"600"},
    main:       {padding:"40px 24px"},
    container:  {maxWidth:"680px",margin:"0 auto"},
    pageHead:   {marginBottom:"28px"},
    pageTitle:  {fontSize:"26px",fontWeight:"800",margin:"0 0 6px 0",color:"#fff"},
    pageSub:    {fontSize:"14px",color:"#888",margin:0},
    centerBox:  {textAlign:"center",padding:"80px 0"},
    spinner:    {width:"40px",height:"40px",border:"3px solid rgba(255,193,7,0.15)",borderTop:"3px solid #ffc107",borderRadius:"50%",animation:"spin 0.8s linear infinite",margin:"0 auto"},
    offlineCard:{ backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '16px', padding: '40px', border: '1px solid rgba(239,68,68,0.2)', textAlign: 'center', marginTop: '20px' },
    codeBox:    { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: '8px', padding: '14px 18px', marginBottom: '24px', textAlign: 'left', fontSize: '13px', color: '#888' },
    retryBtn:   { padding: '12px 32px', backgroundColor: '#ffc107', color: '#121212', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '15px' },
    alertErr:   {padding:"12px 16px",backgroundColor:"rgba(239,68,68,0.1)",color:"#ef4444",borderRadius:"10px",marginBottom:"16px",border:"1px solid rgba(239,68,68,0.25)",fontSize:"14px"},
    alertOk:    {padding:"12px 16px",backgroundColor:"rgba(16,185,129,0.1)",color:"#10b981",borderRadius:"10px",marginBottom:"16px",border:"1px solid rgba(16,185,129,0.25)",fontSize:"14px"},
    alertWarn:  {padding:"12px 16px",backgroundColor:"rgba(245,158,11,0.1)",color:"#f59e0b",borderRadius:"10px",marginBottom:"16px",border:"1px solid rgba(245,158,11,0.25)",fontSize:"14px"},
    form:       {display:"flex",flexDirection:"column",gap:"0"},
    section:    {backgroundColor:"rgba(255,255,255,0.02)",borderRadius:"14px",padding:"24px",border:"1px solid rgba(255,255,255,0.06)",marginBottom:"14px"},
    stepHead:   {display:"flex",alignItems:"center",gap:"14px",marginBottom:"18px"},
    badge:      {width:"32px",height:"32px",borderRadius:"50%",background:"linear-gradient(135deg,#ffc107,#ff9800)",color:"#121212",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:"800",fontSize:"15px",flexShrink:0},
    stepTitle:  {fontSize:"16px",fontWeight:"700",margin:"0 0 2px 0",color:"#fff"},
    stepSub:    {fontSize:"12px",color:"#888",margin:0},
    selWrap:    {position:"relative",marginBottom:"14px"},
    sel:        {width:"100%",padding:"13px 40px 13px 16px",backgroundColor:"#141414",color:"#fff",border:"1px solid rgba(255,255,255,0.12)",borderRadius:"10px",fontSize:"15px",outline:"none",cursor:"pointer",appearance:"none",WebkitAppearance:"none"},
    arr:        {position:"absolute",right:"14px",top:"50%",transform:"translateY(-50%)",color:"#666",pointerEvents:"none",fontSize:"13px"},
    card:       {display:"flex",alignItems:"flex-start",gap:"14px",padding:"14px 16px",backgroundColor:"rgba(255,193,7,0.04)",borderRadius:"10px",border:"1px solid rgba(255,193,7,0.15)"},
    svcIco:     {width:"42px",height:"42px",borderRadius:"10px",backgroundColor:"rgba(255,193,7,0.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"20px",flexShrink:0},
    barAva:     {width:"42px",height:"42px",borderRadius:"10px",background:"linear-gradient(135deg,#ffc107,#ff9800)",color:"#121212",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:"800",fontSize:"18px",flexShrink:0},
    cardBody:   {flex:1},
    cardName:   {fontSize:"15px",fontWeight:"700",margin:"0 0 3px 0",color:"#fff"},
    cardDesc:   {fontSize:"13px",color:"#a3a3a3",margin:"0 0 8px 0"},
    chips:      {display:"flex",gap:"6px",flexWrap:"wrap"},
    chip:       {padding:"3px 10px",borderRadius:"20px",fontSize:"12px",fontWeight:"600",backgroundColor:"rgba(255,255,255,0.06)",color:"#d4d4d4",display:"inline-flex",alignItems:"center",gap:"4px"},
    emptyBox:   {padding:"18px",textAlign:"center",color:"#888",backgroundColor:"rgba(255,255,255,0.02)",borderRadius:"8px",fontSize:"13px"},
    row:        {display:"flex",gap:"16px"},
    fg:         {flex:1,display:"flex",flexDirection:"column",gap:"6px"},
    lbl:        {fontSize:"13px",fontWeight:"600",color:"#a3a3a3"},
    inp:        {padding:"12px 14px",backgroundColor:"#141414",color:"#fff",border:"1px solid rgba(255,255,255,0.12)",borderRadius:"10px",fontSize:"14px",outline:"none"},
    ta:         {width:"100%",padding:"12px 14px",backgroundColor:"#141414",color:"#fff",border:"1px solid rgba(255,255,255,0.12)",borderRadius:"10px",fontSize:"14px",outline:"none",resize:"vertical",fontFamily:"inherit",boxSizing:"border-box"},
    summary:    {backgroundColor:"rgba(255,193,7,0.04)",borderRadius:"14px",padding:"20px",border:"1px solid rgba(255,193,7,0.18)",marginBottom:"14px"},
    sumTitle:   {fontSize:"14px",fontWeight:"700",margin:"0 0 14px 0",color:"#ffc107"},
    sumRow:     {display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 0",borderBottom:"1px solid rgba(255,255,255,0.05)"},
    sumLbl:     {fontSize:"13px",color:"#888"},
    sumVal:     {fontSize:"14px",fontWeight:"600",color:"#fff"},
    btn:        {width:"100%",padding:"15px",backgroundColor:"#ffc107",color:"#121212",border:"none",borderRadius:"10px",fontSize:"16px",fontWeight:"800",cursor:"pointer"},
    btnOff:     {width:"100%",padding:"15px",backgroundColor:"#3a3a3a",color:"#666",border:"none",borderRadius:"10px",fontSize:"16px",fontWeight:"800",cursor:"not-allowed"},
};

export default CustomerBooking;
