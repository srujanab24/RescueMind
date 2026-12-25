import { useEffect, useMemo, useState } from 'react'
import {
  Activity, AlertTriangle, Ambulance, ArrowDownRight, ArrowUpRight, Bell,
  Building2, CheckCircle2, ChevronDown, Clock3, Flame, HeartPulse, LayoutDashboard,
  LifeBuoy, ListFilter, MapPin, Menu, Plus, Radio, Search, ShieldAlert, ShieldCheck,
  Siren, Users, Waves, X, Zap, RefreshCw, FileText, Settings, Hospital, Route,
  CircleHelp, LogOut, Eye, ClipboardList, Navigation, Send, Check, AlertCircle
} from 'lucide-react'
import { api } from './api'

const roleOptions = ['Operator', 'Citizen', 'Rescue Team', 'Hospital', 'Admin']
const categoryIcons = { 'Fire': Flame, 'Road Accident': Ambulance, 'Medical Emergency': HeartPulse, 'Flood': Waves, 'Building Collapse': Building2, 'Missing Person': Users, 'Other': AlertTriangle }
const statusClass = s => (s || 'New').toLowerCase().replaceAll(' ', '-')
const timeAgo = value => {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`
  return `${Math.floor(mins / 1440)}d ago`
}
const initialFallback = [
  {id:1,code:'RM-26041',title:'Vehicle collision near Richmond Road',description:'Two vehicles collided. One person may need medical attention.',category:'Road Accident',priority:'High',status:'Assigned',location:'Richmond Road, Bengaluru',latitude:12.9668,longitude:77.6068,created_at:new Date(Date.now()-8*60000).toISOString(),reporter:'Aarav S.',ai_summary:'Possible road accident with medical assistance required.',duplicate_count:1},
  {id:2,code:'RM-26040',title:'Smoke reported near market street',description:'Smoke visible from a small commercial building.',category:'Fire',priority:'Critical',status:'Under Review',location:'KR Market, Bengaluru',latitude:12.9634,longitude:77.5765,created_at:new Date(Date.now()-19*60000).toISOString(),reporter:'Citizen report',ai_summary:'Potential structural fire; verify current conditions.',duplicate_count:2},
  {id:3,code:'RM-26039',title:'Waterlogging after heavy rain',description:'Road is flooded and vehicles are moving slowly.',category:'Flood',priority:'Medium',status:'En Route',location:'Koramangala 5th Block, Bengaluru',latitude:12.9345,longitude:77.6113,created_at:new Date(Date.now()-42*60000).toISOString(),reporter:'Meera K.',ai_summary:'Localized waterlogging; assess access and safety.',duplicate_count:0},
  {id:4,code:'RM-26038',title:'Medical assistance requested',description:'An elderly person has collapsed near the bus stop.',category:'Medical Emergency',priority:'High',status:'Resolved',location:'Indiranagar, Bengaluru',latitude:12.9784,longitude:77.6408,created_at:new Date(Date.now()-95*60000).toISOString(),reporter:'Citizen report',ai_summary:'Medical assistance request; operator review required.',duplicate_count:0},
]
const fallbackResources = [
  {id:1,name:'Central City Ambulance Unit',type:'Ambulance',location:'Shivajinagar, Bengaluru',latitude:12.9857,longitude:77.6057,status:'Available',capabilities:'Basic life support, transport',distance_km:2.8},
  {id:2,name:'Civic General Hospital',type:'Hospital',location:'Sampangiram Nagar, Bengaluru',latitude:12.9667,longitude:77.5963,status:'Available',capabilities:'Emergency, trauma, general medicine',distance_km:3.1},
  {id:3,name:'South Fire & Rescue Station',type:'Fire Station',location:'Wilson Garden, Bengaluru',latitude:12.9516,longitude:77.6009,status:'Available',capabilities:'Fire response, rescue',distance_km:3.9},
  {id:4,name:'Metro Rescue Ambulance',type:'Ambulance',location:'Ulsoor, Bengaluru',latitude:12.9817,longitude:77.6205,status:'Busy',capabilities:'Advanced life support',distance_km:4.4},
]

function App() {
  const [role, setRole] = useState('Operator')
  const [page, setPage] = useState('Overview')
  const [incidents, setIncidents] = useState(initialFallback)
  const [resources, setResources] = useState(fallbackResources)
  const [apiState, setApiState] = useState('Connecting to local API…')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [showReport, setShowReport] = useState(false)
  const [selected, setSelected] = useState(null)
  const [notice, setNotice] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [form, setForm] = useState({title:'',description:'',category:'Road Accident',location:'',latitude:'12.9716',longitude:'77.5946',reporter:'Demo Citizen'})
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      const [i, r] = await Promise.all([api('/api/incidents'), api('/api/resources')])
      setIncidents(i); setResources(r); setApiState('Connected to API')
    } catch {
      setApiState('Demo mode · API unavailable')
    }
  }
  useEffect(() => { load() }, [])
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 4200); return () => clearTimeout(t) }, [notice])

  const nav = role === 'Citizen'
    ? [{name:'My Reports',icon:ClipboardList},{name:'Report Emergency',icon:Plus},{name:'Nearby Help',icon:MapPin}]
    : role === 'Rescue Team'
    ? [{name:'My Assignments',icon:LifeBuoy},{name:'Incident Map',icon:MapPin},{name:'Response History',icon:Clock3}]
    : role === 'Hospital'
    ? [{name:'Incoming Cases',icon:Hospital},{name:'Capacity & Resources',icon:Activity},{name:'Case History',icon:ClipboardList}]
    : role === 'Admin'
    ? [{name:'Overview',icon:LayoutDashboard},{name:'All Incidents',icon:ClipboardList},{name:'Resources',icon:Building2},{name:'Users & Roles',icon:Users},{name:'Audit Log',icon:FileText},{name:'Settings',icon:Settings}]
    : [{name:'Overview',icon:LayoutDashboard},{name:'All Incidents',icon:ClipboardList},{name:'Live Map',icon:MapPin},{name:'Resources',icon:Building2},{name:'Analytics',icon:Activity}]
  const currentNav = nav.some(n => n.name === page) ? page : nav[0].name
  const filtered = useMemo(() => incidents.filter(i => {
    const match = `${i.code} ${i.title} ${i.location} ${i.category}`.toLowerCase().includes(query.toLowerCase())
    return match && (filter === 'All' || i.status === filter || i.priority === filter)
  }), [incidents, query, filter])
  const active = incidents.filter(i => !['Resolved','Closed'].includes(i.status)).length
  const critical = incidents.filter(i => i.priority === 'Critical').length
  const assigned = incidents.filter(i => ['Assigned','En Route'].includes(i.status)).length
  const resolved = incidents.filter(i => i.status === 'Resolved').length

  async function createIncident(e) {
    e.preventDefault(); setBusy(true)
    try {
      const created = await api('/api/incidents', {method:'POST', body:JSON.stringify({...form, latitude:Number(form.latitude), longitude:Number(form.longitude)})})
      setIncidents(prev => [created, ...prev]); setNotice(`Report ${created.code} submitted. Operator review is required.`)
    } catch (err) {
      const created = { ...form, id:Date.now(), code:`RM-${String(Date.now()).slice(-5)}`, priority:'Medium', status:'New', created_at:new Date().toISOString(), duplicate_count:0, ai_summary:'Demo-mode report. Connect the API to run analysis.' }
      setIncidents(prev => [created, ...prev]); setNotice(`Demo report ${created.code} added locally. ${err.message}`)
    } finally { setBusy(false); setShowReport(false); setForm({title:'',description:'',category:'Road Accident',location:'',latitude:'12.9716',longitude:'77.5946',reporter:'Demo Citizen'}) }
  }
  async function updateStatus(item, status) {
    try {
      const updated = await api(`/api/incidents/${item.id}/status`, {method:'PATCH', body:JSON.stringify({status, actor:role})})
      setIncidents(prev => prev.map(x => x.id === item.id ? updated : x))
    } catch {
      setIncidents(prev => prev.map(x => x.id === item.id ? {...x,status} : x))
    }
    setSelected(null); setNotice(`${item.code} status changed to ${status}. Demo workflow only.`)
  }
  function go(name) {
    if (name === 'Report Emergency') { setShowReport(true); setMobileNav(false); return }
    setPage(name); setMobileNav(false)
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'open':''}`}>
      <div className="brand"><div className="brand-mark"><ShieldCheck size={23}/></div><div><b>RescueMind</b><span>RESPONSE INTELLIGENCE</span></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <div className="role-select"><div className="avatar">{role.slice(0,1)}</div><div className="role-copy"><small>VIEWING AS</small><b>{role}</b></div><select aria-label="Switch demo role" value={role} onChange={e=>{setRole(e.target.value);setPage(e.target.value==='Citizen'?'My Reports':'Overview')}}>{roleOptions.map(r=><option key={r}>{r}</option>)}</select><ChevronDown size={15}/></div>
      <div className="nav-label">OPERATIONS</div>
      <nav>{nav.map(n=><button key={n.name} className={`nav-item ${currentNav===n.name?'active':''}`} onClick={()=>go(n.name)}><n.icon size={18}/><span>{n.name}</span>{n.name==='All Incidents'&&<em>{incidents.length}</em>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="safety-note"><ShieldAlert size={17}/><div><b>Prototype environment</b><span>Demo data · No real dispatch</span></div></div>
        <div className="profile"><div className="profile-avatar">{role==='Operator'?'OP':role==='Citizen'?'CT':role==='Admin'?'AD':role==='Hospital'?'HO':'RT'}</div><div><b>{role} Demo</b><span>Demo workspace</span></div><button title="Demo profile"><LogOut size={16}/></button></div>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu/></button>
        <div className="breadcrumbs"><span>RescueMind</span><b>/</b><strong>{currentNav}</strong></div>
        <div className="top-actions"><div className={`connection ${apiState.startsWith('Connected')?'online':''}`}><i/>{apiState}</div><button className="icon-btn" title="Notifications" onClick={()=>setNotice('Notifications are simulated in this prototype.')}><Bell size={18}/><i/></button><div className="top-date">Bengaluru · Demo environment</div></div>
      </header>

      <div className="content">
        <div className="page-heading">
          <div><div className="eyebrow"><span className="pulse-dot"/>{role.toUpperCase()} WORKSPACE</div><h1>{currentNav==='Overview'?'Emergency overview':currentNav}</h1><p>{headingDescription(currentNav,role)}</p></div>
          {(role==='Citizen'||role==='Operator'||role==='Admin')&&<button className="primary-btn" onClick={()=>setShowReport(true)}><Plus size={17}/> Report incident</button>}
        </div>

        {currentNav==='Overview' && <Overview incidents={incidents} active={active} critical={critical} assigned={assigned} resolved={resolved} resources={resources} onSelect={setSelected} onView={()=>setPage('All Incidents')}/>}
        {(currentNav==='All Incidents'||currentNav==='My Reports'||currentNav==='My Assignments'||currentNav==='Incoming Cases'||currentNav==='Case History'||currentNav==='Response History') &&
          <IncidentList incidents={filtered} query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} onSelect={setSelected} role={role}/>}
        {(currentNav==='Live Map'||currentNav==='Incident Map'||currentNav==='Nearby Help') && <MapPanel incidents={incidents} resources={resources}/>}
        {(currentNav==='Resources'||currentNav==='Capacity & Resources') && <ResourcePanel resources={resources}/>}
        {(currentNav==='Analytics'||currentNav==='Audit Log'||currentNav==='Users & Roles'||currentNav==='Settings') && <Insights incidents={incidents} page={currentNav}/>}
        {currentNav==='Report Emergency' && <div className="empty-action"><Siren size={36}/><h2>Submit an emergency report</h2><p>Share what happened and where. An operator must review the information.</p><button className="primary-btn" onClick={()=>setShowReport(true)}><Plus size={17}/> Start report</button></div>}
      </div>
      <footer className="footer"><span>© 2026 RescueMind · Academic prototype</span><span><ShieldCheck size={14}/> Human-supervised coordination · Fictional demo data</span></footer>
    </main>

    {showReport&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setShowReport(false)}><form className="modal report-modal" onSubmit={createIncident}>
      <div className="modal-head"><div><span className="eyebrow">CITIZEN REPORTING</span><h2>Report an incident</h2><p>Provide the clearest details available. Do not delay contacting emergency services in a real emergency.</p></div><button type="button" className="icon-btn" onClick={()=>setShowReport(false)}><X/></button></div>
      <label>Incident title<input required minLength="5" placeholder="Briefly describe what happened" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
      <label>Emergency category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{Object.keys(categoryIcons).map(c=><option key={c}>{c}</option>)}</select></label>
      <label>What happened?<textarea required minLength="10" rows="4" placeholder="Describe visible facts, people affected and immediate risks…" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
      <label>Location / landmark<input required placeholder="Street, area, city" value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label>
      <div className="two-fields"><label>Latitude<input value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/></label><label>Longitude<input value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/></label></div>
      <div className="form-warning"><AlertCircle size={16}/> AI output is an aid only. Submission does not contact emergency services.</div>
      <div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setShowReport(false)}>Cancel</button><button className="primary-btn" disabled={busy}>{busy?'Submitting…':<><Send size={16}/> Submit report</>}</button></div>
    </form></div>}

    {selected&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setSelected(null)}><div className="modal detail-modal">
      <div className="modal-head"><div><span className="eyebrow">{selected.code}</span><h2>{selected.title}</h2><p>{selected.location}</p></div><button className="icon-btn" onClick={()=>setSelected(null)}><X/></button></div>
      <div className="detail-tags"><span className={`priority ${selected.priority?.toLowerCase()}`}>{selected.priority} priority</span><span className={`status ${statusClass(selected.status)}`}>{selected.status}</span><span className="tag">{selected.category}</span></div>
      <p className="detail-description">{selected.description}</p>
      <div className="ai-box"><div><Zap size={16}/> AI ASSISTED REVIEW</div><p>{selected.ai_summary||'No analysis summary available.'}</p><small>Decision support only · Verify facts with a human operator</small></div>
      <div className="detail-grid"><div><small>REPORTED</small><b>{new Date(selected.created_at).toLocaleString()}</b></div><div><small>REPORTER</small><b>{selected.reporter||'Citizen report'}</b></div><div><small>DUPLICATE HINTS</small><b>{selected.duplicate_count??0} possible match(es)</b></div><div><small>COORDINATES</small><b>{selected.latitude}, {selected.longitude}</b></div></div>
      <div className="timeline"><h3>Incident workflow</h3>{['New','Under Review','Assigned','En Route','Resolved'].map((s,i)=><div className={`timeline-step ${['New','Under Review','Assigned','En Route','Resolved'].indexOf(selected.status)>=i?'done':''}`} key={s}><i/>{s}</div>)}</div>
      {(role==='Operator'||role==='Admin')&&<div className="modal-actions status-actions"><button className="secondary-btn" onClick={()=>updateStatus(selected,'Under Review')}>Review</button><button className="secondary-btn" onClick={()=>updateStatus(selected,'Assigned')}>Assign</button><button className="primary-btn" onClick={()=>updateStatus(selected,'Resolved')}><Check size={16}/> Resolve</button></div>}
      {role==='Rescue Team'&&<div className="modal-actions"><button className="primary-btn" onClick={()=>updateStatus(selected,'En Route')}>Mark en route</button></div>}
    </div></div>}
    {notice&&<div className="toast"><CheckCircle2 size={18}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  </div>
}

