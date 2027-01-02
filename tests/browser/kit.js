// controls for black-box tests; see README.md
const w=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const post=(u,b)=>fetch(u,{method:'POST',body:JSON.stringify(b)}).then(r=>r.json());const need=(x,m)=>{if(!x)throw Error('kit: '+m);return x};
const raw=async()=>(await fetch('/tasks')).json(),rl=async()=>(await fetch('/lists')).json();
const lid=async n=>need((await rl()).find(l=>l.title===n),'no Google list "'+n+'"').id;
const findT=async t=>need((await raw()).find(x=>x.title===t&&!x.deleted),'no Google task "'+t+'"');
const until=async(f,msg='condition',ms=9000)=>{const end=Date.now()+ms;let e;for(;;){try{if(await f())return;e=null}catch(x){e=x}if(Date.now()>end)throw Error('never happened: '+msg+(e?' ('+e.message+')':''));await w(150)}};
const settle=()=>w(3500);const equal=(a,b,m='')=>{const x=JSON.stringify(a),y=JSON.stringify(b);if(x!==y)throw Error(m+' expected '+y+' but got '+x)};const ok=(c,m)=>{if(!c)throw Error(m)};
const google={
 lists:async()=>(await rl()).map(l=>l.title),addList:async t=>{await post('/lists',{title:t})},renameList:async(a,b)=>{await post('/lists',{id:await lid(a),title:b})},deleteList:async t=>{await post('/lists',{id:await lid(t),remove:true})},
 tasks:async n=>{const ls=await rl();return(await raw()).filter(t=>!t.deleted&&ls.some(l=>l.id===t.list)&&(!n||ls.find(l=>l.id===t.list).title===n)).map(t=>({title:t.title,notes:t.notes??'',due:(t.due??'').slice(0,10),done:t.status==='completed',list:ls.find(l=>l.id===t.list).title}))},
 addTask:async(list,title,{due,notes,repeating}={})=>{await post('/tasks',{title,list:await lid(list),...(due?{due:due+'T00:00:00.000Z'}:{}),...(notes?{notes}:{}),...(repeating?{repeating}:{})})},
 editTask:async(t,{title,due,notes})=>{const x=await findT(t);await post('/tasks',{id:x.id,...(title!==undefined?{title}:{}),...(notes!==undefined?{notes}:{}),...(due!==undefined?{due:due?due+'T00:00:00.000Z':''}:{})})},
 complete:async t=>{await post('/tasks',{id:(await findT(t)).id,status:'completed',completed:new Date().toISOString()})},reopen:async t=>{await post('/tasks',{id:(await findT(t)).id,status:'needsAction',completed:''})},
 deleteTask:async t=>{await post('/tasks',{id:(await findT(t)).id,deleted:true})},moveTask:async(t,l)=>{await post('/tasks',{id:(await findT(t)).id,list:await lid(l)})},
 slow:ms=>{const f=window.fetch;window.fetch=async(u,o)=>{if(u==='/in')await w(ms);return f(u,o)}},
 outage:async on=>{await post('/tasks',{mode:on?'busy':''})}};
