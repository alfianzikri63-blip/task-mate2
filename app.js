/* TaskMate • app.js — HTML/PWA + Supabase v2 + demo mode */
(() => {
'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : 'id'+Math.random().toString(36).slice(2)+Date.now());
const date = v => v ? new Date(v) : null;
const nice = v => v ? new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric'}).format(date(v)) : 'Tanpa deadline';
const niceTime = v => v ? new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(date(v)) : 'Tidak ditentukan';
const dayLabel = () => new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());
const getIso = (days=0,h=18,m=0) => { const d=new Date(); d.setDate(d.getDate()+days);d.setHours(h,m,0,0);return d.toISOString(); };
const dateLocal = v => {if(!v)return '';const d=date(v),pad=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;};
const state={mode:'cloud',db:null,user:null,workspace:null,workspaces:[],joinRequests:[],members:[],profiles:[],tasks:[],checks:[],evidence:[],tab:(new URLSearchParams(location.search).get('tab')==='shift'?'shift':'home'),shiftDate:localDay(),shiftNumber:[1,2,3].includes(Number(new URLSearchParams(location.search).get('shift')))?Number(new URLSearchParams(location.search).get('shift')):1,shiftFilter:'all',shiftView:'mine',assignmentPanelsOpen:{},shiftRoster:[],shiftLogs:[],shiftAdmins:[],shiftPics:[],shiftTaskVersions:[],shiftTaskConfigError:'',showTaskManager:false,shiftProofs:[],rackAssignments:[],rackChecks:[],rackPhotos:[],mapPhotos:[],shiftReady:false,shiftError:'',rackError:'',staffLinks:[],staffLinkError:'',filter:'all',priority:'all',search:'',reportRange:'week',photoReportDate:localDay(),photoReportShift:'all',photoReportPic:'all',photoReportType:'all',photoReportSearch:'',photoReportItems:[],photoReportLoaded:false,photoReportBusy:false,photoReportError:'',photoReportWorkspaceId:null,modal:null,lastSync:null,realtime:null,presence:[],presenceReady:false,presenceError:'',reloading:false,reloadQueued:false,busy:false,authTab:'login',notice:''};
let toastTimer, reloadTimer;
let presenceTimer=null, presenceContext='', presenceBusy=false;
const thumbCache = new Map();
let thumbObserver=null, previewUrl=null;
const tmInnerScrollMemory=new Map();
const priorityNames={high:'Tinggi',normal:'Sedang',low:'Rendah'}, statusNames={todo:'Belum mulai',doing:'Dikerjakan',done:'Selesai'};
const icons={
 home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 9.5V20h13V9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 shift:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5v5l3.5 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 tasks:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 9.5h7M8.5 13h7M8.5 16.5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M8 4.5h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 reports:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19V10M12 19V5M18 19v-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 20.5h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 team:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="10" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4.5 18c.9-2.6 3-4 5.7-4 2.8 0 4.9 1.4 5.8 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M14.5 17c.55-1.58 1.8-2.53 3.65-2.92" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 settings:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l1.2 2.1 2.4.5-.4 2.4 1.7 1.7-1.7 1.7.4 2.4-2.4.5L12 20.5l-1.2-2.1-2.4-.5.4-2.4-1.7-1.7 1.7-1.7-.4-2.4 2.4-.5L12 3.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.9" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>'
};

function tmPocketGlyph(kind){
 const a={
  broom:`<path d="M10 5l5 11" stroke="#463328" stroke-width="3" stroke-linecap="round"/><path d="M14 14l8-2 5 12-8 2-5-12z" fill="#f3b457" stroke="#463328" stroke-width="2.5" stroke-linejoin="round"/><path d="M16 17l7-2M18 21l7-2" stroke="#463328" stroke-width="1.6" stroke-linecap="round"/><path d="M8 4l2-2M5 9l-3-1" stroke="#f1866d" stroke-width="2.5" stroke-linecap="round"/>`,
  cart:`<path d="M4 8h4l3 12h16l4-11H10" fill="#fbe2a0" stroke="#34302b" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 12h14M16 16h10" stroke="#ae8970" stroke-width="2"/><circle cx="14" cy="24" r="2.8" fill="#f67e9f" stroke="#34302b" stroke-width="2"/><circle cx="26" cy="24" r="2.8" fill="#81d9be" stroke="#34302b" stroke-width="2"/><path d="M15 3l3-2M24 3l1-2" stroke="#eac158" stroke-width="2"/>`,
  moon:`<path d="M24 5a12 12 0 1 0 5 21A13 13 0 0 1 24 5z" fill="#b6a9ef" stroke="#35303b" stroke-width="2.7" stroke-linejoin="round"/><path d="M9 3l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" fill="#f8c46f" stroke="#35303b" stroke-width="1.5"/><path d="M29 10l.6 2.5 2.6.6-2.6.6-.6 2.5-.6-2.5-2.6-.6 2.6-.6z" fill="#fff2ad"/>`,
  camera:`<rect x="3" y="9" width="30" height="20" rx="5" fill="#b8e6ef" stroke="#35303b" stroke-width="2.8"/><path d="M11 9l2-5h9l2 5" fill="#ffc18a" stroke="#35303b" stroke-width="2.8" stroke-linejoin="round"/><circle cx="18" cy="19" r="6" fill="#8dc5f3" stroke="#35303b" stroke-width="2.5"/><circle cx="18" cy="19" r="2.7" fill="#fff0c3"/><circle cx="29" cy="13" r="1.7" fill="#f7799e"/>`,
  home:`<path d="M4 16l14-12 14 12v15H4z" fill="#f7d58d" stroke="#35303b" stroke-width="2.8" stroke-linejoin="round"/><rect x="15" y="20" width="7" height="11" rx="1.5" fill="#90dcca" stroke="#35303b" stroke-width="2"/><path d="M1 16L18 2l17 14" stroke="#35303b" stroke-width="2.8" fill="none" stroke-linecap="round"/>`,
  shift:`<circle cx="18" cy="18" r="14" fill="#f6d5a0" stroke="#35303b" stroke-width="2.8"/><path d="M18 9v9l7 4" stroke="#35303b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 2h14" stroke="#35303b" stroke-width="3" stroke-linecap="round"/>`,
  tasks:`<rect x="7" y="4" width="23" height="29" rx="4" fill="#a5e3c5" stroke="#35303b" stroke-width="2.8"/><path d="M12 12l2 2 4-5M20 13h6M12 22l2 2 4-5M20 23h6" stroke="#35303b" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`,
  reports:`<rect x="4" y="4" width="28" height="29" rx="4" fill="#e8c1f7" stroke="#35303b" stroke-width="2.8"/><path d="M10 26v-8M18 26V10M26 26v-12" stroke="#35303b" stroke-width="3.5" stroke-linecap="round"/><path d="M9 28h18" stroke="#35303b" stroke-width="2"/>`,
  team:`<circle cx="12" cy="12" r="5.5" fill="#f8bdc8" stroke="#35303b" stroke-width="2.7"/><circle cx="26" cy="13" r="4.5" fill="#f5d59c" stroke="#35303b" stroke-width="2.5"/><path d="M3 30c0-8 4-11 10-11s10 3 10 11M23 23c7-4 11-1 11 7" fill="#f7bdc8" stroke="#35303b" stroke-width="2.7" stroke-linejoin="round"/>`,
  settings:`<circle cx="18" cy="18" r="14" fill="#a8d9ef" stroke="#35303b" stroke-width="2.6"/><path d="M18 5v5M18 26v5M5 18h5M26 18h5M9 9l3 3M24 24l3 3M9 27l3-3M24 12l3-3" stroke="#35303b" stroke-width="2.7" stroke-linecap="round"/><circle cx="18" cy="18" r="5" fill="#ffcb92" stroke="#35303b" stroke-width="2.5"/>`
 };
 return `<svg class="tm-pocket-illustration" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${a[kind]||a.tasks}</svg>`;
}
const tabs=[['home','Dashboard'],['shift','Checklist Shift'],['tasks','Tugas'],['reports','Laporan'],['team','Karyawan'],['settings','Pengaturan']];

// v13: hanya preferensi tampilan lokal berdasarkan akun login di perangkat ini.
// Tidak disimpan ke Supabase dan tidak pernah ikut dalam data tim.
const PERSONAL_THEMES=[
 {id:'retail-dark',name:'TaskMate Pro Gelap',subtitle:'Biru TaskMate · mode gelap',bg:'#101b30',card:'#172641',accent:'#78adff',dark:true},
 {id:'pocket',name:'Pocket Wallet',subtitle:'Kartu dompet kompak · ilustrasi kiri · isi pastel',bg:'#302e2d',card:'#4a4441',accent:'#ffd39b',dark:true},
 {id:'pop',name:'Pop Folder',subtitle:'Kartu folder · garis hitam · kuning cerah',bg:'#fff8e6',card:'#fffdf9',accent:'#ffcf23',dark:false},
 {id:'classic',name:'TaskMate Pro Terang',subtitle:'Biru TaskMate · mode terang',bg:'#f5f7fb',card:'#ffffff',accent:'#356ef4',dark:false},
 {id:'wallet',name:'Midnight Wallet',subtitle:'Gelap · gradasi ungu & neon',bg:'#151629',card:'#282941',accent:'#a780ff',dark:true},
 {id:'trantor',name:'Trantor Mint',subtitle:'Putih · hitam · mint segar',bg:'#f0f4f2',card:'#ffffff',accent:'#22beb2',dark:false},
 {id:'social',name:'Social Coral',subtitle:'Navy · putih · coral',bg:'#f5f5fc',card:'#ffffff',accent:'#fb6987',dark:false},
 {id:'moonie',name:'Moonie Aurora',subtitle:'Malam ungu · cahaya magenta',bg:'#171b4f',card:'#2b3069',accent:'#e292fa',dark:true},
 {id:'arena',name:'Arena Neon',subtitle:'Esports · elektrik biru & cyan',bg:'#07182c',card:'#0f3049',accent:'#2cdcf1',dark:true},
 {id:'gamer',name:'Gamer Pop',subtitle:'Putih · biru · warna ceria',bg:'#f3f7ff',card:'#ffffff',accent:'#6677ff',dark:false},
 {id:'melody',name:'Melody Studio',subtitle:'Putih · garis hitam · peach',bg:'#f7f8f6',card:'#ffffff',accent:'#f4b35e',dark:false},
 {id:'ink',name:'Ink Cat',subtitle:'Monokrom · aprikot lembut',bg:'#f6f5f3',card:'#ffffff',accent:'#ffa878',dark:false},
 {id:'learn',name:'Learn Minimal',subtitle:'Editorial · hitam & putih',bg:'#efefef',card:'#ffffff',accent:'#141414',dark:false},
 {id:'navy',name:'Task Navy',subtitle:'Timeline gelap · lime & cyan',bg:'#13233e',card:'#223756',accent:'#c6eaa1',dark:true}
];
function personalThemeKey(){return 'taskmate-personal-theme-v1:'+String(state.user?.id||'guest')}
function personalTheme(){
 try{const saved=localStorage.getItem(personalThemeKey());return PERSONAL_THEMES.some(x=>x.id===saved)?saved:'classic'}
 catch{return 'classic'}
}
function personalShapeKey(){return 'taskmate-personal-shape-v1:'+String(state.user?.id||'guest')}
function personalShape(){
 try{const choice=localStorage.getItem(personalShapeKey());if(choice==='neo'||choice==='soft')return choice}catch{}
 return ['classic','retail-dark','pocket'].includes(personalTheme())?'soft':'neo';
}
function applyPersonalTheme(){
 if(state.user?.id){try{
  const key='taskmate-pro-layout-v1394:'+state.user.id;
  if(!localStorage.getItem(key)){
   const previous=PERSONAL_THEMES.find(x=>x.id===personalTheme());
   localStorage.setItem(personalThemeKey(),previous?.dark?'retail-dark':'classic');
   localStorage.setItem(personalShapeKey(),'soft');
   localStorage.setItem(key,'1');
  }
 }catch{}}
 const id=personalTheme(),theme=PERSONAL_THEMES.find(x=>x.id===id)||PERSONAL_THEMES[0];
 document.documentElement.dataset.tmTheme=id;
 document.documentElement.dataset.tmShape=personalShape();
 const meta=document.querySelector('meta[name="theme-color"]');const barColor=theme.dark?theme.bg:'#1f2430';if(meta)meta.setAttribute('content',barColor);document.documentElement.style.setProperty('--tm-statusbar-runtime',barColor);
}
function personalThemePicker(){
 const selected=personalTheme();
 return `<section class="panel tm-theme-settings" aria-labelledby="tm-theme-heading">
  <div class="tm-theme-header"><div><span class="tm-theme-kicker">PERSONALISASI TAMPILAN</span><h2 id="tm-theme-heading">Tema aplikasi</h2>
  <p>Pilih gaya yang paling nyaman. Pilihan ini hanya berlaku untuk akun ini di HP ini.</p></div><span class="tm-theme-local-pill">🔒 Lokal</span></div>
  <div class="tm-theme-grid">${PERSONAL_THEMES.map(t=>`<button type="button" data-action="personal-theme" data-theme="${t.id}" class="tm-theme-option ${t.id===selected?'selected':''}" aria-pressed="${t.id===selected}" title="Pilih ${t.name}">
   <span class="tm-theme-preview" style="--preview-bg:${t.bg};--preview-card:${t.card};--preview-accent:${t.accent};--preview-ink:${t.dark?'#f5f6ff':'#23324b'}">
    <span class="tm-preview-status"><i></i><i></i><i></i></span>
    <span class="tm-preview-banner"><b></b><b></b></span>
    <span class="tm-preview-row"><i></i><i></i></span>
    <span class="tm-preview-row short"><i></i><i></i></span>
    <span class="tm-preview-foot"><i></i><i></i><i></i></span>
   </span><span class="tm-theme-option-title">${t.name}<span aria-hidden="true">${t.id===selected?'✓':''}</span></span>
   <span class="tm-theme-option-desc">${t.subtitle}</span>
  </button>`).join('')}</div>
  <div class="tm-shape-picker" aria-label="Bentuk kartu aplikasi">
   <div class="tm-shape-heading"><strong>Bentuk kartu</strong><span>Pilih bentuk bebas dari warna tema</span></div>
   <div class="tm-shape-buttons">
    <button type="button" class="tm-shape-option ${personalShape()==='neo'?'selected':''}" data-action="personal-shape" data-shape="neo" aria-pressed="${personalShape()==='neo'}"><span class="tm-shape-symbol">▣</span><span><b>Folder 3D</b><small>Tebal, tab warna & bayangan tegas</small></span></button>
    <button type="button" class="tm-shape-option ${personalShape()==='soft'?'selected':''}" data-action="personal-shape" data-shape="soft" aria-pressed="${personalShape()==='soft'}"><span class="tm-shape-symbol">◫</span><span><b>Kartu halus</b><small>Minimalis seperti sebelumnya</small></span></button>
   </div>
  </div>
  <div class="tm-theme-privacy">✓ Tidak mengubah akun lain &nbsp;·&nbsp; ✓ Tidak mengubah data pekerjaan &nbsp;·&nbsp; ✓ Tidak perlu Supabase</div>
 </section>`;
}

function notify(msg,isError=false){const t=$('#toast');if(!t)return;t.textContent=msg;t.className='show'+(isError?' error':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className='',3400)}
function errMessage(error){return error?.message || String(error || 'Terjadi kesalahan.');}
function showError(error){console.error('[TaskMate]',error);notify(errMessage(error),true)}
function currentUserName(){return getProfile(state.user?.id)?.full_name || (state.user?.user_metadata?.full_name) || 'Pengguna'}
function getProfile(id){return state.profiles.find(p=>p.id===id)}
function memberName(id){return id ? (getProfile(id)?.full_name || 'Anggota') : 'Belum ditugaskan'}
function initials(s){return String(s||'?').split(/\s+/).slice(0,2).map(p=>p[0]||'').join('').toUpperCase()}
function taskChecks(tid){return state.checks.filter(c=>c.task_id===tid).sort((a,b)=>a.position-b.position)}
function taskProofs(tid){return state.evidence.filter(x=>x.task_id===tid)}
function progress(t){const a=taskChecks(t.id);return a.length?Math.round(a.filter(x=>x.is_checked).length/a.length*100):(t.status==='done'?100:0)}
function overdue(t){return t.status!=='done' && !!t.due_at && new Date(t.due_at).getTime()<Date.now()}
function dueToday(t){if(!t.due_at)return false;return new Date(t.due_at).toDateString()===new Date().toDateString()}
function dueSoon(t){return t.status!=='done' && !!t.due_at && new Date(t.due_at).getTime()<=Date.now()+24*3600e3 && new Date(t.due_at).getTime()>Date.now()}
function isAdmin(){return state.mode==='demo' || !!state.members.find(m=>m.user_id===state.user?.id && m.role==='admin' && m.status==='approved')}
function canDelete(){return isAdmin()}
// Status online menunjukkan aktivitas aplikasi selama sekitar 2 menit terakhir; bukan status koneksi internet HP.
const TM_ONLINE_WINDOW_MS=120000;
function presenceIsOnline(userId){
 if(state.mode!=='cloud'||!state.presenceReady)return false;
 const p=state.presence.find(x=>x.user_id===userId),seen=p&&new Date(p.last_seen_at).getTime();
 return Number.isFinite(seen)&&seen<=Date.now()+5000&&Date.now()-seen<TM_ONLINE_WINDOW_MS;
}
function presenceLastSeen(userId){
 const p=state.presence.find(x=>x.user_id===userId);
 if(!p)return 'Belum terlihat online';
 const timestamp=new Date(p.last_seen_at).getTime();
 if(!Number.isFinite(timestamp))return 'Belum terlihat online';
 const ago=Math.max(0,Date.now()-timestamp);
 if(ago<60000)return 'Baru saja aktif';
 if(ago<3600000)return `Terakhir aktif ${Math.floor(ago/60000)} menit lalu`;
 if(ago<86400000)return `Terakhir aktif ${Math.floor(ago/3600000)} jam lalu`;
 return 'Terakhir aktif '+new Intl.DateTimeFormat('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'}).format(new Date(timestamp));
}
function presenceInline(userId){
 if(state.mode!=='cloud')return '<span class="tm-presence-badge off">● Demo</span>';
 if(!state.presenceReady)return `<span class="tm-presence-badge off">● ${state.presenceError?'Status tidak tersedia':'Memuat status…'}</span>`;
 return presenceIsOnline(userId)?'<span class="tm-presence-badge online">● Online</span>':`<span class="tm-presence-badge off">● ${esc(presenceLastSeen(userId))}</span>`;
}
function presenceOnlineCount(){
 return state.members.filter(m=>m.status==='approved'&&presenceIsOnline(m.user_id)).length;
}
function presenceTopLabel(){
 const total=state.members.filter(m=>m.status==='approved').length;
 if(!state.presenceReady)return 'Online —';
 return `Online ${presenceOnlineCount()}/${total}`;
}
function presencePanel(){
 const members=state.members.filter(m=>m.status==='approved');
 const ordered=[...members].sort((a,b)=>Number(presenceIsOnline(b.user_id))-Number(presenceIsOnline(a.user_id))||memberName(a.user_id).localeCompare(memberName(b.user_id),'id'));
 return `<section class="panel tm-presence-panel" id="tm-presence-panel" aria-label="Status online anggota tim">
 <div class="tm-presence-head"><div><h3>🟢 Akun Sedang Online</h3><p>${state.mode==='demo'?'Status online hanya tersedia dalam mode Cloud':state.presenceError?'Status belum dapat dimuat':state.presenceReady?`${presenceOnlineCount()} dari ${members.length} akun sedang aktif`:'Memuat status akun…'}</p></div>
 <button type="button" class="btn outline sm" data-action="presence-refresh" ${state.mode!=='cloud'?'disabled':''}>↻ Perbarui</button></div>
 <div class="tm-presence-list">${ordered.length?ordered.map(m=>`<div class="tm-presence-person"><span class="tm-presence-avatar">${esc(initials(memberName(m.user_id)))}</span><span class="tm-presence-id"><strong>${esc(memberName(m.user_id))}</strong><small>${m.user_id===state.user?.id?'Akun Anda · ':''}${m.role==='admin'?'Admin':'Karyawan'}</small></span>${presenceInline(m.user_id)}</div>`).join(''):'<p class="small muted">Belum ada anggota tim aktif.</p>'}</div>
 <p class="tm-presence-foot">Online = aplikasi terbuka dan aktif dalam ±2 menit terakhir. Perubahan setelah ditutup atau diminimalkan dapat terlambat sekitar 2 menit. Hanya anggota yang sudah disetujui yang terlihat.</p>
 </section>`;
}
function updatePresenceUI(){
 const top=document.getElementById('tm-online-nav');if(top)top.textContent=presenceTopLabel();
 const panel=document.getElementById('tm-presence-panel');if(panel)panel.outerHTML=presencePanel();
 for(const el of document.querySelectorAll('[data-tm-presence-user]'))el.innerHTML=presenceInline(el.dataset.tmPresenceUser);
}
function stopPresenceTracking(){
 if(presenceTimer)clearInterval(presenceTimer);
 presenceTimer=null;presenceContext='';presenceBusy=false;state.presence=[];state.presenceReady=false;state.presenceError='';
}
async function refreshPresence(heartbeat=true){
 if(state.mode!=='cloud'||!state.user||!state.workspace||!navigator.onLine||presenceBusy)return;
 const wid=state.workspace.id,uid=state.user.id,context=`${wid}:${uid}`,db=state.db;
 if(presenceContext!==context)return;
 presenceBusy=true;
 try{
  if(heartbeat&&!document.hidden){
   // Timestamp ditentukan oleh trigger server agar HP tidak bisa memalsukan waktu online.
   const {error}=await db.from('workspace_user_presence').upsert({workspace_id:wid,user_id:uid,last_seen_at:new Date().toISOString()},{onConflict:'workspace_id,user_id'});
   if(error)throw error;
  }
  const {data,error}=await db.from('workspace_user_presence').select('user_id,last_seen_at').eq('workspace_id',wid);
  if(error)throw error;
  if(presenceContext!==context)return;
  state.presence=data||[];state.presenceReady=true;state.presenceError='';updatePresenceUI();
 }catch(err){
  if(presenceContext===context){state.presenceReady=false;state.presenceError=errMessage(err);updatePresenceUI();console.warn('[TaskMate status online]',err)}
 }finally{presenceBusy=false}
}
function startPresenceTracking(wid){
 if(state.mode!=='cloud'||!state.user||!wid)return;
 const context=`${wid}:${state.user.id}`;
 if(presenceContext===context&&presenceTimer)return;
 stopPresenceTracking();presenceContext=context;
 // Polling ringan, tetap hemat baterai saat aplikasi diminimalkan.
 presenceTimer=setInterval(()=>{if(!document.hidden)refreshPresence(true);},40000);
 if(!document.hidden)refreshPresence(true);
}


const AUTH_STORAGE_KEY='taskmate-retail-auth';
const config=()=>{
 const file=window.TASKMATE_CONFIG;
 return {url:file.supabaseUrl,key:file.supabaseAnonKey};
};
function cachedSessionOwner(){
 try{
  const saved=JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)||'null');
  if(typeof saved?.refresh_token==='string'&&typeof saved?.user?.id==='string')return {id:saved.user.id};
 }catch{}
 return null;
}
async function start(){
 resetUserData();
 const c=config();
 if(!window.supabase){$('#app').textContent='Komponen login gagal dimuat.';return}
 state.db=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:AUTH_STORAGE_KEY}});
 const savedOwner=cachedSessionOwner();
 const result=navigator.onLine?await state.db.auth.getSession():null;
 state.user=result?.data.session?.user||((!navigator.onLine||result?.error&&retryable(result.error))?savedOwner:null);
 if(state.user){try{await loadAll()}catch(e){render();showError(e)}}else{render();if(result?.error)showError(result.error);}
 state.db.auth.onAuthStateChange((event,session)=>{
  if(event!=='SIGNED_OUT')return;
  setTimeout(()=>{if(!session&&state.user){resetUserData();state.user=null;render()}},0);
 });
 if(!window.TASKMATE_NATIVE_APP && 'serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 if(window.TASKMATE_NATIVE_APP&&'serviceWorker' in navigator)navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister()))).catch(()=>{});
 setInterval(()=>{
  checkReminders();
  if(state.user&&navigator.onLine&&!document.hidden){
   if(state.offlineSnapshot||queueItems.some(x=>x.status==='waiting'))syncNow(true);
   else if(state.workspace)verifyAccount().then(ok=>{if(!ok)render()}).catch(()=>{});
  }
 },45000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.user&&navigator.onLine)syncNow(true)});
 window.addEventListener('offline',repaintQueue);
 window.addEventListener('online',()=>{repaintQueue();if(state.user)syncNow(true)});
}
async function verifyAccount(){
 const owner=state.user?.id;
 if(!owner)return false;
 const {data,error}=await state.db.rpc('tm_account_gate');
 if(state.user?.id!==owner)return false;
 if(error)throw error;
 if(!data?.active||data.mustChange){
  resetUserData();state.gate=data;
  await local.removeSnapshot(owner).catch(()=>{});
  if(window.TASKMATE_NATIVE_APP)await tmNativeClearReminders();
  return false;
 }
 state.gate=data;return true;
}
async function loadAll(){
 const owner=state.user?.id;
 if(!owner){render();return}
 if(!navigator.onLine){
  if(!state.workspace)await useSnapshot(owner).catch(()=>false);
  state.offlineSnapshot=!!state.workspace;
  render();return;
 }
 const previous=state.workspace?.id;
 try{
  if(!await verifyAccount()){render();return}
  const {data,error}=await state.db.from('workspace_members').select('workspace_id,role,status,workspaces(id,name,invite_code,created_by)').eq('user_id',owner);
  if(error)throw error;
  if(state.user?.id!==owner)return;
  state.offlineSnapshot=false;
  state.workspaces=(data||[]).filter(x=>x.status==='approved').map(x=>x.workspaces).filter(Boolean);
  const preferred=localStorage.getItem('taskmate-current-workspace');
  state.workspace=state.workspaces.find(x=>x.id===preferred)||state.workspaces[0]||null;
  if(!state.workspace){await local.removeSnapshot(owner).catch(()=>{});render();return}
  if(previous!==state.workspace.id){
   state.photoReportLoaded=false;state.photoReportItems=[];
   state.dashboardFetched=null;
   await activeRoster();
   if(state.shiftDate!==localDay())state.dashboardDate=state.shiftDate;
  }
  await readQueue().catch(()=>{});
  await refreshCloud(!state.realtime||previous!==state.workspace.id);
  queueLater();
 }catch(error){
  if(!state.workspace&&retryable(error)&&await useSnapshot(owner).catch(()=>false)){render();return;}
  throw error;
 }
}
async function refreshCloud(resubscribe=false){
 if(state.mode!=='cloud'||!state.user||!state.workspace||!navigator.onLine||state.offlineSnapshot)return;
 const wid=state.workspace.id, db=state.db, userId=state.user.id;
 const [m,t]=await Promise.all([
  db.from('workspace_members').select('workspace_id,user_id,role,status,joined_at').eq('workspace_id',wid),
  db.from('tasks').select('*').eq('workspace_id',wid).order('created_at',{ascending:false})
 ]);
 if(m.error)throw m.error;if(t.error)throw t.error;
 if(state.user?.id!==userId||state.workspace?.id!==wid)return;
 if(!(m.data||[]).some(x=>x.user_id===userId&&x.status==='approved')){
  await loadAll();return;
 }
 if(state.workspace?.id!==wid||state.user?.id!==userId)return;
 const members=m.data||[],tasks=t.data||[],ids=tasks.map(x=>x.id);
 const requests=[db.from('profiles').select('id,full_name,nik,active,must_change_password').in('id',members.length?members.map(x=>x.user_id):[state.user.id])];
 if(ids.length){requests.push(db.from('task_checklists').select('*').in('task_id',ids));requests.push(db.from('task_evidence').select('*').in('task_id',ids))}
 const r=await Promise.all(requests);for(const v of r){if(v.error)throw v.error}
 if(state.workspace?.id!==wid||state.user?.id!==userId)return;
 state.profiles=r[0].data||[];state.members=members.map(m=>({...m,status:getProfile(m.user_id)?.active===false?'disabled':m.status}));state.tasks=tasks;state.checks=ids.length?(r[1].data||[]):[];state.evidence=ids.length?(r[2].data||[]):[];state.lastSync=new Date().toISOString();
 if(resubscribe)subscribe(wid);
 await loadShiftCloud();
 if(state.user?.id!==userId||state.workspace?.id!==wid)return;
 if(!state.dashboardFetched&&state.tab==='home')state.dashboardLoading=true;
 render();checkReminders();startPresenceTracking(wid);
 if(state.tab==='home')await refreshDashboard();
 saveSnapshot().catch(()=>{});
 if(window.TASKMATE_NATIVE_APP)tmNativeSyncReminders().catch(e=>console.warn("Native reminders:",e));
}
function unsubscribe(){if(state.realtime&&state.db)state.db.removeChannel(state.realtime);state.realtime=null;stopPresenceTracking()}
function subscribe(wid){
 unsubscribe();if(state.mode!=='cloud')return;
 const chan=state.db.channel('taskmate-'+wid)
 .on('postgres_changes',{event:'*',schema:'public',table:'tasks',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'task_checklists'},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'task_evidence'},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'workspace_members',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_roster',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_task_versions',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_shift_admins',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_task_pics',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_logs',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_evidence'},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_rack_assignments',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_rack_checks',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_staff_links',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_staff_seed',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_rack_photos',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_map_photos',filter:`workspace_id=eq.${wid}`},requestReload)
 .on('postgres_changes',{event:'*',schema:'public',table:'shift_map_photo_extras',filter:`workspace_id=eq.${wid}`},requestReload)
 .subscribe();state.realtime=chan;
}
function requestReload(){
 clearTimeout(reloadTimer);
 reloadTimer=setTimeout(()=>{
  if(!state.user)return;
  state.dashboardFetchedAt=0;
  refreshCloud().catch(showError);
 },450);
}
async function syncNow(silent=false){
 if(state.reloading||!state.user)return;
 state.reloading=true;
 try{
  if(!navigator.onLine)throw Error('Perangkat offline. Antrean disimpan di perangkat.');
  await loadAll();
  await drainQueue();
  if(!silent&&state.gate?.active&&state.workspace)notify(queueItems.some(x=>x.status!=='done')?'Data diperbarui. Periksa antrean sinkronisasi.':'Data terbaru sudah dimuat.');
 }catch(e){if(!silent)showError(e);else if(retryable(e)){state.offlineSnapshot=!!state.workspace;repaintQueue()}}
 finally{state.reloading=false;}
}
function shell(inner){
 const links=tabs.filter(([id])=>id!=='team'||isAdmin());
 const headline=Object.fromEntries(links)[state.tab]||'Dashboard';
 const nav=([id,name])=>`<button class="${state.tab===id?'active':''}" data-action="tab" data-tab="${id}" ${state.tab===id?'aria-current="page"':''}><span class="ico">${icons[id]}</span><span>${id==='shift'?'Shift':id==='home'?'Beranda':id==='settings'?'Setelan':name}</span></button>`;
 return `<div class="app-shell" style="--tm-nav-count:${links.length}"><aside class="sidebar"><div class="logo"><mark>✓</mark> TaskMate</div>${links.map(([id,t])=>`<button class="side-item ${state.tab===id?'active':''}" data-action="tab" data-tab="${id}"><span class="ico">${icons[id]}</span>${t}</button>`).join('')}</aside><main class="main"><header class="topbar"><div class="top-left"><div class="eyebrow">${esc(state.workspace.name)} · ${esc(dayLabel())}</div><h1>${esc(headline)}</h1></div><div class="top-actions"><button class="tm-retail-net" type="button" data-retail-net data-action="show-queue" aria-label="Lihat status sinkronisasi"></button><button type="button" class="tm-cloud-sync" data-action="sync" aria-label="Sinkron ulang"><span class="tm-sync-icon" aria-hidden="true">↻</span><span class="tm-sync-word">Sinkron</span></button></div></header>${inner}</main>${isAdmin()&&state.tab==='tasks'?'<button class="floating" aria-label="Tambah tugas" data-action="new-task">+</button>':''}<nav class="bottom-nav tm-pro-nav" aria-label="Navigasi utama">${links.map(nav).join('')}</nav></div>`;
}
function metric(label,value,icon,color,foot){return `<div class="metric"><div class="metric-top"><span class="metric-label">${label}</span><span class="metric-icon ${color}">${icon}</span></div><strong>${value}</strong><div class="metric-foot">${foot}</div></div>`}
function taskCard(t){
 const p=progress(t),n=memberName(t.assignee_id),c=taskChecks(t.id),e=taskProofs(t.id);
 return `<div class="task-card clickable" role="button" tabindex="0" data-action="detail" data-id="${esc(t.id)}"><div class="task-tick ${t.status==='done'?'done':''}">${t.status==='done'?'✓':'○'}</div><div class="task-body"><div class="task-title">${esc(t.title)}</div><div class="task-sub"><span>${overdue(t)?'🔴 Terlambat ':dueToday(t)?'🕒 Hari ini ':''}${esc(nice(t.due_at))}</span><i class="mini-dot"></i><span>${c.filter(x=>x.is_checked).length}/${c.length} checklist</span><i class="mini-dot"></i><span>📎 ${e.length}</span></div></div><div class="task-right"><div><span class="priority ${t.priority}">${priorityNames[t.priority]}</span><div class="progress-line"><b style="width:${p}%"></b></div></div><div class="small-avatar" title="${esc(n)}">${esc(initials(n))}</div></div></div>`;
}
function empty(icon,title,sub,button=''){return `<div class="empty"><div class="empty-icon">${icon}</div><h3>${esc(title)}</h3><p>${esc(sub)}</p>${button}</div>`}

