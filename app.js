(function(){
const C=window.BC_CONFIG,S=window.BC_SERVICES,FB=window.BCFB;
const $=s=>document.querySelector(s);
const CATIMG={'مساج':'img/massage.jpg','ليفة':'img/loofah.jpg','لياقة':'img/fitness.jpg','حمامات':'img/hammam.jpg','تجميل':'img/beauty.jpg'};
const AR=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const st={svcs:[],date:null,time:null,name:'',phone:'',pay:'bank',receipt:'',busy:{},step:0,ref:null,acct:'guest',pin:'',pin2:'',offers:[],services:null,reviews:null,stars:0,q:'',myb:null,rs:null};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function steps(n){const e0=document.querySelector('#steps');if(e0)e0.style.display=n>0?'flex':'none';document.querySelectorAll('#steps span').forEach((e,i)=>e.classList.toggle('on',i<n))}
function pad(n){return String(n).padStart(2,'0')}
function catOf(s){const c=svcList().find(c=>c.items.includes(s));return c?c.cat:''}
function total(){return st.svcs.reduce((x,s)=>x+s.p,0)}
function fmtDate(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function slots(){const r=[];let[h,m]=C.open.split(':').map(Number);const[eh,em]=C.close.split(':').map(Number);while(h*60+m<eh*60+em){r.push(pad(h)+':'+pad(m));m+=C.slotMin;if(m>=60){h++;m-=60}}return r}
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function user(){try{return JSON.parse(localStorage.getItem('bc_user')||'null')}catch(e){return null}}
function setUser(u){if(u)localStorage.setItem('bc_user',JSON.stringify(u));else localStorage.removeItem('bc_user')}
async function loadBusy(date){st.busy=await FB.busySlots(date)}
async function loadOffers(){try{st.offers=await FB.getOffers()}catch(e){st.offers=[]}if(st.step===1)render()}
async function loadReviews(){try{st.reviews=await FB.listReviews()}catch(e){st.reviews=st.reviews||[]}if(st.step===1)render()}
async function loadServices(){try{const v=await FB.getServices();if(v)st.services=v}catch(e){}if(st.step===1)render()}
async function loadMy(){const u=user();if(!u){st.myb=null;return}try{st.myb=await FB.myBookings(u.phone)}catch(e){st.myb=[]}if(st.step===1)render()}
function readReceipt(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const mx=700,sc=Math.min(1,mx/Math.max(img.width,img.height));const cv=document.createElement('canvas');cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);res(cv.toDataURL('image/jpeg',0.7))};img.onerror=()=>rej(new Error('img'));img.src=r.result};r.onerror=()=>rej(new Error('read'));r.readAsDataURL(file)})}
function render(){steps(st.step);const a=$('#app');const u=user();
 if(st.step===0){
  a.innerHTML=`<div class="card entry"><div class="big">🌸</div><h2>أهلاً بكِ في بيوتى سنتر</h2>
  <button class="btn" id="book" style="font-size:21px;padding:18px">احجزي موعدك</button>
  <div class="entryrow"><a class="mini" href="admin.html?role=staff">دخول الموظفين</a><a class="mini" href="admin.html?role=admin">دخول المدير</a></div></div>`;
  $('#book').onclick=()=>{st.step=1;render()};window.scrollTo(0,0);return;
 }
 if(st.step===1){
  a.innerHTML=`${offersCard()}${myBkCard(u)}${contactCard()}${locCard()}${reviewsCard()}${socialCard()}
  <div class="card"><h2>اختاري الخدمة</h2>${st.services?'':'<div class="note">…جاري تحديث قائمة الخدمات</div>'}<input class="search" id="q" placeholder="ابحثي عن خدمة… مثل: حمام مغربي"><div id="cats">${cats('')}</div></div>
  ${apkLink()}
  <div id="selbar">${selBar()}</div>
  <button class="btn" id="next" ${st.svcs.length?'':'disabled'}>متابعة — اختاري الموعد</button>`;
  bindReviews();bindMyBk();
  $('#q').oninput=e=>{st.q=e.target.value.trim();$('#cats').innerHTML=cats(st.q);bindSvcs()};
  $('#q').value=st.q;
  bindSvcs();
  $('#next').onclick=()=>{st.step=2;render()};
 }else if(st.step===2){
  const days=[];const now=new Date();
  for(let i=0;i<C.daysAhead;i++){const d=new Date(now);d.setDate(d.getDate()+i);days.push(d)}
  a.innerHTML=`<div class="card"><h2>اختاري اليوم</h2><div class="grid">${days.map((d,i)=>`<button class="chip ${st.date===fmtDate(d)?'on':''}" data-d="${fmtDate(d)}">${i===0?'اليوم':i===1?'بكرة':AR[d.getDay()]}<small>${d.getDate()}/${d.getMonth()+1}</small></button>`).join('')}</div></div>
  <div class="card" id="times" style="display:${st.date?'block':'none'}"><h2>اختاري الساعة</h2><div class="grid" id="slotgrid"></div><div class="note" id="loading">…جاري تحميل المواعيد المتاحة</div></div>
  <div style="display:flex;gap:10px"><button class="btn ghost" id="back">رجوع</button><button class="btn" id="next" ${st.time?'':'disabled'}>متابعة — بياناتك</button></div>`;
  document.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{st.date=b.dataset.d;st.time=null;render();await refreshSlots()});
  if(st.date)refreshSlots();
  $('#back').onclick=()=>{st.step=1;render()};
  $('#next').onclick=()=>{st.step=3;render()};
 }else if(st.step===3){
  a.innerHTML=`${acctCard(u)}
  ${payCard()}
  <div class="card sum"><h2>ملخص الحجز</h2>${st.svcs.map(s=>`${esc(s.n)} — ${s.p} ${C.currency}`).join('<br>')}<br>الموعد: <b>${st.date}</b> الساعة <b>${st.time}</b><br>الإجمالي: <b>${total()} ${C.currency}</b></div>
  <div id="err"></div>
  <div style="display:flex;gap:10px"><button class="btn ghost" id="back">رجوع</button><button class="btn" id="confirm">تأكيد الحجز</button></div>`;
  bindAcct(u);bindPay();
  $('#back').onclick=()=>{st.step=2;render()};
  $('#confirm').onclick=submit;
 }else if(st.step==='rs'){
  const b=st.rs;
  const days=[];const now=new Date();
  for(let i=1;i<=C.daysAhead;i++){const d=new Date(now);d.setDate(d.getDate()+i);days.push(d)}
  a.innerHTML=`<div class="card"><h2>تأجيل موعدك</h2><div class="note">${esc(b.service)} — حاليًا: ${b.date} الساعة ${b.time}</div><h2 style="margin-top:8px">اختاري اليوم الجديد</h2><div class="grid">${days.map(d=>`<button class="chip ${st.date===fmtDate(d)?'on':''}" data-d="${fmtDate(d)}">${AR[d.getDay()]}<small>${d.getDate()}/${d.getMonth()+1}</small></button>`).join('')}</div></div>
  <div class="card" id="times" style="display:${st.date?'block':'none'}"><h2>اختاري الساعة</h2><div class="grid" id="slotgrid"></div><div class="note" id="loading">…جاري تحميل المواعيد المتاحة</div></div>
  <div id="err"></div>
  <div style="display:flex;gap:10px"><button class="btn ghost" id="back">إلغاء</button><button class="btn" id="confirm" ${st.time?'':'disabled'}>تأكيد التأجيل</button></div>`;
  document.querySelectorAll('[data-d]').forEach(x=>x.onclick=async()=>{st.date=x.dataset.d;st.time=null;render();await refreshSlots()});
  if(st.date)refreshSlots();
  $('#back').onclick=()=>{st.rs=null;st.date=null;st.time=null;st.step=1;render()};
  $('#confirm').onclick=async()=>{
   const btn=$('#confirm'),err=$('#err');btn.disabled=true;btn.textContent='…جاري التأجيل';
   try{await loadBusy(st.date);
    if((st.busy[st.time]||0)>=1){err.innerHTML='<div class="err">هذا الموعد اكتمل — اختاري موعدًا آخر</div>';btn.disabled=false;btn.textContent='تأكيد التأجيل';return}
    await FB.reschedule(b,st.date,st.time);
    st.rs=null;st.date=null;st.time=null;st.step=1;st.myb=null;render();loadMy();window.scrollTo(0,0);
   }catch(e){err.innerHTML='<div class="err">'+(e&&e.message==='not_allowed'?'لا يمكن تأجيل هذا الموعد بنفسك — تواصلي مع الصالون':'تعذر التأجيل — حاولي مرة أخرى')+'</div>';btn.disabled=false;btn.textContent='تأكيد التأجيل'}
  };
 }else{
  const bank=`<br><b>تحويل بنكي</b> — سيتم تأكيد حجزك بعد مراجعة الإيصال`;
  a.innerHTML=`<div class="card ok"><div class="big">🌸</div><h2>تم استلام حجزك!</h2><div class="ref">${st.ref}</div>
  <p class="sum">${st.svcs.map(s=>`${esc(s.n)} — ${s.p} ${C.currency}`).join('<br>')}<br>الموعد: <b>${st.date}</b> الساعة <b>${st.time}</b><br>الاسم: <b>${esc(st.name)}</b><br>الإجمالي: <b>${total()} ${C.currency}</b>${bank}</p>
  <p class="note">احتفظي برقم الحجز، وهنتواصل معكِ للتأكيد إن لزم.</p>
  <a class="btn wa" id="wasend" href="${waLink()}" target="_blank" rel="noopener">📲 أرسلي تأكيد الحجز واتساب للصالون</a></div>
  <button class="btn" id="again">حجز موعد آخر</button>`;
  $('#again').onclick=()=>{Object.assign(st,{svcs:[],date:null,time:null,step:0,ref:null,receipt:'',pay:'bank'});render()};
 }
}
function reviewsCard(){
 const rv=st.reviews||[];
 const avg=rv.length?(rv.reduce((x,r)=>x+r.rating,0)/rv.length):0;
 const last=[...rv].sort((a,b)=>(b.created||'').localeCompare(a.created||'')).slice(0,3);
 return`<div class="card rev"><h2>⭐ تقييمات عميلاتنا</h2>
 ${rv.length?`<div class="revavg"><b>${'★'.repeat(Math.round(avg))}${'☆'.repeat(5-Math.round(avg))}</b> ${avg.toFixed(1)} من 5 — ${rv.length} تقييم</div>`:'<div class="note">كوني أول من يقيّمنا 🌸</div>'}
 ${last.map(r=>`<div class="revitem"><b>${esc(r.name)}</b> <span class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span><div>${esc(r.text)}</div></div>`).join('')}
 <div class="revform">
  <input type="text" id="rvname" placeholder="اسمك">
  <div class="starpick" id="starpick">${[1,2,3,4,5].map(i=>`<button data-s="${i}" class="${st.stars>=i?'on':''}">★</button>`).join('')}</div>
  <textarea id="rvtext" rows="2" placeholder="اكتبي تعليقك عن تجربتك…"></textarea>
  <button class="btn ghost" id="rvsend" style="margin-top:10px">إرسال التقييم</button>
  <div id="rvmsg"></div>
 </div></div>`;
}
function bindReviews(){
 document.querySelectorAll('#starpick button').forEach(b=>b.onclick=()=>{st.stars=+b.dataset.s;document.querySelectorAll('#starpick button').forEach(x=>x.classList.toggle('on',+x.dataset.s<=st.stars))});
 const send=$('#rvsend');if(!send)return;
 send.onclick=async()=>{
  const nm=$('#rvname').value.trim(),tx=$('#rvtext').value.trim();
  const m=$('#rvmsg');
  if(nm.length<2){m.innerHTML='<div class="err">من فضلك اكتبي اسمك</div>';return}
  if(!st.stars){m.innerHTML='<div class="err">اختاري عدد النجوم</div>';return}
  if(tx.length<3){m.innerHTML='<div class="err">اكتبي تعليقًا قصيرًا على الأقل</div>';return}
  send.disabled=true;
  try{await FB.addReview({name:nm,rating:st.stars,text:tx});st.stars=0;await loadReviews()}
  catch(e){m.innerHTML='<div class="err">تعذر الإرسال — حاولي مرة أخرى</div>';send.disabled=false}
 };
}
function contactCard(){const p=C.contactPhone;if(!p)return'';return`<div class="card soc"><h2>📞 للاستفسار تواصلي معنا</h2><div class="socrow"><a href="tel:+${p}" class="socbtn call">📞 اتصال</a><a href="https://wa.me/${p}" target="_blank" rel="noopener" class="socbtn wa2">💬 واتساب</a></div></div>`}
function myBkCard(u){
 if(!u)return'';
 const tday=fmtDate(new Date());
 if(st.myb===null)return`<div class="card"><h2>📋 حجوزاتي</h2><div class="note">…جاري تحميل حجوزاتك</div></div>`;
 if(!st.myb.length)return`<div class="card"><h2>📋 حجوزاتي</h2><div class="note">لا توجد حجوزات مسجلة على رقمك بعد</div></div>`;
 const rows=[...st.myb].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 const STN={new:'جديد',confirmed:'مؤكد',done:'تمت',cancelled:'ملغي'};
 return`<div class="card"><h2>📋 حجوزاتي</h2>${rows.map(b=>{
  const act=b.status==='new'||b.status==='confirmed';
  let btn='';
  if(act&&b.date>tday)btn=`<button class="mini rsb" data-r="${b.id}">📅 تأجيل</button>`;
  else if(act&&b.date===tday)btn=`<a class="mini" href="https://wa.me/${C.ownerWa}?text=${encodeURIComponent('مرحبًا، أحتاج تأجيل موعدي اليوم: '+b.service+' الساعة '+b.time)}" target="_blank" rel="noopener">للتأجيل اليوم: راسلي الصالون</a>`;
  return`<div class="editrow"><div style="flex:1"><b>${esc(b.service)}</b><br><span class="note">${b.date} — ${b.time} · ${STN[b.status]||b.status}</span></div>${btn}</div>`}).join('')}</div>`;
}
function bindMyBk(){
 document.querySelectorAll('.rsb').forEach(x=>x.onclick=()=>{const b=(st.myb||[]).find(y=>y.id===x.dataset.r);if(!b)return;st.rs=b;st.date=null;st.time=null;st.step='rs';render();window.scrollTo(0,0)});
}
function socialCard(){const s=C.social;if(!s)return'';return`<div class="card soc"><h2>📱 تابعينا</h2><div class="socrow">${s.snap?`<a href="${s.snap}" target="_blank" rel="noopener" class="socbtn snap">👻 سناب شات</a>`:''}${s.tiktok?`<a href="${s.tiktok}" target="_blank" rel="noopener" class="socbtn tik">🎵 تيك توك</a>`:''}</div></div>`}
function locCard(){const l=C.loc;if(!l)return'';const q=l.lat+','+l.lng;return`<div class="card loc"><h2>📍 موقعنا</h2><div class="note">${esc(l.address)}</div><iframe class="map" loading="lazy" src="https://maps.google.com/maps?q=${q}&hl=ar&z=15&output=embed"></iframe><a class="mini" style="display:inline-block;margin-top:8px;text-decoration:none" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">افتحي في خرائط جوجل</a></div>`}
function offersCard(){if(!st.offers.length)return'';return`<div class="card offers"><h2>✨ عروض اليوم</h2>${st.offers.map(o=>`<div class="offer">${esc(o)}</div>`).join('')}</div>`}
function acctCard(u){
 if(u)return`<div class="card acct"><div class="accttop"><span>👤 مسجلة باسم <b>${esc(u.name)}</b></span><button class="mini" id="logout">خروج</button></div><div class="note">${esc(u.phone)}</div></div>`;
 return`<div class="card acct"><h2>بياناتك</h2>
 <div class="tabs3"><button class="${st.acct==='guest'?'on':''}" data-a="guest">حجز كضيف</button><button class="${st.acct==='login'?'on':''}" data-a="login">تسجيل دخول</button><button class="${st.acct==='new'?'on':''}" data-a="new">حساب جديد</button></div>
 ${st.acct==='guest'?`
  <input type="text" id="nm" placeholder="الاسم" value="${esc(st.name)}">
  <input type="tel" id="ph" placeholder="رقم الجوال (05xxxxxxxx)" value="${esc(st.phone)}" dir="ltr" style="text-align:right">`:''}
 ${st.acct==='login'?`
  <input type="tel" id="lph" placeholder="رقم الجوال" value="${esc(st.phone)}" dir="ltr" style="text-align:right">
  <input type="password" id="lpn" placeholder="الرقم السري (4 أرقام)" inputmode="numeric" maxlength="4" dir="ltr" style="text-align:right">
  <button class="btn ghost" id="dologin" style="margin-top:10px">دخول</button>`:''}
 ${st.acct==='new'?`
  <input type="text" id="nnm" placeholder="الاسم" value="${esc(st.name)}">
  <input type="tel" id="nph" placeholder="رقم الجوال (05xxxxxxxx)" value="${esc(st.phone)}" dir="ltr" style="text-align:right">
  <input type="password" id="npn" placeholder="رقم سري جديد (4 أرقام)" inputmode="numeric" maxlength="4" dir="ltr" style="text-align:right">
  <input type="password" id="npn2" placeholder="تأكيد الرقم السري" inputmode="numeric" maxlength="4" dir="ltr" style="text-align:right">
  <button class="btn ghost" id="donew" style="margin-top:10px">إنشاء الحساب</button>`:''}
 <div id="acctmsg"></div></div>`;
}
function bindAcct(u){
 if(u){$('#logout').onclick=()=>{setUser(null);render()};return}
 document.querySelectorAll('.tabs3 button').forEach(b=>b.onclick=()=>{st.acct=b.dataset.a;render()});
 if(st.acct==='guest'){$('#nm').oninput=e=>st.name=e.target.value;$('#ph').oninput=e=>st.phone=e.target.value}
 if(st.acct==='login'){$('#lph').oninput=e=>st.phone=e.target.value;
  $('#dologin').onclick=async()=>{const m=$('#acctmsg');const ph=st.phone.replace(/[\s-]/g,'');const pn=$('#lpn').value.trim();
   if(!/^(?:\+?9665\d{8}|05\d{8})$/.test(ph)){m.innerHTML='<div class="err">رقم الجوال غير صحيح</div>';return}
   if(!/^\d{4}$/.test(pn)){m.innerHTML='<div class="err">الرقم السري 4 أرقام</div>';return}
   m.innerHTML='<div class="note">…جاري التحقق</div>';
   try{const rec=await FB.custSignIn(ph,pn);
    setUser({uid:rec.uid,phone:FB.normPhone(ph),name:rec.name||st.name});st.name=rec.name||st.name;render();
   }catch(e){m.innerHTML='<div class="err">بيانات الدخول غير صحيحة</div>'}}}
 if(st.acct==='new'){$('#nnm').oninput=e=>st.name=e.target.value;$('#nph').oninput=e=>st.phone=e.target.value;
  $('#donew').onclick=async()=>{const m=$('#acctmsg');const ph=st.phone.replace(/[\s-]/g,'');const p1=$('#npn').value.trim(),p2=$('#npn2').value.trim();
   if(st.name.trim().length<2){m.innerHTML='<div class="err">من فضلك اكتبي الاسم</div>';return}
   if(!/^(?:\+?9665\d{8}|05\d{8})$/.test(ph)){m.innerHTML='<div class="err">رقم الجوال غير صحيح</div>';return}
   if(!/^\d{4}$/.test(p1)){m.innerHTML='<div class="err">الرقم السري 4 أرقام</div>';return}
   if(p1!==p2){m.innerHTML='<div class="err">الرقمان السريان غير متطابقين</div>';return}
   m.innerHTML='<div class="note">…جاري إنشاء الحساب</div>';
   try{const rec=await FB.custSignUp(ph,st.name.trim(),p1);
    setUser({uid:rec.uid,phone:FB.normPhone(ph),name:st.name.trim()});render();
   }catch(e){m.innerHTML='<div class="err">'+((e.message||'').includes('EMAIL_EXISTS')?'هذا الرقم مسجل من قبل — سجّلي دخولك':'تعذر إنشاء الحساب — حاولي مرة أخرى')+'</div>'}}}
}
function payCard(){
 const b=C.bank||{};
 return`<div class="card"><h2>طريقة الدفع</h2>
 <div class="pay">
  <div class="on" id="p2">تحويل بنكي<small>حوّلي وأرفقي الإيصال</small></div>
  <div class="dis">دفع إلكتروني<small>قريبًا</small></div>
 </div>
 ${st.pay==='bank'?`<div class="bank">
  <div class="bankrow"><span>اسم الحساب</span><b>${esc(b.name)}</b></div>
  <div class="bankrow"><span>رقم الحساب</span><b dir="ltr">${esc(b.account)}</b><button class="mini" id="cp1">نسخ</button></div>
  <div class="bankrow"><span>الآيبان</span><b dir="ltr">${esc(b.iban)}</b><button class="mini" id="cp2">نسخ</button></div>
  <div class="bankrow"><span>المبلغ</span><b>${total()} ${C.currency}</b></div>
  <label class="rcptlbl">📎 صورة إيصال التحويل (مطلوبة)<input type="file" id="rcpt" accept="image/*" style="display:none"></label>
  <div id="rcptprev">${st.receipt?`<img class="rcptthumb" src="${st.receipt}" alt="الإيصال">`:''}</div>
 </div>`:''}</div>`;
}
function bindPay(){
 if($('#p2'))$('#p2').onclick=()=>{st.pay='bank';render()};
 if(st.pay==='bank'){
  const cp=(id,txt)=>{$(id).onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(txt);$(id).textContent='تم ✓';setTimeout(()=>{if($(id))$(id).textContent='نسخ'},1500)}};
  cp('#cp1',C.bank.account);cp('#cp2',C.bank.iban);
  $('#rcpt').onchange=async e=>{const f=e.target.files[0];if(!f)return;
   $('#rcptprev').innerHTML='<div class="note">…جاري تجهيز الصورة</div>';
   try{st.receipt=await readReceipt(f);
    if(st.receipt.length>900000){st.receipt='';$('#rcptprev').innerHTML='<div class="err">الصورة كبيرة جدًا — جرّبي صورة أصغر</div>';return}
    $('#rcptprev').innerHTML=`<img class="rcptthumb" src="${st.receipt}" alt="الإيصال">`;
   }catch(err){st.receipt='';$('#rcptprev').innerHTML='<div class="err">تعذرت قراءة الصورة</div>'}};
 }
}
function waLink(){const pay='تحويل بنكي';
 const lines=st.svcs.map(s=>'- '+s.n+' ('+s.p+' '+C.currency+')').join('\n');
 const t=`حجز جديد ${st.ref}\nالخدمات:\n${lines}\nالإجمالي: ${total()} ${C.currency}\nالاسم: ${st.name}\nالجوال: ${st.phone}\nالموعد: ${st.date} الساعة ${st.time}\nالدفع: ${pay}`;
 return'https://wa.me/'+C.ownerWa+'?text='+encodeURIComponent(t)}
