// fake Google: OAuth + Tasks. Returns {port, tasks, lists, state}
const http=require('http'),crypto=require('crypto');
module.exports=()=>new Promise(res=>{
 const T=new Map(),L=new Map([['L1','My Tasks']]),S={mode:'',log:[],codes:new Map(),refresh:'R1',n:0,access:'A0',pageSize:100};
 const add=(o,list='L1')=>{const id='t'+(++S.n);T.set(id,{id,list,title:'',status:'needsAction',...o});return id};
 const srv=http.createServer(async(q,a)=>{let b='';for await(const c of q)b+=c;const u=new URL(q.url,'http://x');const out=(c,o)=>{a.writeHead(c,{'content-type':'application/json'});a.end(o===undefined?'':JSON.stringify(o))};
  if(u.pathname==='/auth'){const p=u.searchParams;S.auth=Object.fromEntries(p);const code='c'+(++S.n);S.codes.set(code,p.get('code_challenge'));const r=p.get('redirect_uri');
    await fetch(r+'/?state=WRONG&code=evil').then(x=>S.wrong=x.status);await fetch(r+'/?'+(S.mode==='deny'?'error=access_denied':'code='+code)+'&state='+p.get('state'));return out(200,{})}
  if(u.pathname==='/token'){const p=new URLSearchParams(b);if(p.get('client_secret')!=='sec')return out(401,{error:'invalid_client'});
    if(p.get('grant_type')==='authorization_code'){const c=S.codes.get(p.get('code'));if(!c||crypto.createHash('sha256').update(p.get('code_verifier')).digest('base64url')!==c)return out(400,{error:'invalid_grant'});S.revoked=false}
    else if(S.revoked||p.get('refresh_token')!==S.refresh)return out(400,{error:'invalid_grant'});
    S.access='A'+(++S.n);return out(200,{access_token:S.access,expires_in:3600,refresh_token:S.refresh,scope:'https://www.googleapis.com/auth/tasks'})}
  if(u.pathname==='/revoke'){S.revoked=true;return out(200,{})}
  if(q.headers.authorization!=='Bearer '+S.access)return out(401,{});
  if(S.mode==='busy')return out(503,{});if(S.mode==='apioff')return out(403,{error:{details:[{reason:'SERVICE_DISABLED'}]}});
  const p=u.pathname.replace('/tasks/v1','');S.log.push(q.method+' '+p);const body=b?JSON.parse(b):{};
  if(p==='/users/@me/lists'){if(q.method==='POST'){const id='L'+(L.size+1);L.set(id,body.title);return out(200,{id,title:body.title})}return out(200,{items:[...L].map(([id,title])=>({id,title}))})}
  const lp=p.match(/^\/users\/@me\/lists\/([^/]+)$/);if(lp){if(!L.has(lp[1]))return out(404,{});if(q.method==='PATCH')L.set(lp[1],body.title);return out(200,{id:lp[1],title:L.get(lp[1])})}
  const mv=p.match(/^\/lists\/([^/]+)\/tasks\/([^/]+)\/move$/);if(mv){const t=T.get(mv[2]);if(!t)return out(404,{});if(t.repeating)return out(400,{});t.list=u.searchParams.get('destinationTasklist');return out(200,t)}
  const m=p.match(/^\/lists\/([^/]+)\/tasks(?:\/(.+))?$/);if(!m||!L.has(m[1]))return out(404,{});
  const norm=t=>{t.title=(t.title??'').trim();if(t.notes==='')delete t.notes;if(t.due===null)delete t.due;if(t.status==='completed')t.completed??=new Date().toISOString();else delete t.completed;return t};
  if(!m[2]){if(q.method==='POST'){if(S.mode==='slowpost')await new Promise(r=>setTimeout(r,2500));const id=add(body,m[1]);if(S.mode==='crash'){S.mode='';return out(503,{})}return out(200,norm(T.get(id)))}
    const all=[...T.values()].filter(t=>t.list===m[1]&&!t.deleted&&t.status!=='completed'),i=+(u.searchParams.get('pageToken')||0);return out(200,{items:all.slice(i,i+S.pageSize),...(i+S.pageSize<all.length?{nextPageToken:String(i+S.pageSize)}:{})})}
  const t=T.get(m[2]);if(!t||t.list!==m[1])return out(404,{});
  if(q.method==='DELETE'){t.deleted=true;return out(204)}
  if(q.method==='PATCH'){Object.assign(t,body);norm(t)}return out(200,t)});
 srv.listen(0,'127.0.0.1',()=>res({port:srv.address().port,T,L,S,add,srv}))});
module.exports.patch=(src,port)=>{const g='http://127.0.0.1:'+port;const r=(a,b)=>{if(!src.includes(a))throw Error(a);src=src.replace(a,()=>b)};
 r('https://tasks.googleapis.com/tasks/v1',g+'/tasks/v1');r('https://accounts.google.com/o/oauth2/v2/auth',g+'/auth');r('https://oauth2.googleapis.com/token',g+'/token');r('https://oauth2.googleapis.com/revoke',g+'/revoke');
 src=src.replace(/const openUrl = .*\n/,()=>'const openUrl = u => fetch(u).catch(()=>{});\n');src=src.replace('os.homedir()',()=>'process.env.JOT_HOME');return src};