window.addEventListener('online',()=>document.querySelectorAll('.tm-net').forEach(e=>e.textContent='Jaringan tersedia'));
window.addEventListener('offline',()=>document.querySelectorAll('.tm-net').forEach(e=>e.textContent='Offline'));

function tasksPage(){
 const filtered=state.tasks.filter(t=>(state.filter==='all'||(state.filter==='mine'?t.assignee_id===state.user.id:state.filter==='late'?overdue(t):t.status===state.filter))&&(state.priority==='all'||t.priority===state.priority)&&(!state.search||(`${t.title} ${t.description} ${memberName(t.assignee_id)}`).toLowerCase().includes(state.search.toLowerCase())));
 return `<div class="section-header" style="margin-top:0"><div><h2>Manajemen tugas</h2><p>${state.tasks.length} pekerjaan tercatat dalam tim ini</p></div><button class="btn primary" data-action="new-task">＋ Tugas baru</button></div><div class="filter-row"><input id="task-search" class="search" placeholder="Cari tugas atau penanggung jawab…" value="${esc(state.search)}" autocomplete="off"><select id="priority-filter"><option value="all" ${state.priority==='all'?'selected':''}>Semua prioritas</option><option value="high" ${state.priority==='high'?'selected':''}>Tinggi</option><option value="normal" ${state.priority==='normal'?'selected':''}>Sedang</option><option value="low" ${state.priority==='low'?'selected':''}>Rendah</option></select><div class="seg">${[['all','Semua'],['mine','Milik saya'],['doing','Proses'],['done','Selesai'],['late','Telat']].map(([v,l])=>`<button class="${state.filter===v?'active':''}" data-action="filter" data-filter="${v}">${l}</button>`).join('')}</div></div><div class="task-list" id="task-list">${filtered.length?filtered.map(taskCard).join(''):empty('🔎','Tugas tidak ditemukan','Coba ubah filter atau buat tugas baru.')}</div>`;
}
function reportItems(){
 const now=new Date(),start=new Date();start.setHours(0,0,0,0);
 if(state.reportRange==='week'){start.setDate(start.getDate()-6)}
 if(state.reportRange==='month'){start.setDate(start.getDate()-29)}
 return state.tasks.filter(t=>[t.created_at,t.due_at,t.completed_at].some(x=>x&&date(x)>=start&&date(x)<=new Date(now.getTime()+86400000)));
}
function reportsPage(){
 const a=reportItems(),done=a.filter(t=>t.status==='done'),late=a.filter(overdue);
 return performancePanel()+photoReportPanel()+`<div class="section-header" style="margin-top:0"><div><h2>Rekap laporan pekerjaan</h2><p>Ringkasan tugas beserta checklist dan bukti pengerjaan</p></div><div class="seg">${[['today','Hari ini'],['week','7 hari'],['month','30 hari']].map(([v,l])=>`<button data-action="report-range" data-value="${v}" class="${state.reportRange===v?'active':''}">${l}</button>`).join('')}</div></div><div class="metrics">${metric('Total laporan',a.length,'▤','','Dalam periode ini')}${metric('Selesai',done.length,'✓','green','Tuntas dikerjakan')}${metric('Belum selesai',a.length-done.length,'⌛','amber','Sedang menunggu')}${metric('Terlambat',late.length,'!','red','Belum terselesaikan')}</div><div class="section-header"><div><h2>Detail laporan</h2><p>Unduh sebagai CSV atau bagikan ke WhatsApp</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn outline sm" data-action="copy-report">Salin laporan</button><button class="btn primary sm" data-action="export-csv">↓ Ekspor CSV</button></div></div><div class="panel table-scroll" style="padding:0">${a.length?`<table class="report-table"><thead><tr><th>Pekerjaan</th><th>Petugas</th><th>Deadline</th><th>Checklist</th><th>Bukti</th><th>Status</th></tr></thead><tbody>${a.map(t=>`<tr><td>${esc(t.title)}</td><td>${esc(memberName(t.assignee_id))}</td><td>${esc(nice(t.due_at))}</td><td>${taskChecks(t.id).filter(x=>x.is_checked).length}/${taskChecks(t.id).length}</td><td>${taskProofs(t.id).length} file</td><td><span class="status-pill ${t.status}">${statusNames[t.status]}</span></td></tr>`).join('')}</tbody></table>`:empty('▤','Belum ada laporan','Tidak ada tugas yang sesuai dengan periode ini.')}</div><div class="notice info" style="margin-top:16px">ⓘ &nbsp; Data laporan mengikuti status tugas dan checklist terbaru yang sudah disimpan.</div>`;
}
// TaskMate v19: galeri bukti foto Shift (cloud only), per tanggal/shift/PIC.
// Tidak ada data foto yang disalin ke GitHub; signed URL berumur pendek.
function photoReportFiltered(){
 return state.photoReportItems.filter(row=>(state.photoReportShift==='all'||row.shift===Number(state.photoReportShift))
  &&(state.photoReportPic==='all'||row.userId===state.photoReportPic)
  &&(state.photoReportType==='all'||row.kind===state.photoReportType)
  &&(!state.photoReportSearch||(`${row.title} ${row.name} ${row.type} ${getProfile(row.userId)?.nik||''}`).toLocaleLowerCase('id').includes(state.photoReportSearch.toLocaleLowerCase('id'))));
}
function photoReportPicName(uid){return getProfile(uid)?.full_name||'Petugas belum dikenal'}
function photoReportClock(ts){
 if(!ts)return 'Tidak tercatat';
 const d=new Date(ts);if(!Number.isFinite(d.getTime()))return 'Tidak valid';
 return new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(d)+' WIB';
}
function photoReportPanel(){
 if(state.mode!=='cloud'||!state.workspace)return '';
 const rows=photoReportFiltered();
 const people=[...new Set(state.photoReportItems.map(x=>x.userId).filter(Boolean))];
 const options=[...new Set(isAdmin()?[...people,...state.members.filter(x=>x.status==='approved').map(x=>x.user_id)]:[state.user?.id])]
   .map(id=>({id,name:displayName(id)})).sort((a,b)=>a.name.localeCompare(b.name,'id'));
 const all=state.photoReportItems.length;
 const loading=state.photoReportBusy;
 const racks=rows.filter(x=>x.kind==='rack').length;
 const maps=rows.filter(x=>x.kind==='map').length;
 const checks=rows.filter(x=>x.kind==='shift').length;
 const tasks=rows.filter(x=>x.kind==='task').length;
 return `<section class="photo-report-panel" id="photo-report" aria-label="Laporan foto operasional">
  <div class="photo-report-heading"><div><span class="photo-report-kicker">GALERI TERPUSAT</span><h2>📸 Semua Foto Pekerjaan</h2>
    <p>${isAdmin()?'Admin dapat memantau foto seluruh petugas: tugas, shift, rak, dan Map Do It.':'Galeri menampilkan foto pekerjaan Anda yang diizinkan oleh Supabase.'} Foto tetap tersimpan dalam bucket privat.</p></div>
    <span class="photo-report-private">🔒 Cloud privat</span></div>
  <div class="photo-report-filters">
   <label>Tanggal kerja<input id="photo-report-date" type="date" class="field" value="${esc(state.photoReportDate)}" /></label>
   <label>Shift<select id="photo-report-shift" class="field"><option value="all">Semua shift</option>${[1,2,3].map(n=>`<option value="${n}" ${state.photoReportShift===String(n)?'selected':''}>Shift ${n}</option>`).join('')}</select></label>
   <label>PIC / petugas<select id="photo-report-pic" class="field"><option value="all">Semua petugas</option>${options.map(x=>`<option value="${esc(x.id)}" ${state.photoReportPic===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
   <label>Jenis foto<select id="photo-report-type" class="field"><option value="all">Semua jenis</option>${[['task','Tugas umum'],['shift','Checklist shift'],['rack','Rak'],['map','Map Do It']].map(([k,n])=>`<option value="${k}" ${state.photoReportType===k?'selected':''}>${n}</option>`).join('')}</select></label>
   <label>Cari foto<input id="photo-report-search" class="field" placeholder="Cari tugas, nama, atau NIK…" value="${esc(state.photoReportSearch)}" /></label>
  </div>
  <div class="photo-report-toolbar">
   <button type="button" class="btn soft sm" data-action="photo-report-load" ${loading?'disabled':''}>${loading?'Memuat foto…':'↻ Muat ulang foto'}</button>
   <button type="button" class="btn outline sm" data-action="gallery-download" ${!rows.length||loading?'disabled':''}>Unduh foto (ZIP)</button>
   ${isAdmin()?`<button type="button" class="btn primary sm" data-action="photo-report-pdf" ${!rows.length||loading?'disabled':''}>↓ Unduh PDF dengan foto (${rows.length})</button>`:''}
  </div>
  ${state.photoReportError?`<p class="photo-report-error" role="alert">${esc(state.photoReportError)}</p>`:''}
  ${state.photoReportLoaded?`<div class="photo-report-stats"><span><b>${rows.length}</b> foto terpilih</span><span>${racks} rak</span><span>${maps} Map Do It</span><span>${checks} tugas shift</span><span>${tasks} tugas umum</span></div>`:''}
  ${loading?'<div class="tm-retail-skeleton" aria-hidden="true"></div>':''}
  ${!state.photoReportLoaded?`<p class="photo-report-empty">${loading?'Memuat foto…':'Tekan “Muat ulang foto” untuk melihat bukti dari cloud.'}</p>`
  :rows.length===0?`<p class="photo-report-empty">Belum ada foto terverifikasi dalam catatan database untuk filter ini. Periksa tanggal, shift, atau PIC. Foto yang hanya ada di Storage tetapi belum tercatat belum dianggap berhasil dikirim.</p>`
  :`<div class="photo-report-grid">${rows.map(row=>`<article class="photo-report-card" data-photo-id="${esc(row.id)}">
   ${`<button class="photo-report-image" data-action="photo-report-open" data-id="${esc(row.id)}" title="Buka foto ukuran penuh"><span data-gallery-thumb="${esc(row.id)}">Foto bukti</span></button>`}
   <div class="photo-report-info"><span class="photo-report-type">${esc(row.type)}</span><strong>${esc(row.title)}</strong>
   <small>${esc(row.name)}${row.shift?' · Shift '+row.shift:''}</small><small>📷 Diambil: ${esc(photoReportClock(row.capturedAt))}</small>
   <small>☁ Diterima: ${esc(photoReportClock(row.receivedAt))}</small>

   <button type="button" class="btn outline sm" data-action="photo-report-open" data-id="${esc(row.id)}">Lihat foto</button><button type="button" class="btn outline sm" data-action="gallery-download" data-id="${esc(row.id)}">Unduh foto</button></div>
  </article>`).join('')}</div>`}
  <p class="photo-report-foot">Foto asli tetap tersimpan di bucket privat Supabase. Akses galeri diperiksa oleh server. Berkas PDF khusus Admin dapat diunduh ke perangkat. Total foto yang dapat diakses pada tanggal ini: ${all}.</p>
 </section>`;
}
async function loadPhotoReport(){
 if(!state.workspace||!state.user)throw Error('Masuk untuk membuka galeri.');
 if(!navigator.onLine||state.offlineSnapshot)throw Error('Sambungkan internet untuk membuka galeri foto.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(state.photoReportDate))throw new Error('Tanggal laporan tidak valid.');
 const wid=state.workspace.id,day=state.photoReportDate,db=state.db,owner=state.user.id, request=++galleryRead;
 const valid=()=>galleryRead===request&&state.workspace?.id===wid&&state.user?.id===owner;
 state.photoReportBusy=true;state.photoReportError='';state.photoReportLoaded=false;render();
 try{
  const [rack, maps, mapExtras, logs, assignments]=await Promise.all([
   db.from('shift_rack_photos').select('id,workspace_id,work_date,shift_number,assignment_id,user_id,uploaded_by,object_path,client_captured_at,server_received_at,created_at').eq('workspace_id',wid).eq('work_date',day).order('created_at',{ascending:false}).limit(1000),
   db.from('shift_map_photos').select('id,workspace_id,work_date,shift_number,user_id,uploaded_by,rack_note,object_path,client_captured_at,server_received_at,created_at').eq('workspace_id',wid).eq('work_date',day).order('created_at',{ascending:false}).limit(1000),
   db.from('shift_map_photo_extras').select('id,workspace_id,work_date,shift_number,user_id,uploaded_by,rack_note,object_path,client_captured_at,server_received_at,created_at').eq('workspace_id',wid).eq('work_date',day).order('created_at',{ascending:false}).limit(1000),
   db.from('shift_logs').select('id,workspace_id,work_date,shift_number,item_key,completed_by').eq('workspace_id',wid).eq('work_date',day).limit(1000),
   db.from('shift_rack_assignments').select('id,user_id,rack_name').eq('workspace_id',wid).limit(1000)
  ]);
  for(const q of [rack,maps,mapExtras,logs,assignments])if(q.error)throw q.error;
  const rackNames=new Map((assignments.data||[]).map(x=>[x.id,x.rack_name]));
  const shiftLogs=logs.data||[];
  let shiftEvidence=[];
  for(let i=0;i<shiftLogs.length;i+=100){
   const ids=shiftLogs.slice(i,i+100).map(x=>x.id);
   const r=await db.from('shift_evidence').select('id,log_id,uploaded_by,object_path,client_captured_at,server_received_at,created_at,mime_type').in('log_id',ids).limit(1000);
   if(r.error)throw r.error;shiftEvidence.push(...(r.data||[]));
  }
  const logMap=new Map(shiftLogs.map(x=>[x.id,x]));
  const rows=[];
  for(const p of rack.data||[])rows.push({id:'rack:'+p.id,kind:'rack',type:'Sisir Harga',title:'Rak '+(rackNames.get(p.assignment_id)||'Kode rak tidak diketahui'),
   userId:p.user_id,name:photoReportPicName(p.user_id),shift:p.shift_number,bucket:'shift-extra-evidence',path:p.object_path,
   capturedAt:p.client_captured_at,receivedAt:p.server_received_at||p.created_at});
  for(const p of [...(maps.data||[]),...(mapExtras.data||[])])rows.push({id:'map:'+p.id,kind:'map',type:'Map Do It',title:p.rack_note||'Foto display',
   userId:p.user_id,name:photoReportPicName(p.user_id),shift:p.shift_number,bucket:'shift-extra-evidence',path:p.object_path,
   capturedAt:p.client_captured_at,receivedAt:p.server_received_at||p.created_at});
  for(const p of shiftEvidence){const l=logMap.get(p.log_id);if(!l)continue;if(!String(p.mime_type||'').startsWith('image/'))continue;
   rows.push({id:'shift:'+p.id,kind:'shift',type:'Checklist Shift',title:(l.item_key||'Tugas').replace(/[-_]/g,' '),
   userId:p.uploaded_by,name:photoReportPicName(p.uploaded_by),shift:l.shift_number,bucket:'shift-evidence',path:p.object_path,
   capturedAt:p.client_captured_at,receivedAt:p.server_received_at||p.created_at});
  }
  // Bukti tugas umum disimpan di bucket privat terpisah; hanya cari tugas yang dapat dilihat akun saat ini.
  const allowedTaskIds=state.tasks.filter(t=>t.workspace_id===wid).map(t=>t.id);
  const titleByTask=new Map(state.tasks.map(t=>[t.id,t.title]));
  for(let i=0;i<allowedTaskIds.length;i+=75){
   const ids=allowedTaskIds.slice(i,i+75);
   const r=await db.from('task_evidence').select('id,task_id,uploaded_by,object_path,mime_type,client_captured_at,created_at').in('task_id',ids).order('created_at',{ascending:false}).limit(1000);
   if(r.error)throw r.error;
   for(const p of r.data||[]){
    if(!String(p.mime_type||'').startsWith('image/'))continue;
    const captured=p.client_captured_at||p.created_at;
    if(!captured||!Number.isFinite(new Date(captured).getTime()))continue;
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(captured)).map(x=>[x.type,x.value]));
    if(`${parts.year}-${parts.month}-${parts.day}`!==day)continue;
    rows.push({id:'task:'+p.id,kind:'task',type:'Tugas Umum',title:titleByTask.get(p.task_id)||'Tugas',
     userId:p.uploaded_by,name:photoReportPicName(p.uploaded_by),shift:0,bucket:'task-evidence',path:p.object_path,
     capturedAt:p.client_captured_at,receivedAt:p.created_at});
   }
  }
  // Admin melihat seluruh pekerjaan; anggota biasa hanya foto yang diunggah sendiri.
  if(!valid())return;
  const visibleRows=isAdmin()?rows:rows.filter(x=>x.userId===owner);
  visibleRows.sort((a,b)=>String(b.receivedAt).localeCompare(String(a.receivedAt)));
  if(!valid()||state.photoReportDate!==day)return;
  state.photoReportItems=visibleRows;state.photoReportLoaded=true;
 }catch(e){if(!valid())return;state.photoReportError='Gagal memuat foto dari cloud: '+errMessage(e);state.photoReportItems=[];state.photoReportLoaded=true;}
 finally{if(valid()){state.photoReportBusy=false;if(state.tab==='reports')render()}}
}
async function openPhotoReportFile(id){
 const item=state.photoReportItems.find(x=>x.id===id);
 if(item)await previewEvidence(item.bucket,item.path,item.title);
}
function photoReportJpeg(blob){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(blob);const image=new Image();
  image.onload=()=>{try{
   const max=1250,ratio=Math.min(1,max/Math.max(image.naturalWidth,image.naturalHeight));
   const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   resolve({data:canvas.toDataURL('image/jpeg',0.74),ratio:canvas.width/canvas.height});
  }catch(e){reject(e)}finally{URL.revokeObjectURL(url)}};
  image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Format gambar tidak terbaca'));};image.src=url;
 });
}
async function exportPhotoReportPdf(){
 await local.library('jspdf');
 if(!isAdmin())throw new Error('Laporan PDF khusus Admin Tim');
 if(state.mode!=='cloud')throw new Error('Laporan PDF hanya dapat diunduh dari mode cloud');
 const photos=photoReportFiltered();if(!photos.length)throw new Error('Tidak ada foto untuk filter ini.');
 if(photos.length>100)throw new Error('Terlalu banyak foto untuk satu PDF di HP. Pilih satu shift atau PIC terlebih dahulu (maksimum 100 foto).');
 if(!window.jspdf?.jsPDF)throw new Error('Pembuat PDF belum termuat. Pastikan HP memiliki koneksi internet dan refresh aplikasi.');
 const {jsPDF}=window.jspdf;const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 const w=210,h=297,margin=15;
 pdf.setFillColor(25,38,62);pdf.rect(0,0,w,50,'F');pdf.setTextColor(255);pdf.setFont('helvetica','bold');pdf.setFontSize(18);pdf.text('TASKMATE | GALERI FOTO PEKERJAAN',margin,26);
 pdf.setFontSize(10);pdf.setTextColor(56,70,86);pdf.text('Tim: '+(state.workspace?.name||'-'),margin,66);
 pdf.text('Tanggal kerja: '+state.photoReportDate,margin,74);
 pdf.text('Shift: '+(state.photoReportShift==='all'?'Semua':state.photoReportShift),margin,82);
 pdf.text('PIC: '+(state.photoReportPic==='all'?'Semua':photoReportPicName(state.photoReportPic)),margin,90);
 pdf.text('Foto tercatat: '+photos.length,margin,98);
 pdf.text('Dibuat: '+photoReportClock(new Date().toISOString()),margin,106);
 pdf.setFontSize(10);pdf.setTextColor(100);pdf.text('Sumber: Supabase Storage privat + catatan database TaskMate.',margin,118);
 pdf.setFontSize(9);pdf.text('Waktu HP pada foto perlu dibandingkan dengan waktu diterima server.',margin,125);
 let no=0,fail=0;
 for(const item of photos){
  no++;pdf.addPage();pdf.setFillColor(25,38,62);pdf.rect(0,0,w,20,'F');pdf.setTextColor(255);pdf.setFontSize(10);pdf.setFont('helvetica','bold');pdf.text('FOTO BUKTI '+no+' / '+photos.length,margin,13);
  pdf.setTextColor(38,51,67);pdf.setFont('helvetica','bold');pdf.setFontSize(14);pdf.text(pdf.splitTextToSize(item.title,180),margin,32);
  pdf.setFont('helvetica','normal');pdf.setFontSize(9);
  pdf.text('Jenis: '+item.type+(item.shift?' | Shift '+item.shift:''),margin,47);
  pdf.text('PIC: '+item.name,margin,54);
  pdf.text('Diambil: '+photoReportClock(item.capturedAt),margin,61);
  pdf.text('Diterima server: '+photoReportClock(item.receivedAt),margin,68);
  let imageY=82;
  try{
   const file=await evidenceBlob(item.bucket,item.path);
   const jpg=await photoReportJpeg(file);
   const maxW=180,maxH=195;
   let iw=maxW,ih=iw/jpg.ratio;
   if(ih>maxH){ih=maxH;iw=ih*jpg.ratio}
   pdf.addImage(jpg.data,'JPEG',(w-iw)/2,imageY,iw,ih,undefined,'FAST');
  }catch(e){fail++;pdf.setTextColor(190,64,64);pdf.text('Foto gagal dimuat dari Storage saat membuat PDF: '+String(errMessage(e)).slice(0,80),margin,90);}
  pdf.setTextColor(123);pdf.setFontSize(8);pdf.text('Laporan internal - jangan sebarkan tanpa izin.',margin,286);
 }
 const filename='TaskMate_Galeri_Foto_'+state.photoReportDate+'.pdf';
 pdf.save(filename);notify('PDF '+photos.length+' foto dibuat'+(fail?' · '+fail+' gambar gagal dimuat':'')+'.');
}

function teamPage(){
 if(!isAdmin())return '';
 return `<section class="panel tm-retail-panel"><div class="section-header"><div><h2>Manajemen karyawan</h2><p>Kelola akun dan hubungkan NIK dengan jadwal serta PIC rak.</p></div><button class="btn primary" data-action="employee-new">Tambah karyawan</button></div>
 <div class="tm-retail-grid"><label class="tm-retail-field">Cari nama atau NIK<input class="field" id="employee-query" value="${esc(state.employeeQuery||'')}" placeholder="Cari karyawan"></label><label class="tm-retail-field">Impor akun Excel<input class="field" id="employee-excel" type="file" accept=".xlsx,.xls"><small>Gunakan kolom NIK dan Nama. Format NIK sebagai teks.</small></label></div>
 <div id="employee-list">${employeeList()}</div></section>${presencePanel()}`;
}
function settingsPage(){
 return `<section class="panel tm-retail-panel"><h2>Akun</h2><div class="tm-retail-row"><div><strong>${esc(currentUserName())}</strong><small>NIK ${esc(state.gate?.nik)} · ${isAdmin()?'Admin':'Karyawan'}</small></div><div class="tm-retail-actions"><button class="btn outline sm" data-action="open-password">Ganti password</button><button class="btn danger sm" data-action="logout">Keluar</button></div></div><div class="tm-retail-row"><div><strong>Pengingat pekerjaan</strong><small>Aktifkan izin untuk menerima notifikasi jadwal dan pekerjaan tertunda.</small></div><button class="btn outline sm" data-action="notifications">Aktifkan</button></div><div class="tm-retail-row"><div><strong>Sinkronisasi</strong><small>${state.lastSync?'Terakhir '+esc(niceTime(state.lastSync)):'Belum disinkronkan'}</small></div><button class="btn outline sm" data-action="sync">Sinkronkan</button></div></section>${queuePanel()}${personalThemePicker()}`;
}
function authPage(){
 return retailAuth('Masuk ke TaskMate','Masukkan NIK dan password yang diberikan Admin.',`<form id="auth-form" class="tm-retail-grid"><label class="tm-retail-field">NIK<input class="field" name="nik" autocomplete="username" inputmode="numeric" maxlength="30" pattern="[0-9]{1,30}" required></label>${passwordInput('password','Password','current-password')}<button class="btn primary block" type="submit">Masuk</button></form><p class="small muted">Lupa password? Hubungi Admin toko untuk reset akun.</p>`);
}
function noWorkspacePage(){
 return retailAuth(state.gate&&!state.gate.active?'Akun nonaktif':'Akses tim belum tersedia','Hubungi Admin toko untuk memeriksa akun atau penugasan.',`<div class="tm-retail-actions"><button class="btn outline" data-action="refresh-requests">Periksa akses</button><button class="btn danger" data-action="logout">Keluar</button></div>`);
}
function render(){
 applyPersonalTheme();
 let html;
 if(state.mode==='cloud'&&!state.user)html=authPage();
 else if(state.gate?.mustChange&&state.gate?.active)html=changePasswordPage();
 else if(!state.workspace)html=noWorkspacePage();
 else{if(state.tab==='team'&&!isAdmin())state.tab='home';html=shell(({home:retailDashboard,shift:shiftPage,tasks:tasksPage,reports:reportsPage,team:teamPage,settings:settingsPage})[state.tab]());}
 for(const el of document.querySelectorAll('[data-taskmate-inner-scroll]')){
  const key=el.dataset.taskmateScrollScope||`${state.shiftDate}:${state.shiftNumber}:${el.dataset.taskmateInnerScroll}`;
  tmInnerScrollMemory.set(key,el.scrollTop);
 }
 $('#app').innerHTML=html+(state.modal?modalHtml():'');
 repaintQueue();
 for(const el of document.querySelectorAll('[data-taskmate-inner-scroll]')){
  const key=el.dataset.taskmateScrollScope||`${state.shiftDate}:${state.shiftNumber}:${el.dataset.taskmateInnerScroll}`;
  if(tmInnerScrollMemory.has(key))el.scrollTop=tmInnerScrollMemory.get(key);
 }
 if(state.mode==='cloud'&&navigator.onLine&&state.workspace){tmHydratePhotoGrid();}
}

// v31 Foto Grid. Foto asli tetap di bucket privat; gambar grid dibuat sementara di HP.
function tmPhotoGroup(kind,groupId){
 if(kind==='task')return state.evidence.filter(p=>p.task_id===groupId);
 if(kind==='shift')return shiftProofList(shiftLog(groupId));
 if(kind==='rack')return rackPhotosFor(groupId);
 if(kind==='map')return mapPhotosFor(groupId);
 return [];
}
function tmPhotoBucket(kind){return kind==='task'?'task-evidence':kind==='shift'?'shift-evidence':'shift-extra-evidence'}
function tmPhotoGrid(kind,groupId,photos,title='Foto bukti'){
 const images=photos.filter(p=>p.mime_type?.startsWith('image/'));
 const other=photos.filter(p=>!p.mime_type?.startsWith('image/'));
 if(!photos.length)return '<p class="tm-photo-empty">Belum ada foto. Gunakan tombol Kamera untuk menambahkan bukti.</p>';
 return `<div class="tm-photo-head"><strong>🖼 Galeri foto · ${images.length} gambar</strong>${images.length?`<button type="button" class="btn soft sm tm-grid-download" data-action="tm-collage" data-kind="${esc(kind)}" data-id="${esc(groupId)}">▦ Jadikan Foto Grid</button>`:''}</div>
 <div class="tm-photo-grid">${images.map((x,i)=>`<button type="button" class="tm-photo-tile" data-action="tm-photo-open" data-kind="${esc(kind)}" data-id="${esc(x.id)}" title="Lihat foto ${i+1}"><div class="tm-photo-image">${x.data_url?`<img src="${x.data_url}" alt="Foto bukti ${i+1}" loading="lazy">`:`<span data-tm-photo-thumb="${esc(kind)}:${esc(x.id)}">📷</span>`}</div><span class="tm-photo-number">${i+1}</span><small>Foto ${i+1} · ${esc(x.client_captured_at?niceTime(x.client_captured_at):'Tersimpan')}</small></button>`).join('')}
 ${other.map(x=>`<button type="button" class="tm-photo-tile" data-action="tm-photo-open" data-kind="${esc(kind)}" data-id="${esc(x.id)}"><div class="tm-photo-image">📄</div><small>${esc(x.file_name)}</small></button>`).join('')}</div><p class="tm-photo-note">Ketuk foto untuk melihat ukuran penuh. Foto Grid menggabungkan semua gambar di atas menjadi JPG yang dapat dibagikan; foto asli tidak dihapus.</p>`;
}
function tmHydratePhotoGrid(){
 thumbObserver?.disconnect();
 if(!navigator.onLine||!state.workspace||state.offlineSnapshot)return;
 const elements=[...document.querySelectorAll('[data-tm-photo-thumb],[data-gallery-thumb]')];
 if(typeof IntersectionObserver!=='function'){for(const node of elements.slice(0,10))loadThumb(node);return}
 thumbObserver=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){thumbObserver.unobserve(entry.target);loadThumb(entry.target)}
 },{rootMargin:'100px'});
 for(const node of elements)thumbObserver.observe(node);
}
async function loadThumb(node){
 if(!node.isConnected||!state.user)return;
 const owner=state.user.id;
 let bucket,path;
 if(node.dataset.galleryThumb){
  const item=state.photoReportItems.find(x=>x.id===node.dataset.galleryThumb);
  bucket=item?.bucket;path=item?.path;
 }else{
  const [kind,id]=node.dataset.tmPhotoThumb.split(':');
  const photos={task:state.evidence,shift:state.shiftProofs,rack:state.rackPhotos,map:state.mapPhotos}[kind];
  bucket=tmPhotoBucket(kind);path=photos?.find(x=>x.id===id)?.object_path;
 }
 if(!path)return;
 const key=bucket+':'+path;
 try{
  let data=thumbCache.get(key);
  if(!data){
   data=evidenceBlob(bucket,path).then(async blob=>{
    if(typeof createImageBitmap==='function'){
     try{
      const bitmap=await createImageBitmap(blob);
      try{
       const ratio=Math.min(1,420/Math.max(bitmap.width,bitmap.height)), canvas=document.createElement('canvas');
       canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
       canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
       return await new Promise(resolve=>canvas.toBlob(value=>resolve(value||blob),'image/jpeg',.78));
      }finally{bitmap.close()}
     }catch{}
    }
    return blob;
   });
   if(thumbCache.size>=24)thumbCache.delete(thumbCache.keys().next().value);
   thumbCache.set(key,data);
  }
  const blob=await data;
  if(state.user?.id!==owner||!node.isConnected)return;
  const url=URL.createObjectURL(blob),img=document.createElement('img');
  img.alt='Bukti foto';img.decoding='async';
  img.onload=img.onerror=()=>URL.revokeObjectURL(url);
  img.src=url;node.replaceWith(img);
 }catch{thumbCache.delete(key);if(node.isConnected)node.textContent='Foto belum dapat dimuat';}
}
async function evidenceBlob(bucket,path){
 if(!state.gate?.active||state.gate.mustChange||!navigator.onLine)throw Error('Sambungkan internet untuk membuka bukti.');
 const owner=state.user.id;
 const {data,error}=await state.db.storage.from(bucket).download(path);
 if(error)throw error;
 if(state.user?.id!==owner||!state.gate?.active||state.gate.mustChange)throw Error('Sesi berubah.');
 return data;
}
async function previewEvidence(bucket,path,title){
 const blob=await evidenceBlob(bucket,path);
 if(blob.type==='application/pdf'||path.endsWith('.pdf')){downloadRetail(blob,title||'TaskMate-bukti.pdf');return;}
 if(previewUrl)URL.revokeObjectURL(previewUrl);
 previewUrl=URL.createObjectURL(blob);
 state.modal={type:'evidence-preview',title,back:state.modal?.type==='detail'?state.modal:null};
 render();
}
function evidencePreviewModal(){
 return modalFrame(state.modal.title||'Foto bukti','',`<img class="tm-evidence-preview" src="${esc(previewUrl)}" alt="Foto bukti">`);
}
async function tmOpenPhoto(kind,id){
 if(kind==='task')return openProof(id);
 if(kind==='shift')return openShiftProof(id);
 if(kind==='rack'||kind==='map')return openExtraProof(kind,id);
 throw new Error('Jenis foto tidak dikenal.');
}
async function tmLoadCollageImage(kind,p){
 let blob;
 if(state.mode==='demo'&&p.data_url){const response=await fetch(p.data_url);blob=await response.blob()}
 else{
  if(!p.object_path)throw new Error('Foto tidak memiliki lokasi file');
  const {data,error}=await state.db.storage.from(tmPhotoBucket(kind)).download(p.object_path);
  if(error)throw error;blob=data;
 }
 const url=URL.createObjectURL(blob);
 try{return await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Ada foto yang tidak bisa dibaca'));image.src=url})}
 finally{ /* URL dilepas setelah gambar selesai digunakan oleh browser. */ setTimeout(()=>URL.revokeObjectURL(url),60000)}
}
async function tmExportCollage(kind,groupId,button){
 const photos=tmPhotoGroup(kind,groupId).filter(p=>p.mime_type?.startsWith('image/'));
 if(!photos.length)throw new Error('Belum ada foto yang bisa dijadikan grid.');
 if(button){button.disabled=true;button.textContent='Membuat grid…'}
 try{
  const pageSize=16,totalPages=Math.ceil(photos.length/pageSize);
  for(let page=0;page<totalPages;page++){
   const slice=photos.slice(page*pageSize,(page+1)*pageSize),cols=slice.length===1?1:slice.length<=4?2:4,rows=Math.ceil(slice.length/cols);
   const cellW=690,cellH=605,gap=18,margin=32,header=125;
   const cv=document.createElement('canvas');cv.width=cols*cellW+(cols+1)*gap;cv.height=header+rows*cellH+(rows+1)*gap+24;
   const ctx=cv.getContext('2d');if(!ctx)throw new Error('Canvas tidak tersedia di browser ini');
   ctx.fillStyle='#182333';ctx.fillRect(0,0,cv.width,cv.height);
   ctx.fillStyle='#fff';ctx.font='bold 36px system-ui';ctx.fillText('TaskMate · Foto Grid',margin,53);
   ctx.fillStyle='#bdcbe0';ctx.font='24px system-ui';ctx.fillText(`${kind.toUpperCase()} · ${cleanShiftDate()} · ${slice.length} foto${totalPages>1?' · halaman '+(page+1)+'/'+totalPages:''}`,margin,91);
   for(let i=0;i<slice.length;i++){
    const p=slice[i],col=i%cols,row=Math.floor(i/cols),x=gap+col*(cellW+gap),y=header+gap+row*(cellH+gap);
    ctx.fillStyle='#f6f7fb';ctx.fillRect(x,y,cellW,cellH);ctx.fillStyle='#1c293a';ctx.font='bold 20px system-ui';ctx.fillText('FOTO '+(page*pageSize+i+1),x+16,y+cellH-42);
    ctx.font='17px system-ui';ctx.fillText(p.client_captured_at?niceTime(p.client_captured_at):'Bukti tersimpan',x+16,y+cellH-18);
    const image=await tmLoadCollageImage(kind,p);const boxW=cellW-26,boxH=cellH-87,scale=Math.min(boxW/image.naturalWidth,boxH/image.naturalHeight);
    const w=Math.max(1,image.naturalWidth*scale),h=Math.max(1,image.naturalHeight*scale);
    ctx.drawImage(image,x+(cellW-w)/2,y+12+(boxH-h)/2,w,h);
   }
   const blob=await new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(new Error('Gagal membuat JPG grid')),'image/jpeg',.88));
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`TaskMate-Foto-Grid-${kind}-${cleanShiftDate()}${totalPages>1?'-'+(page+1):''}.jpg`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
  }
  notify(`Foto Grid siap · ${photos.length} foto${totalPages>1?' · '+totalPages+' file':''}.`);
 }finally{if(button){button.disabled=false;button.textContent='▦ Jadikan Foto Grid'}}
}
function modalFrame(title,subtitle,body,footer=''){return `<div class="modal-scrim" data-action="close-overlay"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><div><h2>${esc(title)}</h2><p>${esc(subtitle)}</p></div><button type="button" class="icon-btn" aria-label="Tutup" data-action="close-modal">✕</button></div><div class="modal-body">${body}</div>${footer?`<div class="modal-footer">${footer}</div>`:''}</div></div>`}
function taskForm(t=null){
 const isEdit=!!t;
 const opts=state.members.filter(m=>m.status==='approved'||state.mode==='demo').map(m=>`<option value="${esc(m.user_id)}" ${(t?.assignee_id||state.user.id)===m.user_id?'selected':''}>${esc(memberName(m.user_id))}</option>`).join('');
 const body=`<form id="task-form"><div class="form-grp"><label>Nama pekerjaan *</label><input class="field" name="title" maxlength="200" minlength="2" required placeholder="Contoh: Checklist kebersihan area" value="${esc(t?.title||'')}"></div><div class="form-grp"><label>Deskripsi / instruksi</label><textarea class="field" name="description" placeholder="Jelaskan apa yang perlu dikerjakan…">${esc(t?.description||'')}</textarea></div><div class="form-grid"><div class="form-grp"><label>Penanggung jawab</label><select class="field" name="assignee_id"><option value="">Belum ditugaskan</option>${opts}</select></div><div class="form-grp"><label>Prioritas</label><select class="field" name="priority">${[['low','Rendah'],['normal','Sedang'],['high','Tinggi']].map(([v,n])=>`<option value="${v}" ${(t?.priority||'normal')===v?'selected':''}>${n}</option>`).join('')}</select></div><div class="form-grp"><label>Batas waktu / reminder</label><input class="field" type="datetime-local" name="due_at" value="${t?.due_at?esc(dateLocal(t.due_at)):esc(dateLocal(getIso(1)))}"></div><div class="form-grp"><label>Kategori pekerjaan</label><input class="field" name="category" maxlength="60" value="${esc(t?.category||'Operasional')}" placeholder="Operasional"></div></div><label class="checkline"><input type="checkbox" name="evidence_required" ${t?.evidence_required?'checked':''}><span>Wajib upload bukti sebelum tugas selesai</span></label><div class="status-bar" style="justify-content:flex-end"><button class="btn ghost" type="button" data-action="close-modal">Batal</button><button class="btn primary" type="submit">${isEdit?'Simpan perubahan':'＋ Buat tugas'}</button></div></form>`;
 return modalFrame(isEdit?'Edit pekerjaan':'Tambah pekerjaan baru',isEdit?'Perbarui informasi dan deadline tugas':'Atur tugas dan tugaskan kepada anggota tim',body);
}
function taskDetail(id){
 const t=state.tasks.find(x=>x.id===id);if(!t)return modalFrame('Tugas tidak ditemukan','', '<p>Tugas sudah dihapus. Tutup jendela ini.</p>');
 const checks=taskChecks(id),proofs=taskProofs(id),p=progress(t),canFinish=!checks.some(x=>!x.is_checked)&&(!t.evidence_required||proofs.length>0);
 const body=`<div class="detail-grid"><div class="detail-cell"><span>Penanggung jawab</span><b>${esc(memberName(t.assignee_id))}</b></div><div class="detail-cell"><span>Status</span><b>${statusNames[t.status]}</b></div><div class="detail-cell"><span>Deadline</span><b style="color:${overdue(t)?'#d95664':'inherit'}">${esc(niceTime(t.due_at))}</b></div><div class="detail-cell"><span>Prioritas</span><b>${priorityNames[t.priority]} · ${esc(t.category)}</b></div></div>${t.description?`<p class="description">${esc(t.description)}</p>`:''}<div class="detail-head"><h3>Checklist pekerjaan <span class="muted small">(${checks.filter(x=>x.is_checked).length}/${checks.length})</span></h3><b class="small" style="color:#4677df">${p}%</b></div><div class="progress-line" style="width:100%;height:8px;margin-bottom:13px"><b style="width:${p}%"></b></div>${checks.map(c=>`<label class="detail-check ${c.is_checked?'checked':''}"><input type="checkbox" data-action="toggle-check" data-id="${esc(c.id)}" ${c.is_checked?'checked':''}><span style="flex:1">${esc(c.title)}</span>${c.is_checked?'<small>✓</small>':''}<button class="icon-btn" style="width:26px;height:26px;font-size:12px" title="Hapus checklist" type="button" data-action="delete-check" data-id="${esc(c.id)}" ${isAdmin()?'':'hidden'}>✕</button></label>`).join('')}${!checks.length?`<p class="small muted" style="margin-bottom:10px">Tambahkan langkah pekerjaan agar bisa dicentang satu per satu.</p>`:''}<form id="add-check" class="add-inline" ${isAdmin()?'':'hidden'}><input class="field" name="title" required maxlength="200" placeholder="＋ Tambah item checklist"><button class="btn soft" type="submit">Tambah</button></form><div class="detail-head" style="margin-top:25px"><h3>Foto / bukti pengerjaan <span class="muted small">(${proofs.length})</span></h3></div>${tmPhotoGrid('task',id,proofs,t.title)}<button type="button" class="upload-zone" data-action="camera-open" data-kind="task" data-id="${esc(id)}" style="width:100%">📷 &nbsp; Tambah foto bukti · hingga 10 sekaligus</button><label class="upload-zone" style="display:block;margin-top:8px">📄 &nbsp; Lampiran PDF (bukan foto bukti)<input type="file" data-action="upload-proof" data-task="${esc(id)}" accept="application/pdf"></label>${t.evidence_required?'<p class="small" style="margin-top:9px;color:#ca7a1f">⚠ Tugas ini wajib memiliki minimal satu bukti.</p>':''}<div class="status-bar"><button class="btn ghost sm" data-action="edit-task" data-id="${esc(id)}" ${isAdmin()?'':'hidden'}>✎ Edit tugas</button>${canDelete(t)&&proofs.length===0?`<button class="btn danger sm" data-action="delete-task" data-id="${esc(id)}">Hapus</button>`:''}<span style="flex:1"></span>${t.status==='todo'?`<button class="btn soft sm" data-action="status" data-status="doing" data-id="${esc(id)}">Mulai tugas</button>`:''}${t.status==='done'?`<button class="btn outline sm" data-action="status" data-status="doing" data-id="${esc(id)}">Buka kembali</button>`:`<button class="btn primary sm" ${canFinish?'':'disabled title="Lengkapi checklist dan bukti terlebih dahulu"'} data-action="status" data-status="done" data-id="${esc(id)}">✓ Tandai selesai</button>`}</div>${!canFinish&&t.status!=='done'?`<p class="small muted" style="margin-top:9px">Selesaikan semua checklist ${t.evidence_required?'dan upload minimal satu bukti ':''}sebelum menandai selesai.</p>`:''}`;
 return modalFrame(t.title,`Dibuat ${nice(t.created_at)} · ${esc(memberName(t.created_by))}`,body);
}



function modalHtml(){if(!state.modal)return '';if(state.modal.type==='evidence-preview')return evidencePreviewModal();if(state.modal.type==='employee')return employeeForm(getProfile(state.modal.id));if(state.modal.type==='credentials')return credentialsModal();if(state.modal.type==='password')return passwordModal();if(state.modal.type==='task')return taskForm(state.modal.id?state.tasks.find(t=>t.id===state.modal.id):null);if(state.modal.type==='detail')return taskDetail(state.modal.id);if(state.modal.type==='shift-point')return shiftPointForm(state.modal.id||null);return ''}
function modal(type,id){state.modal={type,id};render()}
function closeModal(){
 const back=state.modal?.back||null;
 if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;}
 state.modal=back;state.credentials=null;render();
}
async function afterMutation(){await refreshCloud()}
async function saveTask(form){
 if(!isAdmin())throw Error('Akses Admin diperlukan.');
 const data=new FormData(form), edit=!!state.modal?.id;
 const existing=state.tasks.find(t=>t.id===state.modal?.id);
 const title=String(data.get('title')||'').trim();
 if(title.length<2)throw Error('Nama tugas minimal 2 karakter.');
 const payload={
  target:existing?.id||crypto.randomUUID(),edit,version:existing?.updated_at||null,title,label:title,
  description:String(data.get('description')||'').trim(),category:String(data.get('category')||'Operasional').trim()||'Operasional',
  priority:data.get('priority'),assignee_id:data.get('assignee_id')||null,
  due_at:data.get('due_at')?new Date(data.get('due_at')+ '+07:00').toISOString():null,evidence_required:data.get('evidence_required')==='on',
 };
 await queueOperation('task-save',payload);
 closeModal();notify('Tugas masuk antrean sinkronisasi.');
}
async function addCheck(form){const title=String(new FormData(form).get('title')||'').trim();if(!title)return;const tid=state.modal?.id;
 const item={task_id:tid,title,position:taskChecks(tid).length+1,is_checked:false};
 if(state.mode==='demo')state.checks.push({id:uid(),...item});else{const {error}=await state.db.from('task_checklists').insert(item);if(error)throw error}
 await afterMutation();notify('Checklist ditambahkan');
}
async function toggleCheck(id,checked){
 const item=state.checks.find(x=>x.id===id);
 if(!item)return;
 await queueOperation('task-check',{target:id,checked,version:item.updated_at,label:item.title});
 render();notify('Checklist masuk antrean sinkronisasi.');
}
async function deleteCheck(id){if(state.mode==='demo')state.checks=state.checks.filter(c=>c.id!==id);else{const {error}=await state.db.from('task_checklists').delete().eq('id',id);if(error)throw error}await afterMutation()}
async function updateStatus(id,status){
 const task=state.tasks.find(x=>x.id===id);
 if(!task||!Object.hasOwn(statusNames,status))return;
 await queueOperation('task-status',{target:id,status,version:task.updated_at,label:task.title});
 notify('Status masuk antrean sinkronisasi.');
}
async function deleteTask(id){const t=state.tasks.find(x=>x.id===id);if(!t||!canDelete(t))return;if(taskProofs(id).length){notify('Tugas dengan bukti tidak bisa dihapus dari aplikasi.',true);return}if(!confirm('Hapus tugas ini beserta semua checklist-nya?'))return;
 if(state.mode==='demo'){state.tasks=state.tasks.filter(x=>x.id!==id);state.checks=state.checks.filter(x=>x.task_id!==id)}else{const {error}=await state.db.from('tasks').delete().eq('id',id);if(error)throw error}
 state.modal=null;await afterMutation();notify('Tugas dihapus');
}

function stampDateTimeParts(now=new Date()){
 const fields=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
 return {date:fields.year+'-'+fields.month+'-'+fields.day,time:fields.hour+':'+fields.minute+':'+fields.second};
}
function shiftItemTitle(key,s=state.shiftNumber){
 for(const area of shiftAreasFor(s)){for(const item of area.items){if(item[0]===key)return item[1];}}
 return key;
}
function buildWatermarkMeta(meta={}){
 const now=meta.now instanceof Date?meta.now:new Date();
 const parts=stampDateTimeParts(now);
 const userName=meta.userName||currentUserName();
 const shiftInfo=meta.shiftNumber?`Shift ${meta.shiftNumber}`:'';
 const item=meta.itemLabel||meta.rackName||'';
 const area=meta.areaLabel||'';
 const line1='TASKMATE • BUKTI PEKERJAAN';
 const line2=`${parts.date} ${parts.time} • ${userName}${shiftInfo?` • ${shiftInfo}`:''}`;
 const line3=[item,area].filter(Boolean).join(' • ');
 return {line1,line2,line3,date:parts.date,time:parts.time,stampedAt:now.toISOString()};
}
function watermarkedImage(file,meta={}){return new Promise((resolve,reject)=>{
 const fileUrl=URL.createObjectURL(file);
 const im=new Image();
  im.onload=()=>{
   URL.revokeObjectURL(fileUrl);
   try{
    const max=meta.maxDim||1600,scale=Math.min(1,max/Math.max(im.width,im.height));
    const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));
    const ctx=c.getContext('2d');ctx.drawImage(im,0,0,c.width,c.height);
    const wm=buildWatermarkMeta(meta),lines=[wm.line1,wm.line2,wm.line3].filter(Boolean);
    const base=Math.max(14,Math.round(c.width*0.018));
    const lineH=Math.round(base*1.35),pad=Math.round(base*.75),margin=Math.round(base*.7);
    ctx.font=`700 ${base}px DM Sans, Arial, sans-serif`;
    const widest=Math.max(...lines.map(line=>ctx.measureText(line).width),0);
    const boxW=Math.min(c.width-margin*2,Math.round(widest+pad*2));
    const boxH=Math.round(lines.length*lineH+pad*2);
    const x=margin,y=c.height-boxH-margin;
    ctx.fillStyle='rgba(10,20,36,.72)';ctx.fillRect(x,y,boxW,boxH);
    ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,boxW-1,boxH-1);
    ctx.fillStyle='#ffffff';
    lines.forEach((line,i)=>{ctx.fillText(line,x+pad,y+pad+base+i*lineH)});
    c.toBlob(blob=>{
      if(!blob){reject(new Error('Gagal membuat watermark foto.'));return}
      resolve({blob,mimeType:'image/jpeg',fileName:(file.name||'foto').replace(/\.[a-zA-Z0-9]+$/,'')+'-wm.jpg',watermark:wm});
    },'image/jpeg',0.82);
   }catch(err){reject(err)}
  };
  im.onerror=()=>{URL.revokeObjectURL(fileUrl);reject(new Error('Foto tidak bisa dibaca untuk diberi timestamp.'))};
  im.src=fileUrl;
})}


// TaskMate v7: foto bukti melalui getUserMedia, BUKAN galeri / input type=file.
// Tetap tidak dapat memberikan bukti kriptografis bahwa kamera fisik tidak disimulasikan.
// TaskMate v1.37 — satu sesi kamera, banyak foto (maksimum 10) dengan waktu per jepretan.
let activeCamera=null;
const TM_MULTI_CAMERA_MAX=10;
function tmCamCount(ss=activeCamera){return (ss?.photos?.length||0)+(ss?.photo?1:0)}
function tmCamQueueUI(){
 const ss=activeCamera,wrap=document.getElementById('tmcam-queue');if(!ss||!wrap)return;
 const n=ss.photos.length,full=tmCamCount(ss)>=TM_MULTI_CAMERA_MAX;
 wrap.innerHTML=`<div class="tmcam-queue-header"><strong>📷 Antrean foto: ${n}/${TM_MULTI_CAMERA_MAX}</strong><small>Foto hanya dikirim setelah menekan Simpan Semua.</small></div>`+
  (n?`<div class="tmcam-queue-items">${ss.photos.map((x,i)=>`<div class="tmcam-queue-item"><img src="${x.url}" alt="Foto ${i+1} dalam antrean"><button type="button" data-cam="remove" data-index="${i}" aria-label="Hapus foto ${i+1}" title="Hapus foto">✕</button><small>${i+1} · ${esc(niceTime(x.at))}</small></div>`).join('')}</div>`:'<p class="tmcam-queue-empty">Belum ada foto dalam antrean.</p>');
 const send=document.querySelector('[data-cam="send"]');if(send){send.hidden=!tmCamCount(ss);send.textContent='✓ Simpan Semua ('+tmCamCount(ss)+')';send.disabled=ss.busy}
 const snap=document.querySelector('[data-cam="snap"]');if(snap){snap.disabled=ss.busy||full||!ss.stream}
 const add=document.querySelector('[data-cam="queue-add"]');if(add)add.disabled=ss.busy||full;
 const help=document.getElementById('tmcam-help');if(full&&help)help.textContent='Batas 10 foto tercapai. Simpan semua atau hapus foto antrean sebelum mengambil lagi.';
}
async function tmCamAddToQueue(){
 const ss=activeCamera;if(!ss?.photo||!ss.capturedAt||ss.busy)return;
 if(tmCamCount(ss)>TM_MULTI_CAMERA_MAX)throw Error('Maksimal 10 foto dalam satu sesi.');
 const file=ss.kind==='rack'?await cameraCroppedFile():ss.photo;
 const url=URL.createObjectURL(file);
 ss.photos.push({file,at:new Date(ss.capturedAt.getTime()),url});
 await resetCamera();tmCamQueueUI();
}
function tmCamRemove(index){
 const ss=activeCamera;if(!ss||ss.busy)return;
 const [item]=ss.photos.splice(index,1);if(item)URL.revokeObjectURL(item.url);
 tmCamQueueUI();
}

function stopCameraStream(){
 if(activeCamera?.stream){activeCamera.stream.getTracks().forEach(t=>t.stop());activeCamera.stream=null}
}
function closeCamera(){
 stopCameraStream();if(activeCamera?.imageUrl)URL.revokeObjectURL(activeCamera.imageUrl);for(const x of activeCamera?.photos||[])URL.revokeObjectURL(x.url);
 document.getElementById('taskmate-camera-layer')?.remove();
 activeCamera=null;document.body.classList.remove('tmcam-open');
}
function cameraText(kind,id){
 if(kind==='rack'){const r=state.rackAssignments.find(x=>x.id===id);return `Sisir harga • Rak ${r?.rack_name||''}`}
 if(kind==='map')return `Map Do It • ${memberName(id)}`;
 if(kind==='shift')return `Shift ${state.shiftNumber} • ${shiftItemTitle(id)}`;
 const task=state.tasks.find(t=>t.id===id);return `Tugas • ${task?.title||''}`;
}
function cameraError(message){
 const e=document.getElementById('tmcam-error');
 if(e){e.textContent=message;e.hidden=false}
}
function validateCameraTarget(kind,id,noteOverride){
 if(!['rack','map','shift','task'].includes(kind)||!id)throw new Error('Item pekerjaan tidak dikenali.');
 if(kind==='task'){
  if(!state.tasks.some(t=>t.id===id))throw new Error('Tugas tidak ditemukan');return;
 }
 if(!shiftCanCheck())throw new Error('Anda tidak memiliki izin untuk mengunggah bukti shift ini.');
 if(kind==='rack'){
  const r=state.rackAssignments.find(x=>x.id===id&&x.is_active!==false);
  if(!r||!shiftScheduled().some(x=>x.user_id===r.user_id))throw new Error('Rak ini tidak terjadwal pada shift.');
  if(state.mode==='cloud'&&!isAdmin()&&state.user?.id!==r.user_id)throw new Error('Hanya PIC yang boleh memfoto rak.');
 }
 if(kind==='map'){
  if(!shiftScheduled().some(x=>x.user_id===id))throw new Error('Petugas tidak terjadwal pada shift.');
  if(state.mode==='cloud'&&!isAdmin()&&state.user?.id!==id)throw new Error('Hanya petugas bersangkutan yang boleh memfoto.');
  const note=noteOverride?.trim()||(activeCamera?.kind==='map'&&activeCamera.id===id?activeCamera.mapNote:document.querySelector(`[data-map-note="${id}"]`)?.value.trim());
  if(!note||note.length<2)throw new Error('Isi rak yang dikerjakan sebelum membuka kamera.');
 }
 if(kind==='shift'&&!shiftItemsFor(state.shiftNumber).some(x=>x[0]===id))throw new Error('Pekerjaan tidak termasuk dalam shift.');
}
async function openCamera(kind,id,noteOverride){
 validateCameraTarget(kind,id,noteOverride);
 if(activeCamera)closeCamera();
 const chosenShift=state.shiftNumber,chosenDate=cleanShiftDate();
 activeCamera={kind,id,mapNote:kind==='map'?(noteOverride?.trim()||document.querySelector(`[data-map-note="${id}"]`)?.value.trim()):null,shift:chosenShift,workDate:chosenDate,stream:null,photo:null,photos:[],capturedAt:null,crop:null,imageUrl:null,busy:false};
 document.body.classList.add('tmcam-open');
 const overlay=document.createElement('section');overlay.id='taskmate-camera-layer';overlay.className='tmcam-layer';
 overlay.innerHTML=`<div class="tmcam-dialog" role="dialog" aria-modal="true" aria-label="Ambil bukti foto">
  <div class="tmcam-top"><div><b>📷 Kamera multi-foto</b><p>${esc(cameraText(kind,id))}</p></div><button type="button" class="tmcam-close" data-cam="close" aria-label="Tutup">✕</button></div>
  <div class="tmcam-body"><div id="tmcam-video-box" class="tmcam-media"><video id="tmcam-video" autoplay playsinline muted></video></div>
   <div id="tmcam-preview-box" class="tmcam-media" hidden><img id="tmcam-preview" alt="Foto bukti sebelum dikirim"></div>
   <div id="tmcam-crop-box" class="tmcam-media" hidden><canvas id="tmcam-crop" aria-label="Geser dan atur batas rak pada foto"></canvas></div>
   <div id="tmcam-error" class="tmcam-error" hidden></div>
   <p class="tmcam-help" id="tmcam-help">Ambil foto dari kamera. Tambahkan ke antrean, ulangi hingga 10 foto, kemudian Simpan Semua. Tanggal dan jam dicatat untuk tiap foto.</p>
   <div id="tmcam-queue" class="tmcam-queue" aria-live="polite"></div></div>
  <div class="tmcam-actions"><button class="btn outline" type="button" data-cam="close">Batal</button><button class="btn soft" type="button" data-cam="again" hidden>↻ Ambil ulang</button><button class="btn primary" type="button" data-cam="snap" disabled>📸 Ambil foto</button><button class="btn soft" type="button" data-cam="queue-add" hidden>＋ Tambah ke antrean</button><button class="btn primary" type="button" data-cam="send" hidden>✓ Simpan Semua</button></div></div>`;
 document.body.append(overlay);
 overlay.addEventListener('click',async e=>{
  const button=e.target.closest('button[data-cam]');if(!button||!activeCamera?.kind)return;
  try{
   const action=button.dataset.cam;
   if(activeCamera.busy)return;
   if(action==='close'){if(tmCamCount()&&!confirm('Ada foto yang belum disimpan. Buang semua foto antrean?'))return;closeCamera();}
   else if(action==='snap')await snapshotCamera();
   else if(action==='again')await resetCamera();
   else if(action==='send')await submitCameraProof();
   else if(action==='queue-add')await tmCamAddToQueue();
   else if(action==='remove')tmCamRemove(Number(button.dataset.index));
  }catch(err){cameraError(errMessage(err))}
 });
 await startCameraPreview();tmCamQueueUI();
}
async function startCameraPreview(){
 if(!activeCamera)return;
 const btn=document.querySelector('[data-cam="snap"]');
 if(!navigator.mediaDevices?.getUserMedia || !window.isSecureContext){
  cameraError('Kamera browser hanya aktif di HTTPS/localhost. File HTML dari folder Downloads biasanya tidak memiliki izin kamera. Buka aplikasi melalui hosting HTTPS untuk mengambil bukti.');return;
 }
 try{
  const session=activeCamera;const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
  if(activeCamera!==session){stream.getTracks().forEach(t=>t.stop());return}
  session.stream=stream;
  const video=document.getElementById('tmcam-video');
  if(!video){stopCameraStream();return}
  video.srcObject=activeCamera.stream;
  await video.play();
  if(btn)btn.disabled=tmCamCount()>=TM_MULTI_CAMERA_MAX;
 }catch(err){cameraError('Kamera tidak bisa dibuka: '+errMessage(err)+'. Periksa izin kamera di browser. Tidak ada pengganti dari galeri.');stopCameraStream()}
}
function showCameraStep(step){
 const vid=document.getElementById('tmcam-video-box'),prev=document.getElementById('tmcam-preview-box'),crop=document.getElementById('tmcam-crop-box');
 if(vid)vid.hidden=step!=='live';if(prev)prev.hidden=step!=='preview';if(crop)crop.hidden=step!=='crop';
 const sn=document.querySelector('[data-cam="snap"]'),ag=document.querySelector('[data-cam="again"]'),se=document.querySelector('[data-cam="send"]'),add=document.querySelector('[data-cam="queue-add"]');
 if(sn)sn.hidden=step!=='live';if(ag)ag.hidden=step==='live';if(add)add.hidden=step==='live';if(se)se.hidden=!tmCamCount();tmCamQueueUI();
}
async function snapshotCamera(){
 const ss=activeCamera;if(!ss?.stream||ss.busy)return;
 const video=document.getElementById('tmcam-video');
 if(!video?.videoWidth||!video.videoHeight)throw new Error('Tunggu sampai gambar kamera tampil.');
 const cv=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(video.videoWidth,video.videoHeight));
 cv.width=Math.round(video.videoWidth*scale);cv.height=Math.round(video.videoHeight*scale);
 cv.getContext('2d').drawImage(video,0,0,cv.width,cv.height);
 const capturedAt=new Date();
 const blob=await new Promise((resolve,reject)=>cv.toBlob(x=>x?resolve(x):reject(Error('Tidak dapat mengambil foto')),'image/jpeg',.90));
 ss.photo=new File([blob],`kamera-${capturedAt.getTime()}.jpg`,{type:'image/jpeg',lastModified:capturedAt.getTime()});
 ss.capturedAt=capturedAt;
 stopCameraStream();
 ss.imageUrl=URL.createObjectURL(blob);
 document.getElementById('tmcam-preview').src=ss.imageUrl;
 document.getElementById('tmcam-error').hidden=true;
 if(ss.kind==='rack'){
  showCameraStep('crop');
  document.getElementById('tmcam-help').textContent='Geser sisi atau sudut kotak untuk memilih rak utama. Keluarkan kardus di samping dan produk gantung dari area AI.';
  await initializeCropCanvas();
 }else{
  showCameraStep('preview');
  document.getElementById('tmcam-help').textContent='Periksa foto ini, lalu Tambah ke antrean atau tekan Simpan Semua. Watermark waktu otomatis dibuat saat dikirim.';
 }
}
async function initializeCropCanvas(){
 const ss=activeCamera;
 const img=new Image();img.src=ss.imageUrl;await img.decode();
 if(!activeCamera||activeCamera!==ss)return;
 const canvas=document.getElementById('tmcam-crop');
 const scale=Math.min(1,880/img.naturalWidth);canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);
 const w=canvas.width,h=canvas.height;
 ss.crop={img,canvas,rect:{x:Math.round(w*.065),y:Math.round(h*.07),w:Math.round(w*.87),h:Math.round(h*.85)},drag:null};
 redrawCrop();
 canvas.addEventListener('pointerdown',e=>{
  const sc=ss.crop;if(!sc)return;
  const b=canvas.getBoundingClientRect(),p={x:(e.clientX-b.left)*canvas.width/b.width,y:(e.clientY-b.top)*canvas.height/b.height};
  const r=sc.rect,tolerance=Math.max(16,canvas.width*.032);
  const coords=[{x:r.x,y:r.y,id:'tl'},{x:r.x+r.w,y:r.y,id:'tr'},{x:r.x,y:r.y+r.h,id:'bl'},{x:r.x+r.w,y:r.y+r.h,id:'br'}];
  const hit=coords.find(c=>Math.hypot(c.x-p.x,c.y-p.y)<tolerance);
  sc.drag={type:hit?.id||(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h?'move':'new'),origin:p,original:{...r}};
  canvas.setPointerCapture(e.pointerId);e.preventDefault();
 });
 canvas.addEventListener('pointermove',e=>{
  const sc=ss.crop;if(!sc?.drag)return;
  const b=canvas.getBoundingClientRect(),p={x:(e.clientX-b.left)*canvas.width/b.width,y:(e.clientY-b.top)*canvas.height/b.height};
  const {type,origin,original:o}=sc.drag,dx=p.x-origin.x,dy=p.y-origin.y,min=Math.min(75,canvas.width*.16);
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));let x=o.x,y=o.y,w=o.w,h=o.h;
  if(type==='move'){x=clamp(o.x+dx,0,canvas.width-o.w);y=clamp(o.y+dy,0,canvas.height-o.h)}
  else if(type==='new'){x=clamp(Math.min(origin.x,p.x),0,canvas.width-min);y=clamp(Math.min(origin.y,p.y),0,canvas.height-min);w=clamp(Math.abs(p.x-origin.x),min,canvas.width-x);h=clamp(Math.abs(p.y-origin.y),min,canvas.height-y)}
  else{
   if(type.includes('l')){x=clamp(o.x+dx,0,o.x+o.w-min);w=o.w-(x-o.x)}
   if(type.includes('r')){w=clamp(o.w+dx,min,canvas.width-o.x)}
   if(type.includes('t')){y=clamp(o.y+dy,0,o.y+o.h-min);h=o.h-(y-o.y)}
   if(type.includes('b')){h=clamp(o.h+dy,min,canvas.height-o.y)}
  }
  sc.rect={x,y,w,h};redrawCrop();e.preventDefault();
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{if(ss.crop)ss.crop.drag=null});
}
function redrawCrop(){
 const sc=activeCamera?.crop;if(!sc)return;
 const {canvas,img,rect:r}=sc,ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
 ctx.fillStyle='rgba(7,16,29,.50)';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.w,r.h);ctx.clip();ctx.drawImage(img,0,0,canvas.width,canvas.height);ctx.restore();
 ctx.strokeStyle='#38f1a9';ctx.lineWidth=Math.max(2,canvas.width/250);ctx.strokeRect(r.x,r.y,r.w,r.h);
 for(const [x,y] of [[r.x,r.y],[r.x+r.w,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h]]){ctx.fillStyle='#38f1a9';ctx.fillRect(x-6,y-6,12,12)}
}
async function cameraCroppedFile(){
 const ss=activeCamera;if(!ss?.crop)return ss?.photo;
 const {img,canvas,rect:r}=ss.crop;
 const fx=img.naturalWidth/canvas.width,fy=img.naturalHeight/canvas.height;
 const out=document.createElement('canvas');out.width=Math.round(r.w*fx);out.height=Math.round(r.h*fy);
 if(out.width<300||out.height<200)throw new Error('Area rak terlalu kecil. Perbesar area crop.');
 out.getContext('2d').drawImage(img,Math.round(r.x*fx),Math.round(r.y*fy),out.width,out.height,0,0,out.width,out.height);
 const blob=await new Promise((resolve,reject)=>out.toBlob(x=>x?resolve(x):reject(Error('Crop foto gagal')),'image/jpeg',.90));
 return new File([blob],`crop-rak-${ss.capturedAt.getTime()}.jpg`,{type:'image/jpeg',lastModified:ss.capturedAt.getTime()});
}
async function resetCamera(){
 if(!activeCamera)return;
 if(activeCamera.imageUrl)URL.revokeObjectURL(activeCamera.imageUrl);
 activeCamera.imageUrl=null;activeCamera.photo=null;activeCamera.crop=null;activeCamera.capturedAt=null;
 showCameraStep('live');const snap=document.querySelector('[data-cam="snap"]');if(snap)snap.disabled=true;
 document.getElementById('tmcam-help').textContent='Izinkan kamera, lalu ambil foto baru.';
 await startCameraPreview();tmCamQueueUI();
}
async function submitCameraProof(){
 const ss=activeCamera;if(!ss||ss.busy||!tmCamCount(ss))return;
 
 validateCameraTarget(ss.kind,ss.id);
 if(ss.kind!=='task'&&(ss.shift!==state.shiftNumber||ss.workDate!==cleanShiftDate()))throw new Error('Jadwal shift berubah. Periksa ulang sebelum menyimpan foto.');
 ss.busy=true;const btn=document.querySelector('[data-cam="send"]');if(btn){btn.disabled=true;btn.textContent='Menyimpan antrean…'}
 let added=0;
 try{
  // Foto yang sudah ada di antrean ditangani satu per satu agar timestamp setiap jepretan tetap benar.
  while(ss.photos.length){
   const item=ss.photos[0];
   if(ss.kind==='rack')await uploadRackPhoto(ss.id,[item.file],item.at);
   else if(ss.kind==='map')await uploadMapPhoto(ss.id,[item.file],item.at);
   else if(ss.kind==='shift')await uploadShiftProof(ss.id,[item.file],item.at);
   else await uploadProof([item.file],ss.id,item.at);
   URL.revokeObjectURL(item.url);ss.photos.shift();added++;
   if(btn)btn.textContent='Tersimpan '+added+' / '+(added+ss.photos.length+(ss.photo?1:0));
  }
  if(ss.photo){
   const file=ss.kind==='rack'?await cameraCroppedFile():ss.photo,when=new Date(ss.capturedAt.getTime());
   if(ss.kind==='rack')await uploadRackPhoto(ss.id,[file],when);
   else if(ss.kind==='map')await uploadMapPhoto(ss.id,[file],when);
   else if(ss.kind==='shift')await uploadShiftProof(ss.id,[file],when);
   else await uploadProof([file],ss.id,when);
   added++;
  }
  closeCamera();notify(added+' foto masuk antrean. Cek konfirmasi server pada status sinkronisasi.');
 }catch(error){
  ss.busy=false;tmCamQueueUI();
  if(btn){btn.disabled=false;btn.textContent='✓ Simpan Semua ('+tmCamCount(ss)+')'}
  cameraError(added+' foto masuk antrean. Simpan kembali foto yang tersisa. '+errMessage(error));
  throw error;
 }
}

async function uploadProof(files,tid,capturedAt=null){
 const task=state.tasks.find(t=>t.id===tid);
 if(!task)throw Error('Pekerjaan tidak ditemukan.');
 const meta={userName:currentUserName(),itemLabel:task.title,areaLabel:'Tugas umum',now:capturedAt};
 await photoOperation('task-photo',files,{target:tid,label:task.title},capturedAt,meta);
}
async function openProof(id){
 const photo=state.evidence.find(x=>x.id===id);
 if(photo)await previewEvidence('task-evidence',photo.object_path,photo.file_name);
}
function reportText(){const arr=reportItems();return `LAPORAN PEKERJAAN • ${state.workspace.name}\nPeriode: ${state.reportRange==='today'?'Hari ini':state.reportRange==='week'?'7 hari terakhir':'30 hari terakhir'}\nTanggal rekap: ${dayLabel()}\nTotal: ${arr.length} | Selesai: ${arr.filter(x=>x.status==='done').length} | Terlambat: ${arr.filter(overdue).length}\n\n`+arr.map((t,i)=>`${i+1}. ${t.title}\n   PJ: ${memberName(t.assignee_id)}\n   Deadline: ${niceTime(t.due_at)}\n   Checklist: ${taskChecks(t.id).filter(c=>c.is_checked).length}/${taskChecks(t.id).length} | Bukti: ${taskProofs(t.id).length} | ${statusNames[t.status]}`).join('\n\n')}
function exportCSV(){const arr=reportItems();const rows=[['Tugas','Penanggung Jawab','Prioritas','Status','Deadline','Checklist Selesai','Total Checklist','Jumlah Bukti','Dibuat','Diselesaikan'],...arr.map(t=>[t.title,memberName(t.assignee_id),priorityNames[t.priority],statusNames[t.status],niceTime(t.due_at),taskChecks(t.id).filter(x=>x.is_checked).length,taskChecks(t.id).length,taskProofs(t.id).length,niceTime(t.created_at),niceTime(t.completed_at)])];
 const csv='\uFEFF'+rows.map(row=>row.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`TaskMate-Laporan-${new Date().toISOString().slice(0,10)}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);notify('Laporan CSV diunduh')}
