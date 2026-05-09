/* eslint-disable */

import React, {  useState, useEffect, useCallback, useRef, useMemo  } from 'react';
import { videoAPI } from '../../utils/api';
import axios from 'axios';


// ─── Constants ─────────────────────────────────────────────────────────────────
const STATUSES = ['UPLOADED','PROCESSING','COMPLETED','FAILED'];
const CAMERAS  = ['CAM-01 Main St','CAM-02 5th Ave','CAM-03 Harbor Rd','CAM-04 Airport Blvd','CAM-05 Ring Road'];

function randIn(arr) { return arr[Math.floor(Math.random()*arr.length)]; }
function randInt(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }
function fmtDate(d){ 
  if (!d) return '';
  const date = new Date(d);
  return date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}); 
}
function fmtSize(bytes){ 
  if (!bytes) return '0B';
  if(bytes<1024)return bytes+'B'; 
  if(bytes<1048576)return (bytes/1024).toFixed(1)+'KB'; 
  return (bytes/1048576).toFixed(1)+'MB'; 
}

// ─── Icons ─────────────────────────────────────────────────────────────────────
const Icon = ({ name, size=20, className='' }) => {
  const icons = {
    video:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>,
    upload:    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>,
    check:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"/></svg>,
    eye:       <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
    trash:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
    download:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    play:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="5 3 19 12 5 21 5 3"/></svg>,
    refresh:   <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>,
    sun:       <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
    moon:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
    search:    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    sort:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="3" y1="6" x2="21" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/></svg>,
    sortUp:    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="18 15 12 9 6 15"/></svg>,
    sortDown:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="6 9 12 15 18 9"/></svg>,
    trendUp:   <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
    trendDown: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>,
    activity:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
    x:         <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    film:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="2" y="2" width="20" height="20" rx="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="17" y1="7" x2="22" y2="7"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="2" y1="17" x2="7" y2="17"/></svg>,
    alert:     <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
    car:       <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M5 17H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/><rect x="7" y="13" width="10" height="8" rx="1"/><polyline points="7 7 9 3 15 3 17 7"/><circle cx="9" cy="17" r="1"/><circle cx="15" cy="17" r="1"/></svg>,
    chevronL:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="15 18 9 12 15 6"/></svg>,
    chevronR:  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="9 18 15 12 9 6"/></svg>,
    wifi:      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 16 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/></svg>,
  };
  return icons[name] || <span className={className}>{name}</span>;
};

// ─── Toast System ──────────────────────────────────────────────────────────────
let toastId = 0;
const toastListeners = [];
function addToastListener(fn){ toastListeners.push(fn); return ()=>{ const i=toastListeners.indexOf(fn); if(i>-1)toastListeners.splice(i,1); }; }
function emitToast(toast){ toastListeners.forEach(fn=>fn(toast)); }
const toast = {
  success: (msg) => emitToast({ id: ++toastId, type:'success', msg }),
  error:   (msg) => emitToast({ id: ++toastId, type:'error',   msg }),
  info:    (msg) => emitToast({ id: ++toastId, type:'info',    msg }),
};

