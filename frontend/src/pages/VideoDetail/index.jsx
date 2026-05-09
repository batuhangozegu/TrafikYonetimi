/* eslint-disable */

// ── Inline mock data ───────────────────────────────────────────────────────────
const VEHICLE_TYPES = ['Car','Truck','Bus','Motorcycle','Van','SUV'];
const VEHICLE_COLORS_MAP = { Car:'#3b82f6', Truck:'#f59e0b', Bus:'#8b5cf6', Motorcycle:'#ef4444', Van:'#10b981', SUV:'#06b6d4' };
const LANE_COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444'];
const _randIn = arr => arr[Math.floor(Math.random()*arr.length)];
const _randInt = (a,b)=>Math.floor(Math.random()*(b-a+1))+a;
const _randFloat = (a,b)=>+(Math.random()*(b-a)+a).toFixed(1);

function _genPlate(){
  const prefixes=['34','06','35','16','41','26','01'];
  const letters=['A','B','C','D','E','F','G','H','J','K','L','M','N','P','R','S','T','U','V','Y','Z'];
  return `${_randIn(prefixes)} ${_randIn(letters)}${_randIn(letters)} ${String(_randInt(1000,9999))}`;
}

function genDetections(n=320){
  return []; // Mock removed
}

function genTimelineData(totalSeconds=180){
  return Array.from({length:totalSeconds},(_,i)=>({
    t:i, label:`${String(Math.floor(i/60)).padStart(2,'0')}:${String(i%60).padStart(2,'0')}`,
    total:_randInt(2,28), lane1:_randInt(0,8), lane2:_randInt(0,8), lane3:_randInt(0,7), lane4:_randInt(0,5),
    avgSpeed:_randFloat(40,110),
  }));
}

function genSpeedBuckets(){
  return [
    {range:'0–50',  color:'#10b981', count:_randInt(20,60)},
    {range:'50–80', color:'#f59e0b', count:_randInt(80,160)},
    {range:'80–120',color:'#f97316', count:_randInt(40,100)},
    {range:'120+',  color:'#ef4444', count:_randInt(5,30)},
  ];
}

function genVehicleTypeDist(detections){
  const counts={};
  VEHICLE_TYPES.forEach(t=>counts[t]=0);
  detections.forEach(d=>counts[d.type]=(counts[d.type]||0)+1);
  return VEHICLE_TYPES.map(t=>({name:t,value:counts[t]||0,color:VEHICLE_COLORS_MAP[t]})).filter(x=>x.value>0);
}

function genDetectionTimeline(detections,bucketSize=5){
  const buckets={};
  detections.forEach(d=>{
    const ts = d.timestamp;
    if (ts == null || isNaN(ts)) return;
    const b=Math.floor(ts/bucketSize)*bucketSize;
    buckets[b]=(buckets[b]||0)+1;
  });
  return Object.keys(buckets).length === 0 ? [] : Object.entries(buckets).map(([t,count])=>({
    t:+t, label:`${String(Math.floor(+t/60)).padStart(2,'0')}:${String(+t%60).padStart(2,'0')}`, count
  })).sort((a,b)=>a.t-b.t);
}

import React, { useState,useEffect,useCallback,useRef,useMemo,memo } from 'react';
import { 
  ResponsiveContainer,PieChart,Pie,Cell,Tooltip,Legend,
  BarChart,Bar,XAxis,YAxis,CartesianGrid,
  AreaChart,Area,LineChart,Line,Brush,ReferenceLine
 } from 'recharts';
import { videoAPI, detectionAPI } from '../../utils/api';
// mock data helpers defined above

// ── Toast ──────────────────────────────────────────────────────────────────────
let _tid=0; const _tl=[];
const toast={
  success:m=>_tl.forEach(f=>f({id:++_tid,type:'success',msg:m})),
  error:  m=>_tl.forEach(f=>f({id:++_tid,type:'error',  msg:m})),
  info:   m=>_tl.forEach(f=>f({id:++_tid,type:'info',   msg:m})),
};
function addToastListener(fn){_tl.push(fn);return()=>{const i=_tl.indexOf(fn);if(i>-1)_tl.splice(i,1);};}

