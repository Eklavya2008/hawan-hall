// A stand-in for Google's side: sheet, time zones, mail, locks. Runs the real Code file.
const fs=require('fs');
const TZ='America/Toronto';
const parts=(d,tz)=>Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',weekday:'long'}).formatToParts(d).map(p=>[p.type,p.value]));
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
function fmt(d,tz,f){const p=parts(d,tz),H=+p.hour;return f.replace(/'([^']*)'|yyyy|MMMM|MMM|MM|dd|d|EEEE|HH|h|mm|ss|a/g,(m,q)=>q!==undefined?q:({yyyy:p.year,MMMM:MON[p.month-1],MMM:MON[p.month-1].slice(0,3),MM:p.month,dd:p.day,d:String(+p.day),EEEE:p.weekday,HH:p.hour,h:String(H%12||12),mm:p.minute,ss:p.second,a:H<12?'AM':'PM'})[m])}
function parseTZ(y,mo,d,h,mi,tz){let t=Date.UTC(y,mo-1,d,h,mi);for(let i=0;i<3;i++){const p=parts(new Date(t),tz);t+=Date.UTC(y,mo-1,d,h,mi)-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)}return new Date(t)}
const loose=o=>{const p=new Proxy(o,{get:(t,k)=>typeof k==='symbol'||k==='then'?t[k]:k in t?(typeof t[k]==='function'?(...a)=>{const r=t[k](...a);return r===t?p:r}:t[k]):()=>p});return p};
module.exports=function(file,{now,quota=100,codes=false}={}){
  const state={sheets:{},mail:[],props:{},cache:{},quota,triggers:[]};
  const cell=v=>typeof v==='string'&&v.startsWith("'")?v.slice(1):v;
  const mk=n=>{const R=state.sheets[n]??=[];const s={getName:()=>n,getLastRow:()=>{for(let i=R.length;i>0;i--)if((R[i-1]||[]).some(x=>x!==''&&x!=null&&x!==false||x===false))return i;return 0},getLastColumn:()=>Math.max(0,...R.map(r=>(r||[]).length)),getMaxRows:()=>1000,getMaxColumns:()=>26,insertRowsAfter(){},insertColumnsAfter(){},setFrozenRows(){return s},setFrozenColumns(){return s},setColumnWidth(){return s},hideColumns(){return s},setConditionalFormatRules(){return s},appendRow(r){R[s.getLastRow()]=r.map(cell)},
    getRange(r,c,h=1,w=1){if(typeof r==='string'&&!/^[A-Z]\d/.test(r))return loose({});if(typeof r==='string'){const m=r.match(/([A-Z])(\d+)(?::([A-Z])(\d*))?/);c=m[1].charCodeAt(0)-64;const r0=+m[2];w=m[3]?m[3].charCodeAt(0)-64-c+1:1;h=m[4]?+m[4]-r0+1:m[3]?1000-r0+1:1;r=r0}
      const g={getValues:()=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>R[r-1+i]?.[c-1+j]??'')),getValue:()=>R[r-1]?.[c-1]??'',setValues(v){v.forEach((x,i)=>{const q=R[r-1+i]??=[];x.forEach((y,j)=>{for(let k=q.length;k<c-1+j;k++)q[k]='';q[c-1+j]=cell(y)})});return g},setValue(v){return g.setValues([[v]])}};
      for(const k of ['setNumberFormat','setFontWeight','setBackground','setFontColor','setDataValidation','insertCheckboxes','setNote','setRanges','clearContent'])g[k]=()=>g;return loose(g)}};return loose(s)};
  const chain=()=>new Proxy(function(){},{get:(t,k)=>k==='then'?undefined:()=>chain()});
  const ss={getSheetByName:n=>state.sheets[n]?mk(n):null,insertSheet:n=>{state.sheets[n]=[];return mk(n)},getSheets:()=>Object.keys(state.sheets).map(mk),getName:()=>'x',rename(){},setSpreadsheetTimeZone(){},setActiveSheet(){},deleteSheet(){}};
  const RD=Date;const D=now?class extends RD{constructor(...a){a.length?super(...a):super(state.now??now)}static now(){return +(state.now??now)}}:RD;state.setNow=x=>state.now=x;
  const html=h=>{const o={content:h,setTitle:()=>o,addMetaTag:()=>o,setFaviconUrl:()=>o,getContent:()=>h};return o};
  const env={Date:D,SpreadsheetApp:{getActive:()=>ss,flush(){},getUi:()=>{throw Error('no ui')},newDataValidation:chain,newConditionalFormatRule:chain},Charts:{ChartType:{}},
    Utilities:{formatDate:fmt,parseDate:(s,tz,f)=>{const m=s.match(/(\d+)-(\d+)-(\d+) (\d+):(\d+) (AM|PM)/);if(!m)throw Error('bad date '+s);return parseTZ(+m[1],+m[2],+m[3],m[4]%12+(m[6]==='PM'?12:0),+m[5],tz)},getUuid:()=>require('crypto').randomUUID(),computeHmacSha256Signature:(v,k)=>[...require('crypto').createHmac('sha256',k).update(v).digest()].map(b=>b>127?b-256:b),base64EncodeWebSafe:b=>Buffer.from(b.map(x=>x&255)).toString('base64').replace(/\+/g,'-').replace(/\//g,'_'),newBlob:(t,m,n)=>({t,m,n})},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    MailApp:{sendEmail(o){if(state.quota--<=0)throw Error('quota');if(/[\r\n]/.test(o.subject))throw Error('newline in subject');state.mail.push(o)},getRemainingDailyQuota:()=>state.quota},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>state.props[k]??null,setProperty:(k,v)=>{state.props[k]=String(v)}})},
    CacheService:{getScriptCache:()=>({get:k=>k==='data'&&!state.keepData?null:state.cache[k]??null,put:(k,v)=>{state.cache[k]=String(v)},remove:k=>{delete state.cache[k]}})},
    ScriptApp:{getProjectTriggers:()=>[],deleteTrigger(){},getService:()=>({getUrl:()=>'https://app/exec'})},ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({t,setMimeType(){return this},getContent:()=>t})},HtmlService:{createTemplateFromFile:n=>({getRawContent:()=>fs.readFileSync(require('path').join(__dirname,'../google',n+'.html'),'utf8')}),createHtmlOutput:html,createHtmlOutputFromFile:html},console:{error(){},log(){},warn(){}}};
  const src=fs.readFileSync(file,'utf8')+'\n'+fs.readFileSync(require('path').join(require('path').dirname(file),'Admin.gs'),'utf8'),names=[...src.matchAll(/^(?:function|const) (\w+)/gm)].map(m=>m[1]);
  const api=new Function(...Object.keys(env),src+';return{'+[...new Set(names)].join(',')+'}')(...Object.values(env));
  // a fresh sheet starts with blank contact details; the tests fill them in the way an owner would. Pass codes:true to keep the generated codes.
  const a={...api,state,names},s0=a.setup;
  a.setup=()=>{const first=!state.sheets.Settings;s0();if(first)for(const r of state.sheets.Settings){if(/^(Test|Contact|Approval) email$/.test(r[0]))r[1]='owner@home.example';if(r[0]==='Contact phone')r[1]='905-555-0199';if(r[0]==='Member code'&&!codes)r[1]=''}};
  return a;
};