async function copyText(text){if(navigator.clipboard&&location.protocol==='https:'){await navigator.clipboard.writeText(text)}else{const el=document.createElement('textarea');el.value=text;el.style.position='fixed';el.style.opacity='0';document.body.appendChild(el);el.select();document.execCommand('copy');el.remove()}notify('Berhasil disalin')}
function checkReminders(){
 if(typeof Notification==='undefined'||Notification.permission!=='granted'||document.hidden)return;
 const now=Date.now();state.tasks.filter(t=>t.status!=='done'&&(t.assignee_id===state.user?.id||t.assignee_id===null)&&t.due_at).forEach(t=>{
  const delta=date(t.due_at).getTime()-now;if(delta>30*60000||delta< -10*60000)return;
  const key=`taskmate-notified-${t.id}-${t.due_at}`;if(sessionStorage.getItem(key))return;
  try{new Notification('⏰ Deadline TaskMate',{body:`${t.title} • ${delta<0?'Sudah melewati batas waktu':`Sisa ${Math.max(1,Math.ceil(delta/60000))} menit`}`,icon:'./icons/icon-192.png',tag:key});sessionStorage.setItem(key,'yes')}catch{}
 });
}
function formBusy(form,busy){const b=$('[type="submit"]',form);if(b){b.disabled=busy;b.textContent=busy?'Memproses…':b.dataset.original||b.textContent;if(busy&&!b.dataset.original)b.dataset.original='Simpan'}}
// Event delegation menjadikan layar responsif meskipun tiap halaman dirender ulang.
document.addEventListener('click',async e=>{
 const target=e.target.closest('[data-action]');if(!target)return;
 const a=target.dataset.action,id=target.dataset.id;
 try{
 if(a==='password-visibility'){const input=target.parentElement.querySelector('input');const visible=input.type==='password';input.type=visible?'text':'password';target.textContent=visible?'Sembunyikan':'Tampilkan';target.setAttribute('aria-pressed',String(visible));}
 else if(a==='employee-new'&&isAdmin())modal('employee');
 else if(a==='employee-edit'&&isAdmin())modal('employee',id);
 else if(a==='employee-reset')await employeeAction(id,'reset');
 else if(a==='employee-toggle')await employeeAction(id,getProfile(id)?.active?'deactivate':'activate');
 else if(a==='export-performance')await exportPerformance();
 else if(a==='gallery-download')await downloadGallery(id);
 else if(a==='open-password'){resetPasswordModal();}
 else if(a==='show-queue'){state.queueOpen=true;state.tab='settings';state.modal=null;render();document.querySelector('.tm-queue-menu')?.scrollIntoView({block:'center'});}
 else if(a==='retry-item'||a==='discard-item'){const x=queueItems.find(row=>row.id===id);if(!x)return;if(a==='discard-item'&&!x.blob)await local.remove(x.owner,x.id);else if(a==='retry-item'&&x.status==='failed')await local.put({...x,status:'waiting',error:''});await readQueue();queueLater();}
 else if(a==='personal-theme'){
  const choice=String(target.dataset.theme||'');
  if(!PERSONAL_THEMES.some(t=>t.id===choice))throw new Error('Tema tidak tersedia');
  try{localStorage.setItem(personalThemeKey(),choice)}catch{throw new Error('Penyimpanan tema pada HP ini tidak tersedia')}
  applyPersonalTheme();render();notify('Tema '+PERSONAL_THEMES.find(t=>t.id===choice).name+' aktif di akun ini');
 }
 else if(a==='personal-shape'){
  const shape=String(target.dataset.shape||'');
  if(shape!=='neo'&&shape!=='soft')throw new Error('Bentuk kartu tidak dikenal');
  try{localStorage.setItem(personalShapeKey(),shape)}catch{throw new Error('Tidak dapat menyimpan bentuk kartu di perangkat ini')}
  applyPersonalTheme();render();notify(shape==='neo'?'Bentuk Folder 3D aktif':'Bentuk kartu halus aktif');
 }
 else if(a==='tab'){if(target.dataset.tab==='team'&&!isAdmin())return;state.tab=target.dataset.tab;state.modal=null;state.credentials=null;state.search='';if(state.tab==='reports')state.performanceLoading=true;render();window.scrollTo(0,0);if(state.tab==='home')await refreshDashboard();if(state.tab==='reports')await Promise.all([loadPerformance(),!state.photoReportLoaded&&!state.photoReportBusy&&navigator.onLine?loadPhotoReport():null]);}
 else if(a==='filter'){state.filter=target.dataset.filter;render()}
 else if(a==='report-range'){state.reportRange=target.dataset.value;state.performanceLoading=true;render();await loadPerformance()}
 else if(a==='camera-open'){let note;if(target.dataset.prompt==='rack'){note=prompt('Masukkan kode atau nama rak yang dikerjakan.');if(note===null)return;}await openCamera(target.dataset.kind,id,note)}
 else if(a==='new-task'&&isAdmin()){modal('task')}
 else if(a==='detail'){modal('detail',id)}
 else if(a==='edit-task'&&isAdmin()){modal('task',id)}
 else if(a==='close-modal'){closeModal()}
 else if(a==='close-overlay'&&e.target===target){closeModal()}
 else if(a==='refresh-requests'){await loadAll()}
 else if(a==='status'){await updateStatus(id,target.dataset.status)}
 else if(a==='delete-check'){await deleteCheck(id)}
 else if(a==='delete-task'){await deleteTask(id)}
 else if(a==='open-proof'){await openProof(id)}
 else if(a==='tm-photo-open'){await tmOpenPhoto(target.dataset.kind,id)}
 else if(a==='tm-collage'){await tmExportCollage(target.dataset.kind,id,target)}
 else if(a==='copy-report'){await copyText(reportText())}
 else if(a==='export-csv'){exportCSV()}
 else if(a==='photo-report-load'){await loadPhotoReport()}
 else if(a==='photo-report-open'){await openPhotoReportFile(id)}
 else if(a==='photo-report-pdf'){await exportPhotoReportPdf()}
 else if(a==='tm-schedule-delete-one'){
  const f=document.getElementById('tm-schedule-form');if(!f)return;
  await editImportedSchedule(f.elements.staff_key.value,f.elements.day.value,null);
 }
 else if(a==='sync'){await syncNow()}
 else if(a==='presence-refresh'){await refreshPresence(true);if(state.presenceError)notify('Status online belum bisa dimuat. Periksa koneksi.',true)}
 else if(a==='shift-today'){state.shiftDate=localDay();state.shiftView='mine';await loadShiftCloud();render()}
 else if(a==='shift-select'||a==='shift-go'){state.shiftNumber=Number(target.dataset.shift);state.tab='shift';state.shiftFilter='all';state.shiftView='mine';
 render();window.scrollTo(0,0)}
 else if(a==='shift-filter'){state.shiftFilter=target.dataset.filter;render()}
 else if(a==='shift-view'){const view=target.dataset.view;if(view!=='mine'&&view!=='team')throw new Error('Tampilan tidak tersedia');if(view==='team'&&!canMonitorShift())throw new Error('Hanya Admin Tim atau Admin Shift dapat memantau semua tugas');state.shiftView=view;state.shiftFilter='all';render();}
 else if(a==='shift-assignment-toggle'){
  const shift=Number(target.dataset.shift)||state.shiftNumber;
  const panelKey=`${cleanShiftDate()}:${shift}`;
  const open=!state.assignmentPanelsOpen[panelKey];
  state.assignmentPanelsOpen[panelKey]=open;
  const panel=target.closest('.tm-shift-assignment');
  const body=panel?.querySelector('.tm-shift-assignment-body');
  if(body)body.hidden=!open;
  if(panel)panel.dataset.expanded=String(open);
  target.setAttribute('aria-expanded',String(open));
  const pill=target.querySelector('.tm-shift-assignment-pill');
  if(pill)pill.innerHTML=`${open?'Tutup':'Buka'} <span aria-hidden="true" class="tm-shift-assignment-chevron">▾</span>`;
 }
 else if(a==='shift-jump'){const panel=document.getElementById(id);if(panel)panel.scrollIntoView({block:'start'});else notify('Pekerjaan ini belum tampil pada filter shift.',true);}
 else if(a==='assign-pics-auto'){if(!isAdmin())return;const s=state.shiftNumber;const keys=shiftItemsFor(s).map(([key])=>key).filter(key=>!protectedShiftPoints.has(key));const r=await state.db.rpc('tm_assign_open_pics',{p_workspace:state.workspace.id,p_day:cleanShiftDate(),p_shift:s,p_items:keys});if(r.error)throw r.error;await afterShiftMutation();notify(r.data+' PIC ditugaskan.');}
 else if(a==='shift-point-toggle'){state.showTaskManager=!state.showTaskManager;render()}
 else if(a==='shift-point-add'){modal('shift-point')}
 else if(a==='shift-point-edit'){modal('shift-point',id)}
 else if(a==='shift-point-archive'){await changeShiftPointState(id,false)}
 else if(a==='shift-point-restore'){await changeShiftPointState(id,true)}
 else if(a==='shift-export-all'){exportShiftCSV(true)}
 else if(a==='v4-sync-import'){await syncImported()}
 else if(a==='shift-rack-add-toggle'){state.showRackForm=!state.showRackForm;render()}
 else if(a==='shift-rack-deactivate'){await deactivateRack(id)}
 else if(a==='shift-prev'||a==='shift-next'){state.shiftDate=dayOffset(state.shiftDate,a==='shift-next'?1:-1);state.shiftView='mine';await loadShiftCloud();render()}
 else if(a==='shift-open-proof'){await openShiftProof(id)}
 else if(a==='extra-open'){await openExtraProof(target.dataset.kind,id)}
 else if(a==='shift-remove-roster'){await removeShiftRoster(id)}
 else if(a==='enable-push'){await enableShiftPush()}
 else if(a==='shift-test-alarm'){await testAlarm()}
 else if(a==='shift-export'){exportShiftCSV()}
 else if(a==='shift-save-note'){await saveShiftNote(id,document.querySelector(`[data-shift-note="${id}"]`)?.value)}
 else if(a==='notifications'){if(window.TASKMATE_NATIVE_APP){await enableShiftPush();return}if(typeof Notification==='undefined'){notify('Browser ini tidak mendukung notifikasi.',true);return}const p=await Notification.requestPermission();notify(p==='granted'?'Pengingat browser aktif ketika aplikasi terbuka':'Izin notifikasi belum diberikan',p!=='granted');checkReminders()}
 else if(a==='logout'){
  if(!confirm('Keluar dari akun TaskMate?'))return;
  const owner=state.user?.id;
  if(window.TASKMATE_NATIVE_APP)await tmNativeClearReminders();
  const {error}=await state.db.auth.signOut({scope:'local'});
  if(owner)await local.removeSnapshot(owner).catch(()=>{});
  resetUserData();state.user=null;render();
  if(error){state.db.auth.stopAutoRefresh();localStorage.removeItem(AUTH_STORAGE_KEY);localStorage.removeItem(AUTH_STORAGE_KEY+'-code-verifier');location.reload();}
 }
 else if(a==='switch-workspace'){if(window.TASKMATE_NATIVE_APP)await tmNativeClearReminders();localStorage.setItem('taskmate-current-workspace',id);state.modal=null;await loadAll()}
 }catch(err){showError(err)}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeCamera){if(activeCamera.busy)return;if(tmCamCount()&&!confirm('Buang foto yang belum disimpan?'))return;closeCamera();return}if(e.key==='Escape'&&state.modal)closeModal();if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-action="detail"],[data-action="open-proof"]')){e.preventDefault();e.target.click()}});