function ToastContainer(){
  const [toasts,setToasts]=useState([]);
  useEffect(()=>addToastListener(t=>{setToasts(p=>[...p,t]);setTimeout(()=>setToasts(p=>p.filter(x=>x.id!==t.id)),3000);}), []);
  const colors={success:'bg-emerald-500',error:'bg-red-500',info:'bg-blue-500'};
  return(
    <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t=>(
        <div key={t.id} className={`toast-in flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-white text-sm font-medium shadow-2xl ${colors[t.type]} pointer-events-auto min-w-56`}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ── Icons ──────────────────────────────────────────────────────────────────────
const IC={
  play:     <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21"/></svg>,
  pause:    <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>,
  prev:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/><line x1="9" y1="18" x2="9" y2="6"/></svg>,
  next:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/><line x1="15" y1="18" x2="15" y2="6"/></svg>,
  vol:      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>,
  mute:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>,
  full:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>,
  eye:      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  eyeOff:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>,
  back:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>,
  download: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  share:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>,
  filter:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  copy:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  search:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  x:        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  sortUp:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18 15 12 9 6 15"/></svg>,
  sortDn:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>,
  heat:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2c0 0-5 4.5-5 9a5 5 0 0 0 10 0c0-4.5-5-9-5-9z"/><path d="M12 12c0 0-2 2-2 4a2 2 0 0 0 4 0c0-2-2-4-2-4z"/></svg>,
  car:      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 17H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/><rect x="7" y="13" width="10" height="8" rx="1"/><polyline points="7 7 9 3 15 3 17 7"/><circle cx="9" cy="17" r="1"/><circle cx="15" cy="17" r="1"/></svg>,
  check:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
};
function Ic({n,size=16,cls=''}){
  return <span className={`inline-flex items-center justify-center flex-shrink-0 ${cls}`} style={{width:size,height:size}}>{IC[n]}</span>;
}

// ── Helpers ────────────────────────────────────────────────────────────────────
function fmtTs(s){return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`}
function speedColor(s){if(s<=50)return 'speed-green';if(s<=80)return 'speed-yellow';if(s<=120)return 'speed-orange';return 'speed-red';}
function speedBg(s){if(s<=50)return 'rgba(16,185,129,0.15)';if(s<=80)return 'rgba(245,158,11,0.15)';if(s<=120)return 'rgba(249,115,22,0.15)';return 'rgba(239,68,68,0.15)';}

// ── Count-up ───────────────────────────────────────────────────────────────────
function CountUp({target,duration=800}){
  const [v,setV]=useState(0);
  useEffect(()=>{
    let s=0,step=16;
    const steps=duration/step,inc=target/steps;
    const t=setInterval(()=>{s+=inc;if(s>=target){setV(target);clearInterval(t);}else setV(Math.floor(s));},step);
    return()=>clearInterval(t);
  },[target]);
  return <>{v.toLocaleString()}</>;
}

// ── Circular Gauge ─────────────────────────────────────────────────────────────
function CircularGauge({value,max,unit,label,color='#3b82f6',size=120}){
  const pct=Math.min(1,value/max);
  const r=46; const circ=2*Math.PI*r;
  const dash=pct*circ;
  return(
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7"/>
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="7"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          className="gauge-ring" style={{transition:'stroke-dasharray .8s ease-out'}}/>
        <text x="50" y="46" textAnchor="middle" fill="white" fontSize="16" fontWeight="700" fontFamily="Inter">{value}</text>
        <text x="50" y="60" textAnchor="middle" fill="rgba(148,163,184,0.8)" fontSize="9" fontFamily="Inter">{unit}</text>
      </svg>
      <span className="text-xs text-slate-400">{label}</span>
    </div>
  );
}

// ── Vehicle type icon ──────────────────────────────────────────────────────────
const TYPE_ICONS={
  Car:'🚗',Truck:'🚛',Bus:'🚌',Motorcycle:'🏍️',Van:'🚐',SUV:'🚙'
};

// ── Video Player ───────────────────────────────────────────────────────────────
function VideoPlayer({videoId, videoTs}) {
  return (
    <div className="player-wrap fade-up shadow-2xl" style={{ borderRadius: 16, overflow: 'hidden', background: '#000' }}>
      {videoId ? (
        <video
          src={`http://localhost:8080/api/videos/${videoId}/stream?t=${videoTs||''}`}
          className="w-full"
          style={{ aspectRatio: '16/9', objectFit: 'contain' }}
          controls
          autoPlay
          muted
          crossOrigin="anonymous"
        />
      ) : (
        <div style={{ aspectRatio: '16/9' }} className="flex items-center justify-center text-slate-500">
          Loading video...
        </div>
      )}
    </div>
  );
}