function ToastContainer({ dark }) {
  const [toasts, setToasts] = useState([]);
  useEffect(() => {
    return addToastListener(t => {
      setToasts(p => [...p, t]);
      setTimeout(() => setToasts(p => p.filter(x => x.id !== t.id)), 3500);
    });
  }, []);
  if (!toasts.length) return null;
  const colors = { success: 'bg-emerald-500', error: 'bg-red-500', info: 'bg-blue-500' };
  const icons  = { success: 'check', error: 'alert', info: 'activity' };
  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className={`toast-enter flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl text-white text-sm font-medium pointer-events-auto min-w-64 max-w-80 ${colors[t.type]}`}>
          <Icon name={icons[t.type]} size={16} />
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ─── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ title, value, icon, gradient, trend, trendVal, loading, processing }) {
  const [displayed, setDisplayed] = useState(0);
  useEffect(() => {
    if (loading) return;
    let start = 0; const duration = 800; const step = 16;
    const steps = duration / step;
    const inc = value / steps;
    const t = setInterval(() => {
      start += inc;
      if (start >= value) { setDisplayed(value); clearInterval(t); }
      else setDisplayed(Math.floor(start));
    }, step);
    return () => clearInterval(t);
  }, [value, loading]);

  if (loading) return (
    <div className="rounded-2xl p-5 shadow-lg overflow-hidden" style={{background:'linear-gradient(135deg,#1e293b,#334155)'}}>
      <div className="skeleton h-8 w-8 rounded-lg mb-3"></div>
      <div className="skeleton h-4 w-24 rounded mb-2"></div>
      <div className="skeleton h-8 w-16 rounded mb-3"></div>
      <div className="skeleton h-3 w-20 rounded"></div>
    </div>
  );

  return (
    <div className={`${gradient} rounded-2xl p-5 shadow-lg relative overflow-hidden transition-transform duration-300 hover:scale-105 cursor-default`}>
      <div className="absolute -right-4 -top-4 opacity-10">
        <Icon name={icon} size={80} />
      </div>
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 rounded-xl bg-white/20">
          <Icon name={icon} size={22} className="text-white" />
        </div>
        {processing && (
          <span className="flex items-center gap-1 text-xs bg-white/20 text-white px-2 py-1 rounded-full">
            <svg className="animate-spin" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
            live
          </span>
        )}
      </div>
      <div className="text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">{title}</div>
      <div className="text-white text-3xl font-bold mb-2">{displayed.toLocaleString()}</div>
    </div>
  );
}

