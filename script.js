const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mem={};
const st={get(k){try{return localStorage.getItem(k)}catch(e){return mem[k]??null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){mem[k]=v}},del(k){try{localStorage.removeItem(k)}catch(e){delete mem[k]}}};
const inr=n=>'₹ '+n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const DEBIT=t=>t==='Asset'||t==='Expense';
const TYPES=['Asset','Liability','Capital','Equity','Income','Expense'];
let U=null,D=null,page='dashboard',editA=null,editT=null,ledgerSel='',inqSel='',filt={q:'',d:'',dr:'',cr:''},mode='in';

async function hash(s){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('cl:'+s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return btoa(s)}}
const users=()=>{try{return JSON.parse(st.get('cl_users')||'{}')}catch(e){return{}}};
function toast(m){const t=$('#toast');t.textContent=m;t.classList.remove('hide');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.add('hide'),2200)}
function show(id){['auth','welcome','app'].forEach(x=>$('#'+x).classList.toggle('hide',x!==id))}

/* ---------- auth ---------- */
function setMode(m){mode=m;$('#tIn').classList.toggle('on',m==='in');$('#tUp').classList.toggle('on',m==='up');$('#fName').classList.toggle('hide',m==='in');$('#aGo').textContent=m==='in'?'Sign in':'Create account';$('#aErr').textContent='';$('#aPass').autocomplete=m==='in'?'current-password':'new-password'}
$('#tIn').onclick=()=>setMode('in');$('#tUp').onclick=()=>setMode('up');
$('#aGo').onclick=async()=>{
 const u=$('#aUser').value.trim().toLowerCase(),p=$('#aPass').value,n=$('#aName').value.trim(),all=users(),err=$('#aErr');
 if(!u||!p){err.textContent='Enter a username and password.';return}
 if(mode==='up'){
  if(!n){err.textContent='Enter your full name.';return}
  if(u.length<3||p.length<4){err.textContent='Username needs 3+ characters and password 4+.';return}
  if(all[u]){err.textContent='That username is taken. Choose another.';return}
  all[u]={name:n,pw:await hash(p)};st.set('cl_users',JSON.stringify(all));
 }else if(!all[u]||all[u].pw!==await hash(p)){err.textContent='Username or password is incorrect.';return}
 login(u,true)};
['aUser','aPass','aName'].forEach(i=>$('#'+i).addEventListener('keydown',e=>{if(e.key==='Enter')$('#aGo').click()}));
function defaults(){return{accounts:[['Cash','Asset'],['Bank','Asset'],['Capital','Capital'],['Sales','Income'],['Expenses','Expense']].map(([name,type])=>({name,type,open:0,side:DEBIT(type)?'debit':'credit'})),txns:[],next:1,org:'Core Ledger Simulator'}}
function login(u,welcome){
 U=u;st.set('cl_session',u);
 try{D=JSON.parse(st.get('cl_data_'+u))}catch(e){D=null}
 if(!D||!Array.isArray(D.accounts))D=defaults();
 $('#meName').textContent=users()[u].name;$('#meOrg').textContent=D.org;
 if(welcome){$('#wHi').textContent='Welcome, '+users()[u].name.split(' ')[0];show('welcome')}else{enter()}}
function enter(){show('app');go('dashboard')}
$('#wGo').onclick=enter;
$('#logout').onclick=()=>{st.del('cl_session');U=null;$('#aPass').value='';show('auth')};
const save=()=>st.set('cl_data_'+U,JSON.stringify(D));

/* ---------- accounting ---------- */
function net(a,list=D.txns){let n=(a.side==='debit'?1:-1)*a.open;list.forEach(t=>{if(t.dr===a.name)n+=t.amt;if(t.cr===a.name)n-=t.amt});return n}
const bal=a=>DEBIT(a.type)?net(a):-net(a);
const side=n=>n>=0?'Dr':'Cr';
const acctOpts=(sel,ph)=>`<option value="">${ph}</option>`+D.accounts.map(a=>`<option ${a.name===sel?'selected':''}>${esc(a.name)}</option>`).join('');
const sorted=()=>D.txns.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);