document.addEventListener('input',e=>{if(e.target.id==='employee-query'){state.employeeQuery=e.target.value;$('#employee-list').innerHTML=employeeList();return;}if(e.target.id==='photo-report-search'){const q=e.target.value;state.photoReportSearch=q;const box=document.querySelector('.photo-report-grid');const all=state.photoReportItems;const match=photoReportFiltered();if(box){const permitted=new Set(match.map(x=>x.id));for(const node of box.querySelectorAll('.photo-report-card'))node.hidden=!permitted.has(node.dataset.photoId||'');}return}if(e.target.id==='task-search'){const pos=e.target.selectionStart;state.search=e.target.value;const matching=state.tasks.filter(t=>(state.filter==='all'||(state.filter==='mine'?t.assignee_id===state.user.id:state.filter==='late'?overdue(t):t.status===state.filter))&&(state.priority==='all'||t.priority===state.priority)&&(!state.search||(`${t.title} ${t.description} ${memberName(t.assignee_id)}`).toLowerCase().includes(state.search.toLowerCase())));$('#task-list').innerHTML=matching.length?matching.map(taskCard).join(''):empty('🔎','Tugas tidak ditemukan','Coba kata kunci lain.');}});
document.addEventListener('change',async e=>{
 try{
 if(e.target.id==='employee-excel'){const file=e.target.files?.[0];e.target.value='';await employeeImport(file);}
 else if(e.target.id==='dashboard-date'){state.dashboardDate=e.target.value||localDay();state.dashboardLoading=true;render();await refreshDashboard(true);}
 else if(e.target.id==='dashboard-person'||e.target.id==='dashboard-shift'){state[e.target.id==='dashboard-person'?'dashboardPerson':'dashboardShift']=e.target.value;render();}
 else if(e.target.id==='private-roster-import'){await importPrivateRoster(e.target.files?.[0]);e.target.value='';}
 else if(e.target.id==='shift-excel-import'||e.target.id==='rack-excel-import'){const file=e.target.files?.[0];e.target.value='';await importExcelStaff(file);}
 else if(e.target.dataset.action==='shift-admin-select'){const id=e.target.value;if(id)await setShiftAdmin(id,Number(e.target.dataset.shift));else{notify('Pilih satu Admin Shift terjadwal',true);render()}}
 else if(e.target.dataset.action==='shift-pic-select'){await setShiftPic(e.target.dataset.item,e.target.value,Number(e.target.dataset.shift))}
 else if(e.target.id==='tm-schedule-staff'||e.target.id==='tm-schedule-date'){refreshScheduleEditorHint()}
 else if(e.target.id==='priority-filter'){state.priority=e.target.value;render()}
 else if(e.target.dataset.action==='toggle-check'){await toggleCheck(e.target.dataset.id,e.target.checked)}
 else if(e.target.dataset.action==='shift-check'){await toggleShiftCheck(e.target.dataset.id,e.target.checked)}
 else if(e.target.dataset.action==='shift-rack-check'){await toggleRackCheck(e.target.dataset.id,e.target.checked)}
 else if(e.target.id==='shift-date'){state.shiftDate=e.target.value||localDay();state.shiftView='mine';await loadShiftCloud();render()}
 else if(e.target.id==='photo-report-date'){state.photoReportDate=e.target.value||localDay();state.photoReportItems=[];state.photoReportLoaded=false;await loadPhotoReport()}
 else if(e.target.id==='photo-report-shift'){const y=window.scrollY;state.photoReportShift=e.target.value;render();window.scrollTo(0,y)}
 else if(e.target.id==='photo-report-pic'){const y=window.scrollY;state.photoReportPic=e.target.value;render();window.scrollTo(0,y)}
 else if(e.target.id==='photo-report-type'){const y=window.scrollY;state.photoReportType=e.target.value;render();window.scrollTo(0,y)}

 else if(e.target.dataset.action==='upload-proof'){const files=e.target.files,tid=e.target.dataset.task;if(files?.length){notify('Mengunggah bukti pekerjaan…');await uploadProof(files,tid)}}
 }catch(err){showError(err);render()}
});
document.addEventListener('submit',async e=>{
 const form=e.target;if(!['auth-form','tm-password-form','tm-employee-form','task-form','add-check','shift-roster-form','rack-assign-form','staff-link-form','shift-point-form','tm-schedule-form','tm-schedule-bulk-form'].includes(form.id))return;
 e.preventDefault();if(state.busy)return;state.busy=true;const button=form.querySelector('button[type=submit]'),orig=button?.textContent;if(button){button.disabled=true;button.textContent='Memproses…'}
 try{
 if(form.id==='auth-form'){
  const fd=new FormData(form),nik=String(fd.get('nik')).trim(),password=String(fd.get('password'));
  if(!nikValid(nik))throw Error('Masukkan NIK yang valid.');
  if(!navigator.onLine)throw Error('Sambungkan internet untuk masuk pertama kali.');
  const {data,error}=await state.db.auth.signInWithPassword({email:accountEmail(nik),password});
  if(error)throw Error('Gagal masuk. Periksa NIK, password, dan koneksi.');
  resetUserData();state.user=data.user;state.tab='home';await loadAll();
 }
 else if(form.id==='tm-password-form'){
  const fd=new FormData(form),password=String(fd.get('password')),current=String(fd.get('current'));
  if(password!==fd.get('confirmation'))throw Error('Konfirmasi password belum cocok.');
  await accounts({action:'change-password',current,password});
  state.modal=null;await loadAll();notify('Password berhasil diubah.');
 }
 else if(form.id==='tm-employee-form'){
  if(!isAdmin())throw Error('Akses Admin diperlukan.');
  const fd=new FormData(form),nik=String(fd.get('nik')).trim(),name=String(fd.get('name')).trim();
  if(!nikValid(nik))throw Error('NIK harus berupa angka.');
  if(form.dataset.user){await accounts({action:'edit',user:form.dataset.user,name,nik});state.modal=null;await refreshCloud();notify('Identitas karyawan diperbarui.');}
  else await createEmployees([{nik,name}]);
 }
 else if(form.id==='tm-schedule-form'){
  const d=new FormData(form);await editImportedSchedule(String(d.get('staff_key')||''),String(d.get('day')||''),String(d.get('code')||''));
 }
 else if(form.id==='tm-schedule-bulk-form'){await deleteImportedRange(form)}
 else if(form.id==='shift-roster-form')await saveShiftRoster(form);
 else if(form.id==='rack-assign-form')await saveRackAssignment(form);
 else if(form.id==='staff-link-form')await saveStaffLink(form);
 else if(form.id==='shift-point-form')await saveShiftPoint(form);
 else if(form.id==='task-form')await saveTask(form);
 else if(form.id==='add-check')await addCheck(form);
 }catch(err){showError(err)}finally{state.busy=false;if(button?.isConnected){button.disabled=false;button.textContent=orig}}
});

