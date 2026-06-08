import { useState, useRef, useMemo } from "react";
import Papa from "papaparse";
import {
  AreaChart, Area, BarChart, Bar, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, Legend
} from "recharts";

const PALETTE = {
  neon: ["#ff6b6b","#ffd93d","#6bcb77","#4d96ff","#c77dff","#ff9f1c","#00f5d4"],
  bg: "#0d0d1a", card: "#13132b", border: "#1f1f3a", muted: "#5a5a8a", text: "#e8e8ff",
};

const DEMO = {
  monthly: [
    { month:"Jan", revenue:62000, target:55000, profit:18000 },
    { month:"Feb", revenue:78000, target:65000, profit:27000 },
    { month:"Mar", revenue:71000, target:70000, profit:22000 },
    { month:"Apr", revenue:94000, target:80000, profit:38000 },
    { month:"May", revenue:88000, target:85000, profit:33000 },
    { month:"Jun", revenue:115000, target:90000, profit:52000 },
    { month:"Jul", revenue:108000, target:95000, profit:47000 },
    { month:"Aug", revenue:132000, target:100000, profit:64000 },
  ],
  products: [
    { name:"Widget Pro", revenue:340000, units:1820 },
    { name:"SoftSuite", revenue:292000, units:1340 },
    { name:"CloudPack", revenue:219000, units:890 },
    { name:"DataHub", revenue:178000, units:740 },
    { name:"SecureKit", revenue:134000, units:560 },
  ],
  radar: [
    { metric:"Revenue", A:90, B:70 },{ metric:"Growth", A:78, B:82 },
    { metric:"Margin", A:85, B:60 },{ metric:"Volume", A:65, B:88 },
    { metric:"Retention", A:92, B:74 },{ metric:"NPS", A:80, B:68 },
  ],
  regions: [
    { region:"North", rev:312000, share:31 },{ region:"South", rev:248000, share:25 },
    { region:"East", rev:218000, share:22 },{ region:"West", rev:221000, share:22 },
  ],
};

const NAV_ITEMS = [
  { id:"overview", label:"Overview", icon:"▦" },
  { id:"revenue",  label:"Revenue",  icon:"◈" },
  { id:"products", label:"Products", icon:"◉" },
  { id:"regions",  label:"Regions",  icon:"◎" },
];

const fmt = v => v >= 1e6 ? `$${(v/1e6).toFixed(1)}M` : v >= 1e3 ? `$${(v/1e3).toFixed(0)}K` : `$${v}`;

const GlowTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"#1a1a35", border:`1px solid ${PALETTE.border}`, borderRadius:10, padding:"10px 14px", fontSize:12 }}>
      <p style={{ color:"#7b7bbd", margin:"0 0 6px", fontWeight:700, fontSize:11, textTransform:"uppercase", letterSpacing:1 }}>{label}</p>
      {payload.map((p,i) => (
        <p key={i} style={{ color:p.color, margin:"2px 0", fontWeight:600 }}>
          {p.name}: {typeof p.value === "number" && p.value > 1000 ? fmt(p.value) : p.value}
        </p>
      ))}
    </div>
  );
};

const KpiCard = ({ label, value, sub, color, idx }) => (
  <div style={{ background:PALETTE.card, border:`1px solid ${PALETTE.border}`, borderRadius:16, padding:"20px", position:"relative", overflow:"hidden", animation:`slideUp 0.5s ease both`, animationDelay:`${idx*0.08}s` }}>
    <div style={{ position:"absolute", top:-20, right:-20, width:80, height:80, borderRadius:"50%", background:color, opacity:0.12, filter:"blur(20px)" }} />
    <div style={{ fontSize:11, color:PALETTE.muted, fontWeight:700, letterSpacing:1.5, textTransform:"uppercase", marginBottom:8 }}>{label}</div>
    <div style={{ fontSize:28, fontWeight:800, color, letterSpacing:-1 }}>{value}</div>
    {sub && <div style={{ fontSize:12, color:PALETTE.muted, marginTop:4 }}>{sub}</div>}
    <div style={{ position:"absolute", bottom:0, left:0, right:0, height:3, background:color, opacity:0.6, borderRadius:"0 0 16px 16px" }} />
  </div>
);

const SectionHeader = ({ title, sub, color }) => (
  <div style={{ marginBottom:20 }}>
    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
      <div style={{ width:4, height:22, background:color, borderRadius:2 }} />
      <h2 style={{ margin:0, fontSize:16, fontWeight:800, color:PALETTE.text, letterSpacing:-0.3 }}>{title}</h2>
    </div>
    {sub && <p style={{ margin:"4px 0 0 14px", fontSize:12, color:PALETTE.muted }}>{sub}</p>}
  </div>
);

