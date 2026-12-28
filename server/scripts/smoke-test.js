// Smoke test for the Oasis API. Run against a freshly seeded local database:
//   npm run seed && npm start   (in one terminal)
//   npm run smoke               (in another)
// It creates a test landlord and tenant, so don't point it at production.
const B=(process.env.API_URL||'http://localhost:5000')+'/api';
const j=async(method,path,token,body)=>{const r=await fetch(B+path,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const d=await r.json().catch(()=>({}));return {s:r.status,d};};
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m); if(!c) process.exitCode=1;};
(async()=>{
 const login=async e=>(await j('POST','/auth/login',null,{email:e,password:'password123'})).d.data.token;
 const r=await j('POST','/auth/register',null,{name:'Test Landlord',email:'tl@x.test',phone:'0712',password:'password123',role:'landlord'});
 ok(r.s===201&&r.d.data.role==='landlord'&&r.d.data.canPublish===false,'register landlord, not yet able to publish');
 const L=r.d.data.token;
 ok((await j('POST','/properties',L,{title:'x',price:1})).s===403,'pending landlord blocked from listing');
 ok((await j('PUT','/onboarding/me',L,{businessName:'TL Homes',counties:['Nairobi'],submit:true})).d.data.onboarding.status==='pending','onboarding submitted');
 const AD=await login('admin@oasis.test');
 const q=(await j('GET','/admin/onboarding',AD)).d.data; const me=q.find(u=>u.email==='tl@x.test');
 ok(!!me,'admin sees application');
 ok((await j('PUT','/admin/onboarding/'+me._id,AD,{decision:'approve'})).d.data.onboarding.status==='approved','admin approves');
 const p=await j('POST','/properties',L,{title:'TL flat',price:20000,county:'Nairobi',estate:'Kilimani',depositMonths:1});
 ok(p.s===201&&String(p.d.data.landlord)===String(me._id),'approved landlord lists property (landlord field set)');
 const asg=await j('POST','/assignments',L,{propertyId:p.d.data._id,email:'newtenant@x.test',name:'New Tenant',phone:'0799',agreedRent:20000});
 ok(asg.s===201&&asg.d.data.depositRequired===20000,'landlord adds tenant, deposit required = 1 month');
 ok((await j('PUT','/assignments/'+asg.d.data._id+'/activate',L)).s===200,'lease activated');
 const reg=await j('POST','/auth/register',null,{name:'New Tenant',email:'newtenant@x.test',phone:'0799',password:'mypassword1',role:'tenant'});
 ok(reg.s===201,'invited tenant claims account');
 const T=reg.d.data.token;
 const my=(await j('GET','/rent/my',T)).d.data[0];
 ok(my&&my.ledger.balance===20000,'tenant owes first month: '+my?.ledger.balance);
 ok((await j('POST','/rent/payments',T,{assignmentId:my._id,amount:20000,reference:'BAD'})).s===400,'bad M-Pesa code rejected');
 const pay=await j('POST','/rent/payments',T,{assignmentId:my._id,amount:20000,reference:'SLK4H7Q2XA'});
 ok(pay.s===201&&pay.d.data.status==='pending','tenant payment pending');
 ok((await j('POST','/rent/payments',T,{assignmentId:my._id,amount:20000,reference:'SLK4H7Q2XA'})).s===409,'duplicate code rejected');
 const A=await login('agent@oasis.test');
 ok((await j('PUT','/rent/payments/'+pay.d.data._id+'/review',A,{decision:'confirm'})).s===403,'other agent cannot confirm');
 ok((await j('PUT','/rent/payments/'+pay.d.data._id+'/review',L,{decision:'confirm'})).d.data.status==='confirmed','landlord confirms');
 ok((await j('GET','/rent/my',T)).d.data[0].ledger.balance===0,'balance cleared');
 ok((await j('POST','/rent/payments',L,{assignmentId:my._id,amount:20000,paymentType:'deposit',paymentMethod:'cash'})).d.data.status==='confirmed','landlord records cash deposit');
 ok((await j('GET','/rent/my',T)).d.data[0].ledger.depositOutstanding===0,'deposit fully held');
 const rep=await j('POST','/repairs',T,{propertyId:p.d.data._id,title:'Tap leak',description:'drip',priority:'urgent'});
 ok(rep.s===201,'tenant reports repair');
 ok((await j('PUT','/repairs/'+rep.d.data._id,L,{status:'closed'})).s===400,'invalid jump pending->closed refused');
 ok((await j('PUT','/repairs/'+rep.d.data._id,L,{status:'scheduled',scheduledFor:'2027-01-03',assignedTo:'Fundi Joe',note:'Coming Sat'})).d.data.status==='scheduled','landlord schedules');
 ok((await j('PUT','/repairs/'+rep.d.data._id,L,{status:'resolved'})).d.data.status==='resolved','landlord resolves');
 const fin=await j('PUT','/repairs/'+rep.d.data._id+'/confirm',T,{fixed:true,rating:5});
 ok(fin.d.data.status==='closed'&&fin.d.data.updates.length===4,'tenant confirms, timeline has 4 entries');
 const H=await login('hunter@oasis.test');
 ok((await j('POST','/repairs',H,{propertyId:p.d.data._id,title:'x',description:'y'})).s===403,'non-tenant cannot report repair');
 const v=await j('POST','/viewings',H,{propertyId:p.d.data._id,preferredDate:'2027-01-05',timeSlot:'evening'});
 ok(v.s===400,'cannot book viewing on occupied home');
 const notes=(await j('GET','/notifications',L)).d.data.length;
 ok(notes>=2,'landlord got notifications: '+notes);
 const pub=(await j('GET','/properties')).d.data;
 ok(pub.every(x=>x.tenantName===undefined&&x.rentArrears===undefined),'public listings hide tenant/money fields');
 const sus=await j('PUT','/admin/users/'+me._id+'/suspend',AD);
 ok(sus.s===200&&!('password' in (sus.d.data||{})),'suspend returns no password hash');
 ok((await j('GET','/auth/me',L)).s>=401,'suspended token refused');
})();
