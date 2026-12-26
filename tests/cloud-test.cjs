// Offline integration test. All HTTP requests, including GitHub, are mocked.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
 const p=await browser.newPage({viewport:{width:360,height:720}});
 const base='https://p2axelrod.github.io/mj-king/test/',repo='P2Axelrod/mj-king-data';
 const secret='simulated_credential_12345678',errors=[];
 let revoked=false,privateRepo=true,conflict=false,offline=false,records=[],writes=0,sha=0;
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url()),file=url.pathname.split('/').pop()||'index.html';
   if(url.hostname==='api.github.com'){
     const headers={'Access-Control-Allow-Origin':new URL(base).origin,'Access-Control-Allow-Methods':'GET, PUT, OPTIONS','Access-Control-Allow-Headers':'authorization,content-type'};
     const respond=(status,json)=>route.fulfill({status,headers,json});
     if(req.method()==='OPTIONS')return respond(200,{});
     assert.equal(req.headers().authorization,'Bearer '+secret);
     assert.equal(req.headers().referer,undefined);
     if(revoked)return respond(401,{});
     if(offline)return respond(503,{});
     if(url.pathname==='/repos/'+repo)return respond(200,{private:privateRepo,full_name:repo});
     if(url.pathname.endsWith('/scores-v1.json')){assert.equal(req.method(),'GET');const legacy=[['L'.repeat(22),[['xxd',-6,0],['pxb',6,1],['lyt',0,0],['zsc',0,0]]]];
       return respond(200,{type:'file',encoding:'base64',sha:'old',content:Buffer.from(JSON.stringify(legacy)).toString('base64')})}
     if(url.pathname.endsWith('/scores-v2.json')){assert.equal(req.method(),'GET');return respond(404,{})}
     assert.equal(url.pathname,'/repos/'+repo+'/contents/test/scores-v3.json');
     if(req.method()==='GET')return sha?respond(200,{type:'file',encoding:'base64',sha:String(sha),content:Buffer.from(JSON.stringify(records)).toString('base64')}):respond(404,{});
     const body=req.postDataJSON();
     assert.equal(body.sha,sha?String(sha):undefined);
     if(conflict){
       conflict=false;records.push(['C'.repeat(22),records[0][1]]);sha++;
       return respond(409,{});
     }
     const raw=Buffer.from(body.content,'base64').toString();
     assert(!raw.includes('NF-')&&!raw.includes(secret)&&!raw.includes('private_hand'));
     records=JSON.parse(raw);sha++;writes++;
     return respond(201,{});
   }
   if(file==='game.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8').replace('bootArt();','window.r=ranks;window.makeFile=makeInvitation;bootArt();')});
   if(['index.html','ranks.js','style.css'].includes(file))return route.fulfill({path:file});
   return route.abort();
 });
 const click=act=>p.locator('[data-do='+act+']').first().click({timeout:4000});
 const wait=expr=>p.waitForFunction('!r.status().busy&&('+expr+')',null,{timeout:5000});
 async function login(remember=false){
   await click('cloudOpen');await p.fill('#cloudKey',secret);
   assert.equal(await p.isChecked('#cloudRemember'),false);
   if(remember)await p.check('#cloudRemember');
   await click('cloudConnect');
   await wait('r.status().connected||r.status().warning');
 }
 const score=(mark,bonus=1)=>p.evaluate(([mark,bonus])=>r.settle({phase:'over',id:'NF-'+'x'.repeat(22),stamp:{id:mark.repeat(22)},seats:['xxd','pxb','lyt','zsc'].map(name=>({name})),game:{h:['private_hand'],out:{w:0,delta:[3*bonus,-bonus,-bonus,-bonus]}}}),[mark,bonus]);
 await p.goto(base);await p.waitForSelector('[data-do=rank]');
 await score('A');await p.reload();await click('rank');
 privateRepo=false;await login();assert.equal(writes,0);await wait('r.status().pending===1&&!r.status().connected');
 privateRepo=true;await login();await wait('r.status().rows?.length===4');assert.equal(writes,1);
 assert(!await p.evaluate(s=>(JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+document.body.innerHTML).includes(s),secret));
 conflict=true;await score('B');await wait('r.status().pending===0');assert.equal(records.length,3);
 offline=true;await score('D');await wait('r.status().warning&&r.status().pending===1');
 offline=false;await p.evaluate(()=>dispatchEvent(new Event('online')));await wait('r.status().pending===0');assert.equal(records.length,4);
 await p.evaluate(()=>localStorage.clear());await p.reload();await click('rank');await login();
 assert.equal(await p.evaluate(()=>r.status().rows[0].score),6);
 assert.equal(await p.evaluate(()=>r.snapshot().rows.length),0);
 assert.equal(await p.evaluate(()=>r.league().count),4);
 assert.equal(await p.evaluate(()=>r.league().totals.find(x=>x.name==='xxd').wins),55);
 await p.locator('[data-do=statistics][data-source=cloud]').click({timeout:3000});
 assert.equal(await p.locator('.statCard').count(),4);
 assert((await p.locator('.statCard').first().innerText()).includes('自摸'));
 const day=await p.locator('#statPeriod option').last().textContent();
 await p.locator('#statPeriod').selectOption({label:day});
 await p.locator('[data-do=statTab][data-i="1"]').click();
 assert.equal(await p.locator('.statCard').count(),4);
 await p.locator('#statPeriod').selectOption('');
 assert.equal(await p.locator('.statCard').count(),5);
 for(const width of [320,360,390,430]){
   await p.setViewportSize({width,height:740});
   assert(await p.locator('.modal').evaluate(el=>el.scrollWidth<=el.clientWidth));
 }
 await p.locator('#overlay [data-do=rank]').click();await wait('r.status().connected');
 await score('A');await wait('r.status().pending===0');assert.equal(writes,3);
 await click('cloudOff');await p.evaluate(()=>localStorage.clear());await p.reload();await click('rank');
 const slot='nf-cloud-session-v1-test';
 const saved=()=>p.waitForFunction(k=>!!sessionStorage.getItem(k),slot,{timeout:4000});
 const forgotten=async()=>{
   assert.equal(await p.evaluate(k=>sessionStorage.getItem(k),slot),null);
   assert.equal(await p.evaluate(()=>r.status().connected),false);
 };
 await login(true);await saved();
 assert(!await p.evaluate(s=>(JSON.stringify(sessionStorage)+JSON.stringify(localStorage)+makeFile('NF-'+'x'.repeat(22))).includes(s),secret));
 await p.reload();await wait('r.status().rows?.length===4');await click('rank');await wait('r.status().connected');
 assert.equal(await p.locator('[data-do=cloudOff]').innerText(),'断开并忘记');
 assert.equal(writes,3);
 await click('cloudOff');await p.reload();await click('rank');await forgotten();
 await login(true);await saved();revoked=true;await p.reload();await wait('r.status().warning');await forgotten();
 revoked=false;await click('rank');await login(true);await saved();
 await p.evaluate(()=>{const now=Date.now();Date.now=()=>now+43200001;window.dispatchEvent(new Event('focus'))});
 await forgotten();
 await p.reload();await click('rank');await login(true);await saved();
 await p.evaluate(k=>sessionStorage.setItem(k,'bad'),slot);await p.reload();
 await p.waitForFunction(k=>!sessionStorage.getItem(k),slot,{timeout:3000});await forgotten();
 await click('rank');
 console.log('Opt-in, ciphertext, invitation, reload, sign-out, 401, expiry and damaged session OK');
 await score('A',2);await login();await wait('r.status().warning.includes("不同结果")');assert.equal(writes,3);
 assert.deepEqual(errors,[]);
 console.log('Private-only, consent, redaction, optimistic retry, offline queue, recovery, duplicate and divergent rounds OK');
 }finally{await browser.close()}
})();