function processCSV(rows) {
  const monthly = {}, products = {}, regions = {};
  rows.forEach(r => {
    const month = r.date || r.Date || r.month || r.Month || "Unknown";
    const product = r.product || r.Product || "Unknown";
    const region = r.region || r.Region || "Unknown";
    const revenue = parseFloat(r.revenue || r.Revenue || 0);
    const cost = parseFloat(r.cost || r.Cost || 0);
    const units = parseFloat(r.units || r.Units || 0);
    const profit = revenue - cost;
    const key = month.slice(0, 7);
    const label = month.length >= 7 ? new Date(month + "-01").toLocaleString("default",{month:"short"}) : month;
    if (!monthly[key]) monthly[key] = { month: label, revenue:0, profit:0, target:0 };
    monthly[key].revenue += revenue;
    monthly[key].profit += profit;
    monthly[key].target += revenue * 0.85;
    if (!products[product]) products[product] = { name:product, revenue:0, units:0 };
    products[product].revenue += revenue;
    products[product].units += units;
    if (!regions[region]) regions[region] = { region, rev:0 };
    regions[region].rev += revenue;
  });
  const mArr = Object.values(monthly).sort((a,b)=>a.month.localeCompare(b.month));
  const pArr = Object.values(products).sort((a,b)=>b.revenue-a.revenue).slice(0,6);
  const rArr = Object.values(regions);
  const totalRev = rArr.reduce((s,x)=>s+x.rev,0);
  rArr.forEach(r => r.share = Math.round((r.rev/totalRev)*100));
  return { monthly:mArr, products:pArr, regions:rArr, radar:DEMO.radar };
}

