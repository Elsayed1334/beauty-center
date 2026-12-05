(function(){
const C=window.BC_CONFIG,FB=window.BCFB;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ST={new:['جديد','st-new'],confirmed:['مؤكد','st-confirmed'],done:['تمت','st-done'],cancelled:['ملغي','st-cancelled']};
let tab='upcoming';
function pin(){
 $('#app').innerHTML=`<div class="card pinbox"><h2>رمز الدخول</h2><input type="tel" id="pin" placeholder="••••" dir="ltr" style="text-align:center;font-size:22px;letter-spacing:6px"><button class="btn" id="go">دخول</button><div id="err"></div></div>`;
 $('#go').onclick=()=>{if($('#pin').value===C.adminPin){sessionStorage.setItem('bc_admin','1');render()}else $('#err').innerHTML='<div class="err">رمز غير صحيح</div>'};
 $('#pin').onkeydown=e=>{if(e.key==='Enter')$('#go').click()};
}
async function offersCard(){
 let cur=[];
 try{cur=await FB.getOffers()}catch(e){}
 return`<div class="card"><h2>✨ عروض اليوم (تظهر في أول صفحة الزبائن)</h2>
 <textarea id="offers" rows="4" placeholder="اكتب كل عرض في سطر — مثال:&#10;حمام مغربي ملكي + مساج 30 دقيقة | 199 بدل 260&#10;خصم 20% على الكيراتين الثلاثاء فقط">${cur.map(esc).join('\n')}</textarea>
 <button class="btn" id="saveoffers" style="margin-top:10px">حفظ العروض</button><div id="offmsg"></div></div>`;
}
async function render(){
 if(sessionStorage.getItem('bc_admin')!=='1'){pin();return}
 $('#app').innerHTML=`<div class="tabs"><button class="${tab==='upcoming'?'on':''}" data-t="upcoming">القادمة</button><button class="${tab==='today'?'on':''}" data-t="today">اليوم</button><button class="${tab==='all'?'on':''}" data-t="all">الكل</button></div><div id="list"><div class="empty">…جاري التحميل</div></div>`;
 document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;render()});
 $('#list').insertAdjacentHTML('beforebegin',await offersCard());
 $('#saveoffers').onclick=async()=>{
  const lines=$('#offers').value.split('\n').map(x=>x.trim()).filter(Boolean);
  $('#saveoffers').disabled=true;
  try{await FB.setOffers(lines);$('#offmsg').innerHTML='<div class="note">تم حفظ العروض ✓</div>'}catch(e){$('#offmsg').innerHTML='<div class="err">تعذر الحفظ</div>'}
  $('#saveoffers').disabled=false;
 };
 let all;
 try{all=await FB.list()}catch(e){$('#list').innerHTML='<div class="err">تعذر تحميل الحجوزات — تأكد من الاتصال</div>';return}
 const today=new Date(),td=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
 all.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 let rows=all;
 if(tab==='today')rows=all.filter(b=>b.date===td);
 else if(tab==='upcoming')rows=all.filter(b=>b.date>=td&&b.status!=='cancelled'&&b.status!=='done');
 if(!rows.length){$('#list').innerHTML='<div class="empty">لا توجد حجوزات هنا بعد 🌸</div>';return}
 $('#list').innerHTML=rows.map(b=>{const s=ST[b.status]||ST.new;
  const tel=b.phone.replace(/^05/,'9665');
  const pay=b.pay==='bank'?'تحويل بنكي':'الدفع عند الوصول';
  const rcpt=b.receipt?`<img class="rcptthumb" data-full="${b.id}" src="${b.receipt}" alt="إيصال التحويل">`:'';
  return`<div class="bk" data-id="${b.id}"><div class="top"><span class="svc2">${esc(b.service)}</span><span class="badge ${s[1]}">${s[0]}</span></div>
  <div class="when">📅 ${b.date} — 🕐 ${b.time}</div>
  <div class="who">👤 ${esc(b.name)} — ${b.price} ${C.currency} <span style="color:#a07077">(${pay})</span></div>
  ${rcpt}
  <div class="acts"><a href="tel:+${tel}">اتصال</a><a href="https://wa.me/${tel.replace('+','')}" target="_blank" rel="noopener">واتساب</a>
  <select data-id="${b.id}">${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${b.status===k?'selected':''}>${v[0]}</option>`).join('')}</select></div></div>`}).join('');
 document.querySelectorAll('.bk select').forEach(sel=>sel.onchange=async()=>{sel.disabled=true;try{await FB.setStatus(sel.dataset.id,sel.value)}catch(e){alert('تعذر التحديث')}render()});
 document.querySelectorAll('.rcptthumb').forEach(img=>img.onclick=()=>{
  const ov=document.createElement('div');ov.className='lightbox';ov.innerHTML=`<img src="${img.src}" alt="إيصال التحويل">`;
  ov.onclick=()=>ov.remove();document.body.appendChild(ov);
 });
}
render();
})();
