import { categories, conditions, day, shiftDay, status, emptyState, demoState, validateState, withoutDemo, calendarText } from './core.js';

const paths = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  box:'<path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M7.5 5l9 4"/>',
  loan:'<path d="M3 8h15m-4-4 4 4-4 4M21 16H6m4-4-4 4 4 4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  settings:'<path d="m9 3-1 3-3 1-2 4 2 2v3l3 3 3-1 3 2 4-2v-3l3-2-1-4-3-1-2-4z"/><circle cx="12" cy="11" r="3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  alert:'<path d="m12 3 10 18H2zM12 9v5m0 3v.1"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  shield:'<path d="M12 2 4 6v6c0 5 4 8 8 10 4-2 8-5 8-10V6z"/><path d="m8 12 3 3 5-6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  camera:'<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="14" r="3"/>',
  tools:'<path d="m4 20 9-9m-2-4a5 5 0 0 0 6 6l4-4-5 1-2-2 1-5z"/>',
  outdoor:'<path d="m2 20 10-17 10 17zM8 20l4-8 4 8"/>',
  audio:'<path d="M4 13v-2a8 8 0 0 1 16 0v2M4 12h4v8H4zm12 0h4v8h-4z"/>',
  tech:'<rect x="5" y="3" width="14" height="14" rx="2"/><path d="M2 21h20M9 17v4m6-4v4"/>'
};
const icon = name => '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name] || paths.box)+'</svg>';
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key = 'borrowbench.v1';
let storageOK = true, data;
try {
  const raw = localStorage.getItem(key);
  const parsed = raw ? JSON.parse(raw) : null;
  data = validateState(parsed) ? parsed : demoState();
} catch { data = demoState(); storageOK = false; }
let view = 'Overview', query = '', filter = 'All', toastTimer;
const app = document.querySelector('#app'), dialog = document.querySelector('#dialog');
function save() {
  try { localStorage.setItem(key,JSON.stringify(data)); storageOK = true; }
  catch { storageOK = false; notify('Storage unavailable. Export a backup before closing.'); }
}
function notify(message) {
  const t = document.querySelector('#toast'); t.textContent = message; t.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>t.classList.remove('visible'),3000);
}
const itemFor = id => data.items.find(i=>i.id===id);
const active = () => data.loans.filter(l=>!l.returned).sort((a,b)=>a.due.localeCompare(b.due));
const activeFor = id => data.loans.find(l=>l.itemId===id && !l.returned);
const formatDate = s => new Date(s+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
const fullDate = s => new Date(s+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
function badge(s) {
  const cls = {'Overdue':'late','Due today':'today','On loan':'onloan','Returned':'returned','Available':'returned'}[s] || '';
  return '<span class="badge '+cls+'"><i></i>'+esc(s)+'</span>';
}
function tile(i) { return '<span class="item-icon '+esc(i.category.toLowerCase())+'">'+icon(i.category.toLowerCase())+'</span>'; }
function btn(label, action, symbol, cls='primary', id='') {
  return '<button class="btn '+cls+'" data-action="'+action+'" '+(id?'data-id="'+esc(id)+'"':'')+'>'+(symbol?icon(symbol):'')+esc(label)+'</button>';
}
function render() {
  const nav = [['Overview','grid'],['Inventory','box'],['Loans','loan'],['Activity','clock'],['Settings','settings']];
  app.innerHTML = '<div class="shell"><aside class="sidebar"><div class="brand"><img src="./mark.svg" alt=""><div><strong>BorrowBench</strong><small>LENDING DESK</small></div></div>'+
    '<div class="nav-label">WORKSPACE</div><nav aria-label="Workspace">'+nav.map(([n,i])=>'<button class="nav-link '+(view===n?'selected':'')+'" data-view="'+n+'" '+(view===n?'aria-current="page"':'')+'>'+icon(i)+'<span>'+n+'</span>'+(n==='Loans'?'<b>'+active().length+'</b>':'')+'</button>').join('')+'</nav>'+
    '<div class="sidebar-bottom"><div class="privacy">'+icon('shield')+'<div><strong>Local workspace</strong><small>Saved in this browser</small></div></div><div class="version">BORROWBENCH / 1.0</div></div></aside>'+
    '<main><header class="topbar"><div class="crumb">Workspace <span>/</span> <strong>'+view+'</strong></div><div class="date">'+icon('calendar')+esc(fullDate(day()))+'</div></header>'+
    '<div class="content">'+(!storageOK?'<div class="notice">Browser storage is unavailable. Export a backup before closing.</div>':'')+
    (view==='Overview'?overview():view==='Inventory'?inventory():view==='Loans'?loansView():view==='Activity'?activity():settings())+'</div></main></div>';
}
function overview() {
  const a=active(), late=a.filter(l=>status(l)==='Overdue').length, available=data.items.length-a.length;
  const stats=[['Items tracked',data.items.length,'box','all items','sage'],['On loan',a.length,'loan','currently out','gold'],['Overdue',late,'alert','needs attention','rose'],['Available',available,'check','ready to lend','mint']];
  return '<section class="hero"><div class="hero-copy"><div class="eyebrow"><span class="spark">✳</span> YOUR LENDING DESK</div><h1>Good gear deserves<br>a round trip.</h1><p>Keep track of shared gear, return dates, and the little details that matter.</p><div class="hero-actions">'+btn('New loan','new-loan','plus','dark')+btn('Add item','new-item','plus','outline')+'</div></div><img class="hero-art" src="./gear.svg" alt="" aria-hidden="true"></section>'+
    '<section class="stats" aria-label="Workspace summary">'+stats.map(([label,n,i,sub,c])=>'<div class="stat"><div class="stat-top"><span class="stat-icon '+c+'">'+icon(i)+'</span><span class="stat-label">'+label+'</span></div><div class="stat-value">'+n+' <small>'+sub+'</small></div></div>').join('')+'</section>'+
    '<div class="lower"><section class="panel"><div class="section-head"><div><div class="eyebrow muted">LOAN REGISTER</div><h2>Active loans</h2></div><button class="text-link" data-view="Loans">View all '+icon('arrow')+'</button></div>'+
    (a.length?loanRows(a.slice(0,5)):empty('No active loans yet.','Start a loan when an item leaves your desk.','new-loan','New loan'))+'</section>'+
    '<section class="panel upcoming"><div class="section-head"><div><div class="eyebrow muted">RETURN RADAR</div><h2>Coming up</h2></div></div>'+
    (a.length?a.slice(0,4).map(l=>'<div class="up-row"><div class="date-chip"><b>'+new Date(l.due+'T12:00:00').getDate()+'</b><small>'+new Date(l.due+'T12:00:00').toLocaleDateString(undefined,{month:'short'})+'</small></div><div><strong>'+esc(itemFor(l.itemId)?.name)+'</strong><small>'+esc(l.borrower)+'</small></div></div>').join(''):'<p class="subtle">No upcoming returns.</p>')+
    '<button class="text-link calendar-link" data-action="calendar">'+icon('calendar')+' Export calendar</button></section></div>'+
    (data.items.some(i=>i.demo)?'<div class="demo-note">Sample gear is included to help you explore. <button data-action="clear-demo">Remove sample data</button></div>':'');
}
function empty(title,desc,action,label) {
  return '<div class="empty"><strong>'+esc(title)+'</strong><p>'+esc(desc)+'</p>'+(action?btn(label,action,'plus','secondary'):'')+'</div>';
}
function loanRows(rows) {
  return '<div class="loan-list">'+rows.map(l=>{
    const i=itemFor(l.itemId); if(!i) return '';
    return '<div class="loan-row">'+tile(i)+'<div class="row-name"><button class="name-link" data-action="details" data-id="'+esc(l.id)+'">'+esc(i.name)+'</button><small>'+esc(l.borrower)+'</small></div><div class="row-due"><small>Due '+formatDate(l.due)+'</small>'+badge(status(l))+'</div>'+
      '<button class="row-action" data-action="'+(l.returned?'details':'return')+'" data-id="'+esc(l.id)+'" title="'+(l.returned?'View record':'Record return')+'">'+(l.returned?'View':'Return')+'</button></div>';
  }).join('')+'</div>';
}
function toolbar(placeholder, options) {
  return '<div class="toolbar"><label class="search">'+icon('search')+'<input id="search" placeholder="'+esc(placeholder)+'" value="'+esc(query)+'" aria-label="'+esc(placeholder)+'"></label>'+
    '<select id="filter" aria-label="Filter">'+options.map(o=>'<option '+(o===filter?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select></div>';
}
function heading(kicker,title,desc,action,label) {
  return '<div class="page-heading"><div class="eyebrow muted">'+kicker+'</div><h1>'+title+'</h1><p>'+desc+'</p>'+(action?btn(label,action,'plus','dark'):'')+'</div>';
}
function inventory() {
  const opts=['All','Available','On loan',...categories];
  const rows=data.items.filter(i=>(i.name+' '+i.category+' '+i.notes).toLowerCase().includes(query.toLowerCase()) &&
    (filter==='All' || filter===i.category || (filter==='On loan' && activeFor(i.id)) || (filter==='Available' && !activeFor(i.id))));
  return heading('GEAR CATALOG','Inventory','Every item in your lending collection.','new-item','Add item')+
    '<section class="panel">'+toolbar('Search inventory',opts)+(rows.length?'<div class="inventory-grid">'+rows.map(i=>{
      const l=activeFor(i.id);
      return '<article class="inventory-card">'+tile(i)+'<div class="card-title"><h3>'+esc(i.name)+'</h3>'+badge(l?'On loan':'Available')+'</div>'+
      '<p>'+esc(i.category)+' · '+esc(i.condition)+'</p><p class="item-notes">'+esc(i.notes || 'No notes added.')+'</p><div class="card-actions">'+
      (l?btn('View loan','details','loan','secondary',l.id):btn('Lend item','lend','loan','secondary',i.id))+
      '<button class="text-link" data-action="edit-item" data-id="'+esc(i.id)+'">Edit</button></div></article>';
    }).join('')+'</div>':empty('No matching items.','Add an item or change your search.','new-item','Add item'))+'</section>';
}
function loansView() {
  const rows=data.loans.filter(l=>([itemFor(l.itemId)?.name,l.borrower,l.notes].join(' ')).toLowerCase().includes(query.toLowerCase()) &&
    (filter==='All' || (filter==='Active' && !l.returned) || status(l)===filter)).sort((a,b)=>b.out.localeCompare(a.out));
  return heading('LOAN REGISTER','Loans','Manage checkouts and record items coming back.','new-loan','New loan')+
    '<section class="panel">'+toolbar('Search loans',['All','Active','Overdue','Due today','On loan','Returned'])+
    (rows.length?loanRows(rows):empty('No matching loans.','Start a loan or change your filters.','new-loan','New loan'))+'</section>';
}
function activity() {
  const rows=data.loans.filter(l=>l.returned).sort((a,b)=>b.returned.localeCompare(a.returned));
  return heading('HISTORY','Activity','A record of completed round trips and return notes.')+
    '<section class="panel">'+(rows.length?rows.map(l=>'<div class="history-row">'+tile(itemFor(l.itemId))+'<div><strong>'+esc(itemFor(l.itemId)?.name)+'</strong><small>Returned by '+esc(l.borrower)+' · '+formatDate(l.returned)+'</small></div><button class="text-link" data-action="details" data-id="'+esc(l.id)+'">View record '+icon('arrow')+'</button></div>').join(''):empty('No returns recorded.','Completed loans will appear here.'))+'</section>';
}
function settings() {
  return heading('WORKSPACE','Settings','Your data stays in this browser. Keep a backup to move it between devices.')+
    '<section class="panel settings-panel"><h2>Backups &amp; reminders</h2><p>Download your workspace as JSON or export active due dates to a calendar file.</p><div class="card-actions">'+
    btn('Export backup','export','download','dark')+btn('Import backup','import','box','secondary')+btn('Export calendar','calendar','calendar','secondary')+
    '</div><input type="file" id="import-file" accept=".json,application/json" hidden></section>'+
    '<section class="panel settings-panel"><h2>Workspace data</h2><p>Remove sample records or clear the entire workspace. Export a backup first if you need to keep your records.</p><div class="card-actions">'+
    btn('Remove sample data','clear-demo','box','secondary')+btn('Clear workspace','clear-all','alert','danger')+'</div></section>';
}
function openDialog(title,body,submit='',action='',id='') {
  dialog.innerHTML='<div class="dialog-head"><h2 id="dialog-title">'+esc(title)+'</h2><button class="close" data-action="close" aria-label="Close">'+icon('close')+'</button></div>'+
    (action?'<form id="editor" data-submit="'+action+'" data-id="'+esc(id)+'">'+body+'<div class="dialog-actions"><button type="button" class="btn secondary" data-action="close">Cancel</button><button class="btn dark" type="submit">'+esc(submit)+'</button></div></form>':body);
  if (!dialog.open) dialog.showModal();
}
const field=(label,name,value='',type='text',extra='')=>'<label class="field">'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const area=(label,name,value='')=>'<label class="field">'+esc(label)+'<textarea name="'+name+'" maxlength="500" rows="3">'+esc(value)+'</textarea></label>';
const select=(label,name,opts,value)=>'<label class="field">'+esc(label)+'<select name="'+name+'">'+opts.map(o=>'<option value="'+esc(o)+'" '+(o===value?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select></label>';
function itemDialog(id) {
  const i=itemFor(id);
  openDialog(i?'Edit item':'Add an item',field('Item name','name',i?.name || '','text','required maxlength="100"')+
    select('Category','category',categories,i?.category || 'Tools')+select('Condition','condition',conditions,i?.condition || 'Good')+
    area('Notes and accessories','notes',i?.notes || ''),i?'Save changes':'Add item','item',id || '');
}
function loanDialog(id) {
  const available=data.items.filter(i=>!activeFor(i.id));
  if (!available.length) {
    openDialog('No available items','<p>Add an item to your inventory before starting a loan.</p>'+btn('Add item','new-item','plus','dark')); return;
  }
  openDialog('New loan','<label class="field">Item<select name="itemId" required>'+available.map(i=>'<option value="'+esc(i.id)+'" '+(i.id===id?'selected':'')+'>'+esc(i.name)+'</option>').join('')+'</select></label>'+
    field('Borrower name','borrower','','text','required maxlength="100"')+field('Checkout date','out',day(),'date','required')+
    field('Due date','due',shiftDay(7),'date','required')+area('Loan notes','notes'),'Start loan','loan');
}
function returnDialog(id) {
  const l=data.loans.find(x=>x.id===id), i=itemFor(l?.itemId);
  if (!l || !i || l.returned) return;
  openDialog('Return '+i.name,'<p class="subtle">Loaned to '+esc(l.borrower)+'. Record the condition on return.</p>'+
    field('Return date','returned',day(),'date','required min="'+l.out+'"')+select('Returned condition','condition',conditions,i.condition)+area('Return notes','notes'),'Record return','return',id);
}
function details(id) {
  const l=data.loans.find(x=>x.id===id), i=itemFor(l?.itemId); if(!l || !i) return;
  openDialog('Loan record','<div class="record">'+tile(i)+'<h3>'+esc(i.name)+'</h3>'+badge(status(l))+
    '<dl><dt>Borrower</dt><dd>'+esc(l.borrower)+'</dd><dt>Checked out</dt><dd>'+formatDate(l.out)+'</dd><dt>Due</dt><dd>'+formatDate(l.due)+'</dd>'+
    (l.returned?'<dt>Returned</dt><dd>'+formatDate(l.returned)+'</dd><dt>Condition</dt><dd>'+esc(l.returnCondition)+'</dd><dt>Return notes</dt><dd>'+esc(l.returnNotes || '—')+'</dd>':'')+
    '<dt>Loan notes</dt><dd>'+esc(l.notes || '—')+'</dd></dl><div class="card-actions">'+
    (!l.returned?btn('Record return','return','check','dark',id)+btn('Change due date','extend','calendar','secondary',id):'')+
    btn('Download receipt','receipt','download','secondary',id)+'</div></div>');
}
function download(name,content,type) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement('a'); a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function confirmAction(action) {
  const all=action==='clear-all';
  openDialog(all?'Clear workspace?':'Remove sample data?',
    '<p>'+(all?'This removes all items and loans from this browser.':'This removes example loans and unused sample items. Items with your own loans are kept.')+'</p>',
    all?'Clear workspace':'Remove samples',action);
}
const uid=()=>globalThis.crypto?.randomUUID?.() || ('id_'+Date.now()+'_'+Math.random().toString(36).slice(2));
function complete(message) { save(); dialog.close(); render(); notify(message); }
document.addEventListener('click',e=>{
  const v=e.target.closest('[data-view]');
  if(v){ view=v.dataset.view; query=''; filter='All'; render(); window.scrollTo(0,0); return; }
  const b=e.target.closest('[data-action]'); if(!b) return;
  const a=b.dataset.action, id=b.dataset.id;
  if(a==='close') dialog.close();
  if(a==='new-item') itemDialog();
  if(a==='edit-item') itemDialog(id);
  if(a==='new-loan') loanDialog();
  if(a==='lend') loanDialog(id);
  if(a==='return') returnDialog(id);
  if(a==='details') details(id);
  if(a==='extend') {
    const l=data.loans.find(x=>x.id===id);
    if(l && !l.returned) openDialog('Change due date',field('Due date','due',l.due,'date','required min="'+l.out+'"'),'Save date','extend',id);
  }
  if(a==='export') download('borrowbench-backup.json',JSON.stringify(data,null,2),'application/json');
  if(a==='calendar') download('borrowbench-returns.ics',calendarText(active(),data.items),'text/calendar');
  if(a==='import') document.querySelector('#import-file').click();
  if(a==='clear-all' || a==='clear-demo') confirmAction(a);
  if(a==='receipt') {
    const l=data.loans.find(x=>x.id===id), i=itemFor(l?.itemId); if(!l || !i) return;
    download('borrowbench-receipt-'+id+'.txt',['BorrowBench · Loan receipt','Item: '+i.name,'Borrower: '+l.borrower,'Checkout: '+l.out,'Due: '+l.due,'Returned: '+(l.returned || 'Pending'),'Condition: '+(l.returnCondition || i.condition),'Notes: '+l.notes,'Return notes: '+(l.returnNotes || '')].join('\n'),'text/plain');
  }
});
let pendingImport = null;
document.addEventListener('submit',e=>{
  if(e.target.id!=='editor') return;
  e.preventDefault();
  const form=e.target, f=Object.fromEntries(new FormData(form)), action=form.dataset.submit, id=form.dataset.id;
  if(action==='item') {
    const name=f.name.trim(); if(!name) return notify('Enter an item name.');
    const values={name,category:f.category,condition:f.condition,notes:f.notes.trim()};
    const i=itemFor(id);
    if(i) Object.assign(i,values,{demo:false});
    else data.items.push({id:uid(),...values});
    complete(i?'Item updated.':'Item added.');
  } else if(action==='loan') {
    if(!itemFor(f.itemId) || activeFor(f.itemId)) return notify('This item is unavailable.');
    if(!f.borrower.trim() || !f.out || !f.due || f.due<f.out) return notify('Enter a borrower and a due date on or after checkout.');
    data.loans.push({id:uid(),itemId:f.itemId,borrower:f.borrower.trim(),out:f.out,due:f.due,notes:f.notes.trim()});
    complete('Loan started.');
  } else if(action==='return') {
    const l=data.loans.find(x=>x.id===id);
    if(!l || l.returned || f.returned<l.out) return notify('Check the return date.');
    Object.assign(l,{returned:f.returned,returnCondition:f.condition,returnNotes:f.notes.trim()});
    const i=itemFor(l.itemId); if(i) i.condition=f.condition;
    complete('Return recorded.');
  } else if(action==='extend') {
    const l=data.loans.find(x=>x.id===id);
    if(!l || l.returned || f.due<l.out) return notify('Check the due date.');
    l.due=f.due; complete('Due date updated.');
  } else if(action==='clear-all') {
    data=emptyState(); complete('Workspace cleared.');
  } else if(action==='clear-demo') {
    data=withoutDemo(data); complete('Sample data removed.');
  } else if(action==='import-confirm' && pendingImport) {
    data=pendingImport; pendingImport=null; complete('Backup imported.');
  }
});
document.addEventListener('input',e=>{
  if(e.target.id==='search') {
    query=e.target.value;
    const pos=e.target.selectionStart; render();
    const input=document.querySelector('#search'); if(input){input.focus(); input.setSelectionRange(pos,pos);}
  }
});
document.addEventListener('change',async e=>{
  if(e.target.id==='filter') { filter=e.target.value; render(); document.querySelector('#filter')?.focus(); }
  if(e.target.id==='import-file') {
    const file=e.target.files[0]; e.target.value=''; if(!file) return;
    try {
      if(file.size>10000000) throw Error('File too large');
      const parsed=JSON.parse(await file.text());
      if(!validateState(parsed)) throw Error('Invalid backup');
      pendingImport=parsed;
      openDialog('Import backup?','<p>This replaces the current workspace with '+parsed.items.length+' items and '+parsed.loans.length+' loans.</p>','Replace workspace','import-confirm');
    } catch { notify('Could not read a valid BorrowBench backup.'); }
  }
});
dialog.addEventListener('close',()=>{ pendingImport=null; });
render();
