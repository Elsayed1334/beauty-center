// طبقة Firestore REST — بدون SDK (وضع الاختبار: مفتاح API فقط)
window.BCFB=(function(){
const PID='beauty-center-9ea55',KEY='AIzaSyBNl5VQKROndCfSU_rJkBsPnDnozosGLNs';
const BASE='https://firestore.googleapis.com/v1/projects/beauty-center-9ea55/databases/(default)/documents';
const enc=v=>({stringValue:String(v)});
function doc(b){return{fields:{name:enc(b.name),phone:enc(b.phone),service:enc(b.service),serviceCode:enc(b.serviceCode||''),price:{integerValue:String(b.price)},date:enc(b.date),time:enc(b.time),pay:enc(b.pay),receipt:enc(b.receipt||''),status:enc(b.status||'new'),created:enc(b.created||new Date().toISOString())}}}
function dec(d){const f=d.fields||{};return{id:d.name.split('/').pop(),name:(f.name||{}).stringValue||'',phone:(f.phone||{}).stringValue||'',service:(f.service||{}).stringValue||'',serviceCode:(f.serviceCode||{}).stringValue||'',price:+((f.price||{}).integerValue||0),date:(f.date||{}).stringValue||'',time:(f.time||{}).stringValue||'',pay:(f.pay||{}).stringValue||'',receipt:(f.receipt||{}).stringValue||'',status:(f.status||{}).stringValue||'new',created:(f.created||{}).stringValue||''}}
async function list(){const r=await fetch(BASE+'/bc_bookings?key='+KEY+'&pageSize=1000');if(r.status===404)return[];const j=await r.json();return(j.documents||[]).map(dec)}
async function create(b){const r=await fetch(BASE+'/bc_bookings?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(doc(b))});if(!r.ok)throw new Error('create failed');const j=await r.json();return j.name.split('/').pop()}
async function setStatus(id,status){const r=await fetch(BASE+'/bc_bookings/'+id+'?key='+KEY+'&updateMask.fieldPaths=status',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{status:enc(status)}})});if(!r.ok)throw new Error('update failed')}
async function del(id){const r=await fetch(BASE+'/bc_bookings/'+id+'?key='+KEY,{method:'DELETE'});if(!r.ok)throw new Error('delete failed')}
// حسابات الزبونات (رقم الجوال + رقم سري)
async function getUser(phone){const r=await fetch(BASE+'/bc_users/'+encodeURIComponent(phone)+'?key='+KEY);if(r.status===404)return null;const d=await r.json();return{name:(d.fields.name||{}).stringValue||'',pin:(d.fields.pin||{}).stringValue||''}}
async function setUser(phone,name,pinHash){const r=await fetch(BASE+'/bc_users/'+encodeURIComponent(phone)+'?key='+KEY+'&updateMask.fieldPaths=name&updateMask.fieldPaths=pin',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{name:enc(name),pin:enc(pinHash)}})});if(!r.ok)throw new Error('user failed')}
// عروض اليوم (وثيقة واحدة يحررها المالك)
async function getOffers(){const r=await fetch(BASE+'/bc_meta/offers?key='+KEY);if(r.status===404)return[];const d=await r.json();const v=((d.fields.items||{}).arrayValue||{}).values||[];return v.map(x=>x.stringValue||'')}
async function setOffers(items){const r=await fetch(BASE+'/bc_meta/offers?key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{items:{arrayValue:{values:items.map(enc)}}}})});if(!r.ok)throw new Error('offers failed')}
async function getServices(){const r=await fetch(BASE+'/bc_meta/services?key='+KEY);if(r.status===404)return null;const d=await r.json();const s=(d.fields.json||{}).stringValue||'';try{const v=JSON.parse(s);return Array.isArray(v)&&v.length?v:null}catch(e){return null}}
async function setServices(jsonStr){const r=await fetch(BASE+'/bc_meta/services?key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{json:enc(jsonStr)}})});if(!r.ok)throw new Error('services failed')}
async function listReviews(){const r=await fetch(BASE+'/bc_reviews?key='+KEY+'&pageSize=200');if(r.status===404)return[];const j=await r.json();return(j.documents||[]).map(d=>({id:d.name.split('/').pop(),name:(d.fields.name||{}).stringValue||'',rating:+((d.fields.rating||{}).integerValue||0),text:(d.fields.text||{}).stringValue||'',created:(d.fields.created||{}).stringValue||''}))}
async function addReview(v){const r=await fetch(BASE+'/bc_reviews?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{name:enc(v.name),rating:{integerValue:String(v.rating)},text:enc(v.text),created:enc(v.created||new Date().toISOString())}})});if(!r.ok)throw new Error('review failed')}
async function delReview(id){const r=await fetch(BASE+'/bc_reviews/'+id+'?key='+KEY,{method:'DELETE'});if(!r.ok)throw new Error('del review failed')}
return{list,create,setStatus,del,getUser,setUser,getOffers,setOffers,getServices,setServices,listReviews,addReview,delReview};
})();
