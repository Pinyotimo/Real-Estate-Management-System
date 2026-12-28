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

 // ---- Round 2: demo sign-in, Paystack test mode, deposits, fraud checks ----
 const demo=(await j('GET','/auth/demo')).d.data;
 if(demo?.enabled){
   const dl=await j('POST','/auth/demo',null,{role:'tenant'});
   ok(dl.s===200&&dl.d.data.role==='tenant'&&!!dl.d.data.token,'demo sign-in as tenant');
   ok((await j('POST','/auth/demo',null,{role:'superuser'})).s===404,'demo sign-in refuses unknown role');
 } else console.log('SKIP demo sign-in (server not in DEMO_MODE)');

 const TA=await login('tenant@oasis.test');
 const leaseA=(await j('GET','/rent/my',TA)).d.data[0];
 ok(!!leaseA&&'payTo' in leaseA,'tenant lease includes checked pay-to details');
 const init=await j('POST','/rent/paystack/initialize',TA,{assignmentId:leaseA._id,amount:1000,paymentType:'rent'});
 ok(init.s===201&&init.d.data.reference.startsWith('OASIS_SIM_')&&init.d.data.mode==='simulation','paystack test checkout starts');
 ok((await j('POST','/rent/paystack/initialize',H,{assignmentId:leaseA._id,amount:1000})).s===403,'cannot pay on someone else\'s lease');
 const before=leaseA.ledger.rentPaid;
 const ver=await j('POST','/rent/paystack/verify',TA,{reference:init.d.data.reference,outcome:'success'});
 ok(ver.d.data?.status==='success'&&ver.d.data.payment.paymentMethod==='paystack'&&ver.d.data.payment.gateway==='paystack_simulation','paystack success records a test payment');
 ok((await j('GET','/rent/my',TA)).d.data[0].ledger.rentPaid===before+1000,'paystack payment counts toward rent');
 const again=await j('POST','/rent/paystack/verify',TA,{reference:init.d.data.reference,outcome:'success'});
 ok(again.d.data?.payment?._id===ver.d.data.payment._id&&(await j('GET','/rent/my',TA)).d.data[0].ledger.rentPaid===before+1000,'same checkout is never recorded twice');
 ok((await fetch(B+'/rent/paystack/webhook',{method:'POST',headers:{'content-type':'application/json','x-paystack-signature':'bad'},body:'{"event":"charge.success"}'})).status===401,'webhook refuses a bad signature');
 const init2=await j('POST','/rent/paystack/initialize',TA,{assignmentId:leaseA._id,amount:500});
 ok((await j('POST','/rent/paystack/verify',TA,{reference:init2.d.data.reference,outcome:'failed'})).d.data.status==='failed','declined checkout records nothing');

 ok(!!(await j('PUT','/rent/leases/'+leaseA._id+'/move-in',TA,{acceptRules:true})).d.data?.rulesAcceptedAt,'tenant accepts house rules');
 ok((await j('PUT','/rent/leases/'+leaseA._id+'/move-in',H,{acceptRules:true})).s===403,'others cannot sign the move-in steps');

 // Deposit settlement on the TL lease (deposit held 20,000)
 ok((await j('PUT','/rent/leases/'+my._id+'/settlement',AD,{deductions:[{reason:'x',amount:30000}]})).s===400,'deductions above deposit refused');
 const J=await login('joyce@oasis.test');
 const jl=(await j('GET','/rent/my',J)).d.data[0];
 ok(jl?.depositSettlement?.status==='proposed','seeded tenant has a settlement to review');
 ok((await j('PUT','/rent/leases/'+jl._id+'/settlement/refund',AD,{method:'mpesa'})).s===400,'refund blocked until tenant agrees');
 ok((await j('PUT','/rent/leases/'+jl._id+'/settlement/respond',J,{agree:true})).d.data.depositSettlement.status==='agreed','tenant agrees settlement');
 const ref=await j('PUT','/rent/leases/'+jl._id+'/settlement/refund',AD,{method:'mpesa',reference:'SRF1234567'});
 ok(ref.s===200&&ref.d.data.status==='terminated'&&ref.d.data.depositSettlement.status==='refunded','refund recorded, lease ended');

 // Listing reports and hiding
 const target=pub.find(x=>x.status==='available');
 const rp=await j('POST','/reports',H,{propertyId:target._id,reason:'asked_payment_before_viewing',details:'Asked for deposit on WhatsApp'});
 ok(rp.s===201,'house hunter reports a listing');
 ok((await j('POST','/reports',H,{propertyId:target._id,reason:'fake_or_scam'})).s===409,'one open report per person per listing');
 ok((await j('GET','/admin/reports',H)).s===403,'only admins see reports');
 const rlist=(await j('GET','/admin/reports?status=open',AD)).d.data;
 const mine=rlist.find(x=>String(x.property?._id||x.property)===String(target._id));
 ok(!!mine,'admin sees the report');
 ok((await j('PUT','/admin/reports/'+mine._id,AD,{status:'resolved',hideListing:true})).s===200,'admin hides the listing');
 ok(!(await j('GET','/properties')).d.data.some(x=>x._id===target._id),'hidden listing gone from search');
 ok((await j('GET','/properties/'+target._id)).s===404,'hidden listing detail is 404 for the public');

 // Payout detail changes need an admin check
 const pq=(await j('GET','/admin/onboarding?status=payout',AD)).d.data;
 const l2=pq.find(u=>u.email==='landlord2@oasis.test');
 ok(!!l2,'admin sees pending payout change');
 ok((await j('PUT','/admin/onboarding/'+l2._id+'/payout',AD,{decision:'approve'})).s===200,'admin approves payout change');

 // Admin tools are real and leave a record
 ok((await j('PUT','/admin/users/'+me._id+'/role',AD,{role:'superadmin'})).s===400,'unknown role refused');
 const logs=(await j('GET','/admin/audit-logs',AD)).d.data||[];
 ok(logs.some(x=>/Suspended tl@x.test/.test(x.action)),'audit trail keeps admin actions in the database');

 // Sign-in rate limit counts only failed attempts
 let last=0; for(let i=0;i<11;i++) last=(await j('POST','/auth/login',null,{email:'nobody@x.test',password:'wrong'})).s;
 ok(last===429,'repeated wrong passwords get rate limited');
 let okLogins=true; for(let i=0;i<12;i++) okLogins=okLogins&&!!(await login('hunter@oasis.test'));
 ok(okLogins,'successful sign-ins are not rate limited');
})();