// v8: pengelolaan poin shift dengan histori perubahan berdasarkan tanggal efektif.
const protectedShiftPoints=new Set(['sisir-harga','map-do-it']);
function shiftPointByKey(key,s=state.shiftNumber,day=localDay()){
 const base=(shiftCatalog[s]||[]).flatMap(a=>a.items.map(i=>({item_key:i[0],title:i[1],details:i[2],area_name:a.name,photo_required:i[0]==='foto-selisih',is_active:true,is_default:true})));
 const result=base.find(x=>x.item_key===key)||null;
 const v=effectiveShiftVersion(key,s,day);
 return v?{...v,is_default:!!result}:result;
}
function shiftPointForm(key=null){
 if(!isAdmin())return '';
 const s=state.shiftNumber,current=key?shiftPointByKey(key,s,localDay()):null;
 const areas=[...new Set([...(shiftCatalog[s]||[]).map(a=>a.name),...state.shiftTaskVersions.filter(v=>v.shift_number===s).map(v=>v.area_name)].filter(Boolean))];
 const disabled=key&&protectedShiftPoints.has(key),builtin=!!current?.is_default;
 const body=`<p class="small muted" style="margin-bottom:14px">Poin berlaku mulai <b>${esc(localDay())}</b> pada Shift ${s}; laporan tanggal sebelumnya tidak berubah.</p>
 <form id="shift-point-form"><input type="hidden" name="shift_number" value="${s}"><input type="hidden" name="item_key" value="${esc(key||'')}">
 <div class="form-grp"><label>Nama pekerjaan</label><input class="field" name="title" required maxlength="100" minlength="3" value="${esc(current?.title||'')}" placeholder="Misalnya: Bersihkan kaca pintu"></div>
 <div class="form-grp"><label>Area</label><input class="field" name="area_name" list="shift-areas-list" required maxlength="60" value="${esc(current?.area_name||areas[0]||'Area Sales')}" placeholder="Contoh: Area Depan"><datalist id="shift-areas-list">${areas.map(a=>`<option value="${esc(a)}"></option>`).join('')}</datalist></div>
 <div class="form-grp"><label>Petunjuk pekerjaan</label><textarea class="field" name="details" rows="3" maxlength="300" placeholder="Apa saja yang harus dikerjakan?">${esc(current?.details||'')}</textarea></div>
 <label class="checkline"><input type="checkbox" name="photo_required" ${current?.photo_required?'checked':''} ${disabled?'disabled':''}>Wajib foto kamera + timestamp sebelum bisa dicentang</label>
 ${disabled?'<p class="small muted">Poin khusus foto per rak/Map Do It mempunyai aturan bawaan dan tidak dapat diubah.</p>':''}
 <div class="shift-point-form-actions"><button class="btn primary" type="submit" ${disabled?'disabled':''}>${key?'Simpan perubahan':'Tambah pekerjaan'}</button><button class="btn outline" type="button" data-action="close-modal">Batal</button></div></form>`;
 return modalFrame(`${key?'Edit':'Tambah'} Poin Shift ${s}`,builtin?'Pekerjaan bawaan tetap mempunyai histori':'Tambahkan tugas ke area pada shift yang dipilih',body);
}
function shiftPointManager(s=state.shiftNumber){
 if(!isAdmin())return '';
 const open=state.showTaskManager;
 const now=localDay();
 const versions=state.shiftTaskVersions.filter(v=>v.shift_number===s&&v.effective_from<=now);
 const keys=[...new Set([...(shiftCatalog[s]||[]).flatMap(a=>a.items.map(i=>i[0])),...versions.map(v=>v.item_key)])];
 return `<section class="panel shift-manage-panel"><div class="shift-manage-header"><div><h3>⚙ Kelola Poin Shift ${s}</h3><p class="small muted">Admin dapat menambah, mengedit dan mengarsipkan tugas per shift.</p></div><button type="button" class="btn ${open?'soft':'outline'} sm" data-action="shift-point-toggle">${open?'Tutup':'Kelola'}</button></div>
 ${state.shiftTaskConfigError?`<div class="notice" style="margin-top:10px">⚠ ${esc(state.shiftTaskConfigError)} · Jalankan Supabase_Setup.sql di Supabase.</div>`:''}
 ${open?`<button type="button" class="btn primary sm" data-action="shift-point-add" ${state.shiftTaskConfigError?'disabled':''}>＋ Tambah pekerjaan</button>
 <div class="shift-manage-list">${keys.map(key=>{
 const p=shiftPointByKey(key,s,now);if(!p)return '';
 const active=p.is_active!==false,locked=protectedShiftPoints.has(key);
 return `<div class="shift-manage-row ${active?'':'archived'}"><div><strong>${esc(p.title)}</strong><small>${esc(p.area_name)} · ${active?'Aktif':'Diarsipkan'}${p.photo_required?' · 📷 Foto wajib':''}</small></div><div class="shift-manage-buttons">${active?`<button class="btn outline sm" data-action="shift-point-edit" data-id="${esc(key)}" ${locked||state.shiftTaskConfigError?'disabled':''}>Edit</button><button class="btn danger sm" data-action="shift-point-archive" data-id="${esc(key)}" ${locked||state.shiftTaskConfigError?'disabled':''}>Hapus</button>`:`<button class="btn soft sm" data-action="shift-point-restore" data-id="${esc(key)}" ${state.shiftTaskConfigError?'disabled':''}>Aktifkan</button>`}</div></div>`;
 }).join('')}</div>
 <p class="small muted" style="margin-top:12px">Tombol Hapus mengarsipkan poin mulai hari ini, tidak menghapus foto atau laporan lama. Sisir Harga dan Map Do It dilindungi.</p>`:''}</section>`;
}
async function saveShiftPoint(form){
 if(!isAdmin())throw Error('Hanya admin yang dapat mengubah poin shift.');
 if(state.shiftTaskConfigError)throw Error(state.shiftTaskConfigError);
 const f=new FormData(form),s=Number(f.get('shift_number')),key=String(f.get('item_key')||'')||'point-'+uid();
 const title=String(f.get('title')||'').trim(),area=String(f.get('area_name')||'').trim(),details=String(f.get('details')||'').trim();
 if(![1,2,3].includes(s)||s!==state.shiftNumber)throw Error('Shift tidak valid.');
 if(protectedShiftPoints.has(key))throw Error('Poin khusus rak dan Map Do It tidak dapat diubah.');
 if(title.length<3||title.length>100||area.length<2||area.length>60||details.length>300)throw Error('Periksa nama tugas (3–100 karakter), area (2–60), dan petunjuk (maks. 300).');
 const entry={workspace_id:state.workspace.id,shift_number:s,item_key:key,title,area_name:area,details,photo_required:f.has('photo_required')||key==='foto-selisih',is_active:true,effective_from:localDay(),created_by:state.user.id};
 await upsertShiftPointVersion(entry);
 state.modal=null;await afterShiftMutation();notify('Poin Shift '+s+' berhasil disimpan.');
}
async function changeShiftPointState(key,active){
 if(!isAdmin())throw Error('Hanya admin yang dapat mengubah poin shift.');
 if(state.shiftTaskConfigError)throw Error(state.shiftTaskConfigError);
 if(protectedShiftPoints.has(key))throw Error('Sisir Harga dan Map Do It wajib tetap aktif.');
 const p=shiftPointByKey(key,state.shiftNumber,localDay());if(!p)throw Error('Pekerjaan tidak ditemukan.');
 if(!active&&!confirm(`Hapus "${p.title}" dari checklist mulai hari ini?\nLaporan dan foto historis tetap tersimpan.`))return;
 const entry={workspace_id:state.workspace.id,shift_number:state.shiftNumber,item_key:key,title:p.title,details:p.details||'',area_name:p.area_name,photo_required:!!p.photo_required,is_active:active,effective_from:localDay(),created_by:state.user.id};
 await upsertShiftPointVersion(entry);await afterShiftMutation();notify(active?'Pekerjaan diaktifkan kembali':'Pekerjaan diarsipkan, riwayat tetap aman');
}
async function upsertShiftPointVersion(entry){
 if(state.mode==='demo'){
  state.shiftTaskVersions=state.shiftTaskVersions.filter(v=>!(v.shift_number===entry.shift_number&&v.item_key===entry.item_key&&v.effective_from===entry.effective_from));
  state.shiftTaskVersions.push({id:uid(),...entry,created_at:new Date().toISOString()});return;
 }
 const {error}=await state.db.from('shift_task_versions').upsert(entry,{onConflict:'workspace_id,shift_number,item_key,effective_from'});if(error)throw error;
}

// === MODUL CHECKLIST SHIFT 1, 2, 3 — ROSTER & RAK PER PIC ===
const shiftCatalog={
 1:[
  {name:'Awal Shift',icon:'☀',items:[['parkir','Cek area parkir','Periksa kebersihan dan kerapian area parkir.'],['teras','Area teras','Lap galon, sapu dan pel lantai teras.']]},
  {name:'Freshfood',icon:'🍎',items:[['sortir-buah','Sortir buah','Pisahkan buah yang kualitasnya tidak layak.'],['update-harga','Update harga','Periksa label price dan POP.']]},
  {name:'Kasir',icon:'▣',items:[['area-kasir','Bersihkan area kasir','Bersihkan kolong meja kasir dan atas meja komputer.']]},
  {name:'Sales',icon:'▥',items:[['sisir-harga','Sisir harga tanggung jawab rak','Cek harga rak masing-masing petugas yang masuk shift sampai 100%.'],['map-do-it','Map Do It','Selesaikan 1 rak per hari; catat rak yang dikerjakan.']]},
  {name:'Area Belakang',icon:'▤',items:[['toilet-customer','Kamar mandi customer','Ceklis equipment lalu bersihkan kamar mandi.'],['bawah-tangga','Bawah tangga','Pastikan clear dari barang.'],['wastafel','Wastafel','Pastikan clear dari barang.'],['retur','Retur barang','Letakkan barang retur di post retur.']]},
  {name:'Gudang',icon:'▧',items:[['grup-receh','Grouping barang receh','Kelompokkan dan rapikan barang receh.'],['grup-karton','Grouping kartonan','Kelompokkan kartonan.'],['label-expired','Label expired kartonan','Tempel dan cek label expired kartonan.']]}
 ],
 2:[
  {name:'Awal Shift',icon:'☀',items:[['depan-sapu-pel','Area depan','Sapu dan pel area depan toko.'],['parkir-sapu','Area parkir','Sapu seluruh area parkir.']]},
  {name:'Sales',icon:'▥',items:[['map-do-it','Map Do It','Kerjakan 1 rak setiap hari, isi rak yang dipilih.'],['sisir-harga','Sisir harga tanggung jawab rak','Setiap petugas mengecek 100% rak tanggung jawabnya.'],['full-display','Full display','Pastikan stok di rak terdisplay penuh sesuai ketentuan.'],['facing-out','Facing out','Rapikan facing produk menghadap ke depan.']]},
  {name:'Area Belakang',icon:'▤',items:[['wastafel-clear','Wastafel clear','Kosongkan dan rapikan area wastafel.'],['bawah-tangga-clear','Bawah tangga clear','Pastikan tidak ada barang di bawah tangga.'],['kamar-mandi','Bersihkan kamar mandi','Lakukan kebersihan kamar mandi.']]}
 ],
 3:[
  {name:'SO Parsial',icon:'▤',items:[['so-parsial','Stock opname parsial','Lakukan SO parsial sesuai area yang ditugaskan.'],['foto-selisih','Foto cetak selisih','Upload foto hasil cetak selisih SO parsial sebelum menandai selesai.']]},
  {name:'Sales',icon:'▥',items:[['map-do-it','Map Do It','Kerjakan 1 rak per hari; catat rak yang dikerjakan.'],['sisir-harga','Sisir harga tanggung jawab rak','Periksa 100% rak tanggung jawab setiap petugas shift ini.']]},
  {name:'General Cleaning',icon:'✦',items:[['general-cleaning','GC sesuai jadwal','Lakukan general cleaning berdasarkan jadwal; catat area yang dikerjakan.']]},
  {name:'Area Depan',icon:'☀',items:[['parkir-sapu','Sapu parkiran','Sapu seluruh area parkiran.'],['teras-sapu-pel','Sapu dan pel teras','Bersihkan teras dengan sapu dan pel.']]}
 ]
};
const shiftNumbers=[1,2,3];
let IMPORTED=window.TASKMATE_IMPORTED||{month:'2026-11',shiftCodes:{},staff:[]};
const CODE_FOR_SHIFT={1:'P7',2:'S14',3:'M22'};
const SHIFT_HOURS={1:'07.00–17.00',2:'14.00–23.00',3:'21.30–07.00 (+1 hari)'};
const staffForDay=(s,day=cleanShiftDate())=>IMPORTED.staff.filter(p=>p.schedule[day]===CODE_FOR_SHIFT[s]);
const linkedUid=p=>state.mode==='demo'?`v4-demo-${p.key}`:(state.staffLinks.find(l=>l.staff_key===p.key)?.user_id||null);

function scheduleManagerPanel(){
 if(!isAdmin()||state.mode!=='cloud'||!IMPORTED.staff.length)return '';
 const day=cleanShiftDate(),today=localDay(),canEdit=day>=today;
 const first=IMPORTED.staff[0];
 const options=IMPORTED.staff.map(p=>`<option value="${esc(p.key)}">${esc(p.name)}</option>`).join('');
 const codeOpts=[['P7','Shift 1 · 07.00–17.00'],['S14','Shift 2 · 14.00–23.00'],['M22','Shift 3 · 21.30–07.00'],['O','Libur'],['AO','Libur AO'],['MT','MT'],['C','Cuti'],['PB','Perbantuan'],['S22','S22 · jam belum ditentukan']];
 return `<details class="tm-schedule-admin" id="tm-schedule-admin">
 <summary>🗓️ Kelola jadwal impor <span>Admin · edit / hapus</span></summary>
 <div class="tm-schedule-content">
  <p class="small muted">Ubah jadwal resmi Excel dan roster cloud sekaligus. Data historis terkunci dan jadwal dengan bukti foto tidak bisa dihapus.</p>
  <form id="tm-schedule-form" class="tm-schedule-form">
   <label>Nama karyawan dari Excel<select class="field" name="staff_key" id="tm-schedule-staff" required>${options}</select></label>
   <label>Tanggal kerja<input class="field" type="date" name="day" id="tm-schedule-date" min="${today}" value="${day>=today?day:today}" required></label>
   <label>Kode / shift baru<select class="field" name="code" id="tm-schedule-code">${codeOpts.map(([code,label])=>`<option value="${code}" ${first.schedule?.[day>=today?day:today]===code?'selected':''}>${esc(label)}</option>`).join('')}</select></label>
   <div class="tm-schedule-current" id="tm-schedule-current">Jadwal saat ini: ${esc(first.schedule?.[day>=today?day:today]||'Belum ada')}</div>
   <div class="tm-schedule-actions"><button class="btn primary sm" type="submit">✓ Simpan perubahan</button><button class="btn danger sm" data-action="tm-schedule-delete-one" type="button">Hapus tanggal ini</button></div>
  </form>
  <details class="tm-schedule-range"><summary>Hapus beberapa tanggal sekaligus</summary>
   <form id="tm-schedule-bulk-form" class="tm-schedule-form">
    <label>Nama<select class="field" name="staff_key" required>${options}</select></label>
    <label>Dari<input class="field" name="from" type="date" min="${today}" value="${day>=today?day:today}" required></label>
    <label>Sampai<input class="field" name="to" type="date" min="${today}" value="${day>=today?day:today}" required></label>
    <button class="btn danger sm" type="submit">Hapus jadwal pada rentang ini</button>
   </form><p class="small muted">Maksimum 62 hari. Roster dengan pekerjaan yang sudah tercatat tetap disimpan.</p>
  </details>
 </div></details>`;
}
function refreshScheduleEditorHint(){
 const form=document.getElementById('tm-schedule-form');if(!form)return;
 const p=IMPORTED.staff.find(x=>x.key===form.elements.staff_key.value),day=form.elements.day.value;
 const code=p?.schedule?.[day]||'';
 const hint=document.getElementById('tm-schedule-current');if(hint)hint.textContent='Jadwal di Cloud: '+(code||'Belum ada / dihapus');
 const select=form.elements.code;if(select&&code&&[...select.options].some(x=>x.value===code))select.value=code;
}
async function editImportedSchedule(staffKey,day,code){
 if(state.mode!=='cloud'||!isAdmin())throw Error('Hanya Admin Tim yang bisa mengubah jadwal.');
 const person=IMPORTED.staff.find(p=>p.key===staffKey);if(!person)throw Error('Nama karyawan tidak ditemukan.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('Tanggal tidak valid.');
 const initial=person.schedule?.[day]||'Tidak ada';
 if(!confirm(`${person.name} • ${day}\nJadwal sebelumnya: ${initial}\nJadwal baru: ${code||'HAPUS'}\n\nPerbarui data impor dan roster cloud sekaligus?`))return;
 const special=['PB','S22'].includes(code);
 const {data,error}=special?await state.db.rpc('tm_import_roster',{p_workspace:state.workspace.id,p_staff_key:person.key,p_name:person.name,p_short:person.short,p_month:day.slice(0,7),p_racks:person.racks,p_schedule:{[day]:code},p_days:[day],p_replace_racks:false}):await state.db.rpc('update_imported_staff_schedule',{p_workspace:state.workspace.id,p_staff_key:staffKey,p_day:day,p_code:code||null});
 if(error)throw error;
 await refreshCloud();notify(data?.changed===false?'Jadwal sudah sesuai Cloud':'Jadwal berhasil diperbarui di Cloud dan HP');
}
async function deleteImportedRange(form){
 if(state.mode!=='cloud'||!isAdmin())throw Error('Hanya admin yang bisa menghapus jadwal.');
 const d=new FormData(form),staffKey=String(d.get('staff_key')||''),from=String(d.get('from')||''),to=String(d.get('to')||'');
 const person=IMPORTED.staff.find(p=>p.key===staffKey);if(!person)throw Error('Nama karyawan tidak valid.');
 if(!confirm(`HAPUS jadwal ${person.name} dari ${from} sampai ${to}?\nRiwayat foto/checklist terlindungi. Tindakan ini tidak dapat dibatalkan.`))return;
 const {data,error}=await state.db.rpc('delete_imported_schedule_range',{p_workspace:state.workspace.id,p_staff_key:staffKey,p_from:from,p_to:to});
 if(error)throw error;
 await refreshCloud();notify(`${data??0} tanggal jadwal dihapus dari Cloud`);
}
function rosterSourcePanel(s=state.shiftNumber){
 const day=cleanShiftDate(),fileDay=IMPORTED.staff.some(p=>Object.hasOwn(p.schedule||{},day)),planned=staffForDay(s,day),linked=planned.filter(p=>linkedUid(p));
 return `<section class="panel source-roster-panel"><div class="shift-summary-head"><h3>📅 Jadwal dari Excel · Shift ${s}</h3><span>${esc(SHIFT_HOURS[s])}</span></div>
 <p class="small muted" style="margin-bottom:10px">Sumber: Excel yang diimpor oleh admin. Kode ${CODE_FOR_SHIFT[s]}; Shift 3 dicatat sesuai tanggal mulai 21.30.</p>
 ${fileDay?(planned.length?`<div class="staff-chip-grid">${planned.map(p=>`<div class="staff-source-chip"><strong>${esc(p.name)}</strong><small>${p.racks.length} rak · ${esc(p.schedule[day])}</small><span class="${linkedUid(p)?'linked':'pending'}">${linkedUid(p)?'✓ '+(state.mode==='demo'?'Data demo': 'Akun ditautkan'):'Akun belum ditautkan'}</span></div>`).join('')}</div>`:'<div class="notice info">Tidak ada karyawan dengan kode shift ini pada tanggal terpilih.</div>'):'<div class="notice info">Tidak ada jadwal terimpor untuk tanggal ini. Admin dapat mengimpor Excel bulan baru.</div>'}
 ${state.mode==='cloud'&&planned.length?`<p class="small muted" style="margin-top:10px">${linked.length}/${planned.length} akun ditautkan. Hanya akun yang ditautkan dan sudah diimpor ke roster online yang dapat menerima push.</p>`:''}
 ${state.mode==='cloud'&&isAdmin()?`<div class="excel-import-box"><strong>📊 Impor Excel Jadwal & Rak</strong><p class="small muted">Unggah jadwal bulanan langsung, termasuk format NIK / Nama / tanggal 1–31. Bisa juga mengimpor rak.</p><div class="excel-import-actions"><label class="shift-upload">📅 Impor Excel Jadwal<input type="file" id="shift-excel-import" accept=".xlsx,.xls,.xlsm" /></label><label class="shift-upload">▥ Impor Excel Nomor Rak<input type="file" id="rack-excel-import" accept=".xlsx,.xls,.xlsm" /></label></div><a class="btn outline sm" href="./Template_Import_TaskMate_Jadwal_Rak.xlsx" download>⬇ Unduh template Excel</a><p class="small muted" style="margin-top:8px">Format jadwal: NIK / Nama / Tanggal / Kode Shift. Format rak: NIK / Nama / Nomor Rak. Format lama tanpa NIK tetap didukung untuk nama yang unik. Data hanya disimpan dalam tim Supabase privat.</p><details><summary>Impor cadangan JSON versi lama</summary><label class="shift-upload">📂 Impor JSON<input id="private-roster-import" type="file" accept="application/json,.json" /></label></details></div>`:''}
 ${isAdmin()?`<details class="tm-schedule-admin"><summary>Seluruh jadwal tanggal ini · ${IMPORTED.staff.filter(p=>p.schedule?.[day]).length} orang</summary><div class="staff-chip-grid">${IMPORTED.staff.filter(p=>p.schedule?.[day]).map(p=>`<div class="staff-source-chip"><strong>${esc(p.name)}</strong><small>${esc(p.schedule[day])} · ${esc(({P7:'Shift 1',S14:'Shift 2',M22:'Shift 3',O:'Libur',AO:'Libur AO',MT:'Meeting',C:'Cuti',PB:'Perbantuan',S22:'Kode khusus · jam belum ditentukan'})[p.schedule[day]]||'Kode khusus')}</small><span class="${linkedUid(p)?'linked':'pending'}">${linkedUid(p)?'Akun ditautkan':'Akun belum ditautkan'}</span></div>`).join('')}</div></details>`:''}
 ${scheduleManagerPanel()}
 </section>`;
}
function staffLinkPanel(){
 const connected=new Set(state.staffLinks.filter(l=>{const seed=IMPORTED.staff.find(p=>p.key===l.staff_key);return !l.staff_key.startsWith('nik-')||!seed||seed.racks.length||Object.keys(seed.schedule).length}).map(l=>l.user_id));
 const pending=IMPORTED.staff.filter(p=>!linkedUid(p));
 const available=state.members.filter(m=>(m.status==='approved'||state.mode==='demo')&&!connected.has(m.user_id));
 return `<section class="panel source-roster-panel"><div class="shift-summary-head"><h3>👤 Hubungkan akun karyawan</h3><span>${IMPORTED.staff.length-pending.length}/${IMPORTED.staff.length} terhubung</span></div>

 <p class="small muted" style="margin:9px 0">Sertakan NIK agar akun dan jadwal tertaut. Periksa identitas sebelum menautkan baris lama yang tidak memuat NIK.</p>
 ${state.staffLinkError?`<div class="notice" style="margin-bottom:10px">⚠ ${esc(state.staffLinkError)} · Jalankan Supabase_Setup.sql di Supabase.</div>`:''}
 ${state.mode==='demo'?'<div class="notice info">Mode demo memakai 12 karyawan contoh dari jadwal. Untuk multi-HP, aktifkan Supabase dan hubungkan akun anggota tim.</div>':''}
 ${state.mode==='cloud'&&isAdmin()&&!state.staffLinkError?`${pending.length&&available.length?`<form id="staff-link-form" class="shift-roster-form"><label>Nama dalam file Excel</label><select class="field" name="staff_key" required>${pending.map(p=>`<option value="${esc(p.key)}">${esc(p.name)}</option>`).join('')}</select><label>Akun yang sudah bergabung ke tim</label><select class="field" name="user_id" required>${available.map(m=>`<option value="${esc(m.user_id)}">${esc(memberName(m.user_id))}</option>`).join('')}</select><button class="btn primary block" type="submit">🔗 Hubungkan & impor jadwal/rak</button></form>`:'<p class="small muted">Tidak ada baris jadwal lama yang siap ditautkan. Kelola akun di menu Karyawan.</p>'}
 ${state.staffLinks.length?`<button class="btn outline block" data-action="v4-sync-import" style="margin-top:9px">↻ Cocokkan roster online dengan jadwal Cloud</button>`:''}`:''}
 ${state.staffLinks.length?`<div class="staff-link-list">${state.staffLinks.map(l=>{const p=IMPORTED.staff.find(x=>x.key===l.staff_key);return p?`<div><b>${esc(p.name)}</b><small>${esc(memberName(l.user_id))} · ${p.racks.length} rak</small></div>`:''}).join('')}</div>`:''}
 <p class="small muted" style="margin-top:10px">P7: 07.00–17.00 • S14: 14.00–23.00 • M22: 21.30–07.00. Kode O/AO/MT/C/PB/S22 tidak dijadwalkan pengingat shift; S22 menunggu konfirmasi jam kerja.</p></section>`;
}
async function importExcelStaff(file){
 if(state.mode!=='cloud'||!isAdmin()||!state.workspace)throw new Error('Hanya admin tim yang boleh impor Excel.');
 if(!file)return;
 if(!/\.(xlsx|xls|xlsm)$/i.test(file.name)||file.size>5*1024*1024)throw new Error('Pilih file Excel .xlsx/.xls maksimal 5 MB.');
 await local.library('xlsx');
 if(!window.XLSX||!window.TASKMATE_EXCEL)throw new Error('Pembaca Excel belum dimuat. Periksa koneksi internet, lalu refresh.');
 const book=window.XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false});
 const parsed=window.TASKMATE_EXCEL.parseWorkbook(book,IMPORTED.staff,Object.fromEntries(state.staffLinks.flatMap(l=>{const p=getProfile(l.user_id);return p?.nik?[[p.nik,l.staff_key]]:[]}))),sum=parsed.summary;
 if(!confirm(`Konfirmasi impor Excel:\n${sum.employees} karyawan (${sum.newEmployees} baru)\n${sum.scheduleRows} jadwal\n${sum.rackRows} nomor rak untuk ${sum.changedRackStaff} PIC\n\nJadwal yang tidak ada di file tetap disimpan. Rak aktif PIC yang tercantum dalam file akan diganti sesuai daftar impor.\n\nLanjut simpan ke Supabase?`))return;
 const wid=state.workspace.id;
 let linked=0;const failed=[];
 for(const person of parsed.employees){
  const {data,error}=await state.db.rpc('tm_import_roster',{
   p_workspace:wid,p_staff_key:person.key,p_name:person.name.slice(0,100),p_short:person.short.slice(0,40),
   p_month:Object.keys(person.schedule).sort().at(-1)?.slice(0,7)||localDay().slice(0,7),p_racks:person.racks,p_schedule:person.schedule,
   p_days:[...person.changedDays],p_replace_racks:person.racksChanged,
  });
  if(error)failed.push(person.name+': '+errMessage(error));else if(data)linked++;
 }
 await refreshCloud();
 if(failed.length)throw Error(`${linked} akun tersinkron. ${failed.length} gagal. ${failed[0]}`);
 notify(`Impor selesai. ${sum.scheduleRows} jadwal, ${sum.rackRows} rak, ${linked} akun tersinkron.`);
 const existingNiks=new Set(state.profiles.map(p=>p.nik));
 const newAccounts=parsed.employees.filter(p=>p.nik&&!existingNiks.has(p.nik)).map(p=>({nik:p.nik,name:p.name}));
 if(newAccounts.length&&confirm(`Jadwal berhasil disimpan. Buat ${newAccounts.length} akun karyawan yang belum terdaftar dari file ini? Password awal akan dibuat otomatis. Pilih Batal jika hanya ingin menyimpan jadwal.`))await createEmployees(newAccounts);
}
async function importPrivateRoster(file){
 if(state.mode!=='cloud'||!isAdmin())throw new Error('Hanya admin yang sudah login dapat mengimpor jadwal.');
 if(!file||file.size>1000000)throw new Error('Pilih JSON jadwal maksimal 1 MB.');
 let doc;try{doc=JSON.parse(await file.text())}catch{throw new Error('File JSON tidak valid.')}
 if(!/^\d{4}-\d{2}$/.test(doc.month||'')||!Array.isArray(doc.staff)||!doc.staff.length||doc.staff.length>150)throw new Error('Format data jadwal tidak sesuai.');
 const seen=new Set();const rows=[];
 for(const p of doc.staff){
  if(!/^staff-[a-zA-Z0-9-]{1,30}$/.test(p.key)||seen.has(p.key)||typeof p.name!=='string'||!p.name.trim()||!Array.isArray(p.racks)||typeof p.schedule!=='object'||!p.schedule||Array.isArray(p.schedule))throw new Error('Ada data karyawan yang tidak valid.');
  seen.add(p.key);
  const schedule={};for(const [day,code] of Object.entries(p.schedule)){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!['P7','S14','M22','O','AO','MT','C','PB','S22'].includes(code))throw new Error('Kode shift atau tanggal tidak sesuai.');schedule[day]=code;
  }
  rows.push({workspace_id:state.workspace.id,staff_key:p.key,full_name:p.name.slice(0,100),short_name:String(p.short||p.name).slice(0,40),month:doc.month,racks:p.racks.map(x=>String(x).slice(0,100)),schedule});
 }
 if(!confirm(`Impor ${rows.length} karyawan ke Supabase privat? Data dengan kunci sama akan diperbarui.`))return;
 for(let i=0;i<rows.length;i+=50){const r=await state.db.from('shift_staff_seed').upsert(rows.slice(i,i+50),{onConflict:'workspace_id,staff_key'});if(r.error)throw r.error}
 await refreshCloud();notify(`${rows.length} karyawan berhasil diimpor ke Supabase privat.`);
}
async function saveStaffLink(form){
 if(!isAdmin())throw Error('Akses Admin diperlukan.');
 const fd=new FormData(form),key=String(fd.get('staff_key')),userId=String(fd.get('user_id'));
 const {data,error}=await state.db.rpc('approve_and_link_imported_staff',{p_workspace:state.workspace.id,p_user:userId,p_staff_key:key});
 if(error)throw error;
 await refreshCloud();notify(`${data.staff_name} terhubung · ${data.scheduled_shifts} jadwal dan ${data.racks} rak diproses.`);
}
async function syncImported(){
 if(state.mode!=='cloud'||!isAdmin())throw new Error('Hanya Admin Tim yang dapat menyinkronkan impor.');
 if(!confirm('Ambil jadwal resmi terbaru dari Cloud dan selaraskan roster ONLINE untuk karyawan tertaut? Jadwal yang telah dihapus tidak dikembalikan.'))return;
 // Atomic RPC is the only path to modifying the official roster; it preserves protected records.
 let updated=0;
 for(const link of state.staffLinks){
  const staff=IMPORTED.staff.find(p=>p.key===link.staff_key);if(!staff)continue;
  const days=new Set(Object.keys(staff.schedule||{}).filter(d=>d>=localDay()));
  const r=await state.db.from('shift_roster').select('work_date').eq('workspace_id',state.workspace.id).eq('user_id',link.user_id).gte('work_date',localDay());
  if(r.error)throw r.error;for(const x of r.data||[])days.add(x.work_date);
  for(const day of [...days].sort()){
   const code=staff.schedule?.[day]||null;
   const special=['PB','S22'].includes(code);
   const {data,error}=special?await state.db.rpc('tm_import_roster',{p_workspace:state.workspace.id,p_staff_key:staff.key,p_name:staff.name,p_short:staff.short,p_month:day.slice(0,7),p_racks:staff.racks,p_schedule:{[day]:code},p_days:[day],p_replace_racks:false}):await state.db.rpc('update_imported_staff_schedule',{
    p_workspace:state.workspace.id,p_staff_key:staff.key,p_day:day,p_code:code
   });if(error)throw new Error(`${staff.name} • ${day}: ${error.message}`);
   if(special||data?.changed)updated++;
  }
 }
 await refreshCloud();notify(`Cloud tersinkron · ${updated} perubahan roster diterapkan`);
}