let mainId=null;const mainSec=()=>fakedocs.has(mainId)?mainId:null; // the section the tests call 'To do'
const docs=()=>[...fakedocs].map(([id,d])=>({id,...d})),secId=n=>n==='To do'?mainSec()??'todo':n==='Ideas'?'ideas':need(docs().find(d=>d.t==='s'&&d.name===n),'no section "'+n+'"').id;
const noteId=t=>need(docs().find(d=>d.t==='n'&&d.text===t),'no note "'+t+'"').id;const byId=(sel,t)=>{const id=noteId(t);return qa(sel).find(b=>b.dataset.id===id)};
const all=async()=>{q('#tabs [data-view=all]').click();await w(60)},open=async t=>{await all();if(docs().find(d=>d.text===t)?.done)await showDone();const id=noteId(t);if(!q(`[data-row="${id}"] .ed`))need(byId('.tx',t),'note not on screen: '+t).click();await w(60)};
const showDone=async()=>{const b=q('[data-act=showDone]');if(b?.getAttribute('aria-expanded')==='false'){b.click();await w(60)}};const close=async()=>{q('[data-act=close]')?.click();await w(60)};
const set=async(sel,v)=>{const e=need(q(sel),'no '+sel);e.focus();e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await w(60)};
const panel=async()=>{if(q('#gt').hidden){q('#gtBtn').click();await w(100)}},press=async g=>{await panel();need(q(`[data-g=${g}]`),'no '+g+' button; panel says: '+q('#gt').innerText).click();await w(150)};
const rowName=l=>{const n=l.querySelector('span').firstChild.textContent;return mainSec()&&fakedocs.get(mainId).name===n?'To do':n};
const row=async n=>{await panel();if(!q('#gtLists'))await press('lists');return need(qa('#gtLists label').find(l=>rowName(l)===n),'no switch for "'+n+'"').querySelector('input')};
const named=async(btn,name)=>{btn.click();await w(60);const i=need(q('#secName'),'no name box');i.value=name;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await w(100)};
const file=async()=>{if(!mainSec())return;for(const d of docs())if(d.t==='n'&&d.kind==='todo'&&!d.done&&!fakedocs.has(d.sec))await pad.setSection(d.text,'To do')}; // what the person would do with an unsorted to-do
const pad={
 connect:async(main='My Tasks',tick)=>{await panel();await w(400);const b=q('[data-g=connect]');if(b)b.click();await until(()=>q('[data-g=file],[data-g=login],[data-g=start]'),'connect screen');if(!q('[data-g=login]')&&q('[data-g=file]')){const d=new DataTransfer();d.items.add(new File([JSON.stringify({installed:{client_id:'1-a.apps.googleusercontent.com',client_secret:'sec'}})],'c.json'));q('#gtFile').files=d.files;q('#gtFile').dispatchEvent(new Event('change'));await until(()=>q('[data-g=login]'),'sign in button')}if(q('[data-g=login]'))q('[data-g=login]').click();const label=l=>l.querySelector('span').firstChild.textContent;await until(()=>qa('#gtLists label').some(l=>label(l)===main),'list of Google lists');for(const t of[...(tick??(await rl()).map(l=>l.title))]){if(t.toLowerCase()==='ideas'||docs().some(d=>d.t==='s'&&d.name===t))continue;const i=qa('#gtLists label').find(l=>label(l)===t)?.querySelector('input');if(i&&!i.checked)i.click();await w(50)}if(tick&&!tick.length){await press('back');return settle()}await until(()=>docs().some(d=>d.t==='s'&&d.name===main&&d.gl),'section '+main);mainId=docs().find(d=>d.t==='s'&&d.name===main)?.id??null;await press('back');await settle();await file();await settle()},
 disconnect:async()=>{if(q('#gtLists'))await press('back');await press('off')},
 write:async(text,section='All')=>{const b=need(qa('#tabs [data-view]').find(b=>b.dataset.view===(section==='All'?'all':secId(section))),'no tab '+section);b.click();await w(60);await set('#draft',text);q('#add').click();await w(100);if(section==='All')await file()},
 notes:()=>docs().filter(d=>d.t==='n'&&!(docs().some(x=>x.t==='s'&&x.id===d.sec)&&!qa('#tabs [data-view]').some(b=>b.dataset.view===d.sec))).map(d=>{const s=docs().find(x=>x.t==='s'&&x.id===d.sec);return{text:d.text,section:s?s.id===mainId?'To do':s.name:d.kind==='todo'?'To do':'Ideas',kind:d.kind,due:d.due||'',done:!!d.done}}),
 sections:()=>qa('#tabs [data-view]').map(b=>b.firstChild.textContent).filter(x=>x!=='All'),
 tick:async t=>{await all();need(byId('.tick',t),'no tick for '+t).click();await w(100)},untick:async t=>{await all();await showDone();need(byId('.tick',t),'no tick for '+t).click();await w(100)},
 editText:async(t,v)=>{await open(t);await set('#edText',v);await close()},setDue:async(t,v)=>{await open(t);await set('#edDue',v);await close()},setSection:async(t,s)=>{await open(t);await set('#edSec',secId(s));await close()},
 delete:async t=>{await open(t);q('[data-act=del]').click();await w(100)},clearDone:async()=>{await all();await showDone();need(q('[data-act=clear]'),'nothing done to clear').click();await w(100)},
 undo:async()=>{need(!q('#toast').hidden&&!q('#toast button').hidden,'no Undo on screen');q('#toast button').click();await w(100)},message:()=>q('#toast').hidden?'':q('#toast span').textContent,
 addSection:async n=>named(q('#addSec'),n),renameSection:async(a,b)=>{const id=secId(a);qa('#tabs [data-view]').find(x=>x.dataset.view===id).click();await w(60);await named(need(q('[data-act=rename]'),'cannot rename '+a),b)},
 hideSection:async n=>{const id=secId(n);qa('#tabs [data-view]').find(x=>x.dataset.view===id).click();await w(60);need(q('[data-act=hideSec]'),'cannot hide '+n).click();await w(100)},
 deleteSection:async n=>{const id=secId(n);qa('#tabs [data-view]').find(x=>x.dataset.view===id).click();await w(60);need(q('[data-act=delSec]'),'cannot delete '+n).click();await w(100)},
 switches:async()=>{await row('Ideas');return Object.fromEntries(qa('#gtLists label').map(l=>[rowName(l),l.querySelector('input').checked]))},
 switchList:async(n,on)=>{const i=await row(n);need(!i.disabled,n+' cannot be switched');if(i.checked!==on)i.click();await w(150)},
 status:async()=>{await panel();return q('#gt').innerText.replace(/\s*\n+\s*/g,' | ')}};
export{google,pad,settle,until,equal,ok};
