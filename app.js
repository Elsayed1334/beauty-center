(function(){
const C=window.BC_CONFIG,S=window.BC_SERVICES,FB=window.BCFB;
const $=s=>document.querySelector(s);
const AR=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const st={svc:null,date:null,time:null,name:'',phone:'',pay:'arrival',busy:{},step:1,ref:null};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function steps(n){document.querySelectorAll('#steps span').forEach((e,i)=>e.classList.toggle('on',i<n))}
function pad(n){return String(n).padStart(2,'0')}
function fmtDate(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function slots(){const r=[];let[h,m]=C.open.split(':').map(Number);const[eh,em]=C.close.split(':').map(Number);while(h*60+m<eh*60+em){r.push(pad(h)+':'+pad(m));m+=C.slotMin;if(m>=60){h++;m-=60}}return r}
async function loadBusy(date){const all=await FB.list();const cnt={};all.forEach(b=>{if(b.date===date&&b.status!=='cancelled')cnt[b.time]=(cnt[b.time]||0)+1});st.busy=cnt}
function render(){steps(st.step);const a=$('#app');
 if(st.step===1){
  a.innerHTML=`<div class="card"><h2>اختاري الخدمة</h2><input class="search" id="q" placeholder="ابحثي عن خدمة… مثل: حمام مغربي"><div id="cats">${cats('')}</div></div>
  ${apkLink()}
  <button class="btn" id="next" ${st.svc?'':'disabled'}>متابعة — اختاري الموعد</button>`;
  $('#q').oninput=e=>{$('#cats').innerHTML=cats(e.target.value.trim());bindSvcs()};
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
  a.innerHTML=`<div class="card"><h2>بياناتك</h2>
   <input type="text" id="nm" placeholder="الاسم" value="${esc(st.name)}">
   <input type="tel" id="ph" placeholder="رقم الجوال (05xxxxxxxx)" value="${esc(st.phone)}" dir="ltr" style="text-align:right">
   <h2 style="margin-top:16px">طريقة الدفع</h2>
   <div class="pay"><div class="${st.pay==='arrival'?'on':''}" id="p1">الدفع عند الوصول<small>ادفعي في الصالون</small></div><div class="dis">دفع إلكتروني<small>قريبًا</small></div></div>
  </div>
  <div class="card sum"><h2>ملخص الحجز</h2>الخدمة: <b>${esc(st.svc.n)}</b><br>الموعد: <b>${st.date}</b> الساعة <b>${st.time}</b><br>السعر: <b>${st.svc.p} ${C.currency}</b></div>
  <div id="err"></div>
  <div style="display:flex;gap:10px"><button class="btn ghost" id="back">رجوع</button><button class="btn" id="confirm">تأكيد الحجز</button></div>`;
  $('#p1').onclick=()=>{st.pay='arrival'};
  $('#nm').oninput=e=>st.name=e.target.value;$('#ph').oninput=e=>st.phone=e.target.value;
  $('#back').onclick=()=>{st.step=2;render()};
  $('#confirm').onclick=submit;
 }else{
  a.innerHTML=`<div class="card ok"><div class="big">🌸</div><h2>تم استلام حجزك!</h2><div class="ref">${st.ref}</div>
  <p class="sum">الخدمة: <b>${esc(st.svc.n)}</b><br>الموعد: <b>${st.date}</b> الساعة <b>${st.time}</b><br>الاسم: <b>${esc(st.name)}</b><br>السعر: <b>${st.svc.p} ${C.currency}</b> — الدفع عند الوصول</p>
  <p class="note">احتفظي برقم الحجز، وهنتواصل معكِ للتأكيد إن لزم.</p></div>
  <button class="btn" id="again">حجز موعد آخر</button>`;
  $('#again').onclick=()=>{Object.assign(st,{svc:null,date:null,time:null,step:1,ref:null});render()};
 }
}
function apkLink(){return window.BC_APK?`<div class="card" style="text-align:center"><b>حمّلي تطبيق بيوتى سنتر</b><br><a class="dl" style="margin-top:8px" href="${window.BC_APK}">⬇ تحميل التطبيق (أندرويد)</a></div>`:''}
function cats(q){return S.map(c=>{const items=c.items.filter(s=>!q||s.n.includes(q));if(!items.length)return'';return`<div class="cat"><h3>${c.cat}</h3>${items.map(s=>{const i=S.flatMap(x=>x.items).indexOf(s);return`<div class="svc ${st.svc===s?'sel':''}" data-i="${i}"><span class="nm">${esc(s.n)}</span><span class="pr">${s.p} ${C.currency}</span></div>`}).join('')}</div>`}).join('')}
function bindSvcs(){const flat=S.flatMap(x=>x.items);document.querySelectorAll('.svc').forEach(e=>e.onclick=()=>{st.svc=flat[+e.dataset.i];document.querySelectorAll('.svc').forEach(x=>x.classList.remove('sel'));e.classList.add('sel');$('#next').disabled=false})}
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
 const ph=st.phone.replace(/[\s-]/g,'');
 if(st.name.trim().length<2){err.innerHTML='<div class="err">من فضلك اكتبي الاسم</div>';return}
 if(!/^(?:\+?9665\d{8}|05\d{8})$/.test(ph)){err.innerHTML='<div class="err">رقم الجوال غير صحيح — مثال: 05xxxxxxxx</div>';return}
 btn.disabled=true;btn.textContent='…جاري تأكيد الحجز';
 try{
  await loadBusy(st.date);
  if((st.busy[st.time]||0)>=C.capacity){err.innerHTML='<div class="err">للأسف هذا الموعد اتحجز للتو — اختاري موعدًا آخر</div>';btn.disabled=false;btn.textContent='تأكيد الحجز';st.step=2;render();return}
  const id=await FB.create({name:st.name.trim(),phone:ph,service:st.svc.n,serviceCode:st.svc.c,price:st.svc.p,date:st.date,time:st.time,pay:st.pay});
  st.ref='BC-'+id.slice(0,6).toUpperCase();st.step=4;render();window.scrollTo(0,0);
 }catch(e){err.innerHTML='<div class="err">حدث خطأ أثناء الحجز — حاولي مرة أخرى</div>';btn.disabled=false;btn.textContent='تأكيد الحجز'}
}
render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