function effectiveShiftVersion(key,s=state.shiftNumber,day=cleanShiftDate()){
 return state.shiftTaskVersions.filter(v=>v.shift_number===s&&v.item_key===key&&v.effective_from<=day)
 .sort((a,b)=>b.effective_from.localeCompare(a.effective_from)||String(b.created_at||'').localeCompare(String(a.created_at||'')))[0]||null;
}
function shiftAreasFor(s=state.shiftNumber,day=cleanShiftDate()){
 const areas=(shiftCatalog[s]||[]).map(a=>({...a,items:a.items.map(i=>[...i])}));
 const effective=new Map();
 for(const p of state.shiftTaskVersions.filter(v=>v.shift_number===s&&v.effective_from<=day)){
  const existing=effective.get(p.item_key);
  if(!existing||p.effective_from>existing.effective_from||(p.effective_from===existing.effective_from&&String(p.created_at||'')>String(existing.created_at||'')))effective.set(p.item_key,p);
 }
 for(const p of effective.values()){
  for(const a of areas)a.items=a.items.filter(i=>i[0]!==p.item_key);
  if(p.is_active===false)continue;
  let a=areas.find(a=>a.name.toLowerCase()===String(p.area_name).toLowerCase());
  if(!a){a={name:p.area_name||'Lainnya',icon:'☑',items:[]};areas.push(a)}
  a.items.push([p.item_key,p.title,p.details||'']);
 }
 return areas.filter(a=>a.items.length);
}
const shiftItemsFor=s=>shiftAreasFor(s).flatMap(a=>a.items);
const shiftTotal=s=>shiftItemsFor(s).length;
function photoRequiredFor(key,s=state.shiftNumber,day=cleanShiftDate()){
 return key==='foto-selisih'||!!effectiveShiftVersion(key,s,day)?.photo_required;
}
function hasValidShiftPhoto(log){return shiftProofList(log).some(p=>p.mime_type?.startsWith('image/')&&!!p.client_captured_at)}
function localDay(d=new Date()){
 return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
}
function cleanShiftDate(){return /^\d{4}-\d{2}-\d{2}$/.test(state.shiftDate)?state.shiftDate:localDay();}

async function loadShiftCloud(){
 if(state.mode!=='cloud'||!state.workspace)return;
 const wid=state.workspace.id,day=cleanShiftDate(),uid=state.user?.id;
 const current=()=>state.workspace?.id===wid&&state.user?.id===uid&&cleanShiftDate()===day;
 const privateRoster=await state.db.from('shift_staff_seed').select('staff_key,full_name,short_name,month,racks,schedule').eq('workspace_id',wid);
 if(!current())return;
 if(!privateRoster.error){const people=privateRoster.data||[];IMPORTED={...window.TASKMATE_IMPORTED,month:people[0]?.month||'2026-11',staff:people.map(p=>({key:p.staff_key,name:p.full_name,short:p.short_name,racks:p.racks,schedule:p.schedule}))};}
 else{state.privateRosterError=privateRoster.error.message;}
 const [roster,logs,racks,checks,staffLinks,rackPhotos,mapPhotos,mapExtras,pointVersions,shiftAdmins,shiftPics]=await Promise.all([
  state.db.from('shift_roster').select('*').eq('workspace_id',wid).eq('work_date',day).order('start_at'),
  state.db.from('shift_logs').select('*').eq('workspace_id',wid).eq('work_date',day),
  state.db.from('shift_rack_assignments').select('*').eq('workspace_id',wid).eq('is_active',true).order('rack_name'),
  state.db.from('shift_rack_checks').select('*').eq('workspace_id',wid).eq('work_date',day),
  state.db.from('shift_staff_links').select('staff_key,user_id').eq('workspace_id',wid),
  state.db.from('shift_rack_photos').select('*').eq('workspace_id',wid).eq('work_date',day).order('created_at',{ascending:false}),
  state.db.from('shift_map_photos').select('*').eq('workspace_id',wid).eq('work_date',day),
  state.db.from('shift_map_photo_extras').select('*').eq('workspace_id',wid).eq('work_date',day),
  state.db.from('shift_task_versions').select('*').eq('workspace_id',wid),
  state.db.from('shift_shift_admins').select('*').eq('workspace_id',wid).eq('work_date',day),
  state.db.from('shift_task_pics').select('*').eq('workspace_id',wid).eq('work_date',day)
 ]);
 if(roster.error||logs.error){state.shiftReady=false;state.shiftError='Gagal memuat data shift dari Supabase.';return;}
 if(!current())return;
 state.shiftRoster=roster.data||[];state.shiftLogs=logs.data||[];
 state.rackAssignments=racks.data||[];state.rackChecks=checks.data||[];
 state.rackPhotos=rackPhotos.data||[];state.mapPhotos=[...(mapPhotos.data||[]).map(p=>({...p,tm_is_extra:false})),...(mapExtras.data||[]).map(p=>({...p,tm_is_extra:true}))];
 state.shiftAdmins=shiftAdmins.data||[];state.shiftPics=shiftPics.data||[];state.shiftPicError=shiftAdmins.error||shiftPics.error?'Pemasangan Admin Shift/PIC belum tersedia di Supabase.':'';
 state.shiftTaskVersions=pointVersions.data||[];state.shiftTaskConfigError=pointVersions.error?'Gagal memuat konfigurasi poin shift.':'';
 state.photoSetupError=rackPhotos.error||mapPhotos.error||mapExtras.error?'Modul foto rak / Map Do It belum siap di Supabase.':'';
 state.staffLinks=staffLinks.data||[];state.staffLinkError=staffLinks.error?'Tabel pemetaan akun belum diaktifkan':'';
 state.rackError=racks.error||checks.error?'Gagal memuat pengaturan rak.':'';
 const ids=state.shiftLogs.map(l=>l.id);state.shiftProofs=[];
 if(ids.length){const r=await state.db.from('shift_evidence').select('*').in('log_id',ids);if(!current())return;if(r.error){state.shiftReady=false;state.shiftError=r.error.message;return}state.shiftProofs=r.data||[]}
 state.shiftReady=true;state.shiftError='';
}
function shiftLog(item,s=state.shiftNumber){return state.shiftLogs.find(x=>x.work_date===cleanShiftDate()&&x.shift_number===s&&x.item_key===item)}
function shiftProofList(log){return log?state.shiftProofs.filter(x=>x.log_id===log.id):[]}
function shiftScheduled(s=state.shiftNumber){return state.shiftRoster.filter(r=>r.shift_number===s&&r.work_date===cleanShiftDate())}
function shiftCanCheck(s=state.shiftNumber){return state.mode==='demo'||isAdmin()||shiftScheduled(s).some(r=>r.user_id===state.user?.id)}
function shiftAdminRow(s=state.shiftNumber){return state.shiftAdmins.find(a=>a.work_date===cleanShiftDate()&&a.shift_number===s)}
function isShiftLead(s=state.shiftNumber){return state.mode==='demo'||isAdmin()||shiftAdminRow(s)?.user_id===state.user?.id}
function assignedPic(key,s=state.shiftNumber){return state.shiftPics.find(p=>p.work_date===cleanShiftDate()&&p.shift_number===s&&p.item_key===key)}
// Tugas Saya adalah tampilan standar setiap akun (termasuk Admin Tim/Admin Shift).
// Pemantauan tim harus diaktifkan secara eksplisit oleh admin dan hanya bersifat baca untuk tugas milik PIC lain.
function canMonitorShift(s=state.shiftNumber){return state.mode==='demo'||isShiftLead(s)}
function monitoringShift(s=state.shiftNumber){return state.shiftView==='team'&&canMonitorShift(s)}
function assignedToCurrentUser(key,s=state.shiftNumber){
 const p=assignedPic(key,s),linked=state.staffLinks.find(l=>l.staff_key===p?.staff_key);
 return !!(p&&linked?.user_id===state.user?.id);
}
function canPerformShiftItem(key,s=state.shiftNumber){
 if(state.mode==='demo')return true;
 if(!shiftScheduled(s).some(r=>r.user_id===state.user?.id))return false;
 if(key==='sisir-harga'||key==='map-do-it')return true;
 return assignedToCurrentUser(key,s);
}
function visibleShiftTask(key,s=state.shiftNumber){
 if(state.mode==='demo')return true;
 if(monitoringShift(s))return true;
 // Sisir Harga selalu terlihat bagi akun aktif; raknya tetap dibatasi menurut akun & roster.
 if(key==='sisir-harga')return rackListForShift(s).some(r=>r.user_id===state.user?.id);
 if(!shiftScheduled(s).some(r=>r.user_id===state.user?.id))return false;
 if(key==='map-do-it')return true;
 return assignedToCurrentUser(key,s);
}
function picStaffForShift(s=state.shiftNumber){
 const byKey=new Map(staffForDay(s).map(person=>[person.key,person]));
 for(const r of shiftScheduled(s))for(const l of state.staffLinks.filter(x=>x.user_id===r.user_id)){
  const member=IMPORTED.staff.find(x=>x.key===l.staff_key);
  if(member)byKey.set(member.key,member);
 }
 return [...byKey.values()];
}
function shiftAssignmentPanel(s=state.shiftNumber){
 const chosen=shiftAdminRow(s),staff=picStaffForShift(s),lead=shiftScheduled(s)
 .filter(r=>state.members.some(m=>m.user_id===r.user_id&&m.status==='approved'));
 if(state.shiftPicError)return `<div class="notice">⚠ ${esc(state.shiftPicError)}</div>`;
 const isManager=isShiftLead(s),total=shiftItemsFor(s).filter(([k])=>!['sisir-harga','map-do-it'].includes(k));
 if(!isManager&&!isAdmin())return `<section class="panel tm-shift-assignment"><h3>👤 PIC Shift ${s}</h3><p class="small muted">Admin Shift: <b>${esc(chosen?memberName(chosen.user_id):'Belum ditentukan')}</b></p><p class="small muted">Tugas yang tampil sesuai penugasan PIC Anda. Sisir Harga dan Map Do It tetap tersedia untuk setiap petugas terjadwal.</p></section>`;
 const panelKey=`${cleanShiftDate()}:${s}`,expanded=!!state.assignmentPanelsOpen?.[panelKey];
 const assigned=total.filter(([k])=>!!assignedPic(k,s)).length;
 return `<section class="panel tm-shift-assignment" data-expanded="${expanded}">
 <button type="button" class="tm-shift-assignment-toggle" data-action="shift-assignment-toggle" data-shift="${s}" aria-expanded="${expanded}" aria-controls="tm-shift-assignment-body">
  <span class="tm-shift-assignment-label"><strong>👑 Admin Shift & Pembagian PIC</strong><small>${esc(chosen?memberName(chosen.user_id):'Belum ada Admin Shift')} · ${assigned}/${total.length} tugas dibagi</small></span>
  <span class="tm-shift-assignment-pill">${expanded?'Tutup':'Buka'} <span aria-hidden="true" class="tm-shift-assignment-chevron">▾</span></span>
 </button>
 <div class="tm-shift-assignment-body" id="tm-shift-assignment-body" ${expanded?'':'hidden'}>
 <p class="small muted">${esc(cleanShiftDate())} · Shift ${s} · Penugasan berlaku khusus tanggal ini. Tugas tanpa PIC tidak tampil di akun karyawan.</p>
 <div class="tm-shift-admin-picker"><label><b>Admin Shift</b><small>Hanya satu orang per shift</small></label>
 <select class="field" data-action="shift-admin-select" data-shift="${s}" ${!isAdmin()?'disabled':''}><option value="">-- Belum ditentukan --</option>${lead.map(r=>`<option value="${esc(r.user_id)}" ${r.user_id===chosen?.user_id?'selected':''}>${esc(memberName(r.user_id))}</option>`).join('')}</select></div>
 ${!lead.length?'<p class="small muted">Tautkan akun dan sinkronkan jadwal dulu agar Admin Shift bisa dipilih.</p>':''}
 <div class="tm-pic-list">${shiftAreasFor(s).flatMap(area=>area.items.filter(([k])=>!['sisir-harga','map-do-it'].includes(k)).map(([key,title])=>{
 const pic=assignedPic(key,s),selected=pic?.staff_key||'';
 return `<div class="tm-pic-row"><div><strong>${esc(title)}</strong><small>${esc(area.name)}</small></div><select class="field" data-action="shift-pic-select" data-item="${esc(key)}" data-shift="${s}"><option value="">-- Belum ada PIC --</option>${staff.map(x=>`<option value="${esc(x.key)}" ${selected===x.key?'selected':''}>${esc(x.name)}${linkedUid(x)?'':' · belum login'}</option>`).join('')}</select></div>`;
 })).join('')}</div><p class="small muted">Sisir Harga otomatis tampil di semua akun sesuai nomor rak pribadi. Map Do It tetap per petugas. Perubahan PIC setelah foto/ceklis tidak diperbolehkan agar riwayat aman.</p></div></section>`;
}
async function setShiftAdmin(userId,shift){
 if(!isAdmin())throw new Error('Hanya Admin Tim yang dapat memilih Admin Shift');
 if(!userId)throw new Error('Pilih satu anggota terjadwal sebagai Admin Shift.');
 if(state.mode==='demo'){
  state.shiftAdmins=state.shiftAdmins.filter(a=>!(a.work_date===cleanShiftDate()&&a.shift_number===shift));
  state.shiftAdmins.push({work_date:cleanShiftDate(),shift_number:shift,user_id:userId});
 }else{
  const r=await state.db.rpc('set_shift_admin',{p_workspace:state.workspace.id,p_day:cleanShiftDate(),p_shift:shift,p_user:userId});if(r.error)throw r.error;
 }
 await afterShiftMutation();notify('Admin Shift berhasil ditentukan');
}
async function setShiftPic(item,staffKey,shift){
 if(!isShiftLead(shift))throw new Error('Hanya Admin Shift atau Admin Tim yang boleh membagi PIC');
 if(['sisir-harga','map-do-it'].includes(item))throw new Error('Tugas ini wajib tersedia untuk semua petugas');
 if(state.mode==='demo'){
  state.shiftPics=state.shiftPics.filter(a=>!(a.work_date===cleanShiftDate()&&a.shift_number===shift&&a.item_key===item));
  if(staffKey)state.shiftPics.push({work_date:cleanShiftDate(),shift_number:shift,item_key:item,staff_key:staffKey});
 }else{
  const r=await state.db.rpc('assign_shift_task_pic',{p_workspace:state.workspace.id,p_day:cleanShiftDate(),p_shift:shift,p_item:item,p_staff:staffKey||null});if(r.error)throw r.error;
 }
 await afterShiftMutation();notify(staffKey?'PIC berhasil ditentukan':'PIC dikosongkan');
}
function onShiftNow(s=state.shiftNumber){const now=Date.now();return shiftScheduled(s).some(r=>r.user_id===state.user?.id&&new Date(r.start_at).getTime()<=now&&new Date(r.end_at).getTime()>now)}
function todayShiftStatus(s=state.shiftNumber){if(state.mode==='demo')return 'DEMO • jadwal Excel terisi (lokal)';if(!shiftScheduled(s).length)return `Belum ada jadwal Shift ${s}`;if(onShiftNow(s))return `Sedang masuk Shift ${s}`;return shiftScheduled(s).some(x=>x.user_id===state.user?.id)?`Terjadwal Shift ${s}`:`Tidak terjadwal Shift ${s}`}
function rackListForShift(s=state.shiftNumber){
 const users=new Set(shiftScheduled(s).map(r=>r.user_id));
 return state.rackAssignments.filter(x=>x.is_active!==false&&users.has(x.user_id));
}
function rackCheck(rackId,s=state.shiftNumber){return state.rackChecks.find(c=>c.work_date===cleanShiftDate()&&c.shift_number===s&&c.assignment_id===rackId)}
function rackPhotosFor(rackId,s=state.shiftNumber){return state.rackPhotos.filter(p=>p.work_date===cleanShiftDate()&&p.shift_number===s&&p.assignment_id===rackId).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));}
function latestRackPhoto(id,s=state.shiftNumber){return rackPhotosFor(id,s)[0]||null;}
function mapPhotosFor(userId,s=state.shiftNumber){return state.mapPhotos.filter(p=>p.work_date===cleanShiftDate()&&p.shift_number===s&&p.user_id===userId).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));}
function mapPhotoFor(userId,s=state.shiftNumber){return mapPhotosFor(userId,s)[0]||null;}
function rackCheckedWithPhoto(r,s=state.shiftNumber){
 const check=rackCheck(r.id,s),photo=latestRackPhoto(r.id,s);
 if(!check?.is_checked||!photo||!photo.client_captured_at)return false;
 return true; // Checklist manual + foto kamera dengan waktu pengambilan adalah syarat selesai.
}
// Perakun di halaman Tugas Saya, per tim hanya saat memilih Pantau Semua atau ekspor.
// Foto dan centang yang telah tersimpan tetap diambil dari Supabase tanpa mengubah data lama.
function rackProgressForScope(s=state.shiftNumber,team=false){
 const all=rackListForShift(s);
 const arr=(team||state.mode==='demo')?all:all.filter(r=>r.user_id===state.user?.id);
 return {done:arr.filter(r=>rackCheckedWithPhoto(r,s)).length,total:arr.length,photos:arr.filter(r=>!!latestRackPhoto(r.id,s)).length};
}
function rackProgress(s=state.shiftNumber){return rackProgressForScope(s,true)}
function rackProgressForView(s=state.shiftNumber){return rackProgressForScope(s,monitoringShift(s))}
function mapProgressForScope(s=state.shiftNumber,team=false){
 const all=shiftScheduled(s),crew=(team||state.mode==='demo')?all:all.filter(r=>r.user_id===state.user?.id);
 return {total:crew.length,done:crew.filter(r=>!!mapPhotoFor(r.user_id,s)?.client_captured_at).length};
}
function mapProgress(s=state.shiftNumber){return mapProgressForScope(s,true)}
function mapProgressForView(s=state.shiftNumber){return mapProgressForScope(s,monitoringShift(s))}
function shiftItemDone(key,s=state.shiftNumber,scope='view'){
 const team=scope==='team'||monitoringShift(s);
 if(key==='sisir-harga'){const r=rackProgressForScope(s,team);return r.total>0&&r.done===r.total;}
 if(key==='map-do-it'){const m=mapProgressForScope(s,team);return m.total>0&&m.done===m.total;}
 const log=shiftLog(key,s);
 if(photoRequiredFor(key,s))return !!log?.is_checked&&hasValidShiftPhoto(log);
 return !!log?.is_checked;
}
function shiftDoneCount(s){return shiftItemsFor(s).filter(([key])=>shiftItemDone(key,s,'team')).length}
function myShiftItems(s){return shiftItemsFor(s).filter(([key])=>visibleShiftTask(key,s))}
function myShiftTotal(s){return myShiftItems(s).length}
function myShiftDoneCount(s){return myShiftItems(s).filter(([key])=>shiftItemDone(key,s)).length}
function shiftTabs(){return `<div class="shift-tabs" role="tablist" aria-label="Pilih shift">${shiftNumbers.map(s=>{const done=myShiftDoneCount(s),total=myShiftTotal(s);return `<button role="tab" aria-selected="${s===state.shiftNumber}" data-action="shift-select" data-shift="${s}" class="shift-tab ${s===state.shiftNumber?'active':''}"><span>Shift ${s}</span><b>${done}/${total}</b></button>`}).join('')}</div>`}
function dateControls(){return `<div class="shift-datebar"><button class="btn outline sm" data-action="shift-prev" title="Tanggal sebelumnya">‹</button><input type="date" id="shift-date" value="${cleanShiftDate()}" aria-label="Tanggal kerja"><button class="btn outline sm" data-action="shift-next" title="Tanggal berikutnya">›</button><button class="btn soft sm" data-action="shift-today">Hari ini</button></div>`}
function progressBar(done,all){return `<div class="shift-progress-track"><span style="width:${all?100*done/all:0}%"></span></div>`}