// ── Charts Section ─────────────────────────────────────────────────────────────
function ChartsSection({detections,timelineData,speedBuckets,onJumpToTime}){
  const [activeType,setActiveType]=useState(null);
  const typeDist=useMemo(()=>genVehicleTypeDist(detections),[detections]);
  const detTimeline=useMemo(()=>genDetectionTimeline(detections,5),[detections]);

  const CustomPieLabel=({cx,cy,midAngle,innerRadius,outerRadius,percent})=>{
    if(percent<0.05)return null;
    const RADIAN=Math.PI/180;
    const radius=innerRadius+(outerRadius-innerRadius)*0.5;
    const x=cx+radius*Math.cos(-midAngle*RADIAN);
    const y=cy+radius*Math.sin(-midAngle*RADIAN);
    return <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight="600">{`${(percent*100).toFixed(0)}%`}</text>;
  };

  return(
    <div id="charts" className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">

      {/* Pie: Vehicle Type */}
      <div className="glass rounded-2xl p-5 fade-up">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Vehicle Type Distribution</h3>
        <ResponsiveContainer width="100%" height={230}>
          <PieChart>
            <Pie data={typeDist} cx="50%" cy="50%" outerRadius={85}
              labelLine={false} label={CustomPieLabel}
              dataKey="value" animationDuration={800}>
              {typeDist.map((e,i)=>(
                <Cell key={i} fill={e.color} opacity={activeType&&activeType!==e.name?0.35:1}
                  cursor="pointer" onClick={()=>setActiveType(p=>p===e.name?null:e.name)}/>
              ))}
            </Pie>
            <Tooltip contentStyle={{background:'#1e293b',border:'1px solid #334155',borderRadius:8,fontSize:12}} formatter={(v,n)=>[v+' vehicles',n]}/>
            <Legend formatter={(v)=><span style={{fontSize:11,color:'#94a3b8'}}>{v}</span>}/>
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Bar: Speed Distribution */}
      <div className="glass rounded-2xl p-5 fade-up">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Speed Distribution</h3>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={speedBuckets} margin={{top:5,right:10,left:-20,bottom:5}}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/>
            <XAxis dataKey="range" tick={{fill:'#64748b',fontSize:11}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fill:'#64748b',fontSize:11}} axisLine={false} tickLine={false}/>
            <Tooltip contentStyle={{background:'#1e293b',border:'1px solid #334155',borderRadius:8,fontSize:12}}
              cursor={{fill:'rgba(255,255,255,0.04)'}}/>
            <Bar dataKey="count" radius={[6,6,0,0]} animationDuration={800}>
              {speedBuckets.map((e,i)=><Cell key={i} fill={e.color}/>)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Area: Lane Traffic Flow */}
      <div className="glass rounded-2xl p-5 fade-up">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Lane Traffic Flow</h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={timelineData.filter((_,i)=>i%3===0)} margin={{top:5,right:10,left:-20,bottom:5}}>
            <defs>
              {LANE_COLORS.map((c,i)=>(
                <linearGradient key={i} id={`lane${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={c} stopOpacity={0.5}/>
                  <stop offset="95%" stopColor={c} stopOpacity={0}/>
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
            <XAxis dataKey="label" tick={{fill:'#64748b',fontSize:9}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fill:'#64748b',fontSize:11}} axisLine={false} tickLine={false}/>
            <Tooltip contentStyle={{background:'#1e293b',border:'1px solid #334155',borderRadius:8,fontSize:11}}/>
            <Legend formatter={v=><span style={{fontSize:11,color:'#94a3b8'}}>{v}</span>}/>
            {['lane1','lane2','lane3','lane4'].map((k,i)=>(
              <Area key={k} type="monotone" dataKey={k} name={`Lane ${i+1}`}
                stackId="1" stroke={LANE_COLORS[i]} fill={`url(#lane${i})`} strokeWidth={1.5}/>
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Line: Detection Timeline with brush */}
      <div className="glass rounded-2xl p-5 fade-up">
        <h3 className="text-sm font-semibold text-slate-300 mb-1">Detection Timeline</h3>
        <p className="text-xs text-slate-500 mb-3">Click a point to jump to that timestamp</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={detTimeline} margin={{top:5,right:10,left:-20,bottom:20}}
            onClick={e=>e?.activePayload&&onJumpToTime(e.activePayload[0].payload.t)}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
            <XAxis dataKey="label" tick={{fill:'#64748b',fontSize:9}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fill:'#64748b',fontSize:11}} axisLine={false} tickLine={false}/>
            <Tooltip contentStyle={{background:'#1e293b',border:'1px solid #334155',borderRadius:8,fontSize:11}} cursor={{stroke:'rgba(59,130,246,0.4)'}}/>
            <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={{r:3,fill:'#3b82f6'}} activeDot={{r:5,fill:'#60a5fa'}}/>
            <Brush dataKey="label" height={16} stroke="#334155" fill="#0f172a" travellerWidth={6}
              style={{fontSize:9}}/>
          </LineChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
}

// ── Detection Table ────────────────────────────────────────────────────────────
const PAGE=15;
function DetectionTable({detections,onJumpToFrame}){
  const [search,setSearch]=useState('');
  const [typeFilter,setTypeFilter]=useState([]);
  const [speedMin,setSpeedMin]=useState(0);
  const [speedMax,setSpeedMax]=useState(150);
  const [laneFilter,setLaneFilter]=useState(0); // 0=all
  const [plateOnly,setPlateOnly]=useState(false);
  const [sortCol,setSortCol]=useState('frame');
  const [sortDir,setSortDir]=useState('asc');
  const [page,setPage]=useState(1);
  const [showFilters,setShowFilters]=useState(false);
  const [visibleCols,setVisibleCols]=useState({frame:true,ts:true,type:true,speed:true,lane:true,plate:true,conf:true});

  const filtered=useMemo(()=>{
    let d=detections;
    if(search) d=d.filter(x=>x.plate?.toLowerCase().includes(search.toLowerCase())||x.type.toLowerCase().includes(search.toLowerCase()));
    if(typeFilter.length) d=d.filter(x=>typeFilter.includes(x.type));
    d=d.filter(x=>x.speed>=speedMin&&x.speed<=speedMax);
    if(laneFilter) d=d.filter(x=>x.lane===laneFilter);
    if(plateOnly) d=d.filter(x=>x.plate);
    return d;
  },[detections,search,typeFilter,speedMin,speedMax,laneFilter,plateOnly]);

  const sorted=useMemo(()=>[...filtered].sort((a,b)=>{
    let av=a[sortCol],bv=b[sortCol];
    if(typeof av==='string') return sortDir==='asc'?av.localeCompare(bv):bv.localeCompare(av);
    return sortDir==='asc'?av-bv:bv-av;
  }),[filtered,sortCol,sortDir]);

  const totalPages=Math.max(1,Math.ceil(sorted.length/PAGE));
  const paged=sorted.slice((page-1)*PAGE,page*PAGE);

  function toggleSort(col){if(sortCol===col)setSortDir(d=>d==='asc'?'desc':'asc');else{setSortCol(col);setSortDir('asc');}setPage(1);}

  function exportCSV(){
    const header=['Frame','Time','Type','Speed','Lane','Plate','Confidence'];
    const rows=sorted.map(d=>[d.frame,fmtTs(d.timestamp),d.type,d.speed,d.lane,d.plate||'—',(d.confidence*100).toFixed(0)+'%']);
    const csv=[header,...rows].map(r=>r.join(',')).join('\n');
    const a=document.createElement('a');a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);a.download='detections.csv';a.click();
    toast.success('CSV exported');
  }

  function Th({col,label,visible=true}){
    if(!visible)return null;
    return(
      <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 cursor-pointer select-none whitespace-nowrap hover:text-slate-300 transition-colors"
        onClick={()=>toggleSort(col)}>
        <span className="inline-flex items-center gap-1">
          {label}
          {sortCol===col ? (sortDir==='asc'?<Ic n="sortUp" size={10} cls="text-blue-400"/>:<Ic n="sortDn" size={10} cls="text-blue-400"/>)
            :<Ic n="sortDn" size={10} cls="opacity-20"/>}
        </span>
      </th>
    );
  }

  return(
    <div id="detections" className="glass rounded-2xl p-5 mt-6 fade-up">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-slate-300">Detection Log</h3>
          <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs font-bold">{filtered.length}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-white/5 rounded-lg px-3 py-1.5">
            <Ic n="search" size={13} cls="text-slate-400"/>
            <input type="text" placeholder="Search plate or type…" value={search}
              onChange={e=>{setSearch(e.target.value);setPage(1);}}
              className="bg-transparent outline-none text-xs text-slate-200 placeholder-slate-600 w-36"/>
            {search&&<button onClick={()=>setSearch('')}><Ic n="x" size={11} cls="text-slate-400"/></button>}
          </div>
          <button onClick={()=>setShowFilters(v=>!v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${showFilters?'bg-blue-500 text-white':'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'}`}>
            <Ic n="filter" size={12}/> Filters
          </button>
          <button onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors">
            <Ic n="download" size={12}/> CSV
          </button>
        </div>
      </div>

      {/* Filter panel */}
      {showFilters&&(
        <div className="bg-white/3 rounded-xl p-4 mb-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-2">Vehicle Types</label>
            <div className="flex flex-wrap gap-1">
              {VEHICLE_TYPES.map(t=>(
                <button key={t} onClick={()=>{setTypeFilter(p=>p.includes(t)?p.filter(x=>x!==t):[...p,t]);setPage(1);}}
                  className={`text-[10px] px-2 py-1 rounded-lg transition-colors ${typeFilter.includes(t)?'bg-blue-500 text-white':'bg-white/5 text-slate-400 hover:text-white'}`}>
                  {TYPE_ICONS[t]} {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-2">Speed Range</label>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <input type="number" value={speedMin} onChange={e=>setSpeedMin(+e.target.value)}
                className="bg-white/5 rounded-lg px-2 py-1 w-16 outline-none text-center"/>
              <span className="text-slate-500">–</span>
              <input type="number" value={speedMax} onChange={e=>setSpeedMax(+e.target.value)}
                className="bg-white/5 rounded-lg px-2 py-1 w-16 outline-none text-center"/>
              <span className="text-slate-500">km/h</span>
            </div>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-2">Lane</label>
            <div className="flex gap-1">
              {[0,1,2,3,4].map(l=>(
                <button key={l} onClick={()=>{setLaneFilter(l);setPage(1);}}
                  className={`text-[10px] px-2.5 py-1 rounded-lg transition-colors ${laneFilter===l?'bg-blue-500 text-white':'bg-white/5 text-slate-400 hover:text-white'}`}>
                  {l===0?'All':l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider block mb-2">Plate</label>
            <button onClick={()=>{setPlateOnly(v=>!v);setPage(1);}}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors ${plateOnly?'bg-violet-500 text-white':'bg-white/5 text-slate-400 hover:text-white'}`}>
              {plateOnly&&<Ic n="check" size={11}/>} Plate detected only
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="vscroll rounded-xl overflow-hidden border border-white/5">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-900/95 backdrop-blur z-10">
            <tr>
              <Th col="frame"      label="Frame"    visible={visibleCols.frame}/>
              <Th col="timestamp"  label="Time"     visible={visibleCols.ts}/>
              <Th col="type"       label="Type"     visible={visibleCols.type}/>
              <Th col="speed"      label="Speed"    visible={visibleCols.speed}/>
              <Th col="lane"       label="Lane"     visible={visibleCols.lane}/>
              <Th col="plate"      label="Plate"    visible={visibleCols.plate}/>
              <Th col="confidence" label="Conf."    visible={visibleCols.conf}/>
              <th className="px-3 py-3 text-right text-[10px] font-semibold uppercase tracking-wider text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {paged.length===0?(
              <tr><td colSpan={8} className="text-center py-12 text-slate-600">No detections match your filters</td></tr>
            ):paged.map(d=>(
              <tr key={d.id} className="hover:bg-white/[0.03] transition-colors">
                {visibleCols.frame&&<td className="px-3 py-2.5 font-mono text-slate-400">{d.frame.toLocaleString()}</td>}
                {visibleCols.ts&&<td className="px-3 py-2.5 font-mono text-slate-400">{fmtTs(d.timestamp)}</td>}
                {visibleCols.type&&(
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-1.5">
                      <span>{TYPE_ICONS[d.type]}</span>
                      <span className="font-medium" style={{color:VEHICLE_COLORS_MAP[d.type]}}>{d.type}</span>
                    </span>
                  </td>
                )}
                {visibleCols.speed&&(
                  <td className="px-3 py-2.5">
                    <span className={`font-semibold ${speedColor(d.speed)}`}>{d.speed} km/h</span>
                  </td>
                )}
                {visibleCols.lane&&(
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg text-white text-[10px] font-bold"
                      style={{background:LANE_COLORS[d.lane-1]}}>L{d.lane}</span>
                  </td>
                )}
                {visibleCols.plate&&(
                  <td className="px-3 py-2.5 font-mono">
                    {d.plate
                      ? <span className="bg-violet-500/20 text-violet-300 px-1.5 py-0.5 rounded">{d.plate}</span>
                      : <span className="text-slate-600">—</span>
                    }
                  </td>
                )}
                {visibleCols.conf&&(
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-14 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{width:`${d.confidence*100}%`,background:d.confidence>0.9?'#10b981':d.confidence>0.8?'#f59e0b':'#ef4444'}}/>
                      </div>
                      <span className="text-slate-400">{(d.confidence*100).toFixed(0)}%</span>
                    </div>
                  </td>
                )}
                <td className="px-3 py-2.5">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={()=>onJumpToFrame(d.frame)} title="Jump to frame"
                      className="p-1 rounded hover:bg-blue-500/20 text-slate-500 hover:text-blue-400 transition-colors">
                      <Ic n="play" size={11}/>
                    </button>
                    {d.plate&&(
                      <button onClick={()=>{navigator.clipboard?.writeText(d.plate);toast.success('Plate copied');}} title="Copy plate"
                        className="p-1 rounded hover:bg-violet-500/20 text-slate-500 hover:text-violet-400 transition-colors">
                        <Ic n="copy" size={11}/>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages>1&&(
        <div className="flex items-center justify-between mt-3 text-xs">
          <span className="text-slate-500">{(page-1)*PAGE+1}–{Math.min(page*PAGE,sorted.length)} of {sorted.length}</span>
          <div className="flex gap-1">
            <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}
              className={`px-2 py-1 rounded-lg transition-colors ${page===1?'opacity-30 cursor-not-allowed':'hover:bg-white/10 text-slate-400'}`}>‹</button>
            {Array.from({length:Math.min(totalPages,7)},(_,i)=>{
              let n=i+1;
              if(totalPages>7){if(i===0)n=1;else if(i===6)n=totalPages;else n=Math.max(2,Math.min(totalPages-1,page-2+i));}
              return(
                <button key={n} onClick={()=>setPage(n)}
                  className={`w-7 h-7 rounded-lg transition-colors text-xs ${page===n?'bg-blue-500 text-white':'hover:bg-white/10 text-slate-400'}`}>{n}</button>
              );
            })}
            <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages}
              className={`px-2 py-1 rounded-lg transition-colors ${page===totalPages?'opacity-30 cursor-not-allowed':'hover:bg-white/10 text-slate-400'}`}>›</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Plate Gallery ──────────────────────────────────────────────────────────────
function PlateGallery({detections}){
  const [search,setSearch]=useState('');
  const [enlarged,setEnlarged]=useState(null);

  const plates=useMemo(()=>detections.filter(d=>d.plate),[detections]);
  const filtered=useMemo(()=>plates.filter(d=>!search||d.plate.toLowerCase().includes(search.toLowerCase())),[plates,search]);

  function PlateViz({plate,conf}){
    return(
      <svg viewBox="0 0 180 60" width="100%" style={{maxWidth:180}}>
        <rect x="2" y="2" width="176" height="56" rx="8" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2"/>
        <rect x="6" y="6" width="168" height="48" rx="6" fill="white" stroke="#cbd5e1" strokeWidth="1"/>
        <circle cx="14" cy="30" r="5" fill="#3b82f6"/>
        <text x="92" y="38" textAnchor="middle" fill="#1e293b" fontSize="20" fontWeight="800" fontFamily="JetBrains Mono,monospace">{plate}</text>
      </svg>
    );
  }

  return(
    <div id="plates" className="glass rounded-2xl p-5 mt-6 fade-up">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-slate-300">Plaka Galerisi</h3>
          <span className="px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-400 text-xs font-bold">{plates.length}</span>
        </div>
        <div className="flex items-center gap-1.5 bg-white/5 rounded-lg px-3 py-1.5">
          <Ic n="search" size={12} cls="text-slate-400"/>
          <input type="text" placeholder="Plaka ara…" value={search} onChange={e=>setSearch(e.target.value)}
            className="bg-transparent outline-none text-xs text-slate-200 placeholder-slate-600 w-28"/>
        </div>
      </div>

      {enlarged&&(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={()=>setEnlarged(null)}>
          <div className="glass rounded-2xl p-8 max-w-sm w-full mx-4" onClick={e=>e.stopPropagation()}>
            <PlateViz plate={enlarged.plate} conf={enlarged.confidence}/>
            <div className="mt-4 flex items-center justify-between">
              <div>
                <div className="text-white font-bold text-lg font-mono">{enlarged.plate}</div>
              </div>
              <button onClick={()=>{navigator.clipboard?.writeText(enlarged.plate);toast.success('Plaka kopyalandı');}}
                className="flex items-center gap-1.5 px-3 py-2 bg-violet-500/20 text-violet-400 rounded-xl text-xs hover:bg-violet-500/30 transition-colors">
                <Ic n="copy" size={13}/> Kopyala
              </button>
            </div>
            <button onClick={()=>setEnlarged(null)} className="mt-4 w-full py-2 bg-white/5 rounded-xl text-slate-400 text-sm hover:bg-white/10 transition-colors">Kapat</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
        {filtered.slice(0,24).map(d=>(
          <div key={d.id} className="plate-card p-3 cursor-pointer" onClick={()=>setEnlarged(d)}>
            <PlateViz plate={d.plate} conf={d.confidence}/>
          </div>
        ))}
        {filtered.length===0&&<div className="col-span-full text-center py-8 text-slate-600 text-sm">Aramanızla eşleşen plaka bulunamadı</div>}
      </div>
    </div>
  );
}


// ── Main App ───────────────────────────────────────────────────────────────────
export default function App(){
  

  const tweaks = { darkMode: true, showUploadZone: true }; const setTweak = () => {};
  // const { TweaksPanel, TweakSection, TweakToggle, TweakColor } = window;

  const [loading,setLoading]=useState(true);
  const [detections,setDetections]=useState([]);
  const [videoTs,setVideoTs]=useState(Date.now());

  const [videoMeta, setVideoMeta] = useState(null);

  useEffect(()=>{
    const urlParams = new URLSearchParams(window.location.search);
    const videoId = urlParams.get('id');
    if (!videoId) {
      toast.error('No video ID provided in URL');
      setLoading(false);
      return;
    }

    async function loadData() {
      try {
        // İşlenmiş video yolunun DB'ye kaydedilmesini tetikle
        try {
          await videoAPI.jobStatus(videoId);
        } catch (e) {
          // Job status henüz hazır değilse devam et
          console.log('Job status check:', e.message);
        }

        // Video detaylarını getir (artık processedFilePath kaydedilmiş olmalı)
        const videoRes = await videoAPI.getByVideoId(videoId);
        const v = videoRes.data;
        const dur = v.durationSeconds || v.duration || 0;
        setVideoMeta({
          id: v.videoId,
          name: v.originalFilename || v.filename || 'Unnamed Video',
          camera: v.cameraName || 'Unknown Camera',
          duration: `${Math.floor(dur/60)}:${String(dur%60).padStart(2,'0')}`,
          fps: v.fps || 25,
          resolution: (v.width && v.height) ? `${v.width}×${v.height}` : '–',
          status: v.status,
          uploadedAt: v.uploadDate ? new Date(v.uploadDate).toLocaleDateString() : '–'
        });
        // Cache-bust: video src'ye timestamp ekle
        setVideoTs(Date.now());

        // Fetch detections using the real videoId UUID
        const detRes = await detectionAPI.getByVideoId(v.videoId || videoId);
        const mappedDetections = detRes.data.map(d => ({
          id: d.id,
          frame: d.frameNumber || 1,
          timestamp: new Date(d.timestamp).getTime() / 1000 || 0,
          type: d.vehicleType || 'Unknown',
          speed: d.speedKmh || 0,
          lane: d.lane || 1,
          plate: d.plateNumber,
          confidence: d.plateConfidence || d.confidence || 0.9,
          bbox: [d.bboxX||0, d.bboxY||0, d.bboxWidth||100, d.bboxHeight||100]
        })).sort((a,b) => a.frame - b.frame);
        
        setDetections(mappedDetections);

      } catch (err) {
        toast.error('Failed to load video details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  },[]);


  const VIDEO_META = videoMeta || {
    id:'-',name:'Loading...',
    camera:'-',duration:'0:00',
    fps:25,resolution:'-',
    status:'-',uploadedAt:'-',
  };

  return(
    <>
      <style>{`
        body{font-family:'Inter',sans-serif;margin:0;background:#0f172a;color:#e2e8f0}
        .gradient-text{background:linear-gradient(135deg,#60a5fa,#34d399);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
        .glass{background:rgba(30,41,59,0.7);backdrop-filter:blur(16px);border:1px solid rgba(148,163,184,0.1)}
        .glass-light{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08)}
        .player-wrap{position:relative;background:#000;border-radius:16px;overflow:hidden}
        .player-controls{background:linear-gradient(to top,rgba(0,0,0,0.9) 0%,transparent 100%);padding:12px 16px 14px}
        .scrubber{-webkit-appearance:none;appearance:none;height:4px;border-radius:99px;background:rgba(255,255,255,0.2);cursor:pointer;width:100%;outline:none}
        .scrubber::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#3b82f6;cursor:pointer;box-shadow:0 0 6px rgba(59,130,246,0.8)}
        .vol-slider{-webkit-appearance:none;appearance:none;height:3px;border-radius:99px;background:rgba(255,255,255,0.2);cursor:pointer;width:70px;outline:none}
        .vol-slider::-webkit-slider-thumb{-webkit-appearance:none;width:10px;height:10px;border-radius:50%;background:#fff;cursor:pointer}
        .speed-green{color:#10b981}.speed-yellow{color:#f59e0b}.speed-orange{color:#f97316}.speed-red{color:#ef4444}
        #heatmap-canvas{position:absolute;inset:0;pointer-events:none;border-radius:16px}
        .plate-card{background:rgba(15,23,42,0.9);border:1px solid rgba(148,163,184,0.15);border-radius:12px;overflow:hidden;cursor:pointer;transition:transform .2s,border-color .2s}
        .plate-card:hover{transform:translateY(-2px);border-color:#3b82f6}
        .vscroll{overflow-y:auto;max-height:400px}
        .vscroll::-webkit-scrollbar{width:5px}
        .vscroll::-webkit-scrollbar-thumb{background:#334155;border-radius:99px}
        .gauge-ring{transform:rotate(-90deg);transform-origin:center}
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes countUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
        @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
        .fade-up{animation:fadeUp .4s ease-out both}
        .skeleton{background:linear-gradient(90deg,#1e293b 25%,#334155 50%,#1e293b 75%);background-size:200%;animation:shimmer 1.4s ease-in-out infinite;border-radius:8px}
        ::-webkit-scrollbar{width:5px;height:5px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:#334155;border-radius:99px}
        @keyframes slideIn{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
        .toast-in{animation:slideIn .25s ease-out}
        html{scroll-behavior:smooth}
        .kbd{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 5px;border-radius:4px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);font-size:10px;font-family:monospace}
        .recharts-tooltip-wrapper{z-index:100 !important}
      `}</style>
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <ToastContainer/>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-[1600px] mx-auto px-5 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <a href="/"
              className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors text-sm">
              <Ic n="back" size={18}/> Panel
            </a>
            <span className="text-slate-700">/</span>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-sm hidden sm:block">Videolar</span>
              <span className="text-slate-700 hidden sm:block">/</span>
              <span className="text-sm font-semibold text-white">{VIDEO_META.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-5 py-6">

        {/* Video meta strip */}
        <div className="flex flex-wrap items-center gap-4 mb-5">
          <div>
            <h1 className="text-xl font-bold gradient-text">{VIDEO_META.name}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{VIDEO_META.uploadedAt} · {VIDEO_META.fps} FPS</p>
          </div>
          <div className="flex-1"/>

        </div>

        {/* Split layout: 60/40 */}
        {loading?(
          <div className="max-w-4xl mx-auto">
            <div className="skeleton rounded-2xl" style={{aspectRatio:'16/9'}}/>
          </div>
        ):(
          <div className="max-w-4xl mx-auto">
            <VideoPlayer key={`${VIDEO_META.id}-${videoTs}`} videoId={VIDEO_META.id} videoTs={videoTs}/>
          </div>
        )}



        {/* Plate gallery */}
        {!loading&&<PlateGallery detections={detections}/>}

        <div className="h-16"/>
      </main>

      {/* Tweaks */}
      
    </div>
    </>
  );
}

// ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
