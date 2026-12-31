import tests from '/blackbox/promises.js';const i=+new URLSearchParams(location.search).get('i'),[name,f]=tests[i];
setTimeout(async()=>{let r;try{await Promise.race([f(),new Promise((_,n)=>setTimeout(()=>n(Error('test took over 45 s')),45000))]);r='pass  '+name}catch(e){r='FAIL  '+name+'  ('+e.message.slice(0,420)+')'}parent.postMessage([i,r],'*')},700);
