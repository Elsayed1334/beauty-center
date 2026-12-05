// طبقة Firestore REST — بدون SDK (وضع الاختبار: مفتاح API فقط)
window.BCFB=(function(){
const PID='beauty-center-9ea55',KEY='AIzaSyBNl5VQKROndCfSU_rJkBsPnDnozosGLNs';
const BASE='https://firestore.googleapis.com/v1/projects/'+PID+'/databases/(default)/documents';
const enc=v=>({stringValue:String(v)});
function doc(b){return{fields:{name:enc(b.name),phone:enc(b.phone),service:enc(b.service),serviceCode:enc(b.serviceCode||''),price:{integerValue:String(b.price)},date:enc(b.date),time:enc(b.time),pay:enc(b.pay),status:enc(b.status||'new'),created:enc(b.created||new Date().toISOString())}}}
function dec(d){const f=d.fields||{};return{id:d.name.split('/').pop(),name:(f.name||{}).stringValue||'',phone:(f.phone||{}).stringValue||'',service:(f.service||{}).stringValue||'',serviceCode:(f.serviceCode||{}).stringValue||'',price:+((f.price||{}).integerValue||0),date:(f.date||{}).stringValue||'',time:(f.time||{}).stringValue||'',pay:(f.pay||{}).stringValue||'',status:(f.status||{}).stringValue||'new',created:(f.created||{}).stringValue||''}}
async function list(){const r=await fetch(BASE+'/bc_bookings?key='+KEY+'&pageSize=1000');if(r.status===404)return[];const j=await r.json();return(j.documents||[]).map(dec)}
async function create(b){const r=await fetch(BASE+'/bc_bookings?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(doc(b))});if(!r.ok)throw new Error('create failed');const j=await r.json();return j.name.split('/').pop()}
async function setStatus(id,status){const r=await fetch(BASE+'/bc_bookings/'+id+'?key='+KEY+'&updateMask.fieldPaths=status',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{status:enc(status)}})});if(!r.ok)throw new Error('update failed')}
async function del(id){const r=await fetch(BASE+'/bc_bookings/'+id+'?key='+KEY,{method:'DELETE'});if(!r.ok)throw new Error('delete failed')}
return{list,create,setStatus,del};
})();