function apkLink(){return window.BC_APK?`<div class="card" style="text-align:center"><b>حمّلي تطبيق بيوتى سنتر</b><br><a class="dl" style="margin-top:8px" href="${window.BC_APK}">⬇ تحميل التطبيق (أندرويد)</a></div>`:''}
function svcList(){return st.services||S}
function selBar(){if(!st.svcs.length)return'';return`<div class="selbar">${st.svcs.map(s=>`<span class="selchip">${esc(s.n)}</span>`).join('')}<b>الإجمالي: ${total()} ${C.currency}</b></div>`}
function cats(q){return svcList().map(c=>{const items=c.items.filter(s=>!q||s.n.includes(q));if(!items.length)return'';return`<div class="cat">${!q&&CATIMG[c.cat]?`<img class="catimg" src="${CATIMG[c.cat]}" alt="${c.cat}">`:''}<h3>${c.cat}</h3>${items.map(s=>{const i=svcList().flatMap(x=>x.items).indexOf(s);return`<div class="svc ${st.svcs.includes(s)?'sel':''}" data-i="${i}"><span class="nm">${esc(s.n)}</span><span class="pr">${s.p} ${C.currency}</span></div>`}).join('')}</div>`}).join('')}
function bindSvcs(){const flat=svcList().flatMap(x=>x.items);document.querySelectorAll('.svc').forEach(e=>e.onclick=()=>{
 const s=flat[+e.dataset.i];if(s.cat===undefined)s.cat=catOf(s);
 if(st.svcs[0]===s){st.svcs=[];e.classList.remove('sel')}else{st.svcs=[s];document.querySelectorAll('.svc.sel').forEach(x=>x.classList.remove('sel'));e.classList.add('sel')}
 $('#next').disabled=!st.svcs.length;$('#next').textContent='متابعة — اختاري الموعد';
 $('#selbar').innerHTML=selBar();
})}
async function refreshSlots(){const g=$('#slotgrid');if(!g)return;$('#loading').style.display='block';g.innerHTML='';
 try{await loadBusy(st.date)}catch(e){$('#loading').textContent='تعذر تحميل المواعيد — تأكدي من الاتصال';return}
 $('#loading').style.display='none';
 const now=new Date(),today=fmtDate(now);
 g.innerHTML=slots().map(t=>{const taken=(st.busy[t]||0)>=C.capacity;const past=st.date===today&&(+t.slice(0,2)*60+ +t.slice(3))<=now.getHours()*60+now.getMinutes();const dis=taken||past;return`<button class="chip ${st.time===t?'on':''} ${dis?'off':''}" data-t="${t}" ${dis?'disabled':''}>${t}</button>`}).join('');
 g.querySelectorAll('[data-t]:not([disabled])').forEach(b=>b.onclick=()=>{st.time=b.dataset.t;g.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));b.classList.add('on');$('#next').disabled=false});
 if(!g.querySelectorAll('[data-t]:not([disabled])').length)g.innerHTML='<div class="empty">لا توجد مواعيد متاحة في هذا اليوم — جرّبي يومًا آخر</div>';
}
async function submit(){
 const btn=$('#confirm'),err=$('#err');
 const u=user();
 if(u){st.name=u.name;st.phone=u.phone}
 let ph=st.phone.replace(/[\s-]/g,'');
 if(st.name.trim().length<2){err.innerHTML='<div class="err">من فضلك اكتبي الاسم</div>';return}
 if(!/^(?:\+?9665\d{8}|05\d{8})$/.test(ph)){err.innerHTML='<div class="err">رقم الجوال غير صحيح — مثال: 05xxxxxxxx</div>';return}
 ph=FB.normPhone(ph);st.phone=ph;
 if(st.pay==='bank'&&!st.receipt){err.innerHTML='<div class="err">من فضلك أرفقي صورة إيصال التحويل</div>';return}
 btn.disabled=true;btn.textContent='…جاري تأكيد الحجز';
 try{
  await loadBusy(st.date);
  if((st.busy[st.time]||0)>=1){err.innerHTML='<div class="err">للأسف هذا الموعد اكتمل — اختاري موعدًا آخر</div>';btn.disabled=false;btn.textContent='تأكيد الحجز';st.step=2;render();return}
  const grp=Date.now().toString(36);
  const rows=st.svcs.map(s=>({name:st.name.trim(),phone:ph,service:s.n,serviceCode:s.c,cat:s.cat||'',price:s.p,date:st.date,time:st.time,pay:'bank',receipt:st.receipt,grp}));
  await FB.createMany(rows,st.date,st.time);
  st.ref='BC-'+grp.toUpperCase();st.step=4;render();window.scrollTo(0,0);
 }catch(e){
  if(e&&e.message==='slot_full'){err.innerHTML='<div class="err">للأسف هذا الموعد اكتمل — اختاري موعدًا آخر</div>';btn.disabled=false;btn.textContent='تأكيد الحجز';st.step=2;render();return}
  err.innerHTML='<div class="err">حدث خطأ أثناء الحجز — حاولي مرة أخرى</div>';btn.disabled=false;btn.textContent='تأكيد الحجز'}
}
render();loadOffers();loadServices();loadReviews();loadMy();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
