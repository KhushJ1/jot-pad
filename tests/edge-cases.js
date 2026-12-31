// one test per reviewed bug in the sync core; reports all instead of stopping at the first
const app=require('./app.js'),assert=require('assert/strict');
const core=app.core;
const oops=(code,m)=>Object.assign(new Error(m??code),{code});
const {syncOnce}=new Function('oops',core+';return {syncOnce}')(oops);
const world=()=>{const w={T:new Map(),store:new Map(),links:{},removed:[],k:0,hook:null,extra:{}};
 w.api=async(m,p,b)=>{await w.hook?.(m,p,b);const id=p.split('?')[0].split('/')[4],t=w.T.get(id);
  if(m==='GET'&&!id)return{items:[...w.T.values()].filter(t=>!t.deleted&&t.status!=='completed').map(t=>({...t}))};
  if(m==='POST'){const t={id:'g'+(++w.k),status:'needsAction',...b};w.T.set(t.id,t);await w.after?.();return{...t}}
  if(!t||(t.deleted&&m!=='GET'))throw oops('missing');if(m==='DELETE'){t.deleted=true;return}if(m==='PATCH')Object.assign(t,b);return{...t}};
 w.note=(text,o={})=>{const id='n'+(++w.k);w.store.set(id,{t:'n',text,kind:'todo',due:'',done:0,...o});return id};
 w.run=()=>syncOnce({api:w.api,list:'L',links:w.links,removed:w.removed,get:i=>w.store.get(i),all:()=>[...w.store].map(([id,d])=>({id,...d})),busy:()=>false,ready:()=>true,alive:()=>true,save(){},write(id,d){if(!id)return w.note(d.text,{due:d.due});d?w.store.set(id,d):w.store.delete(id);return id},...w.extra});
 w.live=()=>[...w.T.values()].filter(t=>!t.deleted);w.g=i=>Object.keys(w.links).find(g=>w.links[g].n===i);return w};
const tests={
 '2 task deleted mid-sync is not a missing list':async()=>{const w=world(),a=w.note('a'),b=w.note('b');await w.run();w.store.get(a).text='a2';w.store.get(b).text='b2';w.hook=(m,p)=>{if(m==='PATCH'&&p.includes(w.g(a)))w.T.get(w.g(a)).deleted=true};await w.run();assert.equal(w.T.get(w.g(b)).title,'b2');w.hook=null;await w.run();assert.deepEqual(w.live().map(t=>t.title).sort(),['a2','b2'])},
 '4a long note relinks without a duplicate':async()=>{const w=world();w.note('x'.repeat(1500));await w.run();for(const g in w.links)delete w.links[g];await w.run();assert.equal(w.live().length,1);assert.equal(w.store.size,1)},
 '4b matching task of a busy note is not imported':async()=>{const w=world(),a=w.note('a');w.after=()=>{throw oops('offline')};await assert.rejects(w.run());w.after=null;w.extra={busy:i=>i===a};await w.run();assert.equal(w.store.size,1);w.extra={ready:()=>false};await w.run();assert.equal(w.store.size,1);w.extra={};await w.run();assert.equal(w.live().length,1);assert.equal(w.store.size,1)},
 '6 ticked then cleared before a sync ends completed in Google':async()=>{const w=world(),a=w.note('a');await w.run();const g=w.g(a);w.store.delete(a);w.links[g].fin=1;await w.run();assert.equal(w.T.get(g).status,'completed');assert(!w.T.get(g).deleted);w.links[g].gone=1;await w.run();assert(!w.links[g])},
 '6 cleared finished notes do not trip the mass guard':async()=>{const w=world();for(let i=0;i<8;i++)w.note('a'+i);await w.run();for(const g in w.links)w.links[g].fin=1;w.store.clear();await w.run();assert(w.live().every(t=>t.status==='completed'))},
 '8 removals are reported even when the sync then fails':async()=>{const w=world(),a=w.note('a');await w.run();w.T.get(w.g(a)).deleted=true;w.note('b');w.hook=m=>{if(m==='POST')throw oops('offline')};await assert.rejects(w.run());assert(!w.store.has(a));assert.equal(w.removed.length,1)},
};
(async()=>{let bad=0;for(const[n,f]of Object.entries(tests))try{await f();console.log('pass  '+n)}catch(e){bad++;console.log('FAIL  '+n+'  ('+String(e.message).split('\n')[0]+')')}console.log(bad+' failing');process.exit(bad?1:0)})();