// ─── Status Badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = {
    UPLOADED:   { bg:'bg-blue-100 dark:bg-blue-900/40',   text:'text-blue-700 dark:text-blue-300',   dot:'bg-blue-500'   },
    PROCESSING: { bg:'bg-amber-100 dark:bg-amber-900/40', text:'text-amber-700 dark:text-amber-300', dot:'bg-amber-500', pulse:true },
    COMPLETED:  { bg:'bg-emerald-100 dark:bg-emerald-900/40', text:'text-emerald-700 dark:text-emerald-300', dot:'bg-emerald-500' },
    FAILED:     { bg:'bg-red-100 dark:bg-red-900/40',     text:'text-red-700 dark:text-red-300',     dot:'bg-red-500'    },
  };
  const c = cfg[status] || cfg.UPLOADED;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${c.bg} ${c.text}`}>
      <span className={`relative w-1.5 h-1.5 rounded-full ${c.dot} ${c.pulse?'animate-pulse':''}`}></span>
      {status}
    </span>
  );
}

// ─── Upload Zone ───────────────────────────────────────────────────────────────
function UploadZone({ dark, onUpload }) {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);
  const inputRef = useRef();

  const accept = ['.mp4','.avi','.mov','video/mp4','video/x-msvideo','video/quicktime'];

  const handleFile = useCallback((f) => {
    if (!f) return;
    const ext = '.' + f.name.split('.').pop().toLowerCase();
    if (!accept.includes(ext) && !f.type.startsWith('video/')) {
      toast.error('Desteklenmeyen format. MP4, AVI veya MOV kullanın.');
      return;
    }
    if (f.size > 500 * 1024 * 1024) {
      toast.error('Dosya çok büyük (maks 500 MB).');
      return;
    }
    setFile(f);
    setDone(false);
    setProgress(0);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  const startUpload = useCallback(() => {
    if (!file || uploading) return;
    setUploading(true);
    let p = 0;
    const t = setInterval(() => {
      p += randInt(3, 12);
      if (p >= 100) {
        p = 100; setProgress(100); clearInterval(t);
        setTimeout(async () => {
          setUploading(false);
          try {
            if (onUpload) {
              await onUpload(file);
            }
            setDone(true);
            toast.success(`"${file.name}" başarıyla yüklendi!`);
          } catch (err) {
            // handleUpload already shows error
          }
          setTimeout(() => { setFile(null); setProgress(0); setDone(false); }, 2000);
        }, 400);
      }
      setProgress(p);
    }, 100);
  }, [file, uploading, onUpload]);

  return (
    <div className="mb-8">
      <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
        <Icon name="upload" size={20} className="text-primary-500" />
        Video Yükle
      </h2>
      <div
        className={`relative border-2 border-dashed rounded-2xl transition-all duration-300 cursor-pointer
          ${dragging ? 'drop-zone-active' : 'border-slate-300 dark:border-slate-600 hover:border-primary-400 dark:hover:border-primary-500'}
          ${dark ? 'bg-slate-800/60' : 'bg-slate-50/60'}
        `}
        onDragOver={e=>{e.preventDefault();setDragging(true);}}
        onDragLeave={()=>setDragging(false)}
        onDrop={handleDrop}
        onClick={()=>!file && inputRef.current.click()}
      >
        <input ref={inputRef} type="file" accept={accept.join(',')} className="hidden" onChange={e=>handleFile(e.target.files[0])} />

        {!file ? (
          <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
            <div className={`mb-4 p-4 rounded-2xl ${dragging ? 'bg-primary-100 dark:bg-primary-900/40 text-primary-500' : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500'} transition-all`}>
              <Icon name="upload" size={36} />
            </div>
            <p className="text-slate-700 dark:text-slate-300 font-semibold mb-1">
              {dragging ? 'Bırakın!' : 'Videonuzu sürükleyip bırakın'}
            </p>
            <p className="text-slate-400 dark:text-slate-500 text-sm mb-3">veya seçmek için tıklayın</p>
            <div className="flex gap-2 flex-wrap justify-center">
              {['MP4','AVI','MOV'].map(f=>(
                <span key={f} className="px-2.5 py-1 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs font-mono font-bold">{f}</span>
              ))}
              <span className="px-2.5 py-1 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs">Max 500MB</span>
            </div>
          </div>
        ) : (
          <div className="p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-14 h-14 rounded-xl bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center">
                <Icon name="film" size={28} className="text-primary-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{file.name}</p>
                  <button
                    onClick={()=>{setFile(null);setProgress(0);setDone(false);}}
                    className="ml-2 p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  >
                    <Icon name="x" size={14} />
                  </button>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mb-3">{fmtSize(file.size)} · {file.type || 'video/mp4'}</p>

                {(uploading || progress > 0) && (
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                      <span>{done ? 'Yükleme tamamlandı!' : 'Yükleniyor…'}</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div className="progress-bar h-full transition-all duration-200" style={{width:`${progress}%`}}></div>
                    </div>
                  </div>
                )}

                {!uploading && !done && (
                  <button onClick={startUpload} className="btn-primary text-white text-sm font-semibold px-5 py-2 rounded-xl">
                    Video Yükle
                  </button>
                )}
                {done && (
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
                    <Icon name="check" size={16} /> Yükleme başarılı
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Delete Modal ──────────────────────────────────────────────────────────────
function DeleteModal({ video, onConfirm, onCancel, dark }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <div className={`relative z-10 rounded-2xl shadow-2xl p-6 w-full max-w-sm transition-all ${dark ? 'bg-slate-800 border border-slate-700' : 'bg-white'}`}>
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-red-100 dark:bg-red-900/40 rounded-xl text-red-500">
            <Icon name="trash" size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-100">Videoyu Sil</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Bu işlem geri alınamaz</p>
          </div>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-5">
          <span className="font-semibold text-slate-800 dark:text-slate-100">"{video?.name}"</span> adlı videoyu silmek istediğinize emin misiniz? Tüm tespit verileri kalıcı olarak silinecektir.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className={`flex-1 py-2.5 rounded-xl font-semibold text-sm transition-colors ${dark ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}>İptal</button>
          <button onClick={onConfirm} className="flex-1 py-2.5 rounded-xl font-semibold text-sm bg-red-500 hover:bg-red-600 text-white transition-colors">Sil</button>
        </div>
      </div>
    </div>
  );
}

// ─── Detail Modal ──────────────────────────────────────────────────────────────
function DetailModal({ video, onClose, dark }) {
  if (!video) return null;
  const dur = `${Math.floor(video.duration/60)}m ${video.duration%60}s`;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative z-10 rounded-2xl shadow-2xl w-full max-w-lg transition-all ${dark ? 'bg-slate-800 border border-slate-700' : 'bg-white'}`}>
        <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-100 dark:bg-primary-900/40 rounded-xl text-primary-500">
              <Icon name="video" size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{video.name}</h3>
              <p className="text-xs text-slate-400">{video.camera}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 transition-colors">
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="p-6">
          <div className="w-full aspect-video bg-slate-900 rounded-xl mb-5 flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-20" style={{background:'repeating-linear-gradient(45deg,#334155,#334155 2px,#1e293b 2px,#1e293b 10px)'}}></div>
            <div className="relative z-10 flex flex-col items-center gap-3 text-slate-400">
              <div className="p-4 rounded-full bg-white/10 backdrop-blur cursor-pointer hover:bg-white/20 transition-all">
                <Icon name="play" size={28} className="text-white ml-1" />
              </div>
              <span className="text-xs">Preview not available in demo</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              {label:'File Size', value:fmtSize(video.size)},
              {label:'Duration',  value:dur},
              {label:'Status',    value:<StatusBadge status={video.status}/>},
              {label:'Detections',value:video.detections.toLocaleString()},
              {label:'Camera',    value:video.camera},
              {label:'Uploaded',  value:fmtDate(video.uploadedAt)},
            ].map(({label,value}) => (
              <div key={label} className={`p-3 rounded-xl ${dark?'bg-slate-700/60':'bg-slate-50'}`}>
                <p className="text-xs text-slate-400 mb-1">{label}</p>
                <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Videos Table ──────────────────────────────────────────────────────────────
const PAGE_SIZE = 10;

function VideosTable({ videos, onDelete, onProcess, dark, loading }) {
  const [search, setSearch]     = useState('');
  const [sortCol, setSortCol]   = useState('uploadedAt');
  const [sortDir, setSortDir]   = useState('desc');
  const [page, setPage]         = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [toView,   setToView]   = useState(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return videos.filter(v =>
      (v.name  || '').toLowerCase().includes(q) ||
      (v.camera || '').toLowerCase().includes(q) ||
      (v.status || '').toLowerCase().includes(q)
    );
  }, [videos, search]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let av = a[sortCol], bv = b[sortCol];
      if (av instanceof Date) av = av.getTime(), bv = bv.getTime();
      if (typeof av === 'string') return sortDir==='asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return sortDir==='asc' ? av-bv : bv-av;
    });
  }, [filtered, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paged = sorted.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);

  function toggleSort(col) {
    if (sortCol === col) setSortDir(d => d==='asc'?'desc':'asc');
    else { setSortCol(col); setSortDir('asc'); }
    setPage(1);
  }
  function SortIcon({col}) {
    if (sortCol!==col) return <Icon name="sort" size={12} className="opacity-30 ml-1" />;
    return sortDir==='asc' ? <Icon name="sortUp" size={12} className="text-primary-500 ml-1" /> : <Icon name="sortDown" size={12} className="text-primary-500 ml-1" />;
  }

  const cols = [
    {key:'name',       label:'Dosya Adı'},
    {key:'status',     label:'Durum'},
    {key:'uploadedAt', label:'Yüklenme Tarihi'},
  ];

  if (loading) return (
    <div className="space-y-3">
      {Array.from({length:6}).map((_,i)=>(
        <div key={i} className="skeleton h-14 w-full rounded-xl"></div>
      ))}
    </div>
  );

  return (
    <div>
      {toDelete && <DeleteModal video={toDelete} dark={dark} onCancel={()=>setToDelete(null)} onConfirm={()=>{onDelete(toDelete.id); setToDelete(null); toast.success(`"${toDelete.name}" deleted.`);}} />}
      {toView   && <DetailModal video={toView} dark={dark} onClose={()=>setToView(null)} />}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4 items-start sm:items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <Icon name="film" size={20} className="text-primary-500" />
          Video Kütüphanesi
          <span className="ml-1 px-2 py-0.5 text-xs font-bold rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400">{videos.length}</span>
        </h2>
        <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border w-full sm:w-72 ${dark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
          <Icon name="search" size={15} className="text-slate-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search videos…"
            value={search}
            onChange={e=>{setSearch(e.target.value);setPage(1);}}
            className="bg-transparent outline-none text-sm w-full placeholder-slate-400"
          />
          {search && <button onClick={()=>{setSearch('');setPage(1);}} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><Icon name="x" size={13}/></button>}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-slate-600">
          <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-800 mb-4">
            <Icon name="film" size={40} className="opacity-50" />
          </div>
          <p className="font-semibold text-lg mb-1 text-slate-500 dark:text-slate-400">No videos found</p>
          <p className="text-sm">{search ? 'Try a different search term' : 'Upload your first video to get started'}</p>
        </div>
      ) : (
        <>
          <div className={`rounded-2xl overflow-hidden border ${dark ? 'border-slate-700' : 'border-slate-200'}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className={dark ? 'bg-slate-800/80' : 'bg-slate-50'}>
                    {cols.map(c=>(
                      <th key={c.key}
                          className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider cursor-pointer select-none whitespace-nowrap
                            ${dark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'}
                            transition-colors`}
                          onClick={()=>toggleSort(c.key)}
                      >
                        <span className="inline-flex items-center">
                          {c.label}<SortIcon col={c.key}/>
                        </span>
                      </th>
                    ))}
                    <th className={`px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider ${dark?'text-slate-400':'text-slate-500'}`}>İşlemler</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${dark ? 'divide-slate-700/60' : 'divide-slate-100'}`}>
                  {paged.map(v => (
                    <tr key={v.id} className={`row-hover transition-colors ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`p-1.5 rounded-lg flex-shrink-0 ${dark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                            <Icon name="video" size={14} className="text-primary-500" />
                          </div>
                          <span className="font-medium truncate max-w-[140px]">{v.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={v.status} />
                        {v.status==='PROCESSING' && v.progress != null && (
                          <div className="mt-1.5 w-20 h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div className="progress-bar h-full" style={{width:`${v.progress}%`}}></div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {fmtDate(v.uploadedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={`/video/${v.videoId || v.id}?id=${v.videoId || v.id}`}
                            title="Detayları Gör"
                            className="p-1.5 rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-primary-900/60 transition-colors inline-flex"
                          ><Icon name="eye" size={14}/></a>
                          {(v.status==='FAILED' || v.status==='UPLOADED') && (
                            <button
                              title={v.status==='FAILED' ? 'Yeniden dene' : 'İşleme gönder'}
                              onClick={()=>onProcess(v.id)}
                              className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors"
                            ><Icon name="play" size={14}/></button>
                          )}
                          <button
                            title="Sil"
                            onClick={()=>setToDelete(v)}
                            className="p-1.5 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors"
                          ><Icon name="trash" size={14}/></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 text-sm">
              <span className="text-slate-500 dark:text-slate-400 text-xs">
                {(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE, sorted.length)} of {sorted.length} videos
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={()=>setPage(p=>Math.max(1,p-1))}
                  disabled={page===1}
                  className={`p-1.5 rounded-lg transition-colors ${page===1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-slate-100 dark:hover:bg-slate-700'} text-slate-600 dark:text-slate-300`}
                ><Icon name="chevronL" size={16}/></button>
                {Array.from({length:totalPages},(_,i)=>i+1).map(n=>(
                  <button key={n}
                    onClick={()=>setPage(n)}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors
                      ${n===page ? 'bg-primary-500 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400'}`}
                  >{n}</button>
                ))}
                <button
                  onClick={()=>setPage(p=>Math.min(totalPages,p+1))}
                  disabled={page===totalPages}
                  className={`p-1.5 rounded-lg transition-colors ${page===totalPages ? 'opacity-30 cursor-not-allowed' : 'hover:bg-slate-100 dark:hover:bg-slate-700'} text-slate-600 dark:text-slate-300`}
                ><Icon name="chevronR" size={16}/></button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  

  const tweaks = { darkMode: true, showUploadZone: true }; const setTweak = () => {};
  // const { TweaksPanel, TweakSection, TweakToggle, TweakColor } = window;
  const dark = tweaks.darkMode;

  const [videos, setVideos]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchVideos = async () => {
    try {
      const res = await videoAPI.getAll();
      const mapped = res.data.map(v => ({
        id: v.id,
        videoId: v.videoId,
        name: v.originalFilename || v.filename || 'Unnamed Video',
        camera: v.cameraName || 'Unknown Camera',
        status: v.status || 'UPLOADED',
        size: v.fileSize || v.size || 0,
        duration: v.durationSeconds || v.duration || 0,
        detections: v.totalVehicles || 0,
        uploadedAt: v.uploadDate ? new Date(v.uploadDate) : (v.uploadedAt ? new Date(v.uploadedAt) : new Date()),
        progress: v.status === 'PROCESSING' ? 50 : null,
      }));
      setVideos(mapped);
    } catch (err) {
      toast.error('Failed to load videos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  // Live polling for processing videos
  useEffect(() => {
    const t = setInterval(() => {
      if (videos.some(v => v.status === 'PROCESSING')) {
        fetchVideos(); // Re-fetch to get updated statuses
      }
    }, 5000);
    return () => clearInterval(t);
  }, [videos]);

  function handleRefresh() {
    setRefreshing(true);
    fetchVideos();
  }

  async function handleUpload(file) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('cameraName', CAMERAS[Math.floor(Math.random() * CAMERAS.length)]);
      await videoAPI.upload(formData);
      fetchVideos();
    } catch (err) {
      toast.error('Upload failed');
      throw err;
    }
  }

  async function handleDelete(id) {
    try {
      await videoAPI.delete(id);
      setVideos(v => v.filter(x => x.id !== id));
    } catch (err) {
      toast.error('Failed to delete video');
    }
  }

  async function handleProcess(id) {
    try {
      const vid = videos.find(v => v.id === id);
      if (vid && vid.videoId) {
        setVideos(prev => prev.map(v => v.id === id ? {...v, status:'PROCESSING'} : v));
        await videoAPI.reprocess(vid.videoId);
        toast.success(`"${vid.name}" işleme gönderildi!`);
        setTimeout(fetchVideos, 2000);
      }
    } catch (err) {
      toast.error('İşlem başlatılamadı: ' + (err?.response?.data?.error || err.message));
      fetchVideos();
    }
  }

  const stats = useMemo(() => ({
    total:      videos.length,
    processing: videos.filter(v=>v.status==='PROCESSING').length,
    completed:  videos.filter(v=>v.status==='COMPLETED').length,
    detections: videos.reduce((s,v)=>s+v.detections, 0),
  }), [videos]);

  return (
    <>
      <style>{`
        .glass { background: rgba(255,255,255,0.08); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.12); }
        .glass-dark { background: rgba(15,23,42,0.7); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.06); }
        .gradient-text { background: linear-gradient(135deg, #60a5fa 0%, #a78bfa 50%, #34d399 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
        .stat-card-blue { background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); }
        .stat-card-amber { background: linear-gradient(135deg, #92400e 0%, #f59e0b 100%); }
        .stat-card-green { background: linear-gradient(135deg, #065f46 0%, #10b981 100%); }
        .stat-card-violet { background: linear-gradient(135deg, #4c1d95 0%, #8b5cf6 100%); }
        .drop-zone-active { border-color: #3b82f6 !important; background: rgba(59,130,246,0.08) !important; }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        .skeleton { background: linear-gradient(90deg, #e2e8f0 25%, #f8fafc 50%, #e2e8f0 75%); background-size: 200% 100%; animation: shimmer 1.4s ease-in-out infinite; border-radius: 6px; }
        .dark .skeleton { background: linear-gradient(90deg, #1e293b 25%, #334155 50%, #1e293b 75%); background-size: 200% 100%; }
        .toast-enter { animation: slideIn 0.3s ease-out; }
        .badge-pulse::after { content: ''; position: absolute; inset: 0; border-radius: inherit; animation: pulse 1.5s ease-in-out infinite; background: currentColor; opacity: 0.3; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #94a3b8; border-radius: 9999px; }
        .dark ::-webkit-scrollbar-thumb { background: #475569; }
        .row-hover:hover { background: rgba(59,130,246,0.04); }
        .dark .row-hover:hover { background: rgba(59,130,246,0.08); }
        .btn-primary { background: linear-gradient(135deg, #2563eb, #7c3aed); transition: all 0.2s; }
        .btn-primary:hover { opacity: 0.9; transform: translateY(-1px); box-shadow: 0 4px 20px rgba(99,102,241,0.4); }
        .progress-bar { background: linear-gradient(90deg, #3b82f6, #8b5cf6, #06b6d4); background-size: 200% 100%; animation: shimmer 1.5s linear infinite; border-radius: 9999px; }
      `}</style>
      <div className={`min-h-screen transition-colors duration-300 ${dark ? 'dark bg-slate-900' : 'bg-slate-100'}`}>
      <ToastContainer dark={dark} />

      {/* Header */}
      <header className={`sticky top-0 z-40 border-b transition-colors ${dark ? 'bg-slate-900/80 border-slate-700/60 backdrop-blur-xl' : 'bg-white/80 border-slate-200 backdrop-blur-xl'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex-shrink-0 p-2.5 rounded-xl bg-gradient-to-br from-primary-500 to-violet-600 shadow-lg shadow-primary-500/30">
              <Icon name="car" size={22} className="text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="gradient-text font-extrabold text-lg sm:text-xl leading-tight truncate">Trafik Yönetim Sistemi</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <StatCard title="Toplam Video"     value={stats.total}      icon="video"    gradient="stat-card-blue"   trend="up"   trendVal="%12"  loading={loading} />
          <StatCard title="İşlenenler"        value={stats.processing} icon="activity" gradient="stat-card-amber"  trend="up"   trendVal="3"    loading={loading} processing />
          <StatCard title="Tamamlanan"         value={stats.completed}  icon="check"    gradient="stat-card-green"  trend="up"   trendVal="%18"  loading={loading} />
        </div>

        {/* Upload Zone */}
        {tweaks.showUploadZone && (
          <div className={`rounded-2xl p-6 mb-8 shadow-sm border ${dark ? 'bg-slate-800/60 border-slate-700/60' : 'bg-white border-slate-200'}`}>
            <UploadZone dark={dark} onUpload={handleUpload} />
          </div>
        )}

        {/* Table */}
        <div className={`rounded-2xl p-6 shadow-sm border ${dark ? 'bg-slate-800/60 border-slate-700/60' : 'bg-white border-slate-200'}`}>
          <VideosTable
            videos={videos}
            onDelete={handleDelete}
            onProcess={handleProcess}
            dark={dark}
            loading={loading}
          />
        </div>

      </main>

      {/* Tweaks Panel */}
      
    </div>
    </>
  );
}

// ReactDOM.createRoot(document.getElementById('root')).render(<App />);