export default function Dashboard() {
  const [active, setActive] = useState("overview");
  const [hoveredNav, setHoveredNav] = useState(null);
  const [data, setData] = useState(DEMO);
  const [isDragging, setIsDragging] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef();

  const parseFile = (file) => {
    Papa.parse(file, {
      header:true, skipEmptyLines:true,
      complete: (res) => {
        const processed = processCSV(res.data);
        setData(processed);
        setMsg(`✓ Loaded ${res.data.length} rows from "${file.name}"`);
      },
      error: () => setMsg("✗ Could not parse file. Check CSV format.")
    });
  };

  const onDrop = (e) => {
    e.preventDefault(); setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) parseFile(f);
  };

  const kpis = useMemo(() => {
    const rev = data.monthly.reduce((s,d)=>s+d.revenue,0);
    const prof = data.monthly.reduce((s,d)=>s+d.profit,0);
    const units = data.products.reduce((s,d)=>s+d.units,0);
    return { rev, prof, margin:((prof/rev)*100).toFixed(1), units };
  }, [data]);

  return (
    <div style={{ display:"flex", height:"100vh", fontFamily:"'Outfit','Segoe UI',sans-serif", background:PALETTE.bg, color:PALETTE.text, overflow:"hidden" }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;700;800&display=swap" rel="stylesheet" />
      <style>{`
        @keyframes slideUp { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-thumb{background:#2a2a4a;border-radius:4px}
      `}</style>

      {/* SIDEBAR */}
      <div style={{ width:220, background:"#0a0a18", borderRight:`1px solid ${PALETTE.border}`, display:"flex", flexDirection:"column", flexShrink:0, padding:"24px 0" }}>
        <div style={{ padding:"0 20px 24px" }}>
          <div style={{ fontSize:18, fontWeight:800, background:"linear-gradient(135deg,#ff6b6b,#ffd93d,#4d96ff)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>SalesIQ</div>
          <div style={{ fontSize:11, color:PALETTE.muted, marginTop:2 }}>Revenue Intelligence</div>
        </div>

        {/* CSV UPLOAD in sidebar */}
        <div style={{ margin:"0 14px 20px", padding:"14px", background:"#0d0d22", borderRadius:12, border:`1px dashed ${isDragging ? "#4d96ff" : "#2a2a5a"}`, cursor:"pointer", transition:"all 0.2s" }}
          onDragOver={e=>{e.preventDefault();setIsDragging(true)}}
          onDragLeave={()=>setIsDragging(false)}
          onDrop={onDrop}
          onClick={()=>fileRef.current.click()}>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:20, marginBottom:4 }}>📂</div>
            <div style={{ fontSize:11, color:isDragging?"#4d96ff":PALETTE.muted, fontWeight:600, lineHeight:1.4 }}>
              {isDragging ? "Drop CSV here!" : "Upload CSV"}
            </div>
            <div style={{ fontSize:10, color:"#3a3a6a", marginTop:3 }}>drag & drop or click</div>
          </div>
          <input ref={fileRef} type="file" accept=".csv" style={{ display:"none" }} onChange={e=>{if(e.target.files[0])parseFile(e.target.files[0])}} />
        </div>
        {msg && <div style={{ margin:"-12px 14px 14px", fontSize:10, color: msg.startsWith("✓")?"#6bcb77":"#ff6b6b", padding:"6px 10px", background:"rgba(255,255,255,0.04)", borderRadius:8, wordBreak:"break-all" }}>{msg}</div>}

        <nav style={{ flex:1 }}>
          {NAV_ITEMS.map(item => {
            const isActive = active === item.id;
            return (
              <button key={item.id} onClick={()=>setActive(item.id)}
                onMouseEnter={()=>setHoveredNav(item.id)} onMouseLeave={()=>setHoveredNav(null)}
                style={{ display:"flex", alignItems:"center", gap:12, width:"100%", padding:"12px 20px", border:"none", cursor:"pointer", textAlign:"left",
                  background: isActive?"linear-gradient(90deg,rgba(77,150,255,0.18),transparent)": hoveredNav===item.id?"rgba(255,255,255,0.04)":"transparent",
                  color: isActive?"#4d96ff":PALETTE.muted,
                  borderLeft: isActive?"3px solid #4d96ff":"3px solid transparent",
                  fontSize:14, fontWeight: isActive?700:500, transition:"all 0.18s" }}>
                <span style={{ fontSize:16 }}>{item.icon}</span>{item.label}
              </button>
            );
          })}
        </nav>

        <div style={{ padding:"16px 20px", borderTop:`1px solid ${PALETTE.border}`, margin:"0 0 0" }}>
          <div style={{ fontSize:10, color:PALETTE.muted, marginBottom:5, fontWeight:700, letterSpacing:1 }}>COLUMNS NEEDED</div>
          <div style={{ fontSize:10, color:"#3a3a6a", lineHeight:1.6 }}>date, product, region<br/>revenue, cost, units</div>
          <button onClick={()=>{setData(DEMO);setMsg("");}} style={{ marginTop:10, width:"100%", padding:"6px", background:"#1f1f3a", border:`1px solid ${PALETTE.border}`, borderRadius:8, color:PALETTE.muted, fontSize:11, cursor:"pointer" }}>Reset Demo</button>
        </div>
      </div>

      {/* MAIN */}
      <div style={{ flex:1, overflowY:"auto", padding:"28px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:28, animation:"fadeIn 0.4s ease" }}>
          <div>
            <h1 style={{ margin:0, fontSize:22, fontWeight:800, color:PALETTE.text, letterSpacing:-0.5 }}>{NAV_ITEMS.find(n=>n.id===active)?.label} Analytics</h1>
            <p style={{ margin:"3px 0 0", fontSize:13, color:PALETTE.muted }}>All Regions · All Categories</p>
          </div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:28 }}>
          {[
            { label:"Total Revenue", value:fmt(kpis.rev), sub:"from CSV data", color:"#4d96ff" },
            { label:"Net Profit",    value:fmt(kpis.prof), sub:"revenue minus cost", color:"#6bcb77" },
            { label:"Gross Margin",  value:`${kpis.margin}%`, sub:"profit/revenue", color:"#ffd93d" },
            { label:"Units Sold",    value:kpis.units>0?`${(kpis.units/1000).toFixed(1)}K`:"—", sub:"total units", color:"#ff6b6b" },
          ].map((k,i) => <KpiCard key={k.label} {...k} idx={i} />)}
        </div>

        <div style={{ background:PALETTE.card, border:`1px solid ${PALETTE.border}`, borderRadius:18, padding:"24px", marginBottom:20 }}>
          <SectionHeader title="Revenue vs Target — Monthly Trend" sub="Area chart · upload your CSV to update" color="#4d96ff" />
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={data.monthly} margin={{ top:10, right:20, left:10, bottom:4 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#4d96ff" stopOpacity={0.4}/><stop offset="95%" stopColor="#4d96ff" stopOpacity={0}/></linearGradient>
                <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6bcb77" stopOpacity={0.35}/><stop offset="95%" stopColor="#6bcb77" stopOpacity={0}/></linearGradient>
                <linearGradient id="tgtGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ffd93d" stopOpacity={0.2}/><stop offset="95%" stopColor="#ffd93d" stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a1a35" />
              <XAxis dataKey="month" tick={{ fill:PALETTE.muted, fontSize:12 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={fmt} tick={{ fill:PALETTE.muted, fontSize:11 }} axisLine={false} tickLine={false} width={56} />
              <Tooltip content={<GlowTooltip />} />
              <Legend wrapperStyle={{ fontSize:12, color:PALETTE.muted, paddingTop:8 }} />
              <Area type="monotone" dataKey="target" name="Target" stroke="#ffd93d" strokeWidth={1.5} strokeDasharray="6 3" fill="url(#tgtGrad)" dot={false} />
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#4d96ff" strokeWidth={2.5} fill="url(#revGrad)" dot={{ r:4, fill:"#4d96ff", strokeWidth:0 }} activeDot={{ r:6 }} />
              <Area type="monotone" dataKey="profit" name="Profit" stroke="#6bcb77" strokeWidth={2} fill="url(#profGrad)" dot={{ r:3, fill:"#6bcb77", strokeWidth:0 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1.4fr 1fr", gap:20, marginBottom:20 }}>
          <div style={{ background:PALETTE.card, border:`1px solid ${PALETTE.border}`, borderRadius:18, padding:"24px" }}>
            <SectionHeader title="Top Products by Revenue" sub="Horizontal bar — from your data" color="#ff6b6b" />
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={data.products} layout="vertical" margin={{ top:4, right:24, left:8, bottom:4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a1a35" horizontal={false} />
                <XAxis type="number" tickFormatter={fmt} tick={{ fill:PALETTE.muted, fontSize:11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill:PALETTE.text, fontSize:12 }} axisLine={false} tickLine={false} width={80} />
                <Tooltip content={<GlowTooltip />} />
                <Bar dataKey="revenue" name="Revenue" radius={[0,8,8,0]}>
                  {data.products.map((_,i) => <Cell key={i} fill={PALETTE.neon[i%PALETTE.neon.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div style={{ background:PALETTE.card, border:`1px solid ${PALETTE.border}`, borderRadius:18, padding:"24px" }}>
            <SectionHeader title="Performance Radar" sub="Static benchmark comparison" color="#c77dff" />
            <ResponsiveContainer width="100%" height={230}>
              <RadarChart data={data.radar} margin={{ top:10, right:20, bottom:10, left:20 }}>
                <PolarGrid stroke="#1f1f3a" />
                <PolarAngleAxis dataKey="metric" tick={{ fill:PALETTE.muted, fontSize:11 }} />
                <PolarRadiusAxis angle={90} domain={[0,100]} tick={{ fill:PALETTE.muted, fontSize:9 }} />
                <Radar name="Your Co" dataKey="A" stroke="#c77dff" fill="#c77dff" fillOpacity={0.3} strokeWidth={2} dot={{ r:3, fill:"#c77dff" }} />
                <Radar name="Industry" dataKey="B" stroke="#ff9f1c" fill="#ff9f1c" fillOpacity={0.2} strokeWidth={1.5} strokeDasharray="4 2" dot={{ r:2, fill:"#ff9f1c" }} />
                <Legend wrapperStyle={{ fontSize:12, color:PALETTE.muted }} />
                <Tooltip contentStyle={{ background:"#1a1a35", border:`1px solid ${PALETTE.border}`, borderRadius:10, fontSize:12 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={{ background:PALETTE.card, border:`1px solid ${PALETTE.border}`, borderRadius:18, padding:"24px" }}>
          <SectionHeader title="Revenue by Region" sub="Distribution across sales territories" color="#00f5d4" />
          <div style={{ display:"grid", gridTemplateColumns:`repeat(${Math.min(data.regions.length,4)},1fr)`, gap:14 }}>
            {data.regions.map((r,i) => (
              <div key={r.region} style={{ background:"#0d0d1a", borderRadius:14, padding:"16px", border:`1px solid ${PALETTE.border}`, position:"relative", overflow:"hidden" }}>
                <div style={{ position:"absolute", inset:0, background:`linear-gradient(135deg,${PALETTE.neon[i%PALETTE.neon.length]}18,transparent)` }} />
                <div style={{ fontSize:11, color:PALETTE.muted, fontWeight:700, letterSpacing:1, textTransform:"uppercase", marginBottom:8 }}>{r.region}</div>
                <div style={{ fontSize:22, fontWeight:800, color:PALETTE.neon[i%PALETTE.neon.length], marginBottom:6 }}>{fmt(r.rev)}</div>
                <div style={{ height:6, background:"#1a1a30", borderRadius:3, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:`${r.share}%`, background:PALETTE.neon[i%PALETTE.neon.length], borderRadius:3 }} />
                </div>
                <div style={{ fontSize:12, color:PALETTE.muted, marginTop:5 }}>{r.share}% of total</div>
              </div>
            ))}
          </div>
        </div>
        <p style={{ textAlign:"center", fontSize:11, color:"#2a2a4a", marginTop:24 }}>SalesIQ · Vibrant Edition · CSV-powered</p>
      </div>
    </div>
  );
}