function photoAuditBadge(photo){
 if(!photo)return '';
 if(!photo.client_captured_at)return '<span class="proof-audit needs">⚠ Bukti lama: foto ulang wajib</span>';
 if(state.mode==='demo')return '<span class="proof-audit demo">◷ Waktu kamera HP (demo)</span>';
 if(!photo.server_received_at)return '<span class="proof-audit needs">⌛ Waktu server belum tersedia</span>';
 return `<span class="proof-audit good">✓ Diterima server ${esc(niceTime(photo.server_received_at))}</span>`;
}
function rackProgressDetails(s=state.shiftNumber){
 const schedule=shiftScheduled(s),allRacks=rackListForShift(s),
 racks=(state.mode==='demo'||monitoringShift(s))?allRacks:allRacks.filter(r=>r.user_id===state.user?.id),
 p={done:racks.filter(r=>rackCheckedWithPhoto(r,s)).length,total:racks.length,
 photos:racks.filter(r=>!!latestRackPhoto(r.id,s)).length};
 if(!schedule.length)return `<div class="rack-panel"><div class="notice info">Belum ada jadwal Shift ${s}; tambah petugas agar foto dan ceklis rak aktif.</div></div>`;
 if(!racks.length)return `<div class="rack-panel"><div class="notice info">${state.mode!=='demo'?'Belum ada rak yang ditugaskan ke akun Anda pada Shift '+s+'. Minta admin menyinkronkan PIC rak.':'Daftar rak petugas belum dimasukkan.'}</div></div>`;
 const groups=[...new Set(racks.map(x=>x.user_id))];
 return `<div class="rack-panel"><div class="rack-head"><b>Foto kamera + crop tiap rak</b><span>${p.done}/${p.total} selesai</span></div>
 <div class="rack-target-stats">${state.mode!=='demo'?(monitoringShift(s)?'<span>Pantau semua PIC</span>':'<span>Rak saya saja</span>'):''}<span>📷 ${p.photos}/${p.total} foto rak</span><span>✓ ${p.done} sudah dicek manual</span></div>
 <div class="tm-inner-scroll-note" aria-hidden="true">↕ Gulir nomor rak di dalam kotak ini</div>
 <div class="tm-rack-scroll" data-taskmate-inner-scroll="rack" data-taskmate-scroll-scope="${esc(cleanShiftDate())}:${s}:rack" tabindex="0" role="region" aria-label="Daftar nomor rak Sisir Harga — gulir daftar rak">
 ${groups.map(u=>{
  const list=racks.filter(r=>r.user_id===u),finished=list.filter(r=>rackCheckedWithPhoto(r,s)).length;
  return `<div class="rack-person"><div class="rack-person-head"><b>${esc(memberName(u))}</b><small>${finished}/${list.length} rak</small></div>
  ${list.map(r=>{
   const ch=rackCheck(r.id,s),photo=latestRackPhoto(r.id,s),photos=rackPhotosFor(r.id,s),ok=rackCheckedWithPhoto(r,s),can=shiftCanCheck(s)&&(state.mode==='demo'||state.user?.id===u);
   return `<div class="rack-photo-row ${ok?'done':''}"><div class="rack-photo-top"><label class="rack-checkbox"><input type="checkbox" data-action="shift-rack-check" data-id="${esc(r.id)}" ${ok?'checked':''} ${!can||!photo?'disabled':''}><strong>${esc(r.rack_name)}</strong></label><small>${ok?'✓ Selesai':'Belum selesai'}</small></div>
   <div class="rack-photo-actions"><button type="button" class="shift-upload ${!can?'disabled':''}" data-action="camera-open" data-kind="rack" data-id="${esc(r.id)}" ${!can?'disabled':''}>📷 ${photo?'＋ Tambah foto rak':'Kamera rak + crop'}</button>
   </div>
   ${photos.length?tmPhotoGrid('rack',r.id,photos,'Rak '+r.rack_name):''}
   <div class="rack-photo-ai">${photoAuditBadge(photo)}${photo?'<span class="proof-audit good">✓ Foto tersimpan · periksa label harga langsung</span>':''}${ch?.manual_note?`<p>✓ Catatan: ${esc(ch.manual_note)}</p>`:''}</div>
   </div>`;
  }).join('')}</div>`;
 }).join('')}</div>
 <p class="small muted" style="margin-top:12px">Setiap rak wajib difoto menggunakan kamera aplikasi dan di-crop sesuai area rak. Setelah foto tersimpan di cloud, PIC wajib memeriksa langsung semua label harga pada rak sebelum mencentang selesai. Foto dan waktu pengambilan tetap tercatat.</p></div>`;
}
function mapProgressDetails(s=state.shiftNumber){
 const allCrew=shiftScheduled(s),crew=(state.mode==='demo'||monitoringShift(s))?allCrew:allCrew.filter(r=>r.user_id===state.user?.id),p=mapProgress(s);
 return `<div class="rack-panel map-panel"><div class="rack-head"><b>Map Do It per karyawan</b><span>${p.done}/${p.total} foto</span></div>
 <div class="map-progress-help">Target otomatis: <b>${p.total} foto</b> dari <b>${p.total} petugas</b> yang masuk Shift ${s}. Minimal satu foto kamera langsung per petugas; boleh tambah foto sesuai kebutuhan.</div>
 <div class="tm-inner-scroll-note" aria-hidden="true">↕ Gulir daftar petugas Map Do It di dalam kotak ini</div>
 <div class="tm-map-scroll" data-taskmate-inner-scroll="map" data-taskmate-scroll-scope="${esc(cleanShiftDate())}:${s}:map" tabindex="0" role="region" aria-label="Daftar petugas dan isian nomor rak Map Do It — gulir di dalam kotak">
 ${crew.length?crew.map(r=>{
  const file=mapPhotoFor(r.user_id,s),files=mapPhotosFor(r.user_id,s),can=shiftCanCheck(s)&&(state.mode==='demo'||state.user?.id===r.user_id);
  return `<div class="map-crew-card" data-crew="${esc(r.user_id)}"><div class="map-crew-top"><b>${esc(memberName(r.user_id))}</b>${file?.client_captured_at?'<span class="mini-done">✓ Foto terkirim</span>':'<span class="mini-todo">Belum ada foto v7</span>'}</div>
  <div class="map-crew-content"><input class="field" data-map-note="${esc(r.user_id)}" maxlength="100" placeholder="Rak yang di-Map Do It (contoh: HA5)" value="${esc(file?.rack_note||'')}" ${!can?'disabled':''}>
  <div class="map-crew-actions"><button type="button" class="shift-upload ${!can?'disabled':''}" data-action="camera-open" data-kind="map" data-id="${esc(r.user_id)}" ${!can?'disabled':''}>📷 ${file?'＋ Tambah foto Map Do It':'Ambil foto Map Do It'}</button>
  </div>${files.length?tmPhotoGrid('map',r.user_id,files,'Map Do It '+memberName(r.user_id)):''}</div></div>`;
 }).join(''):'<div class="notice info">Belum ada petugas terjadwal pada shift ini.</div>'}</div>
 <p class="small muted" style="margin-top:12px">Map Do It pada Tugas Saya otomatis selesai setelah foto Anda tersimpan. Pantau Semua menampilkan progres seluruh petugas. Foto tambahan dapat diunggah tanpa menghapus foto sebelumnya.</p></div>`;
}
function shiftPage(){
 const s=state.shiftNumber,day=cleanShiftDate(),areas=shiftAreasFor(s),work=shiftScheduled(s),done=myShiftDoneCount(s),all=myShiftTotal(s),can=shiftCanCheck(s),watchAll=monitoringShift(s);
 const filter=state.shiftFilter;
 return `${shiftTabs()}<section class="shift-hero"><div><div class="tagline">DAILY SHIFT CHECKLIST</div><h2>Shift ${s} · Operasional Toko</h2><p>Checklist per area, pencapaian, PIC rak, foto tiap rak dan Map Do It per petugas.</p><span class="shift-status">${esc(todayShiftStatus(s))}</span></div><div class="shift-hero-score"><b>${done}<small> / ${all}</small></b><span>Pekerjaan selesai</span></div></section>
 <div class="shift-page-controls tm-pro-shift-tools">${dateControls()}<div class="tm-pro-shift-actions"><button type="button" class="btn soft sm" data-action="sync" aria-label="Sinkronkan sekarang">↻ Sinkronkan</button><button class="btn outline sm" data-action="shift-export">↓ Rekap Shift ${s}</button></div></div>
 ${rosterSourcePanel(s)}
 ${shiftAssignmentPanel(s)}
 <div class="tm-my-tasks-toolbar" aria-label="Pilihan tampilan tugas"><div><strong>${watchAll?'Pantauan Tim':'Tugas Saya'}</strong><small>${watchAll?'Seluruh tugas shift • hanya PIC yang dapat mengerjakan tugas':'Hanya tugas yang ditugaskan kepada akun Anda • Sisir Harga tetap tersedia'}</small></div>${canMonitorShift(s)?`<div class="tm-shift-view-options"><button type="button" data-action="shift-view" data-view="mine" class="${!watchAll?'active':''}" aria-pressed="${!watchAll}">👤 Tugas Saya</button><button type="button" data-action="shift-view" data-view="team" class="${watchAll?'active':''}" aria-pressed="${watchAll}">👁 Pantau Semua</button></div>`:''}</div>
 <div class="tm-retail-actions tm-shift-quick"><button class="btn outline sm" data-action="shift-jump" data-id="tm-shift-roster">Jadwal</button><button class="btn outline sm" data-action="shift-jump" data-id="tm-shift-racks">Sadar Rak</button>${visibleShiftTask('sisir-harga')?'<button class="btn outline sm" data-action="shift-jump" data-id="tm-shift-sisir-harga">Sisir Harga</button>':''}${visibleShiftTask('map-do-it')?'<button class="btn outline sm" data-action="shift-jump" data-id="tm-shift-map-do-it">Map Do It</button>':''}${isAdmin()?'<button class="btn soft sm" data-action="assign-pics-auto">Bagikan PIC kosong</button>':''}</div>${shiftPointManager(s)}
 ${state.shiftError?`<div class="notice" style="margin-bottom:16px">⚠ ${esc(state.shiftError)}</div>`:''}${state.rackError?`<div class="notice" style="margin-bottom:16px">⚠ ${esc(state.rackError)}</div>`:''}${state.photoSetupError?`<div class="notice" style="margin-bottom:16px">⚠ ${esc(state.photoSetupError)}</div>`:''}
 <div class="shift-progress"><div class="shift-progress-head"><b>${watchAll?'Progres Seluruh Shift':'Progres Tugas Saya'} · Shift ${s}</b><strong>${all?Math.round(done/all*100):0}%</strong></div>${progressBar(done,all)}<small>${done} selesai · ${all-done} belum dikerjakan · tiap tanggal tersimpan terpisah</small></div>
 <div class="shift-check-toolbar"><b>Status pekerjaan</b><div class="seg">${[['all','Semua'],['todo','Belum'],['done','Selesai']].map(([key,label])=>`<button data-action="shift-filter" data-filter="${key}" class="${filter===key?'active':''}">${label}</button>`).join('')}</div></div>
 ${!can&&state.mode==='cloud'?`<div class="notice info">Anda bisa memantau laporan, tetapi hanya petugas terjadwal Shift ${s} atau admin yang dapat mengisi checklist.</div>`:''}
 <div class="shift-layout"><div class="shift-area-list">${areas.map(area=>{
  const visible=area.items.filter(([key])=>visibleShiftTask(key,s)&&(filter==='all'||(filter==='done'?shiftItemDone(key,s):!shiftItemDone(key,s))));
  if(!visible.length)return '';
  const visibleAreaItems=area.items.filter(([key])=>visibleShiftTask(key,s));
  const count=visibleAreaItems.filter(([key])=>shiftItemDone(key,s)).length;
  return `<section class="shift-area"><div class="shift-area-head"><div class="shift-area-icon">${area.icon}</div><div><h3>${esc(area.name)}</h3><span>${count} dari ${visibleAreaItems.length} selesai</span></div><b>${visibleAreaItems.length?Math.round(count/visibleAreaItems.length*100):0}%</b></div>
   ${visible.map(([key,title,hint])=>{
    const log=shiftLog(key,s),ok=shiftItemDone(key,s),proofs=shiftProofList(log),isRack=key==='sisir-harga',isMap=key==='map-do-it',photoRequired=photoRequiredFor(key,s),itemCan=canPerformShiftItem(key,s),pic=assignedPic(key,s),picName=IMPORTED.staff.find(x=>x.key===pic?.staff_key)?.name;
    const isAuto=isRack||isMap,detail=isRack?rackProgressForView(s):isMap?mapProgressForView(s):null;
    const autoHint=isAuto?(watchAll?'Seluruh tim':'Tugas Anda')+` · ${detail.done}/${detail.total} ${isRack?'rak selesai':'foto petugas'} · otomatis tercentang`:'';
    return `<div id="tm-shift-${esc(key)}" class="shift-item ${ok?'complete':''}"><div class="shift-item-main">${isAuto?`<span class="tm-auto-check ${ok?'done':''}" role="checkbox" aria-checked="${ok}" aria-readonly="true" aria-label="${esc(title)}: ${ok?'Selesai otomatis':'Belum selesai'}" title="${esc(autoHint)}">${ok?'✓':'·'}</span>`:`<input type="checkbox" data-action="shift-check" data-id="${esc(key)}" aria-label="${esc(title)}" ${ok?'checked':''} ${!itemCan?'disabled':''}>`}<div class="shift-item-text"><strong>${esc(title)}</strong><p>${esc(hint)}</p>${isAuto?`<small class="tm-auto-check-note">${esc(autoHint)}</small>`:''}${!isAuto&&picName?`<small class="tm-pic-indicator">👤 PIC: ${esc(picName)}${watchAll&&!itemCan?' · hanya pantau':''}</small>`:''}${ok?`<small class="tm-shift-done-text">✓ ${isRack?(watchAll?'Seluruh rak Shift '+s:'Seluruh rak Anda')+' sudah selesai':isMap?(watchAll?'Semua foto petugas sudah masuk':'Foto Map Do It Anda tersimpan'):'Selesai oleh '+esc(memberName(log?.completed_by))+' · '+esc(niceTime(log?.completed_at))}</small>`:''}${photoRequired&&!hasValidShiftPhoto(log)?'<small style="color:#bc6b25">Wajib foto kamera + timestamp</small>':''}</div></div>
    ${isRack?rackProgressDetails(s):isMap?mapProgressDetails(s):`<div class="shift-item-footer"><button type="button" class="shift-upload ${!itemCan?'disabled':''}" data-action="camera-open" data-kind="shift" data-id="${esc(key)}" ${!itemCan?'disabled':''}>📷 Kamera multi-foto + timestamp</button><span>${proofs.length} bukti tersimpan</span>${tmPhotoGrid('shift',key,proofs,title)}</div>`}
    ${key==='general-cleaning'?`<div class="shift-note">${key==='map-do-it'?'Rak hari ini':'Area / jadwal GC'}: <input class="field" value="${esc(log?.note||'')}" data-shift-note="${esc(key)}" placeholder="${key==='map-do-it'?'Contoh: Rak minuman A3':'Contoh: GC gudang sesuai jadwal'}" ${!can?'disabled':''}><button class="btn soft sm" data-action="shift-save-note" data-id="${esc(key)}" ${!can?'disabled':''}>Simpan</button></div>`:''}
    </div>`}).join('')}</section>`}).join('')||'<div class="panel"><p class="small muted">Tidak ada pekerjaan pada filter ini.</p></div>'}</div>
 <aside class="shift-side"><div class="panel" id="tm-shift-roster"><h3>👥 Jadwal Shift ${s}</h3><p class="small muted" style="margin:8px 0 13px">${esc(day)} · hanya petugas yang sedang bertugas menjadi target push.</p>
 ${work.length?work.map(r=>`<div class="shift-roster-row"><div><strong>${esc(memberName(r.user_id))}</strong><small>${esc(new Date(r.start_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))} – ${esc(new Date(r.end_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</small></div>${isAdmin()?`<button class="btn danger sm" data-action="shift-remove-roster" data-id="${esc(r.id)}">Hapus</button>`:''}</div>`).join(''):`<p class="small muted">Belum ada petugas terjadwal.</p>`}
 ${isAdmin()?`<form id="shift-roster-form" class="shift-roster-form"><div class="form-grp"><label>Anggota</label><select class="field" name="user_id" required>${state.members.filter(m=>m.status==='approved'||state.mode==='demo').map(m=>`<option value="${esc(m.user_id)}">${esc(memberName(m.user_id))}</option>`).join('')}</select></div><div class="form-grp"><label>Mulai (tanggal & jam)</label><input class="field" type="datetime-local" name="start_at" required></div><div class="form-grp"><label>Selesai (tanggal & jam)</label><input class="field" type="datetime-local" name="end_at" required></div><button type="submit" class="btn primary block">＋ Simpan jadwal Shift ${s}</button><p class="small muted">Tanggal kerja: <b>${esc(day)}</b>. Shift 3 dimulai pukul 21.30 tanggal ini dan selesai pukul 07.00 keesokan harinya.</p></form>`:''}</div>
 <div class="panel" id="tm-shift-racks"><h3>Sadar Rak</h3><p class="small muted" style="margin:9px 0 11px">Satu rak dapat ditugaskan ke satu atau beberapa petugas. Setiap PIC ceklis raknya secara terpisah saat masuk shift.</p>
 ${state.rackAssignments.filter(r=>r.is_active!==false).length?`<details class="tm-rack-directory-details"><summary><span>▤ Lihat ${state.rackAssignments.filter(r=>r.is_active!==false).length} rak aktif</span><small>Ketuk untuk tampilkan daftar</small></summary><div class="rack-directory">${state.rackAssignments.filter(r=>r.is_active!==false).map(r=>`<div class="rack-directory-row"><div><strong>${esc(r.rack_name)}</strong><small>${esc(memberName(r.user_id))}</small></div>${isAdmin()?`<button class="btn ghost sm" data-action="shift-rack-deactivate" data-id="${esc(r.id)}">Nonaktif</button>`:''}</div>`).join('')}</div></details>`:'<p class="small muted">Daftar rak belum dimasukkan.</p>'}
 ${isAdmin()?`<form id="rack-assign-form" class="shift-roster-form"><div class="form-grp"><label>PIC / karyawan</label><select class="field" name="user_id" required>${state.members.filter(m=>m.status==='approved'||state.mode==='demo').map(m=>`<option value="${esc(m.user_id)}">${esc(memberName(m.user_id))}</option>`).join('')}</select></div><div class="form-grp"><label>Nama rak / kode rak</label><input class="field" name="rack_name" maxlength="100" placeholder="Contoh: Rak A1 – snack" required></div><button class="btn primary block" type="submit">＋ Tambah tanggung jawab rak</button><p class="small muted">Impor nomor rak dari panel jadwal dan rak bila tersedia.</p></form>`:''}</div>
 ${staffLinkPanel()}
 <div class="panel"><h3>🔔 ${window.TASKMATE_NATIVE_APP?'Pengingat Android':'Push reminder shift'}</h3><p class="small muted" style="margin:10px 0">${window.TASKMATE_NATIVE_APP?'Notifikasi lokal dijadwalkan saat shift dimulai dan setiap 2 jam. Pengingat dapat muncul saat APK ditutup; status pekerjaan di HP lain diperbarui setelah sinkron.':'Petugas aktif menerima pengingat saat shift dimulai dan tiap 2 jam selama masih ada checklist yang belum selesai.'}</p><button class="btn primary block" data-action="enable-push">${window.TASKMATE_NATIVE_APP?'Aktifkan pengingat Android':'Aktifkan push di HP ini'}</button><button class="btn soft block" style="margin-top:8px" data-action="shift-test-alarm">${window.TASKMATE_NATIVE_APP?'🔔 Tes notifikasi dalam 10 detik':'🔊 Tes suara alarm'}</button><p class="small muted" style="margin-top:10px">${window.TASKMATE_NATIVE_APP?'Pengingat lokal dijadwalkan di perangkat dan tidak memerlukan Firebase. Push dari server membutuhkan integrasi FCM tersendiri. Waktu notifikasi dapat bergeser karena penghematan baterai.':'Push saat aplikasi tertutup memerlukan Supabase, HTTPS, VAPID dan server cron. Ini bukan alarm sistem yang berbunyi terus-menerus.'}</p></div></aside></div>`;
}
async function afterShiftMutation(){await loadShiftCloud();render();saveSnapshot().catch(()=>{});}

async function toggleShiftCheck(key,checked){
 if(protectedShiftPoints.has(key)||!canPerformShiftItem(key))throw Error('Tugas ini belum ditugaskan kepada akun Anda.');
 const old=shiftLog(key);
 const pending=queueItems.some(x=>x.kind==='shift-photo'&&x.payload.key===key&&x.payload.day===cleanShiftDate()&&x.payload.shift===state.shiftNumber&&['waiting','sending'].includes(x.status));
 if(photoRequiredFor(key)&&checked&&!hasValidShiftPhoto(old)&&!pending)throw Error('Ambil foto dari kamera terlebih dahulu.');
 await queueOperation('shift-check',{...workScope(),key,checked,version:old?.updated_at||null,label:shiftItemTitle(key)});
 render();notify('Checklist shift masuk antrean.');
}
async function saveShiftNote(key,note){
 if(key!=='general-cleaning'||!canPerformShiftItem(key))throw Error('Catatan hanya tersedia untuk PIC pekerjaan ini.');
 await queueOperation('shift-note',{...workScope(),key,note:String(note||'').trim().slice(0,300),version:shiftLog(key)?.updated_at||null,label:'Catatan '+shiftItemTitle(key)});
 notify('Catatan masuk antrean.');
}
async function uploadShiftProof(key,files,capturedAt){
 if(!canPerformShiftItem(key)||protectedShiftPoints.has(key))throw Error('Pilih pekerjaan yang menjadi tanggung jawab Anda.');
 const title=shiftItemTitle(key);
 await photoOperation('shift-photo',files,{...workScope(),key,label:title},capturedAt,{userName:currentUserName(),shiftNumber:state.shiftNumber,itemLabel:title,areaLabel:'Checklist Shift',now:capturedAt});
}
async function openShiftProof(id){
 const photo=state.shiftProofs.find(x=>x.id===id);
 if(photo)await previewEvidence('shift-evidence',photo.object_path,photo.file_name);
}

async function saveShiftRoster(form){
 if(!isAdmin())throw new Error('Hanya admin yang dapat mengatur shift');
 const fd=new FormData(form),userId=String(fd.get('user_id')||''),start=new Date(String(fd.get('start_at'))+'+07:00'),end=new Date(String(fd.get('end_at'))+'+07:00');
 if(!state.members.some(m=>m.user_id===userId&&(m.status==='approved'||state.mode==='demo')))throw new Error('Anggota belum disetujui');
 if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start||end-start>20*3600000)throw new Error('Jam selesai harus setelah jam mulai, durasi maksimum 20 jam.');
 const v={workspace_id:state.workspace.id,user_id:userId,shift_number:state.shiftNumber,work_date:cleanShiftDate(),start_at:start.toISOString(),end_at:end.toISOString()};
 if(state.mode==='demo'){state.shiftRoster=state.shiftRoster.filter(r=>!(r.user_id===userId&&r.work_date===v.work_date&&r.shift_number===v.shift_number));state.shiftRoster.push({id:uid(),...v})}
 else{const r=await state.db.from('shift_roster').upsert(v,{onConflict:'workspace_id,work_date,shift_number,user_id'});if(r.error)throw r.error}
 await afterShiftMutation();notify(`Jadwal Shift ${state.shiftNumber} disimpan`);
}
async function removeShiftRoster(id){if(!isAdmin())throw new Error('Hanya admin yang dapat menghapus jadwal');if(!confirm('Hapus jadwal petugas ini?'))return;
 if(state.mode==='demo')state.shiftRoster=state.shiftRoster.filter(r=>r.id!==id);
 else{const r=await state.db.from('shift_roster').delete().eq('id',id);if(r.error)throw r.error}
 await afterShiftMutation();notify('Jadwal berhasil dihapus');
}
async function saveRackAssignment(form){
 if(!isAdmin())throw new Error('Hanya admin yang dapat menentukan rak tanggung jawab');
 const fd=new FormData(form),userId=String(fd.get('user_id')||''),rackName=String(fd.get('rack_name')||'').trim().slice(0,100);
 if(!state.members.some(m=>m.user_id===userId&&(m.status==='approved'||state.mode==='demo')))throw new Error('Pilih anggota tim yang sudah disetujui');
 if(!rackName)throw new Error('Masukkan nama rak');
 const old=state.rackAssignments.find(x=>x.user_id===userId&&x.rack_name.toLowerCase()===rackName.toLowerCase()&&x.is_active!==false);
 if(old)throw new Error('PIC ini sudah memiliki rak yang sama');
 const v={workspace_id:state.workspace.id,user_id:userId,rack_name:rackName,is_active:true};
 if(state.mode==='demo')state.rackAssignments.push({id:uid(),...v});
 else{const r=await state.db.from('shift_rack_assignments').upsert(v,{onConflict:'workspace_id,user_id,rack_name'});if(r.error)throw r.error}
 await afterShiftMutation();notify('Tanggung jawab rak berhasil ditambahkan');
}
async function deactivateRack(id){
 if(!isAdmin())throw new Error('Hanya admin dapat menonaktifkan rak');
 if(!confirm('Nonaktifkan tanggung jawab rak ini? Histori ceklis tetap tersimpan.'))return;
 if(state.mode==='demo'){const r=state.rackAssignments.find(x=>x.id===id);if(r)r.is_active=false}
 else{const r=await state.db.from('shift_rack_assignments').update({is_active:false}).eq('id',id);if(r.error)throw r.error}
 await afterShiftMutation();notify('Tanggung jawab rak dinonaktifkan');
}
function validateExtraPhoto(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Pilih foto JPG, PNG, atau WebP.');
 if(file.size>8*1024*1024)throw new Error('Foto maksimal 8 MB. Kompres atau ambil ulang foto.');
}

async function uploadRackPhoto(id,files,capturedAt){
 const file=files?.[0];if(!file)return;validateExtraPhoto(file);
 const rack=state.rackAssignments.find(r=>r.id===id&&r.is_active!==false);
 if(!rack||!shiftScheduled().some(r=>r.user_id===rack.user_id)||(!isAdmin()&&rack.user_id!==state.user.id))throw Error('Rak tidak ditugaskan kepada akun Anda.');
 const title='Rak '+rack.rack_name;
 await photoOperation('rack-photo',[file],{...workScope(),target:id,person:rack.user_id,label:title},capturedAt,{userName:currentUserName(),shiftNumber:state.shiftNumber,itemLabel:title,areaLabel:'Sisir Harga · PIC '+memberName(rack.user_id),now:capturedAt});
}

async function uploadMapPhoto(userId,files,capturedAt){
 const file=files?.[0];if(!file)return;validateExtraPhoto(file);
 if(!shiftScheduled().some(r=>r.user_id===userId)||(!isAdmin()&&state.user.id!==userId))throw Error('Petugas tidak masuk shift ini.');
 const note=String(activeCamera?.mapNote||'').trim().slice(0,100);
 if(note.length<2)throw Error('Isi kode atau nama rak terlebih dahulu.');
 await photoOperation('map-photo',[file],{...workScope(),person:userId,note,label:'Map Do It · '+note},capturedAt,{userName:currentUserName(),shiftNumber:state.shiftNumber,itemLabel:'Map Do It',areaLabel:'Rak '+note,now:capturedAt});
}
async function openExtraProof(kind,id){
 const photo=(kind==='rack'?state.rackPhotos:state.mapPhotos).find(x=>x.id===id);
 if(photo)await previewEvidence('shift-extra-evidence',photo.object_path,photo.file_name);
}
async function toggleRackCheck(id,checked){
 const rack=state.rackAssignments.find(r=>r.id===id&&r.is_active!==false);
 if(!rack||!shiftScheduled().some(r=>r.user_id===rack.user_id)||(!isAdmin()&&rack.user_id!==state.user.id))throw Error('Rak tidak ditugaskan kepada akun Anda.');
 const pending=queueItems.some(x=>x.kind==='rack-photo'&&x.payload.target===id&&x.payload.day===cleanShiftDate()&&x.payload.shift===state.shiftNumber&&['waiting','sending'].includes(x.status));
 if(checked&&!latestRackPhoto(id)?.client_captured_at&&!pending)throw Error('Ambil foto rak terlebih dahulu.');
 if(checked&&!confirm('Sudah memeriksa dan memperbaiki seluruh label harga rak ini?')){render();return;}
 await queueOperation('rack-check',{...workScope(),target:id,person:rack.user_id,checked,version:rackCheck(id)?.updated_at||null,label:'Checklist rak '+rack.rack_name});
 render();notify('Checklist rak masuk antrean.');
}
function urlBase64ToUint8Array(base64){const pad='='.repeat((4-base64.length%4)%4),raw=atob((base64+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0));}

// TM_NATIVE_LOCAL_REMINDERS_V135: Pengingat sistem Android (offline, BUKAN FCM).
// Semua pengingat lokal diurutkan dari roster/jadwal terhubung. Android dapat menunda jadwal karena hemat baterai.
const TM_NATIVE_LOCAL_RANGE_START=120000000;
const TM_NATIVE_LOCAL_RANGE_END=189999999;
let tmNativeLastSyncAt=0;
let tmNativeSyncPromise=null;
const tmNativePlugin=()=>window.TASKMATE_NATIVE_APP?window.Capacitor?.Plugins?.LocalNotifications:null;
// TM_NATIVE_SOUND_CHANNEL_V1351: separate Android 8+ audible channel; no icon/theme modifications.
const TM_NATIVE_SOUND_CHANNEL_ID='taskmate_shift_alarm_v1351';
async function tmNativeEnsureSoundChannel(){
 const plugin=tmNativePlugin();if(!plugin)throw new Error('Notifikasi Android tidak tersedia.');
 await plugin.createChannel({
  id:TM_NATIVE_SOUND_CHANNEL_ID,
  name:'Pengingat Shift & Deadline TaskMate',
  description:'Pengingat jadwal shift dan deadline dengan suara serta getaran',
  importance:4,
  visibility:1,
  vibration:true,
  sound:'taskmate_alert.wav'
 });
}

const tmNativeKey=()=>
 'taskmate-native-local-'+(state.workspace?.id||'')+':'+(state.user?.id||'');
function tmNativeWorkday(date){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;
}
function tmNativeDateAt(day,hh,mm=0){return new Date(day+'T'+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+':00+07:00')}
function tmNativeIsOurId(n){return Number.isInteger(n?.id)&&n.id>=TM_NATIVE_LOCAL_RANGE_START&&n.id<=TM_NATIVE_LOCAL_RANGE_END}
function tmNativeHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),16777619)}return h>>>0}
function tmNativeBuildReminders(){
 const now=Date.now(),end=now+8*86400000,list=[];
 const keys=new Set(state.staffLinks.filter(l=>l.user_id===state.user?.id).map(l=>l.staff_key));
 const people=IMPORTED.staff.filter(p=>keys.has(p.key));
 const shiftClock={1:[7,0,17,0],2:[14,0,23,0],3:[21,30,7,0]};
 const shiftsSeen=new Set();
 for(let i=0;i<8;i++){
  const day=tmNativeWorkday(new Date(now+i*86400000));
  for(const s of [1,2,3]){
   const code=CODE_FOR_SHIFT[s];
   const imported=people.some(p=>p.schedule?.[day]===code);
   const fromRoster=state.shiftRoster.some(r=>r.user_id===state.user?.id&&r.work_date===day&&Number(r.shift_number)===s);
   if(!imported&&!fromRoster)continue;
   if(day===cleanShiftDate()){const assigned=shiftItemsFor(s).filter(([key])=>canPerformShiftItem(key,s)&&(key!=='sisir-harga'||rackProgressForScope(s,false).total>0));if(assigned.length&&assigned.every(([key])=>shiftItemDone(key,s)))continue;}
   const key=day+':'+s;if(shiftsSeen.has(key))continue;shiftsSeen.add(key);
   const [sh,sm,eh,em]=shiftClock[s];let begin=tmNativeDateAt(day,sh,sm);let finish=tmNativeDateAt(day,eh,em);
   if(finish<=begin)finish=new Date(finish.getTime()+86400000);
   const daySerial=Math.floor((Date.UTC(Number(day.slice(0,4)),Number(day.slice(5,7))-1,Number(day.slice(8,10)))-Date.UTC(2020,0,1))/86400000);
   if(daySerial<0||daySerial>100000)continue;
   for(let n=0,at=begin.getTime();at<finish.getTime()&&n<7;n++,at+=2*3600000){
    if(at<=now+15000||at>end)continue;
    list.push({id:120000000+daySerial*100+s*10+n,title:n===0?'⏰ Shift '+s+' dimulai':'🔔 Pengingat Shift '+s,
      body:n===0?'Shift Anda dimulai. Buka TaskMate dan periksa tugas.':'Periksa kembali pekerjaan dan checklist Shift '+s+'.',
      schedule:{at:new Date(at)},extra:{kind:'shift',shift:String(s),day}});
   }
  }
 }
 const assignedTasks=state.tasks.filter(t=>t.status!=='done'&&t.due_at&&(t.assignee_id===state.user?.id||t.assignee_id===null));
 for(const task of assignedTasks.slice(0,70)){
  const when=new Date(task.due_at).getTime()-30*60000;
  if(!Number.isFinite(when)||when<=now+15000||when>end)continue;
  list.push({id:160000000+(tmNativeHash(task.id+':'+task.due_at)%20000000),title:'⏰ Deadline TaskMate',
    body:(String(task.title||'Tugas').slice(0,100))+' — jatuh tempo dalam 30 menit',schedule:{at:new Date(when)},extra:{kind:'task',taskId:String(task.id)}});
 }
 // Android membatasi banyaknya alarm dalam kondisi tertentu; batasi 60 terdekat.
 return list.sort((a,b)=>a.schedule.at.getTime()-b.schedule.at.getTime()).slice(0,60);
}
async function tmNativeClearReminders(){
 const plugin=tmNativePlugin();if(!plugin)return;
 const {notifications=[]}=await plugin.getPending();const own=notifications.filter(tmNativeIsOurId);
 if(own.length)await plugin.cancel({notifications:own.map(({id})=>({id}))});
}
async function tmNativeSyncReminders(force=false){
 const plugin=tmNativePlugin();
 if(!plugin||state.mode!=='cloud'||!state.user||!state.workspace)return 0;
 if(localStorage.getItem(tmNativeKey())!=='enabled')return 0;
 if(tmNativeSyncPromise)return tmNativeSyncPromise;
 if(!force&&Date.now()-tmNativeLastSyncAt<20000)return 0;
 tmNativeSyncPromise=(async()=>{
  const perm=await plugin.checkPermissions();if(perm.display!=='granted')return 0;
  await tmNativeEnsureSoundChannel();
  const entries=tmNativeBuildReminders().map(n=>({...n,channelId:TM_NATIVE_SOUND_CHANNEL_ID}));
  await tmNativeClearReminders();
  if(entries.length)await plugin.schedule({notifications:entries});
  tmNativeLastSyncAt=Date.now();
  return entries.length;
 })().finally(()=>{tmNativeSyncPromise=null});
 return tmNativeSyncPromise;
}
async function tmNativeEnableReminders(){
 const plugin=tmNativePlugin();
 if(!plugin)throw new Error('Plugin LocalNotifications belum terpasang. Buat APK baru dengan patch ini.');
 if(state.mode!=='cloud'||!state.user||!state.workspace)throw new Error('Masuk ke akun Cloud TaskMate dahulu.');
 let perm=await plugin.checkPermissions();
 if(perm.display!=='granted')perm=await plugin.requestPermissions();
 if(perm.display!=='granted')throw new Error('Izin notifikasi belum diberikan di Setelan Android.');
 localStorage.setItem(tmNativeKey(),'enabled');
 const count=await tmNativeSyncReminders(true);
 notify(count?('✓ '+count+' pengingat Android dijadwalkan. Tetap bisa muncul saat APK ditutup.'):'Izin aktif. Belum ada jadwal shift atau deadline 8 hari ke depan.');
}
async function tmNativeTestReminder(){
 const plugin=tmNativePlugin();if(!plugin)throw new Error('Plugin belum tersedia di APK ini.');
 let perm=await plugin.checkPermissions();if(perm.display!=='granted')perm=await plugin.requestPermissions();
 if(perm.display!=='granted')throw new Error('Aktifkan izin notifikasi dari pengaturan Android.');
 await tmNativeEnsureSoundChannel();
 await plugin.schedule({notifications:[{id:189999999,channelId:TM_NATIVE_SOUND_CHANNEL_ID,title:'🔔 Tes TaskMate',body:'Tes pengingat lokal Android berhasil dijadwalkan.',schedule:{at:new Date(Date.now()+10000)}}]});
 notify('Tes notifikasi dijadwalkan 10 detik lagi. Silakan kunci layar untuk mencoba.');
}

