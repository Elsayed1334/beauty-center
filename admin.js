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
async function render(){
 if(sessionStorage.getItem('bc_admin')!=='1'){pin();return}
 $('#app').innerHTML=`<div class="tabs"><button class="${tab==='upcoming'?'on':''}" data-t="upcoming">القادمة</button><button class="${tab==='today'?'on':''}" data-t="today">اليوم</button><button class="${tab==='all'?'on':''}" data-t="all">الكل</button></div><div id="list"><div class="empty">…جاري التحميل</div></div>`;
 document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;render()});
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
  return`<div class="bk" data-id="${b.id}"><div class="top"><span class="svc2">${esc(b.service)}</span><span class="badge ${s[1]}">${s[0]}</span></div>
  <div class="when">📅 ${b.date} — 🕐 ${b.time}</div>
  <div class="who">👤 ${esc(b.name)} — ${b.price} ${C.currency} <span style="color:#a07077">(${b.pay==='arrival'?'الدفع عند الوصول':'دفع إلكتروني'})</span></div>
  <div class="acts"><a href="tel:+${tel}">اتصال</a><a href="https://wa.me/${tel.replace('+','')}" target="_blank" rel="noopener">واتساب</a>
  <select data-id="${b.id}">${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${b.status===k?'selected':''}>${v[0]}</option>`).join('')}</select></div></div>`}).join('');
 document.querySelectorAll('.bk select').forEach(sel=>sel.onchange=async()=>{sel.disabled=true;try{await FB.setStatus(sel.dataset.id,sel.value)}catch(e){alert('تعذر التحديث')}render()});
}
render();
})();
