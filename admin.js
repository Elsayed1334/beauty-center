(function(){
const C=window.BC_CONFIG,FB=window.BCFB;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const DEFAULT_WORKERS=['ماريا','مريام','إيفلين','فرجينيا','ايمى','ميلدراد'];
const ST={new:['جديد','st-new'],confirmed:['مؤكد','st-confirmed'],done:['تمت','st-done'],cancelled:['ملغي','st-cancelled']};
function rvLink(b){
 const lines=['شكرًا لزيارتك بيوتى سنتر 🌸 يسعدنا جدًا رأيك في خدمتنا اليوم:'];
 if(C.mapsReview)lines.push('⭐ قيّمينا على خرائط جوجل: '+C.mapsReview);
 lines.push('🌐 واتركي تقييمك على موقعنا: '+(C.siteUrl||'https://elsayed1334.github.io/beauty-center/'));
 lines.push('تعليقك يفرحنا ويساعدنا نقدم لك الأفضل دائمًا 💕');
 return'https://wa.me/'+FB.normPhone(b.phone)+'?text='+encodeURIComponent(lines.join('\n'))}
let tab='upcoming',view='bookings';
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
let loginTab=new URLSearchParams(location.search).get('role')==='staff'?'staff':'admin';
function role(){return sessionStorage.getItem('bc_role')}
function pin(){
 $('#app').innerHTML=`<div class="card pinbox"><h2>تسجيل الدخول</h2>
 <div class="tabs3"><button class="${loginTab==='admin'?'on':''}" data-l="admin">المدير</button><button class="${loginTab==='staff'?'on':''}" data-l="staff">الموظفين</button></div>
 ${loginTab==='admin'?`<input type="password" id="pin" placeholder="كلمة مرور المدير" dir="ltr" style="text-align:center;font-size:20px">`
 :`<input type="text" id="sun" placeholder="اسم المستخدم" dir="ltr" style="text-align:right"><input type="password" id="spn" placeholder="كلمة المرور" dir="ltr" style="text-align:center;font-size:20px">`}
 <button class="btn" id="go">دخول</button><div id="err"></div></div>`;
 document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{loginTab=b.dataset.l;pin()});
 $('#go').onclick=async()=>{
  const id=loginTab==='admin'?'admin@beautycenter.app':$('#sun').value.trim();
  const pw=loginTab==='admin'?$('#pin').value:$('#spn').value;
  if(!pw||(loginTab!=='admin'&&!id)){$('#err').innerHTML='<div class="err">اكتب بيانات الدخول</div>';return}
  $('#err').innerHTML='<div class="note">…جاري التحقق</div>';
  try{
   const me=await FB.staffSignIn(id,pw);
   if(loginTab==='admin'&&me.role!=='admin'){FB.logout();$('#err').innerHTML='<div class="err">هذا الحساب ليس مديرًا</div>';return}
   sessionStorage.setItem('bc_role',me.role||'staff');
   sessionStorage.setItem('bc_staff_name',me.name);
   sessionStorage.setItem('bc_worker_name',me.workerName||'');
   view='bookings';render();
  }catch(e){FB.logout();$('#err').innerHTML='<div class="err">بيانات الدخول غير صحيحة</div>'}
 };
 $('#go').onkeydown=null;
 const last=$('#app input:last-of-type');
 document.querySelectorAll('#app input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')$('#go').click()});
}
function logout(){FB.logout();sessionStorage.removeItem('bc_role');sessionStorage.removeItem('bc_staff_name');view='bookings';render()}
async function offersCard(){
 let cur=[];
 try{cur=await FB.getOffers()}catch(e){}
 return`<div class="card"><h2>✨ عروض اليوم (تظهر في أول صفحة الزبائن)</h2>
 <textarea id="offers" rows="4" placeholder="اكتب كل عرض في سطر — مثال:&#10;حمام مغربي ملكي + مساج 30 دقيقة | 199 بدل 260&#10;خصم 20% على الكيراتين الثلاثاء فقط">${cur.map(esc).join('\n')}</textarea>
 <button class="btn" id="saveoffers" style="margin-top:10px">حفظ العروض</button><div id="offmsg"></div></div>`;
}
async function render(){
 const r=role();
 if(!r){pin();return}
 const rlbl=r==='admin'?'المدير':(r==='worker'?'عاملة':'موظف');
 const who=r==='admin'?`<div class="note" style="text-align:left">👤 المدير <button class="mini" id="lout">خروج</button></div>`:`<div class="note" style="text-align:left">👤 ${esc(sessionStorage.getItem('bc_staff_name')||'')} (${rlbl}) <button class="mini" id="lout">خروج</button></div>`;
 const tabs=r==='admin'
  ?`<button class="${view==='bookings'?'on':''}" data-v="bookings">الحجوزات</button><button class="${view==='services'?'on':''}" data-v="services">الخدمات والعروض</button><button class="${view==='reviews'?'on':''}" data-v="reviews">التقييمات</button><button class="${view==='users'?'on':''}" data-v="users">المستخدمين</button><button class="${view==='workers'?'on':''}" data-v="workers">العاملات</button>`
  :`<button class="on" data-v="bookings">الحجوزات</button>`;
 if(r!=='admin'&&view!=='bookings')view='bookings';
 $('#app').innerHTML=who+`<div class="tabs">${tabs}</div><div id="body"></div>`;
 $('#lout').onclick=logout;
 document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;render()});
 if(view==='services'){servicesView();return}
 if(view==='reviews'){reviewsView();return}
 if(view==='users'){usersView();return}
 if(view==='workers'){workersView();return}
 $('#body').innerHTML=`<div class="tabs"><button class="${tab==='upcoming'?'on':''}" data-t="upcoming">القادمة</button><button class="${tab==='today'?'on':''}" data-t="today">اليوم</button><button class="${tab==='all'?'on':''}" data-t="all">الكل</button></div><div id="list"><div class="empty">…جاري التحميل</div></div>`;
 document.querySelectorAll('#body .tabs button[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;render()});
 let all;
 try{all=r==='worker'?await FB.listWorker(sessionStorage.getItem('bc_worker_name')||''):await FB.list()}catch(e){$('#list').innerHTML='<div class="err">تعذر تحميل الحجوزات — تأكد من الاتصال</div>';return}
 let workers=null;
 try{workers=await FB.listWorkers();
  if(r==='admin'&&!workers.length){for(const w of DEFAULT_WORKERS)await FB.addWorker(w);workers=await FB.listWorkers()}
 }catch(e){}
 const wnames=(workers&&workers.length?workers.map(w=>w.name):DEFAULT_WORKERS);
 const today=new Date(),td=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
 all.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 let rows=all;
 if(tab==='today')rows=all.filter(b=>b.date===td);
 else if(tab==='upcoming')rows=all.filter(b=>b.date>=td&&b.status!=='cancelled'&&b.status!=='done');
 if(!rows.length){$('#list').innerHTML='<div class="empty">لا توجد حجوزات هنا بعد 🌸</div>';return}
 $('#list').innerHTML=rows.map(b=>{const s=ST[b.status]||ST.new;
  const tel=b.phone.replace(/^05/,'9665');
  const pay='تحويل بنكي';
  const rcpt=b.receipt?`<img class="rcptthumb" data-full="${b.id}" src="${b.receipt}" alt="إيصال التحويل">`:'';
  return`<div class="bk" data-id="${b.id}"><div class="top"><span class="svc2">${esc(b.service)}</span><span class="badge ${s[1]}">${s[0]}</span></div>
  <div class="when">📅 ${b.date} — 🕐 ${b.time}</div>
  <div class="who">👤 ${esc(b.name)} — ${b.price} ${C.currency} <span style="color:#a07077">(${pay})</span></div>
  ${rcpt}
  ${r==='worker'
   ?`<div class="acts"><a href="tel:+${tel}">اتصال</a><a href="https://wa.me/${tel.replace('+','')}" target="_blank" rel="noopener">واتساب</a></div>
  <div class="who">👷‍♀️ العاملة: <b>${esc(b.worker||'—')}</b></div></div>`
   :`<div class="acts"><a href="tel:+${tel}">اتصال</a><a href="https://wa.me/${tel.replace('+','')}" target="_blank" rel="noopener">واتساب</a>
  ${b.status==='done'?`<a href="${rvLink(b)}" target="_blank" rel="noopener" style="background:#fff3c9">🌟 طلب تقييم</a>`:''}
  <select class="stsel" data-id="${b.id}">${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${b.status===k?'selected':''}>${v[0]}</option>`).join('')}</select></div>
  <div class="who">👷‍♀️ العاملة: <select class="wsel" data-id="${b.id}"><option value="">— لم تُحدد —</option>${wnames.map(w=>`<option ${b.worker===w?'selected':''}>${esc(w)}</option>`).join('')}</select></div></div>`}`}).join('');
 document.querySelectorAll('.bk select.stsel').forEach(sel=>sel.onchange=async()=>{sel.disabled=true;const b=all.find(x=>x.id===sel.dataset.id);try{await FB.setStatus(b,sel.value,all)}catch(e){alert('تعذر التحديث')}render()});
 document.querySelectorAll('.bk select.wsel').forEach(sel=>sel.onchange=async()=>{sel.disabled=true;try{await FB.setWorker(sel.dataset.id,sel.value)}catch(e){alert('تعذر التحديث')}render()});
 document.querySelectorAll('.rcptthumb').forEach(img=>img.onclick=()=>{
  const ov=document.createElement('div');ov.className='lightbox';ov.innerHTML=`<img src="${img.src}" alt="إيصال التحويل">`;
  ov.onclick=()=>ov.remove();document.body.appendChild(ov);
 });
}
async function servicesView(){
 const B=$('#body');
 B.innerHTML='<div class="empty">…جاري تحميل الخدمات</div>';
 let svcs=null;
 try{svcs=await FB.getServices()}catch(e){}
 if(!svcs)svcs=JSON.parse(JSON.stringify(window.BC_SERVICES));
 const cats=svcs.map(c=>c.cat);
 B.innerHTML=`<div class="card"><h2>تعديل الخدمات</h2><div class="note">عدّل الاسم أو السعر أو احذف خدمة، أو ضيف خدمة جديدة لأي قسم — وبعدها اضغط "حفظ الخدمات".</div>
 <div id="svcedit">${svcs.map((c,ci)=>`
  <div class="cat editcat"><h3>${esc(c.cat)}</h3>
  ${c.items.map((it,ii)=>`<div class="editrow" data-ci="${ci}" data-ii="${ii}">
    <input class="en" value="${esc(it.n)}" placeholder="اسم الخدمة">
    <input class="ep" type="number" min="0" value="${it.p}" placeholder="السعر" dir="ltr">
    <button class="mini del" data-ci="${ci}" data-ii="${ii}">حذف</button>
  </div>`).join('')}
  <button class="mini addsvc" data-ci="${ci}">+ إضافة خدمة لهذا القسم</button>
  </div>`).join('')}
 </div>
 <div style="display:flex;gap:10px;margin-top:12px"><input id="newcat" placeholder="اسم قسم جديد (مثال: عناية بالشعر)"><button class="mini" id="addcat">+ إضافة قسم</button></div>
 <button class="btn" id="savesvcs">حفظ الخدمات</button><div id="svcmsg"></div></div>`;
 // offers editor under services editor
 B.insertAdjacentHTML('beforeend',await offersCard());
 $('#saveoffers').onclick=async()=>{
  const lines=$('#offers').value.split('\n').map(x=>x.trim()).filter(Boolean);
  $('#saveoffers').disabled=true;
  try{await FB.setOffers(lines);$('#offmsg').innerHTML='<div class="note">تم حفظ العروض ✓</div>'}catch(e){$('#offmsg').innerHTML='<div class="err">تعذر الحفظ</div>'}
  $('#saveoffers').disabled=false;
 };
 function current(){ // collect catalog from DOM
  const out=[];
  document.querySelectorAll('#svcedit .editcat').forEach(cat=>{
   const name=cat.querySelector('h3').textContent;
   const items=[...cat.querySelectorAll('.editrow')].map(r=>({c:r.dataset.code||'',n:r.querySelector('.en').value.trim(),p:+r.querySelector('.ep').value||0})).filter(x=>x.n);
   if(items.length)out.push({cat:name,items});
  });
  return out;
 }
 // keep codes: rebuild from svcs by index
 function collect(){
  const out=[];
  document.querySelectorAll('#svcedit .editcat').forEach(cat=>{
   const name=cat.querySelector('h3').textContent;
   const items=[...cat.querySelectorAll('.editrow')].map(r=>{
    const ci=+r.dataset.ci,ii=+r.dataset.ii;
    const orig=(svcs[ci]&&svcs[ci].items[ii])||{};
    return{c:orig.c||('X'+Date.now().toString(36).slice(-5)),n:r.querySelector('.en').value.trim(),p:+r.querySelector('.ep').value||0};
   }).filter(x=>x.n);
   if(items.length)out.push({cat:name,items});
  });
  return out;
 }
 document.querySelectorAll('.editrow .del').forEach(b=>b.onclick=()=>{b.closest('.editrow').remove()});
 document.querySelectorAll('.addsvc').forEach(b=>b.onclick=()=>{
  const row=document.createElement('div');row.className='editrow';row.dataset.ci=b.dataset.ci;row.dataset.ii='9999';
  row.innerHTML=`<input class="en" placeholder="اسم الخدمة"><input class="ep" type="number" min="0" placeholder="السعر" dir="ltr"><button class="mini del">حذف</button>`;
  row.querySelector('.del').onclick=()=>row.remove();
  b.before(row);
 });
 $('#addcat').onclick=()=>{
  const n=$('#newcat').value.trim();if(!n)return;
  const d=document.createElement('div');d.className='cat editcat';
  d.innerHTML=`<h3>${esc(n)}</h3><div class="editrow" data-ci="9999" data-ii="9999"><input class="en" placeholder="اسم الخدمة"><input class="ep" type="number" min="0" placeholder="السعر" dir="ltr"><button class="mini del">حذف</button></div>`;
  d.querySelector('.del').onclick=()=>d.querySelector('.editrow').remove();
  $('#svcedit').appendChild(d);$('#newcat').value='';
 };
 $('#savesvcs').onclick=async()=>{
  const data=collect();
  if(!data.length){$('#svcmsg').innerHTML='<div class="err">القائمة فارغة</div>';return}
  $('#savesvcs').disabled=true;
  try{await FB.setServices(JSON.stringify(data));$('#svcmsg').innerHTML='<div class="note">تم حفظ الخدمات ✓ — ستظهر للزبائن فورًا</div>';svcs=JSON.parse(JSON.stringify(data))}
  catch(e){$('#svcmsg').innerHTML='<div class="err">تعذر الحفظ</div>'}
  $('#savesvcs').disabled=false;
 };
}
async function workersView(){
 const B=$('#body');
 B.innerHTML='<div class="empty">…جاري التحميل</div>';
 let ws=[];
 try{ws=await FB.listWorkers()}catch(e){B.innerHTML='<div class="err">تعذر التحميل</div>';return}
 if(!ws.length){for(const w of DEFAULT_WORKERS)await FB.addWorker(w);ws=await FB.listWorkers()}
 B.innerHTML=`<div class="card"><h2>👷‍♀️ العاملات</h2>
 <div class="note">هنا تضيف وتحذف أسماء العاملات. الاسم يظهر في لوحة الحجوزات فقط عند تعيينه لحجز — الزبونة لا تراه أبدًا.</div>
 ${ws.map(w=>`<div class="editrow"><b style="flex:1">${esc(w.name)}</b><button class="mini del" data-w="${esc(w.id)}">حذف</button></div>`).join('')}
 <div style="display:flex;gap:10px;margin-top:12px"><input id="neww" placeholder="اسم العاملة الجديدة"><button class="mini" id="addw">+ إضافة</button></div>
 <div id="wmsg"></div></div>`;
 $('#addw').onclick=async()=>{
  const n=$('#neww').value.trim();if(n.length<2){$('#wmsg').innerHTML='<div class="err">اكتب اسم العاملة</div>';return}
  $('#addw').disabled=true;
  try{await FB.addWorker(n);workersView()}catch(e){$('#wmsg').innerHTML='<div class="err">تعذر الحفظ</div>';$('#addw').disabled=false}
 };
 document.querySelectorAll('.del[data-w]').forEach(b=>b.onclick=async()=>{
  if(!confirm('حذف هذه العاملة؟'))return;
  b.disabled=true;try{await FB.delWorker(b.dataset.w)}catch(e){alert('تعذر الحذف')}workersView();
 });
}
async function reviewsView(){
 const B=$('#body');
 B.innerHTML='<div class="empty">…جاري تحميل التقييمات</div>';
 let rv=[];
 try{rv=await FB.listReviews()}catch(e){B.innerHTML='<div class="err">تعذر التحميل</div>';return}
 rv.sort((a,b)=>(b.created||'').localeCompare(a.created||''));
 const avg=rv.length?(rv.reduce((x,r)=>x+r.rating,0)/rv.length):0;
 B.innerHTML=`<div class="card"><h2>⭐ التقييمات والتعليقات</h2>
 ${rv.length?`<div class="note">المتوسط: <b>${avg.toFixed(1)}</b> من 5 — ${rv.length} تقييم</div>`:'<div class="empty">لا توجد تقييمات بعد</div>'}
 ${rv.map(r=>`<div class="bk"><div class="top"><span class="svc2">${esc(r.name)}</span><span class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span></div>
  <div class="when">${esc(r.text)}</div>
  <div class="acts"><button class="mini delrev" data-id="${r.id}">حذف</button></div></div>`).join('')}</div>`;
 document.querySelectorAll('.delrev').forEach(b=>b.onclick=async()=>{
  if(!confirm('حذف هذا التقييم؟'))return;
  b.disabled=true;try{await FB.delReview(b.dataset.id)}catch(e){alert('تعذر الحذف')}reviewsView();
 });
}
async function usersView(){
 const B=$('#body');
 B.innerHTML='<div class="empty">…جاري التحميل</div>';
 let staff=[];
 try{staff=await FB.listStaff()}catch(e){B.innerHTML='<div class="err">تعذر التحميل</div>';return}
 B.innerHTML=`<div class="card"><h2>👥 حسابات الموظفين</h2>
 <div class="note">كل موظف له حساب آمن (اسم مستخدم + كلمة مرور) ويشوف الحجوزات فقط — بدون صلاحيات المدير. لتعديل اسم أي مستخدم: زر «تعديل» بجواره. لتغيير كلمة مرور موظف آخر: احذف حسابه وأضفه من جديد. لتغيير كلمة مرورك أنت: استخدم النموذج بالأسفل.</div>
 ${staff.length?staff.map(u=>`<div class="editrow"><b style="flex:1">${esc(u.name)} <span style="color:#a07077">(${esc(u.username||u.uid)})${u.role==='admin'?' — مدير':(u.role==='worker'?' — عاملة':' — موظفة')}</span></b><button class="mini ed" data-eu="${esc(u.uid)}" data-en="${esc(u.name)}">تعديل</button>${u.role==='admin'?'':`<button class="mini del" data-u="${esc(u.uid)}">حذف</button>`}</div>`).join(''):'<div class="empty">لا يوجد موظفين بعد</div>'}
 <h3 style="margin-top:16px">إضافة موظف جديد</h3>
 <label style="display:block;margin:10px 0 4px;font-weight:700">1) اسم الموظف (يظهر في اللوحة)</label>
 <input type="text" id="nn" placeholder="مثال: إيمان" autocomplete="off">
 <label style="display:block;margin:10px 0 4px;font-weight:700">2) اسم المستخدم للدخول (حروف إنجليزية أو أرقام، بدون مسافات)</label>
 <input type="text" id="nu" placeholder="eman" dir="ltr" style="text-align:right" autocomplete="off">
 <div class="note" style="margin:2px 0 0">المسافات والرموز بتتشال تلقائيًا أثناء الكتابة — مثال: Elsayed ibrahim بتتحول لـ elsayedibrahim</div>
 <label style="display:block;margin:10px 0 4px;font-weight:700">3) كلمة المرور (6 أحرف أو أكثر)</label>
 <input type="password" id="np" placeholder="••••••••" dir="ltr" style="text-align:center" autocomplete="new-password">
 <label style="display:block;margin:10px 0 4px;font-weight:700">4) الصلاحية</label>
 <select id="nrole" style="width:100%"><option value="staff">موظفة مسئولة — تشوف كل الحجوزات</option><option value="worker">عاملة — تشوف حجوزاتها المعيّنة لها فقط</option><option value="admin">مدير — كل الصلاحيات</option></select>
 <div id="wpick" style="display:none"><label style="display:block;margin:10px 0 4px;font-weight:700">5) اسمها من قائمة العاملات</label><select id="nwname" style="width:100%"></select></div>
 <button class="btn" id="addstaff">إضافة الموظف</button><div id="staffmsg"></div>
 <h3 style="margin-top:16px">تغيير كلمة مروري</h3>
 <label style="display:block;margin:10px 0 4px;font-weight:700">كلمة المرور الجديدة (6 أحرف أو أكثر)</label>
 <input type="password" id="myp1" placeholder="••••••••" dir="ltr" style="text-align:center" autocomplete="new-password">
 <label style="display:block;margin:10px 0 4px;font-weight:700">تأكيد كلمة المرور الجديدة</label>
 <input type="password" id="myp2" placeholder="••••••••" dir="ltr" style="text-align:center" autocomplete="new-password">
 <button class="btn" id="chpw">تغيير كلمة المرور</button><div id="pwmsg"></div></div>`;
 $('#nu').oninput=()=>{const el=$('#nu');const v=el.value.toLowerCase().replace(/[^a-z0-9_.-]/g,'');if(v!==el.value)el.value=v};
 $('#nrole').onchange=async()=>{
  const w=$('#nrole').value==='worker';
  $('#wpick').style.display=w?'block':'none';
  if(w){try{const ws=await FB.listWorkers();$('#nwname').innerHTML=ws.map(x=>`<option>${esc(x.name)}</option>`).join('')}catch(e){$('#nwname').innerHTML=''}}
 };
 $('#addstaff').onclick=async()=>{
  const u=$('#nu').value.trim(),n=$('#nn').value.trim(),p=$('#np').value;
  const m=$('#staffmsg');
  if(!/^[A-Za-z0-9_.-]{2,30}$/.test(u)){m.innerHTML='<div class="err">حقل 2 — اسم المستخدم: حروف إنجليزية أو أرقام فقط، بدون مسافات (من 2 لـ 30 حرف). مثال صحيح: elsayedibrahim</div>';return}
  if(n.length<2){m.innerHTML='<div class="err">حقل 1 — اكتب اسم الموظف</div>';return}
  if(p.length<6){m.innerHTML='<div class="err">حقل 3 — كلمة المرور فارغة أو أقل من 6 أحرف (اكتبها في حقل كلمة المرور وليس حقل الاسم)</div>';return}
  $('#addstaff').disabled=true;
  const rl=$('#nrole').value;
  const wn=rl==='worker'?($('#nwname').value||''):'';
  if(rl==='worker'&&!wn){m.innerHTML='<div class="err">حقل 5 — اختاري اسم العاملة من القائمة (أضيفيها أولًا من تبويب العاملات)</div>';return}
  try{
   await FB.addStaff(u,n,p,rl,wn);usersView();
  }catch(e){m.innerHTML='<div class="err">'+((e.message||'').includes('EMAIL_EXISTS')?'اسم المستخدم مستخدم من قبل':'تعذر الحفظ — '+(e.message||''))+'</div>';$('#addstaff').disabled=false}
 };
 $('#chpw').onclick=async()=>{
  const p1=$('#myp1').value,p2=$('#myp2').value,m=$('#pwmsg');
  if(p1.length<6){m.innerHTML='<div class="err">كلمة المرور الجديدة أقل من 6 أحرف</div>';return}
  if(p1!==p2){m.innerHTML='<div class="err">كلمتا المرور غير متطابقتين</div>';return}
  $('#chpw').disabled=true;
  try{await FB.changePassword(p1);m.innerHTML='<div class="note">تم تغيير كلمة المرور ✓ — استخدمها في الدخول القادم</div>';$('#myp1').value='';$('#myp2').value=''}
  catch(e){m.innerHTML='<div class="err">تعذر التغيير — سجل خروجك وادخل من جديد ثم حاول</div>'}
  $('#chpw').disabled=false;
 };
 document.querySelectorAll('.ed').forEach(b=>b.onclick=()=>{
  const row=b.closest('.editrow');
  row.innerHTML=`<input type="text" id="ren" value="" style="flex:1" autocomplete="off"><button class="mini" id="renok">حفظ</button><button class="mini del" id="renx">إلغاء</button>`;
  $('#ren').value=b.dataset.en;
  $('#renx').onclick=()=>usersView();
  $('#renok').onclick=async()=>{
   const v=$('#ren').value.trim();
   if(v.length<2){alert('اكتب اسمًا صحيحًا (حرفين على الأقل)');return}
   $('#renok').disabled=true;
   try{await FB.updateStaffName(b.dataset.eu,v)}catch(e){$('#renok').disabled=false;alert('تعذر التعديل');return}
   usersView();
  };
 });
 document.querySelectorAll('.del').forEach(b=>b.onclick=async()=>{
  if(!confirm('حذف هذا الموظف؟'))return;
  b.disabled=true;try{await FB.delStaff(b.dataset.u)}catch(e){alert('تعذر الحذف')}usersView();
 });
}
render();
})();
