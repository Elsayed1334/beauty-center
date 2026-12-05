// طبقة Firestore + Firebase Auth عبر REST — بدون SDK
window.BCFB=(function(){
const KEY='AIzaSyBNl5VQKROndCfSU_rJkBsPnDnozosGLNs';
const BASE='https://firestore.googleapis.com/v1/projects/beauty-center-9ea55/databases/(default)/documents';
const DOCS='projects/beauty-center-9ea55/databases/(default)/documents';
const AUTH='https://identitytoolkit.googleapis.com/v1/accounts';
const enc=v=>({stringValue:String(v)});
// ---------- المصادقة ----------
function sess(){try{return JSON.parse(sessionStorage.getItem('bc_auth')||'null')}catch(e){return null}}
function saveSess(a){if(a)sessionStorage.setItem('bc_auth',JSON.stringify(a));else sessionStorage.removeItem('bc_auth')}
async function signIn(email,password){
 const r=await fetch(AUTH+':signInWithPassword?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
 const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'auth');
 const a={uid:j.localId,idToken:j.idToken,refreshToken:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000-60000};saveSess(a);return a}
async function signUp(email,password){
 const r=await fetch(AUTH+':signUp?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
 const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'signup');
 const a={uid:j.localId,idToken:j.idToken,refreshToken:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000-60000};saveSess(a);return a}
async function token(){
 const a=sess();if(!a)throw new Error('no session');
 if(Date.now()<a.exp)return a.idToken;
 const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+KEY,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(a.refreshToken)});
 const j=await r.json();if(!r.ok){saveSess(null);throw new Error('refresh')}
 const na={uid:j.user_id,idToken:j.id_token,refreshToken:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000-60000};saveSess(na);return na.idToken}
async function afetch(url,opt){
 let t;try{t=await token()}catch(e){saveSess(null);location.reload();throw e}
 opt=opt||{};opt.headers=Object.assign({},opt.headers,{Authorization:'Bearer '+t});
 let r=await fetch(url,opt);
 if(r.status===401){saveSess(null);location.reload()}
 return r}
function staffEmail(u){u=String(u).toLowerCase();return u.includes('@')?u:u+'@staff.beautycenter.app'}
function normPhone(p){let d=String(p).replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='966'+d.slice(1);return d}
function custEmail(phone){return 'c'+normPhone(phone)+'@cust.beautycenter.app'}
function custPass(pin){return 'bc'+String(pin)+'!x'}
// تغيير كلمة مرور الحساب الحالي (مدير أو موظف)
async function changePassword(newPw){
 const r=await fetch(AUTH+':update?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:await token(),password:newPw,returnSecureToken:true})});
 const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'pw');
 const a=sess();saveSess({uid:j.localId||a.uid,idToken:j.idToken,refreshToken:j.refreshToken||a.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000-60000})}
