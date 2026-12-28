// Checks /api/analytics against the seeded demo data. Run with the API on :5000 after `node seed.js`.
const B='http://localhost:5000/api';
const login=async e=>(await (await fetch(B+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:e,password:'password123'})})).json()).data.token;
const get=async(t,q)=>{const r=await fetch(B+'/analytics'+q,{headers:t?{authorization:'Bearer '+t}:{}});return {s:r.status,d:(await r.json().catch(()=>({}))).data};};
const ok=(c,m)=>{console.log((c?'PASS':'FAIL')+' '+m); if(!c) process.exitCode=1;};
(async()=>{
 const [ad,ag,ll,tn]=await Promise.all(['admin','agent','landlord','tenant'].map(r=>login(r+'@oasis.test')));
 ok((await get(null,'')).s===401,'analytics needs sign-in');
 ok((await get(tn,'')).s===403,'tenant refused');
 for (const r of ['7d','30d','3m','6m','12m']) { const x=await get(ad,'?range='+r); ok(x.s===200&&x.d.range.key===r&&x.d.series.length>0,`admin range ${r}: ${x.d.series.length} buckets (${x.d.range.bucket})`); }
 const bad=await get(ad,'?range=zzz'); ok(bad.d.range.key==='6m','unknown range falls back to 6m');
 const a=await get(ad,'?range=12m'), g=await get(ag,'?range=12m'), l=await get(ll,'?range=12m');
 ok(g.d.summary.properties<=a.d.summary.properties && l.d.summary.properties<=a.d.summary.properties,`agent ${g.d.summary.properties} / landlord ${l.d.summary.properties} see no more than admin ${a.d.summary.properties}`);
 const sum=a.d.series.reduce((x,s)=>x+s.collected,0); ok(sum===a.d.summary.collected,'series adds up to rent collected');
 ok(a.d.occupancy.reduce((x,o)=>x+o.count,0)===a.d.summary.properties,'occupancy counts add up');
})();