function headingDescription(page,role) {
  const descriptions = {
    'Overview':'A live-style view of incoming reports, response activity and available resources.',
    'All Incidents':'Review reports, examine AI-assisted signals and update incident workflow.',
    'My Reports':'Track the reports submitted in this demonstration workspace.',
    'My Assignments':'Review assigned response tasks and update your progress.',
    'Incoming Cases':'View simulated incoming cases and resource coordination.',
    'Case History':'Review historical demo cases and their status.',
    'Response History':'Review response tasks and completion status.',
    'Live Map':'Explore the demonstration incident and resource locations.',
    'Incident Map':'Explore assigned incident locations and nearby response resources.',
    'Nearby Help':'Browse nearby demo resources. Availability is illustrative only.',
    'Resources':'Review the fictional ambulance, hospital and rescue resource directory.',
    'Capacity & Resources':'Review demo resource availability and capabilities.',
    'Analytics':'Explore a summary of the current demonstration incident dataset.',
    'Audit Log':'Review workflow events recorded by the prototype.',
    'Users & Roles':'Role-based views are simulated for demonstration.',
    'Settings':'Prototype configuration and safety boundaries.'
  }
  return descriptions[page] || `Welcome to the ${role.toLowerCase()} workspace.`
}

function StatCard({label,value,delta,icon:Icon,tone,sub}) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="stat-top"><span>{label}</span><span className="stat-delta">{delta}</span></div><strong>{value}</strong><small>{sub}</small></div>
}
function Overview({incidents,active,critical,assigned,resolved,resources,onSelect,onView}) {
  const recent = [...incidents].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,4)
  const available = resources.filter(r=>r.status==='Available').length
  return <>
    <div className="stat-grid">
      <StatCard label="Active incidents" value={active} delta={<><ArrowUpRight size={13}/> Live</>} icon={Siren} tone="red" sub="Awaiting closure"/>
      <StatCard label="Critical priority" value={critical} delta="Needs review" icon={AlertTriangle} tone="orange" sub="Operator attention"/>
      <StatCard label="Response assigned" value={assigned} delta={<><ArrowUpRight size={13}/> In progress</>} icon={Ambulance} tone="blue" sub="Assigned or en route"/>
      <StatCard label="Resolved today" value={resolved} delta={<><ArrowUpRight size={13}/> Completed</>} icon={CheckCircle2} tone="green" sub="Demo workflow"/>
    </div>
    <div className="dashboard-grid">
      <section className="panel incidents-panel"><div className="panel-head"><div><h2>Recent incidents</h2><p>Latest reports requiring coordination</p></div><button className="text-btn" onClick={onView}>View all <ArrowUpRight size={15}/></button></div>
        <div className="incident-table-wrap"><table><thead><tr><th>INCIDENT</th><th>PRIORITY</th><th>STATUS</th><th>REPORTED</th></tr></thead><tbody>{recent.map(item=><tr key={item.id} onClick={()=>onSelect(item)}><td><div className="incident-name"><div className="mini-category">{(() => {const I=categoryIcons[item.category]||AlertTriangle;return <I size={16}/>})()}</div><div><b>{item.title}</b><small>{item.code} · {item.location}</small></div></div></td><td><span className={`priority ${item.priority?.toLowerCase()}`}>{item.priority}</span></td><td><span className={`status ${statusClass(item.status)}`}>{item.status}</span></td><td className="muted-cell">{timeAgo(item.created_at)}</td></tr>)}</tbody></table></div>
      </section>
      <section className="panel activity-panel"><div className="panel-head"><div><h2>Response snapshot</h2><p>Current demo resource picture</p></div><Activity size={18} className="muted-icon"/></div>
        <div className="snapshot-number"><strong>{available}</strong><span>of {resources.length} resources available</span></div>
        <div className="resource-bars">{resources.slice(0,4).map(r=><div className="resource-line" key={r.id}><div><span>{r.name}</span><b className={r.status==='Available'?'available-text':'busy-text'}>{r.status}</b></div><div className="bar-track"><i style={{width:r.status==='Available'?'100%':'38%'}}/></div></div>)}</div>
        <div className="snapshot-foot"><ShieldCheck size={15}/> Resource status is fictional demo data</div>
      </section>
    </div>
    <div className="lower-grid">
      <section className="panel map-preview"><div className="panel-head"><div><h2>Operational map</h2><p>Incident locations around Bengaluru</p></div><MapPin size={18} className="muted-icon"/></div><div className="map-art"><div className="map-grid-lines"/><div className="map-road road-a"/><div className="map-road road-b"/><div className="map-road road-c"/><span className="map-label label-one">SHIVAJINAGAR</span><span className="map-label label-two">RICHMOND RD</span><span className="map-label label-three">INDIRANAGAR</span>{incidents.slice(0,4).map((i,n)=><button key={i.id} title={i.title} className={`map-pin pin-${n}`} onClick={()=>onSelect(i)}><MapPin size={17}/></button>)}</div><div className="map-link-row"><span><i className="legend-dot red-dot"/> Incident</span><span><i className="legend-dot blue-dot"/> Resource</span><span className="map-caption">Illustrative locations · Not navigation-grade</span></div></section>
      <section className="panel priority-panel"><div className="panel-head"><div><h2>Priority distribution</h2><p>Current incident dataset</p></div><ListFilter size={18} className="muted-icon"/></div>{['Critical','High','Medium','Low'].map(p=>{const n=incidents.filter(i=>i.priority===p).length;const pct=incidents.length?Math.round(n/incidents.length*100):0;return <div className="priority-row" key={p}><div><span>{p}</span><b>{n}</b></div><div className="bar-track"><i className={`bar-${p.toLowerCase()}`} style={{width:`${pct}%`}}/></div></div>})}<div className="priority-foot">Priority suggestions are advisory and must be verified by an operator.</div></section>
    </div>
    <div className="disclaimer"><ShieldAlert size={17}/><div><b>Demonstration environment</b><span>RescueMind is an academic prototype. Reports, resources and activity are fictional. It does not notify or dispatch real emergency services.</span></div></div>
  </>
}
function IncidentList({incidents,query,setQuery,filter,setFilter,onSelect,role}) {
  return <section className="panel list-panel"><div className="list-toolbar"><div className="search-box"><Search size={17}/><input placeholder="Search incidents, IDs or locations…" value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option>{['New','Under Review','Assigned','En Route','Resolved','Critical','High','Medium','Low'].map(s=><option key={s}>{s}</option>)}</select><span className="result-count">{incidents.length} records</span></div>
    <div className="incident-table-wrap"><table><thead><tr><th>INCIDENT</th><th>CATEGORY</th><th>PRIORITY</th><th>STATUS</th><th>REPORTED</th><th></th></tr></thead><tbody>{incidents.map(i=><tr key={i.id} onClick={()=>onSelect(i)}><td><div className="incident-name"><div className="mini-category"><MapPin size={16}/></div><div><b>{i.title}</b><small>{i.code} · {i.location}</small></div></div></td><td>{i.category}</td><td><span className={`priority ${i.priority?.toLowerCase()}`}>{i.priority}</span></td><td><span className={`status ${statusClass(i.status)}`}>{i.status}</span></td><td className="muted-cell">{timeAgo(i.created_at)}</td><td><button className="row-open" onClick={e=>{e.stopPropagation();onSelect(i)}}><Eye size={16}/></button></td></tr>)}</tbody></table>{incidents.length===0&&<div className="empty-state"><CircleHelp size={25}/><b>No matching reports</b><span>Try changing the search or filter.</span></div>}</div>
    <div className="table-foot">Click an incident to inspect its details and review workflow.</div></section>
}
function MapPanel({incidents,resources}) {
  const [kind,setKind]=useState('All')
  const points = [...incidents.map(i=>({...i,kind:'Incident'})),...resources.map(r=>({...r,kind:'Resource',title:r.name,priority:r.status}))].filter(p=>kind==='All'||p.kind===kind)
  return <div className="panel map-page"><div className="map-page-head"><div><h2>Bengaluru response area</h2><p>Fictional sample coordinates for interface demonstration.</p></div><div className="map-filters">{['All','Incident','Resource'].map(x=><button className={kind===x?'selected':''} onClick={()=>setKind(x)} key={x}>{x}</button>)}</div></div><iframe title="OpenStreetMap Bengaluru" src="https://www.openstreetmap.org/export/embed.html?bbox=77.55%2C12.91%2C77.67%2C13.02&layer=mapnik" loading="lazy"/><div className="map-point-list">{points.map(p=><div className="map-point" key={`${p.kind}-${p.id}`}><span className={`point-icon ${p.kind==='Incident'?'point-red':'point-blue'}`}>{p.kind==='Incident'?<Siren size={16}/>:<Building2 size={16}/>}</span><div><b>{p.title}</b><small>{p.location} · {p.kind}</small></div><span className="point-status">{p.status||p.priority}</span><a href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=16/${p.latitude}/${p.longitude}`} target="_blank" rel="noreferrer">Open map</a></div>)}</div></div>
}
function ResourcePanel({resources}) {
  return <div className="resource-grid">{resources.map(r=><div className="panel resource-card" key={r.id}><div className="resource-card-top"><div className="resource-type-icon">{r.type==='Ambulance'?<Ambulance/>:r.type==='Hospital'?<Hospital/>:<LifeBuoy/>}</div><span className={`status ${statusClass(r.status)}`}>{r.status}</span></div><h3>{r.name}</h3><p><MapPin size={14}/>{r.location}</p><div className="resource-meta"><span><Route size={14}/> {r.distance_km??'—'} km (demo)</span><span><CheckCircle2 size={14}/> {r.type}</span></div><div className="capability"><small>CAPABILITIES</small><b>{r.capabilities}</b></div><div className="resource-note">Illustrative directory entry. Confirm availability independently.</div></div>)}</div>
}
function Insights({incidents,page}) {
  if(page==='Settings') return <div className="panel settings-panel"><h2>Prototype settings</h2><div className="setting-row"><div><b>AI assistance</b><span>Rule-based category and priority suggestions with duplicate text similarity hints.</span></div><span className="status available">Enabled · Demo</span></div><div className="setting-row"><div><b>External dispatch integration</b><span>Disabled. No real emergency service connection is configured.</span></div><span className="status resolved">Disabled</span></div><div className="setting-row"><div><b>Human approval</b><span>Required for status progression and any future real-world assignment.</span></div><span className="status available">Required</span></div></div>
  if(page==='Users & Roles') return <div className="panel settings-panel"><h2>Role-based demo access</h2>{roleOptions.map((r,i)=><div className="setting-row" key={r}><div><b>{r}</b><span>{['Incident triage and coordination','Submit and track reports','View and update assigned response tasks','View incoming case information','Manage demo workspace and records'][i]}</span></div><span className="status under-review">Simulated role</span></div>)}</div>
  const counts=['Critical','High','Medium','Low'].map(p=>({name:p,value:incidents.filter(i=>i.priority===p).length}))
  return <div className="insights-grid"><div className="panel insight-card"><h2>{page==='Audit Log'?'Recent workflow activity':'Incident analytics'}</h2><p>{page==='Audit Log'?'Events shown are derived from current demo records.':'Summary of the current fictional dataset.'}</p>{page==='Audit Log'?incidents.slice(0,8).map(i=><div className="audit-row" key={i.id}><Clock3 size={16}/><div><b>{i.code} · {i.status}</b><span>{i.title}</span></div><small>{timeAgo(i.created_at)}</small></div>):counts.map(c=><div className="priority-row" key={c.name}><div><span>{c.name}</span><b>{c.value}</b></div><div className="bar-track"><i className={`bar-${c.name.toLowerCase()}`} style={{width:`${incidents.length?c.value/incidents.length*100:0}%`}}/></div></div>)}</div><div className="panel insight-card"><h2>Dataset summary</h2><div className="big-metric">{incidents.length}<small>Total incident records</small></div><div className="big-metric">{incidents.filter(i=>i.status==='Resolved').length}<small>Resolved demo records</small></div><div className="insight-note"><AlertCircle size={16}/> These metrics are generated from sample/demo data and are not operational performance indicators.</div></div></div>
}

export default App