// ---------- الحجوزات ----------
function bdoc(b){return{name:enc(b.name),phone:enc(b.phone),service:enc(b.service),serviceCode:enc(b.serviceCode||''),cat:enc(b.cat||''),grp:enc(b.grp||''),price:{integerValue:String(b.price)},date:enc(b.date),time:enc(b.time),dayTs:{timestampValue:b.date+'T00:00:00Z'},pay:enc('bank'),receipt:enc(b.receipt||''),status:enc(b.status||'new'),created:enc(b.created||new Date().toISOString())}}
function dec(d){const f=d.fields||{};return{id:d.name.split('/').pop(),name:(f.name||{}).stringValue||'',phone:(f.phone||{}).stringValue||'',service:(f.service||{}).stringValue||'',serviceCode:(f.serviceCode||{}).stringValue||'',cat:(f.cat||{}).stringValue||'',grp:(f.grp||{}).stringValue||'',price:+((f.price||{}).integerValue||0),date:(f.date||{}).stringValue||'',time:(f.time||{}).stringValue||'',pay:(f.pay||{}).stringValue||'',receipt:(f.receipt||{}).stringValue||'',status:(f.status||{}).stringValue||'new',created:(f.created||{}).stringValue||'',worker:(f.worker||{}).stringValue||''}}
// حجوزات عاملة واحدة فقط (استعلام مقيّد — القواعد تفرض نفس النطاق)
async function listWorker(workerName){
 const q={structuredQuery:{from:[{collectionId:'bc_bookings'}],where:{fieldFilter:{field:{fieldPath:'worker'},op:'EQUAL',value:{stringValue:workerName}}},limit:1000}};
 const r=await afetch(BASE+':runQuery?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q)});
 if(!r.ok)throw new Error('list');
 const j=await r.json();return j.filter(x=>x.document).map(x=>dec(x.document))}
async function list(){const r=await afetch(BASE+'/bc_bookings?key='+KEY+'&pageSize=1000');if(!r.ok)throw new Error('list');const j=await r.json();return(j.documents||[]).map(dec)}
function rid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
// إنشاء مجموعة حجوزات + عداد الموعد في معاملة واحدة ذرّية
// المجموعة (زبونة واحدة) تشغل الموعد مرة واحدة مهما كان عدد خدماتها
async function createMany(bookings,date,time){
 const writes=bookings.map(b=>({update:{name:DOCS+'/bc_bookings/'+rid(),fields:bdoc(b)}}));
 writes.push({transform:{document:DOCS+'/bc_slots/'+date+'_'+time.replace(':',''),fieldTransforms:[{fieldPath:'count',increment:{integerValue:'1'}}]}});
 const r=await fetch(BASE+':commit?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes})});
 if(!r.ok)throw new Error(r.status===403?'slot_full':'create failed')}
// عدادات المواعيد (قراءة عامة) — { 'HH:MM': n }
async function busySlots(date){
 const r=await fetch(BASE+'/bc_slots?key='+KEY+'&pageSize=1000');if(!r.ok)throw new Error('slots');
 const j=await r.json();const out={};
 (j.documents||[]).forEach(d=>{const id=d.name.split('/').pop();const p=id.split('_');if(p[0]===date)out[p[1].slice(0,2)+':'+p[1].slice(2)]=+((d.fields.count||{}).integerValue||0)});
 return out}
// تغيير حالة حجز مع تعديل عداد الموعد (إلغاء يحرر المقعد)
// all = كل الحجوزات المعروضة، لمعرفة ما إن كان للحجز أشقاء في نفس المجموعة والموعد
async function setStatus(b,status,all){
 const writes=[{update:{name:DOCS+'/bc_bookings/'+b.id,fields:{status:enc(status)}},updateMask:{fieldPaths:['status']},currentDocument:{exists:true}}];
 let delta=0;
 const sibs=(all||[b]).filter(x=>x.id!==b.id&&x.grp===b.grp&&x.date===b.date&&x.time===b.time&&x.status!=='cancelled');
 if(status==='cancelled'&&b.status!=='cancelled'&&!sibs.length)delta=-1;
 else if(status!=='cancelled'&&b.status==='cancelled'&&!sibs.length)delta=1;
 if(delta)writes.push({transform:{document:DOCS+'/bc_slots/'+b.date+'_'+b.time.replace(':',''),fieldTransforms:[{fieldPath:'count',increment:{integerValue:String(delta)}}]}});
 const r=await afetch(BASE+':commit?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes})});
 if(!r.ok)throw new Error('update failed')}
// قائمة العاملات (داخلية — قراءة للموظفين، إدارة للمدير فقط)
async function listWorkers(){const r=await afetch(BASE+'/bc_workers?key='+KEY+'&pageSize=200');if(!r.ok)throw new Error('workers list');const j=await r.json();return(j.documents||[]).map(d=>({id:d.name.split('/').pop(),name:(d.fields.name||{}).stringValue||''}))}
async function addWorker(name){const r=await afetch(BASE+'/bc_workers?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{name:enc(name)}})});if(!r.ok)throw new Error('add worker')}
async function delWorker(id){const r=await afetch(BASE+'/bc_workers/'+id+'?key='+KEY,{method:'DELETE'});if(!r.ok)throw new Error('del worker')}
// تعيين عاملة لحجز (داخلي — لا يظهر للزبونة إطلاقًا)
async function setWorker(id,worker){
 const w={update:{name:DOCS+'/bc_bookings/'+id,fields:worker?{worker:enc(worker)}:{},updateMask:{fieldPaths:['worker']},currentDocument:{exists:true}}};
 const r=await afetch(BASE+':commit?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes:[w]})});
 if(!r.ok)throw new Error('worker failed')
}
async function del(id){const r=await afetch(BASE+'/bc_bookings/'+id+'?key='+KEY,{method:'DELETE'});if(!r.ok)throw new Error('delete failed')}
// ---------- حسابات العميلات ----------
async function custSignUp(phone,name,pin){
 const a=await signUp(custEmail(phone),custPass(pin));
 const r=await fetch(BASE+'/bc_users/'+a.uid+'?key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.idToken},body:JSON.stringify({fields:{name:enc(name),phone:enc(phone)}})});
 if(!r.ok)throw new Error('profile');
 return{uid:a.uid,name,phone}}
async function custSignIn(phone,pin){
 const a=await signIn(custEmail(phone),custPass(pin));
 const r=await fetch(BASE+'/bc_users/'+a.uid+'?key='+KEY,{headers:{Authorization:'Bearer '+a.idToken}});
 if(!r.ok)throw new Error('profile');
 const d=await r.json();
 return{uid:a.uid,name:(d.fields.name||{}).stringValue||'',phone:(d.fields.phone||{}).stringValue||phone}}
// حجوزات الزبونة المسجلة (قراءة بنطاق رقمها فقط — القواعد تفرضه)
async function myBookings(phone){
 const q={structuredQuery:{from:[{collectionId:'bc_bookings'}],where:{fieldFilter:{field:{fieldPath:'phone'},op:'EQUAL',value:{stringValue:normPhone(phone)}}},limit:200}};
 const r=await afetch(BASE+':runQuery?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q)});
 if(!r.ok)throw new Error('mylist');
 const j=await r.json();return j.filter(x=>x.document).map(x=>dec(x.document))}
// تأجيل حجز (الزبونة بنفسها، قبل يوم المعاد على الأقل — القواعد تفرضه): يحرر الموعد القديم ويحجز الجديد ذرّيًا
async function reschedule(b,date,time){
 const writes=[
  {update:{name:DOCS+'/bc_bookings/'+b.id,fields:{date:enc(date),time:enc(time),dayTs:{timestampValue:date+'T00:00:00Z'}}},updateMask:{fieldPaths:['date','time','dayTs']},currentDocument:{exists:true}},
  {transform:{document:DOCS+'/bc_slots/'+b.date+'_'+b.time.replace(':',''),fieldTransforms:[{fieldPath:'count',increment:{integerValue:'-1'}}]}},
  {transform:{document:DOCS+'/bc_slots/'+date+'_'+time.replace(':',''),fieldTransforms:[{fieldPath:'count',increment:{integerValue:'1'}}]}}];
 const r=await afetch(BASE+':commit?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes})});
 if(!r.ok)throw new Error(r.status===403?'not_allowed':'rs failed')}
// ---------- الموظفين والمدير ----------
async function staffSignIn(username,password){
 const a=await signIn(staffEmail(username),password);
 const r=await fetch(BASE+'/bc_staff/'+a.uid+'?key='+KEY,{headers:{Authorization:'Bearer '+a.idToken}});
 if(!r.ok){saveSess(null);throw new Error('not staff')}
 const d=await r.json();
 return{uid:a.uid,name:(d.fields.name||{}).stringValue||username,role:(d.fields.role||{}).stringValue||'staff',workerName:(d.fields.workerName||{}).stringValue||''}}
async function addStaff(username,name,password,role,workerName){
 const admin=sess();
 const a=await signUp(staffEmail(username),password);
 saveSess(admin);
 const f={name:enc(name),role:enc(role||'staff'),username:enc(username)};
 if(role==='worker'&&workerName)f.workerName=enc(workerName);
 const r=await afetch(BASE+'/bc_staff/'+a.uid+'?key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:f})});
 if(!r.ok)throw new Error('staff doc');
 return a.uid}
async function listStaff(){const r=await afetch(BASE+'/bc_staff?key='+KEY+'&pageSize=200');if(!r.ok)throw new Error('staff list');const j=await r.json();return(j.documents||[]).map(d=>({uid:d.name.split('/').pop(),name:(d.fields.name||{}).stringValue||'',role:(d.fields.role||{}).stringValue||'staff',username:(d.fields.username||{}).stringValue||''}))}
async function delStaff(uid){const r=await afetch(BASE+'/bc_staff/'+uid+'?key='+KEY,{method:'DELETE'});if(!r.ok)throw new Error('del staff')}
async function updateStaffName(uid,name){const r=await afetch(BASE+'/bc_staff/'+uid+'?updateMask.fieldPaths=name&key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{name:enc(name)}})});if(!r.ok)throw new Error('rename failed')}
// ---------- العروض والخدمات والتقييمات ----------
async function getOffers(){const r=await fetch(BASE+'/bc_meta/offers?key='+KEY);if(r.status===404)return[];const d=await r.json();const v=((d.fields.items||{}).arrayValue||{}).values||[];return v.map(x=>x.stringValue||'')}
async function setOffers(items){const r=await afetch(BASE+'/bc_meta/offers?key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{items:{arrayValue:{values:items.map(enc)}}}})});if(!r.ok)throw new Error('offers failed')}
async function getServices(){const r=await fetch(BASE+'/bc_meta/services?key='+KEY);if(r.status===404)return null;const d=await r.json();const s=(d.fields.json||{}).stringValue||'';try{const v=JSON.parse(s);return Array.isArray(v)&&v.length?v:null}catch(e){return null}}
async function setServices(jsonStr){const r=await afetch(BASE+'/bc_meta/services?key='+KEY,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{json:enc(jsonStr)}})});if(!r.ok)throw new Error('services failed')}
async function listReviews(){const r=await fetch(BASE+'/bc_reviews?key='+KEY+'&pageSize=200');if(!r.ok)return[];const j=await r.json();return(j.documents||[]).map(d=>({id:d.name.split('/').pop(),name:(d.fields.name||{}).stringValue||'',rating:+((d.fields.rating||{}).integerValue||0),text:(d.fields.text||{}).stringValue||'',created:(d.fields.created||{}).stringValue||''}))}
async function addReview(v){const r=await fetch(BASE+'/bc_reviews?key='+KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{name:enc(v.name),rating:{integerValue:String(v.rating)},text:enc(v.text),created:enc(v.created||new Date().toISOString())}})});if(!r.ok)throw new Error('review failed')}
async function delReview(id){const r=await afetch(BASE+'/bc_reviews/'+id+'?key='+KEY,{method:'DELETE'});if(!r.ok)throw new Error('del review failed')}
return{list,listWorker,createMany,setStatus,setWorker,listWorkers,addWorker,delWorker,del,busySlots,custSignUp,custSignIn,staffSignIn,addStaff,changePassword,listStaff,delStaff,updateStaffName,getOffers,setOffers,getServices,setServices,listReviews,addReview,delReview,myBookings,reschedule,normPhone,logout:()=>saveSess(null)};
})();