async function enableShiftPush(){
 if(window.TASKMATE_NATIVE_APP){try{await tmNativeEnableReminders()}catch(e){notify(e?.message||String(e),true)}return;}

 if(state.mode!=='cloud'){notify('Hubungkan Supabase dan hosting HTTPS sebelum mengaktifkan push.',true);return}
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)||location.protocol!=='https:'){notify('Push perlu HTTPS dan browser yang mendukung Web Push.',true);return}
 const publicKey=String(window.TASKMATE_CONFIG?.vapidPublicKey||'').trim();if(!publicKey){notify('Isi vapidPublicKey di config.js terlebih dahulu.',true);return}
 const perm=await Notification.requestPermission();if(perm!=='granted'){notify('Izin notifikasi ditolak.',true);return}
 const reg=await navigator.serviceWorker.ready;
 let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(publicKey)});
 const {error}=await state.db.from('shift_push_subscriptions').upsert({workspace_id:state.workspace.id,user_id:state.user.id,endpoint:sub.endpoint,subscription:sub.toJSON()},{onConflict:'endpoint'});if(error)throw error;
 notify('HP ini sudah terdaftar untuk push. Notifikasi hanya dikirim saat Anda sedang masuk shift.');
}
async function testAlarm(){
 if(window.TASKMATE_NATIVE_APP){try{await tmNativeTestReminder()}catch(e){notify(e?.message||String(e),true)}return;}

 const Audio=window.AudioContext||window.webkitAudioContext;
 if(Audio){const ctx=new Audio(),now=ctx.currentTime;for(let i=0;i<3;i++){const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=i%2?880:660;osc.connect(gain);gain.connect(ctx.destination);gain.gain.setValueAtTime(0,now+i*.28);gain.gain.linearRampToValueAtTime(.13,now+i*.28+.025);gain.gain.setValueAtTime(.13,now+i*.28+.18);gain.gain.linearRampToValueAtTime(0,now+i*.28+.22);osc.start(now+i*.28);osc.stop(now+i*.28+.23)}setTimeout(()=>ctx.close().catch(()=>{}),1300)}
 if(typeof Notification!=='undefined'&&Notification.permission==='granted')try{new Notification(`🔔 Tes alarm Shift ${state.shiftNumber}`,{body:'Alarm uji coba di HP ini, tidak dikirim ke anggota tim.',icon:'./icons/icon-192.png'})}catch{}
 notify('Tes suara dijalankan; suara push sebenarnya mengikuti pengaturan HP.');
}
function exportShiftCSV(allShifts=false){
 const rows=[['Tanggal kerja','Shift','Area','Pekerjaan','Status','Selesai oleh','Waktu ceklis','Jumlah bukti','Catatan','Waktu foto HP','Waktu diterima server','Status audit foto']];
 for(const s of (allShifts?shiftNumbers:[state.shiftNumber])){
  for(const area of shiftAreasFor(s))for(const [key,title] of area.items){
   const l=shiftLog(key,s),isRack=key==='sisir-harga',r=isRack?rackProgress(s):null;
   rows.push([cleanShiftDate(),s,area.name,title,shiftItemDone(key,s,'team')?'Selesai':'Belum',isRack?'Per PIC':l?.is_checked?memberName(l.completed_by):'',l?.completed_at?niceTime(l.completed_at):'',isRack?r.photos:key==='map-do-it'?mapProgress(s).done:shiftProofList(l).length,isRack?`${r.done}/${r.total} rak; ${r.photos} foto; verifikasi manual`:key==='map-do-it'?`${mapProgress(s).done}/${mapProgress(s).total} foto PIC`:l?.note||'']);
   if(isRack)for(const rack of rackListForShift(s)){const c=rackCheck(rack.id,s),p=latestRackPhoto(rack.id,s);rows.push([cleanShiftDate(),s,'Sisir harga per PIC',rack.rack_name,rackCheckedWithPhoto(rack,s)?'Selesai':'Belum',memberName(rack.user_id),c?.completed_at?niceTime(c.completed_at):'',rackPhotosFor(rack.id,s).length,c?.manual_note||'Belum dikonfirmasi',p?.client_captured_at||'',p?.server_received_at||'',p?.client_captured_at?(p?.server_received_at?'Waktu tercatat server':'Demo/waktu HP'):'Bukti lama/perlu foto ulang']);}
  }
  for(const oldLog of state.shiftLogs.filter(l=>l.shift_number===s&&l.work_date===cleanShiftDate()&&!shiftItemsFor(s).some(i=>i[0]===l.item_key))){rows.push([cleanShiftDate(),s,'Arsip','Pekerjaan lama: '+oldLog.item_key,oldLog.is_checked?'Selesai':'Belum',oldLog.completed_by?memberName(oldLog.completed_by):'',oldLog.completed_at?niceTime(oldLog.completed_at):'',shiftProofList(oldLog).length,'Poin sudah diarsipkan; riwayat dipertahankan']);}
  for(const person of shiftScheduled(s)){const photo=mapPhotoFor(person.user_id,s);rows.push([cleanShiftDate(),s,'Map Do It per PIC',photo?.rack_note||'Belum diisi',photo?.client_captured_at?'Foto terkirim':'Belum',memberName(person.user_id),photo?.server_received_at?niceTime(photo.server_received_at):'',photo?.client_captured_at?1:0,'1 foto kamera wajib per orang',photo?.client_captured_at||'',photo?.server_received_at||'',photo?.client_captured_at?(photo?.server_received_at?'Waktu tercatat server':'Demo/waktu HP'):'Bukti lama/perlu foto ulang']);}
 }
 const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`TaskMate-${allShifts?'Semua-Shift':'Shift-'+state.shiftNumber}-${cleanShiftDate()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);notify('Rekap checklist berhasil diekspor');
}

const local=window.TaskMateRetail;
const accountEmail=nik=>nik+'@taskmate.invalid';
const nikValid=nik=>/^[0-9]{1,30}$/.test(nik);
const snapshotFields=['workspace','workspaces','members','profiles','tasks','checks','evidence','shiftDate','shiftNumber','shiftRoster','shiftLogs','shiftAdmins','shiftPics','shiftTaskVersions','shiftProofs','rackAssignments','rackChecks','rackPhotos','mapPhotos','staffLinks','shiftReady','lastSync','gate','dashboardRows','dashboardRoster','dashboardDate','loadedShiftDay'];
const SNAPSHOT_MAX_AGE=24*3600e3;
let queueItems=[],queueOwner=null,draining=null,queueTimer=null,uploadProgress={};
let dashboardRead=0,reportRead=0,galleryRead=0;

function displayName(id){
 const person=getProfile(id);
 return person?.nik?`${person.full_name} · ${person.nik}`:memberName(id);
}
function resetUserData(){
 unsubscribe();
 closeCamera();
 thumbObserver?.disconnect();thumbCache.clear();
 if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;}
 tmInnerScrollMemory.clear();
 queueItems=[];queueOwner=null;uploadProgress={};
 IMPORTED={...window.TASKMATE_IMPORTED,staff:[]};
 for(const field of snapshotFields){
  if(Array.isArray(state[field]))state[field]=[];
 }
 Object.assign(state,{workspace:null,gate:null,modal:null,lastSync:null,shiftReady:false,shiftError:'',photoReportError:'',photoReportItems:[],photoReportLoaded:false,photoReportWorkspaceId:null,performanceRows:[],dashboardRows:[],dashboardRoster:[],dashboardFetched:null,dashboardLoading:false,dashboardError:'',performanceError:'',photoReportBusy:false,loadedShiftDay:null,credentials:null,employeeQuery:'',dashboardPerson:'all',dashboardShift:'all',dashboardDate:localDay(),shiftDate:localDay(),shiftNumber:1,photoReportDate:localDay(),photoReportShift:'all',photoReportPic:'all',photoReportType:'all',photoReportSearch:'',shiftView:'mine',offlineSnapshot:false});
 ++dashboardRead;++reportRead;++galleryRead;
}
async function saveSnapshot(){
 if(!state.user||!state.gate?.active||state.gate.mustChange||!state.workspace||state.offlineSnapshot||!state.shiftReady)return;
 const data=Object.fromEntries(snapshotFields.map(k=>[k,state[k]]));
 data.imported=IMPORTED;
 await local.saveSnapshot({owner:state.user.id,savedAt:Date.now(),data});
}
async function useSnapshot(owner){
 const snapshot=await local.getSnapshot(owner);
 if(state.user?.id!==owner||!snapshot||Date.now()-snapshot.savedAt>SNAPSHOT_MAX_AGE)return false;
 const {imported,...data}=snapshot.data;
 if(!data.gate?.active||data.gate.mustChange)return false;
 Object.assign(state,data,{offlineSnapshot:true});
 IMPORTED=imported;
 await readQueue();
 return true;
}
async function accounts(body){
 const session=await state.db.auth.getSession();
 if(session.error||!session.data.session)throw Error('Masuk kembali untuk mengelola akun.');
 const {url,key}=config();
 const response=await fetch(url+'/functions/v1/taskmate-accounts',{
  method:'POST',
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.data.session.access_token,apikey:key},
  body:JSON.stringify({workspace:state.workspace?.id,...body}),
 });
 let data;try{data=await response.json()}catch{throw Error('API akun tidak dapat dihubungi.')}
 if(!response.ok)throw Error(data.error||'Operasi akun gagal.');
 return data;
}
const passwordInput=(name,label,autocomplete,min=1)=>`<label class="tm-retail-field">${esc(label)}<span class="tm-auth-pass"><input class="field" type="password" name="${name}" minlength="${min}" maxlength="72" autocomplete="${autocomplete}" required><button class="btn outline sm" type="button" data-action="password-visibility" aria-pressed="false">Tampilkan</button></span></label>`;
function retailAuth(title,description,body){
 return `<div class="auth-wrap"><div class="auth-card"><div class="auth-brand"><span>✓</span> TaskMate</div><h1>${esc(title)}</h1><p>${esc(description)}</p>${body}</div></div>`;
}
function changePasswordPage(){
 return retailAuth('Ganti password awal','Pilih password baru untuk membuka akses ke pekerjaan.',`<form id="tm-password-form" class="tm-retail-grid">${passwordInput('current','Password saat ini','current-password')}${passwordInput('password','Password baru','new-password',12)}${passwordInput('confirmation','Ulangi password baru','new-password',12)}<button class="btn primary block" type="submit">Simpan password</button></form><button class="btn outline block" data-action="logout">Keluar</button>`);
}
function employeeForm(person){
 return modalFrame(person?'Edit karyawan':'Tambah karyawan',person?'Ubah nama atau NIK. Karyawan masuk ulang jika NIK berubah.':'Admin menerima password awal untuk disampaikan secara privat.',`<form id="tm-employee-form" data-user="${esc(person?.id||'')}" class="tm-retail-grid">
 <label class="tm-retail-field">NIK<input class="field" name="nik" value="${esc(person?.nik||'')}" inputmode="numeric" pattern="[0-9]{1,30}" maxlength="30" required></label>
 <label class="tm-retail-field">Nama<input class="field" name="name" minlength="2" maxlength="100" value="${esc(person?.full_name||'')}" required></label>
 <button class="btn primary block" type="submit">${person?'Simpan perubahan':'Buat akun'}</button></form>`);
}
function resetPasswordModal(){state.modal={type:'password'};render()}
function passwordModal(){
 return modalFrame('Ganti password','Gunakan minimal 12 karakter dan sertakan huruf serta angka.',`<form id="tm-password-form" class="tm-retail-grid">${passwordInput('current','Password saat ini','current-password')}${passwordInput('password','Password baru','new-password',12)}${passwordInput('confirmation','Ulangi password baru','new-password',12)}<button type="submit" class="btn primary">Simpan password</button></form>`);
}
function credentialsModal(){
 const rows=state.credentials||[];
 return modalFrame('Hasil pengelolaan akun','Sampaikan password sementara hanya kepada pemilik akun.',`<div class="tm-retail-scroll"><table class="tm-retail-table"><thead><tr><th>NIK</th><th>Password sementara / status</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.nik)}</td><td>${esc(r.password||r.error)}</td></tr>`).join('')}</tbody></table></div>`,
 `<button class="btn primary" data-action="close-modal">Selesai</button>`);
}
async function createEmployees(rows){
 const results=[];
 for(let i=0;i<rows.length;i+=20){
  const batch=rows.slice(i,i+20);
  try{const response=await accounts({action:'create',employees:batch});results.push(...response.results)}
  catch(e){results.push(...batch.map(r=>({nik:r.nik,error:errMessage(e)})))}
 }
 state.credentials=results;
 state.modal={type:'credentials'};
 try{await refreshCloud()}catch(e){showError(e);render()}
}
async function employeeImport(file){
 if(!isAdmin()||!file)return;
 if(!/\.(xlsx|xls)$/i.test(file.name)||file.size>3*1024*1024)throw Error('Pilih Excel .xlsx atau .xls hingga 3 MB.');
 await local.library('xlsx');
 const book=XLSX.read(await file.arrayBuffer(),{type:'array'});
 const parsed=window.TASKMATE_EXCEL.parseEmployees(book),known=new Set(state.profiles.map(p=>p.nik));
 const rows=parsed.filter(p=>!known.has(p.nik));
 if(!rows.length){notify('Semua NIK pada file sudah terdaftar.');return;}
 if(confirm(`Buat akun untuk ${rows.length} karyawan baru dari Excel? ${parsed.length-rows.length} akun yang sudah terdaftar dilewati.`))await createEmployees(rows);
}
function employeeList(){
 const q=(state.employeeQuery||'').toLocaleLowerCase('id');
 const people=state.members.filter(m=>m.role==='member').map(m=>getProfile(m.user_id)).filter(Boolean);
 return people.filter(p=>(p.full_name+' '+p.nik).toLocaleLowerCase('id').includes(q)).map(p=>`<div class="tm-retail-row"><div><strong>${esc(p.full_name)}</strong><small>NIK ${esc(p.nik)} · ${p.active?(p.must_change_password?'Aktif · ganti password awal':'Aktif'):'Nonaktif'}</small></div><div class="tm-retail-actions"><button class="btn outline sm" data-action="employee-edit" data-id="${p.id}">Edit</button><button class="btn outline sm" data-action="employee-reset" data-id="${p.id}">Reset password</button><button class="btn ${p.active?'danger':'soft'} sm" data-action="employee-toggle" data-id="${p.id}">${p.active?'Nonaktifkan':'Aktifkan'}</button></div></div>`).join('')||'<p class="small muted">Tidak ada karyawan untuk pencarian ini.</p>';
}
async function employeeAction(id,action){
 const person=getProfile(id);
 if(!isAdmin()||!person)return;
 if(!confirm(`${action==='reset'?'Reset password':action==='activate'?'Aktifkan':'Nonaktifkan'} ${person.full_name}?`))return;
 const data=await accounts({action,user:id});
 if(action==='reset'){state.credentials=[{nik:person.nik,password:data.password}];state.modal={type:'credentials'}}
 await refreshCloud();
 if(action!=='reset')notify('Status akun diperbarui.');
}
function queueLabel(item){
 return item.payload.label||item.payload.filename||'Perubahan pekerjaan';
}
function repaintQueue(){
 const count=queueItems.filter(x=>x.status!=='done').length;
 const badge=document.querySelector('[data-retail-net]');
 if(badge)badge.textContent=`${!navigator.onLine||state.offlineSnapshot?'Offline':'Online'} · ${count} antrean`;
 const panel=document.querySelector('#tm-queue-rows');
 if(!panel)return;
 const labels={waiting:'Menunggu',sending:'Mengunggah / menyinkronkan',done:'Berhasil',failed:'Gagal',conflict:'Konflik'};
 panel.innerHTML=queueItems.map(x=>`<div class="tm-retail-row"><div><strong>${esc(queueLabel(x))}</strong><small class="${['failed','conflict'].includes(x.status)?'tm-queue-error':''}">${labels[x.status]||labels.waiting}${x.error?' · '+esc(x.error):''}</small>${x.blob&&x.status==='sending'?`<progress data-queue-progress="${x.id}" max="100" value="${uploadProgress[x.id]||0}" aria-label="Progres upload"></progress>`:''}</div><div class="tm-retail-actions">${x.status==='failed'?'<button class="btn outline sm" data-action="retry-item" data-id="'+x.id+'">Coba lagi</button>':''}${(x.status==='conflict'||x.status==='failed')&&!x.blob?'<button class="btn outline sm" data-action="discard-item" data-id="'+x.id+'">Abaikan perubahan</button>':''}</div></div>`).join('')||'<p class="small muted">Antrean kosong.</p>';
}
async function readQueue(){
 const owner=state.user?.id;
 if(!owner)return;
 const entries=await local.list(owner);
 if(state.user?.id!==owner)return;
 queueOwner=owner;
 queueItems=entries.filter(x=>x.workspace===state.workspace?.id).sort((a,b)=>a.created-b.created);
 repaintQueue();
}
function queuePanel(){
 return `<details class="panel tm-retail-panel tm-queue-menu" ${state.queueOpen?'open':''}><summary>Antrean sinkronisasi</summary><p class="small muted">Konflik memakai data server. Periksa hasil terbaru sebelum mengulang perubahan.</p><div class="tm-queue-detail" id="tm-queue-rows"></div></details>`;
}
function queueLater(){
 clearTimeout(queueTimer);
 if(navigator.onLine&&state.workspace&&state.gate?.active&&!state.gate.mustChange){
  queueTimer=setTimeout(()=>drainQueue().catch(showError),350);
 }
}
function queueScope(kind,payload){
 const target=payload.key||payload.target;
 return [kind,payload.day,payload.shift,target].join(':');
}
async function queueOperation(kind,payload,blob=null){
 if(!state.user||!state.workspace||!state.gate?.active||state.gate.mustChange)throw Error('Masuk dengan akun aktif.');
 const owner=state.user.id,workspace=state.workspace.id;
 let id=crypto.randomUUID();
 if(blob){
  const {label,filename,...identity}=payload;
  id=await local.photoId(owner,workspace,kind,identity,blob);
  if(await local.get(owner,id))return;
 }else{
  const prior=(await local.list(owner)).find(x=>x.workspace===workspace&&queueScope(x.kind,x.payload)===queueScope(kind,payload)&&x.status!=='done');
  if(prior)throw Error('Perubahan untuk item ini masih dalam antrean. Cek status sinkronisasi.');
 }
 await local.put({id,owner,workspace,kind,payload,blob,created:Date.now(),status:'waiting'});
 if(blob)navigator.storage?.persist?.().catch(()=>{});
 await readQueue();
 queueLater();
}
function retryable(error){
 if(typeof error?.transient==='boolean')return error.transient;
 return error?.name==='TypeError'||/failed to fetch|network|connection|offline/i.test(errMessage(error))||['401','429','500','502','503','504','PGRST000','PGRST001','PGRST002','PGRST003','PGRST301','PGRST303','57014','55P03','40001','40P01'].includes(String(error?.code??''));
}
async function drainQueue(){
 if(draining||!navigator.onLine||state.offlineSnapshot||!state.workspace||!state.gate?.active||state.gate.mustChange)return;
 const uid=state.user?.id, workspace=state.workspace.id;
 if(!uid)return;
 const work=async()=>{
  if(queueOwner!==uid)await readQueue();
  const pending=queueItems.filter(x=>['waiting','sending'].includes(x.status));
  if(!pending.length)return;
  const session=await state.db.auth.getSession();
  if(session.error||session.data.session?.user?.id!==uid)return;
  let confirmed=false;
  for(const item of pending){
   if(!navigator.onLine||state.user?.id!==uid||state.workspace?.id!==workspace)break;
   item.status='sending';item.error='';await local.put(item);repaintQueue();
   try{
    if(item.blob)await local.upload(config(),session.data.session.access_token,item,pct=>{
     uploadProgress[item.id]=pct;
     const element=document.querySelector(`[data-queue-progress="${item.id}"]`);
     if(element)element.value=pct;
    });
    if(state.user?.id!==uid||state.workspace?.id!==workspace){item.status='waiting';await local.put(item);break;}
    const {data,error}=await state.db.rpc('tm_apply_operation',{p_workspace:workspace,p_id:item.id,p_kind:item.kind,p_data:item.payload});
    if(error)throw error;
    if(data?.confirmed!==true)throw Error('Server belum mengonfirmasi pekerjaan.');
    await local.put({...item,blob:null,status:'done',confirmedAt:Date.now()});
    confirmed=true;
   }catch(error){
    item.status=error?.code==='TM409'?'conflict':retryable(error)?'waiting':'failed';
    item.error=errMessage(error);
    await local.put(item);
    if(item.status==='waiting')break;
   }finally{delete uploadProgress[item.id]}
  }
  for(const entry of queueItems){
   if(entry.status==='done'&&Date.now()-entry.confirmedAt>7*86400e3&&!entry.kind.endsWith('-photo'))await local.remove(uid,entry.id);
  }
  if(state.user?.id!==uid||state.workspace?.id!==workspace)return;
  await readQueue();
  if(confirmed||pending.some(x=>x.status==='conflict')){
   state.dashboardFetchedAt=0;
   await refreshCloud();
   if(state.tab==='reports'){await loadPerformance();await loadPhotoReport()}
  }
 };
 draining=work();
 try{await draining}finally{draining=null;}
}
async function photoOperation(kind,files,options,capturedAt,meta){
 const allowed=['image/jpeg','image/png','image/webp','image/heic','application/pdf'];
 for(const file of files){
  if(!allowed.includes(file.type)||file.size>10*1024*1024)throw Error('Gunakan JPG, PNG, WebP, HEIC atau PDF maks. 10 MB.');
  const isImage=file.type.startsWith('image/');
  if(isImage&&(!(capturedAt instanceof Date)||!Number.isFinite(capturedAt.getTime())))throw Error('Ambil foto dari kamera TaskMate.');
  const data=isImage&&file.type!=='image/heic'?await watermarkedImage(file,meta):{blob:file,mimeType:file.type,fileName:file.name};
  await queueOperation(kind,{...options,mime:data.mimeType,filename:data.fileName,captured:capturedAt?.toISOString()||null},data.blob);
 }
}
const workScope=()=>({day:cleanShiftDate(),shift:state.shiftNumber});
async function activeRoster(){
 const requested=new URLSearchParams(location.search).has('shift');
 if(requested)return;
 const r=await state.db.rpc('tm_active_roster',{p_workspace:state.workspace.id});
 if(r.error)throw r.error;
 if(r.data?.[0]){state.shiftDate=r.data[0].work_date;state.shiftNumber=r.data[0].shift_number}
}
function summarize(rows){
 const done=rows.filter(x=>x.done).length;
 return {total:rows.length,done,waiting:rows.length-done,pct:rows.length?Math.round(done/rows.length*100):null,photos:rows.reduce((a,x)=>a+Number(x.evidence_count||0),0)};
}
async function queryPerformance(from,to){
 const wid=state.workspace?.id, user=state.user?.id, all=[];
 if(!wid||!navigator.onLine||state.offlineSnapshot)throw Error('Sambungkan internet untuk membuka rekap periode ini.');
 for(let offset=0;;offset+=500){
  const {data,error}=await state.db.rpc('tm_performance',{p_workspace:wid,p_from:from,p_to:to}).range(offset,offset+499);
  if(error)throw error;
  if(state.workspace?.id!==wid||state.user?.id!==user)throw Error('Sesi telah berubah.');
  all.push(...data);
  if(data.length<500)return all;
 }
}
async function refreshDashboard(force=false){
 if(!state.workspace||state.offlineSnapshot||!navigator.onLine){state.dashboardLoading=false;if(state.tab==='home')render();return}
 const id=++dashboardRead;
 const day=state.dashboardDate||localDay();
 if(!force&&state.dashboardFetched===day&&Date.now()-(state.dashboardFetchedAt||0)<15000)return;
 state.dashboardLoading=true;
 try{
  const today=localDay();
  const rosterQuery=state.db.from('shift_roster').select('work_date,shift_number,start_at,end_at').eq('workspace_id',state.workspace.id).eq('user_id',state.user.id).gte('work_date',dayOffset(today,-1)).lte('work_date',today).order('start_at');
  const [rows,roster]=await Promise.all([queryPerformance(day,day),rosterQuery]);
  if(roster.error)throw roster.error;
  if(id!==dashboardRead)return;
  state.dashboardRows=rows;state.dashboardRoster=roster.data||[];state.dashboardFetched=day;state.dashboardFetchedAt=Date.now();state.dashboardError='';
 }catch(e){if(id===dashboardRead){state.dashboardRows=[];state.dashboardError=errMessage(e);}}
 finally{if(id===dashboardRead){state.dashboardLoading=false;if(state.tab==='home')render();}}
}
function retailDashboard(){
 const admin=isAdmin(),profile=getProfile(state.user.id)||state.gate,day=state.dashboardDate||localDay();
 const rows=(state.dashboardRows||[]).filter(r=>r.work_date===day&&(admin?(state.dashboardShift==='all'||String(r.shift_number)===state.dashboardShift)&&(state.dashboardPerson==='all'||r.person===state.dashboardPerson):r.person===state.user.id));
 const totals=summarize(rows),recent=rows.filter(r=>r.activity).sort((a,b)=>String(b.activity).localeCompare(a.activity)).slice(0,6);
 const roster=state.dashboardRoster||[];
 const active=roster.find(r=>Date.now()>=Date.parse(r.start_at)&&Date.now()<Date.parse(r.end_at));
 const cameraTask=shiftItemsFor(state.shiftNumber).find(([key])=>!protectedShiftPoints.has(key)&&canPerformShiftItem(key));
 const cameraGeneral=state.tasks.find(t=>t.assignee_id===state.user.id&&t.status!=='done');
 const cameraMap=canPerformShiftItem('map-do-it');
 const people=state.members.filter(m=>getProfile(m.user_id)?.active);
 return `<div class="tm-pro-dashboard"><section class="tm-pro-welcome"><div><span class="tm-pro-kicker">${admin?'ADMIN TOKO':'KARYAWAN'}</span><h2>${admin?'Ringkasan operasional':esc(profile?.full_name||profile?.name||'Karyawan')}</h2>${admin?'':`<p>NIK ${esc(profile?.nik||'')} · ${active?'Shift '+active.shift_number+' sedang berjalan':'Tidak ada shift aktif'}</p>`}</div><div class="tm-pro-quick"><button class="btn primary" data-action="tab" data-tab="shift">Checklist</button>${cameraTask?`<button class="btn" data-action="camera-open" data-kind="shift" data-id="${esc(cameraTask[0])}">Kamera</button>`:cameraGeneral?`<button class="btn" data-action="camera-open" data-kind="task" data-id="${cameraGeneral.id}">Kamera</button>`:cameraMap?`<button class="btn" data-action="camera-open" data-kind="map" data-prompt="rack" data-id="${state.user.id}">Kamera</button>`:''}</div></section>
 ${admin?`<section class="tm-pro-card tm-pro-filters"><label class="tm-retail-field">Tanggal<input class="field" id="dashboard-date" type="date" value="${esc(day)}"></label><label class="tm-retail-field">Shift<select class="field" id="dashboard-shift">${[['all','Semua shift'],['0','Tugas umum'],['1','Shift 1'],['2','Shift 2'],['3','Shift 3']].map(([v,l])=>`<option value="${v}" ${state.dashboardShift===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="tm-retail-field">Karyawan<select class="field" id="dashboard-person"><option value="all">Semua karyawan</option>${state.members.map(m=>`<option value="${m.user_id}" ${state.dashboardPerson===m.user_id?'selected':''}>${esc(displayName(m.user_id))}</option>`).join('')}</select></label></section>`:''}
 ${state.dashboardLoading?'<div class="tm-retail-skeleton" role="status" aria-label="Memuat dashboard"></div>':state.dashboardError?`<p class="notice">${esc(state.dashboardError)}</p>`:`<section class="tm-pro-card tm-pro-summary"><div class="tm-pro-heading"><h3>Pencapaian pekerjaan</h3><strong>${totals.pct==null?'—':totals.pct+'%'}</strong></div><progress max="100" value="${totals.pct||0}" aria-label="Pencapaian pekerjaan"></progress><p class="tm-pro-caption">${totals.done} dari ${totals.total} tanggung jawab selesai</p><div class="tm-pro-kpis">${[['Tugas',totals.total,''],['Selesai',totals.done,'positive'],['Belum selesai',totals.waiting,'pending'],['Dokumentasi',totals.photos,'']].map(([label,value,kind])=>`<div class="tm-pro-kpi ${kind}"><span>${label}</span><b>${value}</b></div>`).join('')}</div></section>
 ${admin?`<section class="tm-pro-card tm-pro-shifts"><div class="tm-pro-heading"><h3>Progres per shift</h3><span class="tm-pro-caption">${people.filter(m=>m.role==='member').length} karyawan aktif</span></div>${shiftNumbers.filter(s=>state.dashboardShift==='all'||state.dashboardShift===String(s)).map(s=>{const n=summarize(rows.filter(r=>r.shift_number===s));return `<div class="tm-pro-shift-row"><strong>Shift ${s}</strong><progress max="100" value="${n.pct||0}" aria-label="Progres Shift ${s}"></progress><span>${n.done}/${n.total}</span></div>`}).join('')||'<p class="tm-pro-caption">Filter tugas umum aktif.</p>'}</section>`:''}
 <section class="tm-pro-card tm-pro-activity"><h3>${admin?'Aktivitas terbaru':'Jadwal hari ini'}</h3>${admin?(recent.map(x=>`<div class="tm-retail-row"><div><strong>${esc(x.title)}</strong><small>${esc(displayName(x.person))} · ${esc(niceTime(x.activity))}</small></div><span class="status-pill ${x.done?'done':'todo'}">${x.done?'Selesai':'Belum selesai'}</span></div>`).join('')||'<p class="small muted">Belum ada aktivitas untuk filter ini.</p>'):(roster.filter(r=>r.work_date===localDay()||r===active).map(r=>`<div class="tm-retail-row"><strong>Shift ${r.shift_number}</strong><span>${esc(niceTime(r.start_at))} hingga ${esc(niceTime(r.end_at))}</span></div>`).join('')||'<p class="small muted">Belum ada jadwal yang dapat ditampilkan.</p>')}</section>
 ${admin?`<details class="tm-pro-card tm-pro-pending"><summary>Pekerjaan tertunda <span>${totals.waiting}</span></summary>${rows.filter(r=>!r.done).slice(0,20).map(r=>`<div class="tm-retail-row"><strong>${esc(r.title)}</strong><small>${esc(displayName(r.person))}${r.shift_number?' · Shift '+r.shift_number:''}</small></div>`).join('')||'<p class="tm-pro-caption">Tidak ada pekerjaan tertunda.</p>'}${totals.waiting>20?'<p class="tm-pro-caption">Buka Laporan untuk rincian lengkap.</p>':''}</details>`:''}`}${queuePanel()}</div>`;
}
function dayOffset(day,offset){
 const d=new Date(day+'T12:00:00Z');
 d.setUTCDate(d.getUTCDate()+offset);
 return d.toISOString().slice(0,10);
}
async function loadPerformance(){
 const id=++reportRead, today=localDay(),days={today:0,week:6,month:29}[state.reportRange]??29;
 state.performanceLoading=true;
 try{
  const rows=await queryPerformance(dayOffset(today,-days),today);
  if(id===reportRead){state.performanceRows=rows;state.performanceError='';}
 }catch(e){if(id===reportRead){state.performanceRows=[];state.performanceError=errMessage(e);}}
 finally{if(id===reportRead){state.performanceLoading=false;if(state.tab==='reports')render();}}
}
function performanceGroups(rows){
 const map=new Map();
 for(const r of rows){
  const row=map.get(r.person)||{id:r.person,done:0,total:0,photos:0};
  row.total++;row.done+=Number(r.done);row.photos+=Number(r.evidence_count||0);map.set(r.person,row);
 }
 return Array.from(map.values()).sort((a,b)=>b.done/b.total-a.done/a.total||b.done-a.done||displayName(a.id).localeCompare(displayName(b.id),'id'));
}
function performancePanel(){
 const rows=state.performanceRows||[],groups=performanceGroups(rows);
 return `<section class="panel tm-retail-panel"><div class="section-header"><div><h2>${isAdmin()?'Ranking pencapaian':'Pencapaian saya'}</h2><p>Persentase dari tugas umum, PIC checklist, rak, dan Map Do It yang menjadi tanggung jawab petugas.</p></div><button class="btn outline sm" data-action="export-performance" ${rows.length&&!state.performanceLoading?'':'disabled'}>Unduh Excel</button></div>
 ${state.performanceLoading?'<div class="tm-retail-skeleton" role="status" aria-label="Memuat laporan"></div>':state.performanceError?`<p class="notice">${esc(state.performanceError)}</p>`:!groups.length?'<p class="small muted">Belum ada tanggung jawab pada periode ini.</p>':`<div class="tm-retail-scroll"><table class="tm-retail-table"><thead><tr><th>Petugas</th><th>Selesai</th><th>Pencapaian</th><th>Bukti</th></tr></thead><tbody>${groups.map((g,i)=>`<tr><td>${isAdmin()?(i+1)+'. ':''}${esc(displayName(g.id))}</td><td>${g.done}/${g.total}</td><td>${Math.round(g.done/g.total*100)}%</td><td>${g.photos}</td></tr>`).join('')}</tbody></table></div><details><summary>Riwayat pekerjaan (${rows.length})</summary>${rows.slice(0,150).map(r=>`<div class="tm-retail-row"><div><strong>${esc(r.title)}</strong><small>${esc(r.work_date)} · ${esc(displayName(r.person))}${r.shift_number?' · Shift '+r.shift_number:''}</small></div><span class="status-pill ${r.done?'done':'todo'}">${r.done?'Selesai':'Belum selesai'}</span></div>`).join('')}${rows.length>150?'<p>Unduh Excel untuk semua baris.</p>':''}</details>`}
 </section>`;
}
async function exportPerformance(){
 const rows=state.performanceRows||[];
 if(!rows.length)return;
 await local.library('xlsx');
 const book=XLSX.utils.book_new();
 const summary=[['NIK','Nama','Total','Selesai','Pencapaian (%)','Bukti'],...performanceGroups(rows).map(g=>[getProfile(g.id)?.nik||'',memberName(g.id),g.total,g.done,Math.round(g.done/g.total*100),g.photos])];
 const detail=[['Tanggal','Shift','NIK','Nama','Jenis','Pekerjaan','Status','Jumlah bukti'],...rows.map(r=>[r.work_date,r.shift_number||'',getProfile(r.person)?.nik||'',memberName(r.person),r.kind,r.title,r.done?'Selesai':'Belum selesai',Number(r.evidence_count)])];
 XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(summary),'Pencapaian');
 XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(detail),'Riwayat');
 downloadRetail(new Blob([XLSX.write(book,{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),`TaskMate-Rekap-${state.reportRange}-${localDay()}.xlsx`);
}
function downloadRetail(blob,name){
 const url=URL.createObjectURL(blob),anchor=document.createElement('a');
 anchor.href=url;anchor.download=name;document.body.append(anchor);anchor.click();anchor.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function downloadGallery(id){
 const rows=id?state.photoReportItems.filter(x=>x.id===id):photoReportFiltered();
 if(!rows.length)return;
 if(rows.length>60)throw Error('Persempit filter ke maksimal 60 foto per unduhan.');
 const download=async row=>{
  return evidenceBlob(row.bucket,row.path);
 };
 if(id){const blob=await download(rows[0]);downloadRetail(blob,rows[0].path.split('/').at(-1));return}
 await local.library('fflate');
 const parts={};let total=0;
 for(const [i,row] of rows.entries()){
  const blob=await download(row);
  total+=blob.size;
  if(total>64*1024*1024)throw Error('Ukuran foto melebihi 64 MB. Persempit filter unduhan.');
  parts[(i+1)+'-'+row.path.split('/').at(-1)]=new Uint8Array(await blob.arrayBuffer());
 }
 downloadRetail(new Blob([fflate.zipSync(parts,{level:0})],{type:'application/zip'}),`TaskMate-Foto-${state.photoReportDate}.zip`);
}

start().catch(showError);
})();