/* ---------- views ---------- */
const head=(t,s,x='')=>`<div class="top"><div><h1>${t}</h1><p class="mute">${s}</p></div>${x}</div>`;
const V={
dashboard(){
 const tot=D.txns.reduce((s,t)=>s+t.amt,0),rec=sorted().reverse().slice(0,6),mx=Math.max(1,...D.accounts.map(a=>Math.abs(bal(a))));
 return head('Dashboard','Here’s where your books stand today.')+
 `<div class="stats"><div class="stat"><small>Total debit</small><b data-n="${tot}">${inr(tot)}</b></div><div class="stat"><small>Total credit</small><b data-n="${tot}">${inr(tot)}</b></div><div class="stat"><small>Transactions</small><b>${D.txns.length}</b></div><div class="stat"><small>Accounts</small><b>${D.accounts.length}</b></div></div>
 <div class="two"><div class="panel"><h2>Account balances</h2>${D.accounts.map(a=>`<div style="display:flex;justify-content:space-between"><span>${esc(a.name)}</span><b>${inr(Math.abs(bal(a)))}</b></div><div class="bar"><i style="width:${Math.abs(bal(a))/mx*100}%"></i></div>`).join('')||'<p class="empty">No accounts yet.</p>'}</div>
 <div class="panel"><h2>Recent transactions</h2><div class="tw"><table><thead><tr><th>Date</th><th>Name</th><th>Debit</th><th>Credit</th><th class="num">Amount</th></tr></thead><tbody>${rec.map(t=>`<tr><td>${t.date}</td><td>${esc(t.name)}</td><td>${esc(t.dr)}</td><td>${esc(t.cr)}</td><td class="num">${inr(t.amt)}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">No transactions yet. Post your first one from Transactions.</td></tr>'}</tbody></table></div></div></div>`},
accounts(){
 const a=editA!==null?D.accounts[editA]:{name:'',type:'',open:0,side:'debit'};
 return head('Chart of accounts','Create and maintain ledger accounts.')+`<div class="two"><div class="panel"><h2>${editA!==null?'Edit account':'Add account'}</h2>
 <div class="f"><label>Account name</label><input id="an" maxlength="80" value="${esc(a.name)}"></div>
 <div class="g2"><div class="f"><label>Type</label><select id="at"><option value="">Select type</option>${TYPES.map(t=>`<option ${t===a.type?'selected':''}>${t}</option>`).join('')}</select></div>
 <div class="f"><label>Opening balance (₹)</label><input id="ao" type="number" min="0" step=".01" value="${a.open}"></div></div>
 <div class="f"><label>Opening balance side</label><select id="as"><option value="debit" ${a.side==='debit'?'selected':''}>Debit</option><option value="credit" ${a.side==='credit'?'selected':''}>Credit</option></select></div>
 <div class="row"><button id="aSave">${editA!==null?'Save changes':'Add account'}</button>${editA!==null?'<button class="sec" id="aCancel">Cancel</button>':''}</div></div>
 <div class="panel"><h2>Available accounts</h2><div class="tw"><table><thead><tr><th>Account</th><th>Type</th><th class="num">Balance</th><th></th><th></th></tr></thead><tbody>${D.accounts.map((x,i)=>`<tr><td>${esc(x.name)}</td><td>${x.type}</td><td class="num">${inr(Math.abs(bal(x)))}</td><td>${bal(x)<0?'<span class="dr">abnormal</span>':''}</td><td class="num"><button class="sec sm" data-ea="${i}">Edit</button> <button class="del sm" data-da="${i}">Delete</button></td></tr>`).join('')}</tbody></table></div></div></div>`},
txns(){
 const t=editT!==null?D.txns.find(x=>x.id===editT):{name:'',date:new Date().toISOString().slice(0,10),amt:'',dr:'',cr:''};
 return head('Transactions','Post double-entry transactions, then edit or delete them.')+`<div class="two"><div class="panel"><h2>${editT!==null?'Edit transaction':'New transaction'}</h2>
 <div class="f"><label>Transaction name</label><input id="tn" maxlength="120" value="${esc(t.name)}"></div>
 <div class="g2"><div class="f"><label>Date</label><input id="td" type="date" value="${t.date}"></div><div class="f"><label>Amount (₹)</label><input id="ta" type="number" min=".01" step=".01" value="${t.amt}"></div>
 <div class="f"><label>Debit account</label><select id="tdr">${acctOpts(t.dr,'Select debit account')}</select></div><div class="f"><label>Credit account</label><select id="tcr">${acctOpts(t.cr,'Select credit account')}</select></div></div>
 <div class="row"><button id="tSave">${editT!==null?'Save changes':'Post transaction'}</button>${editT!==null?'<button class="sec" id="tCancel">Cancel</button>':''}</div></div>
 <div class="panel"><h2>Filters</h2><div class="g2"><div class="f"><label>Search name</label><input id="fq" value="${esc(filt.q)}"></div><div class="f"><label>Date</label><input id="fd" type="date" value="${filt.d}"></div>
 <div class="f"><label>Debit account</label><select id="fdr">${acctOpts(filt.dr,'All')}</select></div><div class="f"><label>Credit account</label><select id="fcr">${acctOpts(filt.cr,'All')}</select></div></div><button class="sec" id="fReset">Reset filters</button></div></div>
 <div class="panel"><h2>Transaction history</h2><div class="tw"><table><thead><tr><th>Date</th><th>Name</th><th>Debit</th><th>Credit</th><th class="num">Amount</th><th></th></tr></thead><tbody id="tbody"></tbody></table></div></div>`},
ledger(){
 ledgerSel=ledgerSel||(D.accounts[0]||{}).name||'';const a=D.accounts.find(x=>x.name===ledgerSel);let run=a?(a.side==='debit'?1:-1)*a.open:0;
 const rows=a?sorted().filter(t=>t.dr===a.name||t.cr===a.name).map(t=>{const d=t.dr===a.name;run+=d?t.amt:-t.amt;return`<tr><td>${t.date}</td><td>${esc(t.name)}</td><td>${d?'Dr':'Cr'} · ${esc(d?t.cr:t.dr)}</td><td class="num">${d?inr(t.amt):''}</td><td class="num">${d?'':inr(t.amt)}</td><td class="num">${inr(Math.abs(run))} ${side(run)}</td></tr>`}).join(''):'';
 return head('General ledger','Account-wise entries with a running balance.')+`<div class="panel"><div class="f" style="max-width:380px"><label>Account</label><select id="ls">${acctOpts(ledgerSel,'Select account').replace('<option value="">Select account</option>','')}</select></div>
 <div class="tw"><table><thead><tr><th>Date</th><th>Details</th><th>Entry</th><th class="num">Debit</th><th class="num">Credit</th><th class="num">Balance</th></tr></thead><tbody>${a?`<tr><td colspan="5">Opening balance</td><td class="num">${inr(a.open)} ${a.side==='debit'?'Dr':'Cr'}</td></tr>`:''}${rows||'<tr><td colspan="6" class="empty">No entries for this account.</td></tr>'}</tbody></table></div></div>`},
trial(){
 let td=0,tc=0;const rows=D.accounts.map(a=>{const n=net(a),d=n>0?n:0,c=n<0?-n:0;td+=d;tc+=c;return`<tr><td>${esc(a.name)}</td><td class="num">${d?inr(d):'–'}</td><td class="num">${c?inr(c):'–'}</td></tr>`}).join(''),diff=Math.abs(td-tc);
 return head('Trial balance','Check that debit and credit balances agree.')+`<div class="panel"><div class="tw"><table><thead><tr><th>Account</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><th>Total</th><th class="num">${inr(td)}</th><th class="num">${inr(tc)}</th></tr></tfoot></table></div>
 <div class="${diff<.005?'ok':'no'}">${diff<.005?'✓ Balanced. Debits equal credits.':'✗ Not balanced. Difference of '+inr(diff)+'. Check opening balances.'}</div></div>`},
inquiry(){
 inqSel=inqSel||(D.accounts[0]||{}).name||'';const a=D.accounts.find(x=>x.name===inqSel);let dt=0,ct=0,rows='';
 if(a)sorted().forEach(t=>{const d=t.dr===a.name,c=t.cr===a.name;if(!d&&!c)return;d?dt+=t.amt:ct+=t.amt;rows+=`<tr><td>${t.date}</td><td>${esc(t.name)}</td><td>${d?'Dr':'Cr'}</td><td class="num">${d?inr(t.amt):''}</td><td class="num">${c?inr(t.amt):''}</td></tr>`});
 return head('Balance inquiry','View an account’s balance and activity.')+`<div class="panel"><div class="f" style="max-width:380px"><label>Account</label><select id="is">${acctOpts(inqSel,'').replace('<option value=""></option>','')}</select></div>
 <div class="stats"><div class="stat"><small>Type</small><b>${a?a.type:'–'}</b></div><div class="stat"><small>Debit total</small><b>${inr(dt)}</b></div><div class="stat"><small>Credit total</small><b>${inr(ct)}</b></div><div class="stat"><small>Current balance</small><b>${a?inr(Math.abs(bal(a))):'–'}</b></div></div>
 <div class="tw"><table><thead><tr><th>Date</th><th>Transaction</th><th>Entry</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="empty">No activity yet.</td></tr>'}</tbody></table></div></div>`},
settings(){
 return head('Settings','Manage your profile and local ledger data.')+`<div class="two"><div class="panel"><h2>Profile</h2><div class="f"><label>Name</label><input id="pn" value="${esc(users()[U].name)}"></div><div class="f"><label>Business or organization</label><input id="po" value="${esc(D.org)}"></div>
 <div class="row"><button id="pSave">Save profile</button><button class="sec" id="theme">Toggle dark mode</button></div></div>
 <div class="panel"><h2>Data</h2><p class="mute">Ledger data is saved in this browser only.</p><div class="row"><button class="sec" id="bk">Download backup</button><button class="sec" id="csv">Export CSV</button><button class="sec" id="rs">Restore JSON</button><input type="file" id="rf" accept="application/json" class="hide"></div>
 <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><button class="del" id="clr">Clear all ledger data</button></div></div>`}
};

function rows(){
 const q=filt.q.toLowerCase(),l=sorted().reverse().filter(t=>t.name.toLowerCase().includes(q)&&(!filt.d||t.date===filt.d)&&(!filt.dr||t.dr===filt.dr)&&(!filt.cr||t.cr===filt.cr));
 $('#tbody').innerHTML=l.map(t=>`<tr><td>${t.date}</td><td>${esc(t.name)}</td><td>${esc(t.dr)}</td><td>${esc(t.cr)}</td><td class="num">${inr(t.amt)}</td><td class="num"><button class="sec sm" data-et="${t.id}">Edit</button> <button class="del sm" data-dt="${t.id}">Delete</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">No matching transactions.</td></tr>'}

function count(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;document.querySelectorAll('[data-n]').forEach(e=>{const to=+e.dataset.n,t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/900);e.textContent=inr(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})(t0)})}
function go(p){
 page=p;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));
 $('#main').innerHTML=V[p]();bind();if(p==='txns')rows();count();scrollTo(0,0)}
const draw=()=>{$('#main').innerHTML=V[page]();bind();if(page==='txns')rows();count()};
$('#nav').onclick=e=>{const b=e.target.closest('button');if(b){editA=editT=null;go(b.dataset.p)}};

function bind(){
 const m=$('#main'),on=(s,f)=>{const e=m.querySelector(s);if(e)e.onclick=f};
 m.querySelectorAll('[data-ea]').forEach(b=>b.onclick=()=>{editA=+b.dataset.ea;draw()});
 m.querySelectorAll('[data-da]').forEach(b=>b.onclick=()=>{const a=D.accounts[+b.dataset.da];
  if(D.txns.some(t=>t.dr===a.name||t.cr===a.name))return toast('Account has transactions. Delete them first.');
  if(!confirm('Delete account "'+a.name+'"?'))return;D.accounts.splice(+b.dataset.da,1);save();draw();toast('Account deleted')});
 m.querySelectorAll('[data-et]').forEach(b=>b.onclick=()=>{editT=+b.dataset.et;draw();scrollTo(0,0)});
 m.querySelectorAll('[data-dt]').forEach(b=>b.onclick=()=>{if(!confirm('Delete this transaction?'))return;D.txns=D.txns.filter(t=>t.id!==+b.dataset.dt);save();draw();toast('Transaction deleted')});
 on('#aCancel',()=>{editA=null;draw()});on('#tCancel',()=>{editT=null;draw()});
 on('#aSave',()=>{const name=$('#an').value.trim(),type=$('#at').value,open=parseFloat($('#ao').value),sd=$('#as').value;
  if(!name||!type||!(open>=0))return toast('Fill all account details.');
  const dup=D.accounts.findIndex(a=>a.name.toLowerCase()===name.toLowerCase());if(dup>-1&&dup!==editA)return toast('That account already exists.');
  if(editA!==null){const old=D.accounts[editA].name;D.txns.forEach(t=>{if(t.dr===old)t.dr=name;if(t.cr===old)t.cr=name});D.accounts[editA]={name,type,open,side:sd};editA=null}else D.accounts.push({name,type,open,side:sd});
  save();draw();toast('Account saved')});
 on('#tSave',()=>{const name=$('#tn').value.trim(),date=$('#td').value,amt=parseFloat($('#ta').value),dr=$('#tdr').value,cr=$('#tcr').value;
  if(!name||!date||!dr||!cr||!(amt>0))return toast('Fill all fields. Amount must be above zero.');
  if(dr===cr)return toast('Debit and credit accounts must differ.');
  if(editT!==null){Object.assign(D.txns.find(t=>t.id===editT),{name,date,amt,dr,cr});editT=null}else D.txns.push({id:D.next++,name,date,amt,dr,cr});
  save();draw();toast('Transaction saved')});
 const fl=()=>{filt={q:$('#fq').value,d:$('#fd').value,dr:$('#fdr').value,cr:$('#fcr').value};rows()};
 ['#fq','#fd','#fdr','#fcr'].forEach(s=>{const e=m.querySelector(s);if(e)e.oninput=fl});
 on('#fReset',()=>{filt={q:'',d:'',dr:'',cr:''};draw()});
 const ls=m.querySelector('#ls');if(ls)ls.onchange=()=>{ledgerSel=ls.value;draw()};
 const is=m.querySelector('#is');if(is)is.onchange=()=>{inqSel=is.value;draw()};
 on('#pSave',()=>{const n=$('#pn').value.trim(),all=users();if(n){all[U].name=n;st.set('cl_users',JSON.stringify(all))}D.org=$('#po').value.trim()||'Core Ledger Simulator';save();$('#meName').textContent=n;$('#meOrg').textContent=D.org;toast('Profile saved')});
 on('#theme',()=>{const r=document.documentElement,dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=dark?'light':'dark'});
 const dl=(n,txt,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=n;a.click()};
 on('#bk',()=>dl('core-ledger-backup.json',JSON.stringify(D,null,2),'application/json'));
 on('#csv',()=>dl('transactions.csv',['Date,Name,Debit,Credit,Amount'].concat(sorted().map(t=>[t.date,'"'+t.name.replace(/"/g,'""')+'"','"'+t.dr+'"','"'+t.cr+'"',t.amt].join(','))).join('\n'),'text/csv'));
 on('#rs',()=>$('#rf').click());
 const rf=m.querySelector('#rf');if(rf)rf.onchange=()=>{const f=rf.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);if(!Array.isArray(j.accounts)||!Array.isArray(j.txns))throw 0;D=j;D.next=Math.max(D.next||1,...D.txns.map(t=>t.id+1),1);save();draw();toast('Backup restored')}catch(e){toast('That file is not a valid backup.')}};r.readAsText(f)};
 on('#clr',()=>{if(!confirm('Clear all accounts and transactions?'))return;D=defaults();save();draw();toast('Ledger reset')});
}

/* ---------- start ---------- */
(function(){const s=st.get('cl_session');if(s&&users()[s])login(s,false);else show('auth')})();
