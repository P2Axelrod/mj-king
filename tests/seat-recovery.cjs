// Run from repository root with Playwright installed. Use local channels only.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 const base='https://localhost/mj-king/test/',pages=[],ctx=[],errors=[];
 const wait=(i,expr)=>pages[i].waitForFunction('window.T && ('+expr+')',null,{timeout:10000});
 const read=(i,expr)=>pages[i].evaluate(expr);
 const click=(i,name)=>pages[i].locator('[data-do="'+name+'"]').first().click({timeout:3500});
 async function open(i,url=base){
   const p=pages[i]=await ctx[i].newPage();
   p.on('pageerror',e=>{errors.push(e.message);console.error(i,e.message)});
   await p.goto(url);
   await wait(i,'T.r||document.querySelector("#nickname")');
   if(await p.locator('select#nickname').count())await p.selectOption('#nickname',['xxd','pxb','lyt','zsc'][i]);
   return p;
 }
 try{
   for(let i=0;i<4;i++){
     const c=ctx[i]=await browser.newContext({viewport:{width:390,height:820}});
     await c.route('**/*',route=>{
       const file=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
       if(file==='game.js')return route.fulfill({contentType:'application/javascript',
        body:fs.readFileSync(file,'utf8').replace(/const routes=.*;/,'const routes=[];')
        .replace('async message(id,x){','async message(id,x){if(window.dropState&&x.t==="state")return;')
        .replace('bootArt();','window.T={get r(){return room},get a(){return active},listSeats,transaction,tableURL};bootArt();')});
       if(['style.css','index.html','ranks.js'].includes(file))return route.fulfill({path:file});
       return route.abort();
     });
     await c.exposeFunction('publish',msg=>{for(const p of pages)if(p&&!p.isClosed())
       p.evaluate(m=>window.bus?.onmessage?.({data:m}),msg).catch(()=>{})});
     await c.addInitScript(()=>{
       window.RTCPeerConnection=undefined;
       window.BroadcastChannel=class{
         constructor(){window.bus=this}
         postMessage(msg){window.publish(msg)}
         close(){if(window.bus===this)window.bus=null}
       };
     });
   }
   await open(0);await click(0,'create');await wait(0,'T.a?.saved');
   const link=await read(0,'T.tableURL(T.r.data.room)');
   assert(link.startsWith(base+'#room='));
   for(let i=1;i<4;i++){
     await open(i,link);
     if(i<=2)await read(i,'window.dropState=true');
     await click(i,'accept');
     if(i===1){
       await wait(0,'T.r.v.seats[1]?.online');
       await read(i,'T.a.queue');
       const key=await read(i,'T.r.data.identity.pub');
       assert(await read(i,'!T.r.v&&T.a.saved'),'Seat must survive loss of the first state');
       await pages[i].close();
       await open(i,link);
       await wait(i,'T.r?.v?.me===1');
       assert.equal(await read(i,'T.r.data.identity.pub'),key);
       console.log('First state lost, original seat restored');
     }
     if(i===2){
       await wait(0,'T.r.v.seats[2]?.online');
       await click(i,'temporary');
       await read(i,'window.dropState=false');
       await wait(i,'!T.r&&document.querySelector("[data-do=resume]")');
       await click(i,'resume');
     }
     await wait(i,'T.a?.saved&&T.r.v');
     await click(i,'ready');
   }
   await wait(0,'T.r.v.seats.every(p=>p?.ready)');
   await click(0,'start');
   for(let i=0;i<4;i++){
     await wait(i,'T.r.v.phase==="game"');
     await read(i,'T.a.queue');
   }
   const actor=await read(0,'T.r.s.game.turn');
   await wait(actor,'!T.r.pending&&!T.r.lost&&!T.r.paused');
   assert(await read(actor,`(()=>{
     const board=document.querySelector('.board'),tiles=board.querySelectorAll('.hand [data-idx]');
     tiles[0].click();tiles[1].click();
     return board.isConnected&&tiles[0].isConnected&&!tiles[0].classList.contains('lifted')&&
       tiles[1].getAttribute('aria-pressed')==='true'&&board.querySelectorAll('.lifted').length===1&&
       !board.querySelector('[data-do=discard]').disabled&&board.querySelector('.turnHint').textContent.includes('已选');
   })()`));
   console.log('Selecting tiles preserved board and hand nodes');
   const pub=await read(0,'T.r.data.identity.pub');
   assert(await read(0,`T.transaction('readonly',s=>s.get(T.a.id)).then(x=>
     !x.key.extractable&&!x.privateKey.extractable&&!JSON.stringify(x).includes(T.r.data.room)&&
     !JSON.stringify(sessionStorage).includes(T.r.data.room))`));
   console.log('Encrypted backup and non-exportable keys OK');
   await pages[0].close();
   await wait(1,'T.r.v.owner!==0');
   await open(0);await click(0,'resume');
   await wait(0,'T.r?.v?.me===0&&!T.r.host&&!T.r.lost');
   assert.equal(await read(0,'T.r.data.identity.pub'),pub);
   console.log('Former host recovered via home');
   const guest=await read(0,'T.r.owner===3?2:3');
   const original=await read(guest,'T.r.data.identity.pub');
   await pages[guest].close();
   await open(guest,link);await wait(guest,'T.r?.v?.me==='+guest+'&&!T.r.lost');
   assert.equal(await read(guest,'T.r.data.identity.pub'),original);
   await pages[guest].reload();await wait(guest,'T.r?.v?.me==='+guest+'&&!T.r.lost');
   console.log('Guest invite and reload OK');
   const copy=await ctx[guest].newPage();await copy.goto(link);
   await copy.waitForFunction(()=>document.querySelector('#homeError')?.textContent.includes('另一个标签页'),null,{timeout:5000});
   await copy.close();console.log('Duplicate tab rejected');
   await click(guest,'exit');await click(guest,'temporary');await wait(guest,'!T.r&&document.querySelector("[data-do=resume]")');
   await click(guest,'resume');await wait(guest,'T.r&&!T.r.lost');
   console.log('Temporary leave OK');
   const h=await read(0,'T.r.owner');
   await click(h,'exit');await click(h,'quit');
   for(let i=0;i<4;i++){
     await wait(i,'!T.a');
     assert.equal(await read(i,"T.transaction('readonly',s=>s.count())"),0);
   }
   console.log('Disband cleared records');
   await pages[h].selectOption('#nickname',['xxd','pxb','lyt','zsc'][h]);await click(h,'create');await wait(h,'T.a?.saved');
   await click(h,'exit');await click(h,'temporary');
   await wait(h,'!T.a');
   await read(h,`T.transaction('readwrite',s=>{const q=s.openCursor();q.onsuccess=()=>q.result.update({...q.result.value,until:1})})`);
   await pages[h].reload();await wait(h,'document.querySelector("#nickname")');
   assert.equal(await read(h,"T.transaction('readonly',s=>s.count())"),0);
   console.log('Expiration OK');
   await pages[h].selectOption('#nickname',['xxd','pxb','lyt','zsc'][h]);await click(h,'create');await wait(h,'T.a?.saved');
   await click(h,'exit');await click(h,'temporary');await wait(h,'!T.a');
   await click(h,'removeSeat');await click(h,'erase');
   await wait(h,'!document.querySelector("[data-do=resume]")');
   assert.equal(await read(h,"T.transaction('readonly',s=>s.count())"),0);
   await pages[h].selectOption('#nickname',['xxd','pxb','lyt','zsc'][h]);await click(h,'create');await wait(h,'T.a?.saved');
   const invite=await read(h,'T.tableURL(T.r.data.room)');
   const visitor=(h+1)%4;
   await pages[visitor].close();await open(visitor,invite);await click(visitor,'accept');
   await wait(visitor,'T.a?.saved');
   await click(visitor,'exit');await click(visitor,'quit');await wait(visitor,'!T.a');
   assert.equal(await read(visitor,"T.transaction('readonly',s=>s.count())"),0);
   console.log('Manual removal and explicit guest exit OK');
   assert.deepEqual(errors,[]);
 }catch(e){
   for(const p of pages)if(p&&!p.isClosed())console.error(await p.evaluate(()=>[document.body.innerText.slice(-150),window.T?.a?.saved,window.T?.r?.failed]));
   throw e;
 }finally{await browser.close()}
})();
