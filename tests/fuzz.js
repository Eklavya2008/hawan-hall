// random people doing random things in random order; after every step the rules below must hold
const G=require('./gas.js'),F=process.argv[2]||process.env.CODE||require('path').join(__dirname,'../google/Code.gs');let seed=+process.argv[3]||1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
const bad=new Map();const fail=(m,x)=>{bad.set(m,(bad.get(m)||0)+1);if(bad.get(m)===1)console.log('PROBLEM',m,JSON.stringify(x).slice(0,400))};
let steps=0,books=0;const counts={};
for(let run=0;run<150;run++){const live=run%2;const g=G(F,{now:new Date('2026-12-17T17:00:00Z'),quota:pick([100,100,12])});g.setup();const S=g.state.sheets,set=(k,v)=>S.Settings.find(r=>r[0]===k)[1]=v;if(live){set('Test mode','OFF');set('Interac email','pay@mandir.org');set('Approval email','boss@mandir.org')}
 const rows=()=>S.Bookings.slice(1).filter(r=>r&&r[0]);let day=0,paid=new Map();
 const people=Array.from({length:6},(_,i)=>({name:pick(['Asha Rao','O\'Neil','राम','=1+1','<b>X</b>','A & B'])+i,email:`p${i}@mail${i}.com`,phone:'90555501'+(10+i)}));
 for(let k=0;k<60;k++){steps++;const a=pick(['book','book','book','approve','approve','decline','received','received','cancel','refunded','done','done2','time','wrongkey','settings']);const r=pick(rows().length?rows():[null]);const before=JSON.stringify(rows());let res;
  try{
  if(a==='book'){const p=pick(people),kind=pick(['hawan','hawan','hall','event']),d=new Date(Date.UTC(2026,11,18+day+Math.floor(rnd()*8),12)).toISOString().slice(0,10);res=g.book({kind,payby:pick(['Interac','Cash','Cheque','']),rite:pick(g.RITES),occ:pick(g.OCCASIONS),ev:'Evening of Music|2026-12-26',place:pick(['mandir','home']),date:d,time:pick(['9:00 AM','11:00 AM','1:00 PM','4:00 PM']),street:'1 A',city:'M',postal:'L5B1M2',people:20,family:3,...p});if(res.ok)books++}
  else if(a==='time'){day+=1;g.state.setNow(new Date(Date.UTC(2026,11,17+day,17)));g.state.quota=100}
  else if(a==='settings')set('Donation amount',pick(['250','$300','101','','abc','1,100']));
  else if(r){const amt=pick([undefined,'','250','$1,100.50','0','-3','abc']);
   if(a==='done')g.paymentDone(r[0],r[22]);else if(a==='done2')g.donationSent(r[0],r[9]);else if(a==='wrongkey'){for(const x of['approve','received','cancel','refunded'])if(g.decide(r[0],pick([r[22],'x'.repeat(36),'']),x).ok)fail('wrong key worked',x);if(JSON.stringify(rows())!==before)fail('wrong key changed the sheet',a)}
   else{const st=r[18],pd=r[16]===true;res=g.decide(r[0],r[20],a,pick(['','Pt X']),amt);counts[a+':'+st+(pd?'+paid':'')+':'+res.ok]=(counts[a+':'+st+(pd?'+paid':'')+':'+res.ok]||0)+1;const n=rows().find(q=>q[0]===r[0]);if(res.ok&&a==='received'){if(!(n[23]>0)||!(n[24] instanceof Date))fail('paid with no amount',[n[23],amt]);paid.set(r[0],n[23])}if(res.ok&&a==='refunded')paid.delete(r[0])}}
  }catch(e){fail('crash in '+a,e.message+' '+(e.stack||'').split('\n')[1])}
  // rules
  const R=rows(),act=R.filter(q=>!['Declined','Cancelled'].includes(q[18])&&q[2]!=='Event');const seen=new Set();for(const q of act){const key=g.day_(q[4])+g.time_(q[5]);if(seen.has(key))fail('two bookings at one time',key);seen.add(key)}
  if(new Set(R.map(q=>q[0])).size!==R.length)fail('same number twice',R.map(q=>q[0]));
  for(const q of R){if(!['Requested','Awaiting payment','Payment to check','Confirmed','Declined','Cancelled'].includes(q[18]))fail('odd status',q[18]);if(q[18]==='Confirmed'&&q[16]!==true&&q[2]!=='Event'&&!['Cash','Cheque'].includes(q[26]))fail('confirmed but not paid',q[0]);if(q.length!==27)fail('row has wrong width',q.length)}
  const sheet=R.filter(q=>q[16]===true).reduce((s,q)=>s+q[23],0),mine=[...paid.values()].reduce((s,v)=>s+v,0);if(Math.abs(sheet-mine)>.001)fail('money does not add up',[sheet,mine]);
  for(const m of g.state.mail.splice(0)){const ok=live?/boss@mandir\.org|^p\d@mail\d\.com$/.test(m.to):m.to==='owner@home.example';if(!ok)fail('email to the wrong place',m.to);if(/undefined|null|NaN|\[object|Invalid/.test(m.htmlBody.replace(/https?:[^"]*/g,'')+m.subject))fail('junk text in an email',m.subject+' '+m.htmlBody.match(/.{30}(undefined|null|NaN|\[object|Invalid).{30}/)?.[0]);if(/<b>X<\/b>\d/.test(m.htmlBody))fail('name not made safe',m.subject);if(live&&/Please (confirm|check)|Check payment/.test(m.subject)&&!/boss/.test(m.to))fail('approver email went to a member',m.subject);if(live&&/Test mode/.test(m.htmlBody))fail('test banner in live mode',m.subject);const bossKey=R.some(q=>m.htmlBody.includes(q[20]));if(bossKey&&!/^(\[TEST\] )?(Please confirm|Check payment)/.test(m.subject))fail('secret approver link sent to a member',m.subject)}
  const pub=JSON.stringify(g.getData());if(people.some(p=>pub.includes(p.email)||pub.includes(p.phone)))fail('private details public',a)
 }}
console.log('steps',steps,'bookings',books,'problems',bad.size);console.log(Object.entries(counts).filter(([k])=>k.endsWith('true')).map(([k,v])=>k+'='+v).join('  '));
