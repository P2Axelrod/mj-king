// Run from repository root with Playwright installed. Use local channels only.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 const base='https://localhost/mj-king/temp/',pages=[],ctx=[],errors=[];
 const wait=(i,expr)=>pages[i].waitForFunction('window.T && ('+expr+')',null,{timeout:10000});
 const read=(i,expr)=>pages[i].evaluate(expr);
 const click=(i,name)=>pages[i].locator('[data-do="'+name+'"]').first().click({timeout:3500});
 async function open(i,url=base){
   const p=pages[i]=await ctx[i].newPage();
   p.on('pageerror',e=>{errors.push(e.message);console.error(i,e.message)});
   await p.goto(url);
   await wait(i,'T.r||document.querySelector("#nickname")');
   if(await p.locator('input#nickname').count())await p.fill('#nickname',['阿龙','阿虎','阿凤','阿云'][i]);
   return p;
 }
 try{
   for(let i=0;i<4;i++){
     const c=ctx[i]=await browser.newContext({viewport:{width:390,height:820}});
     await c.route('**/*',route=>{
       const file=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
       if(file==='game.js')return route.fulfill({contentType:'application/javascript',
        body:fs.readFileSync(file,'utf8').replace(/const routes=.*;/,'const routes=[];')
        .replace('bootArt();','window.T={get r(){return room},get a(){return active},listSeats,transaction,tableURL,doMove,botMove};bootArt();')});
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
   await open(0);await click(0,'create');await pages[0].fill('#limit','1');await click(0,'openTable');await wait(0,'T.a?.saved');
   const link=await read(0,'T.tableURL(T.r.data.room)');
   assert(link.startsWith(base+'#room='));
   for(let i=1;i<4;i++){
     await open(i,link);
     if(i===1){
       await pages[i].fill('#nickname','阿龙');await click(i,'accept');
       await wait(i,'T.r?.rename');await pages[i].fill('#retryName','新昵称');await click(i,'pickName');
     }else await click(i,'accept');await wait(i,'T.a?.saved');
     await click(i,'ready');
   }
   await wait(0,'T.r.v.seats.every(p=>p?.ready)');
   await click(0,'start');
   for(let i=0;i<4;i++){
     await wait(i,'T.r.v.phase==="game"');
     await read(i,'T.a.queue');
   }
   const pub=await read(0,'T.r.data.identity.pub');
   assert(await read(0,`T.transaction('readonly',s=>s.get(T.a.id)).then(x=>
     !x.key.extractable&&!x.privateKey.extractable&&!JSON.stringify(x).includes(T.r.data.room)&&
     !JSON.stringify(sessionStorage).includes(T.r.data.room))`));
   console.log('Encrypted backup and non-exportable keys OK');
   // Simulate Android lifecycle events on four independent seats.
   const hide=i=>read(i,`Object.defineProperty(document,"hidden",{value:true,configurable:true});document.dispatchEvent(new Event("visibilitychange"));document.dispatchEvent(new Event("freeze"))`);
   const show=i=>read(i,`Object.defineProperty(document,"hidden",{value:false,configurable:true});document.dispatchEvent(new Event("resume"));document.dispatchEvent(new Event("visibilitychange"));window.dispatchEvent(new Event("focus"))`);
   const settled=async h=>{
     for(let i=0;i<4;i++)await wait(i,'T.r.owner==='+h+'&&!T.r.asleep&&!T.r.recovering&&!T.r.lost&&T.r.v.seats.every(p=>p.online)');
   };
   await hide(0);await pages[0].waitForTimeout(400);await show(0);await settled(0);
   console.log('Short app switch retained host');
   await hide(2);await wait(0,'!T.r.v.seats[2].online');
   assert(await read(2,'T.r.asleep&&!T.r.host&&!T.r.eligible'));
   await show(2);await settled(0);
   console.log('Sleeping guest stayed out of elections and rejoined');
   await Promise.all([0,1,2,3].map(hide));
   await pages[0].waitForTimeout(3300);
   await Promise.all([0,1,2,3].map(show));
   await settled(0);
   console.log('Simultaneous resume retained original host');
   await Promise.all([0,1,2].map(hide));
   await wait(3,'T.r.host&&T.r.owner===3');
   await Promise.all([0,1,2].map(show));
   await settled(3);
   assert.equal(await read(0,'T.r.data.identity.pub'),pub);
   const count=await read(3,'T.r.v.game.n');
   for(let i=0;i<3;i++)await wait(i,'T.r.v.game.n==='+count);
   console.log('Solo survivor and returning former host agree');
   await read(1,'window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}))');
   assert(await read(1,'T.r.asleep&&!T.r.stopped'));
   await read(1,'window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true}))');
   await settled(3);
   const actor=await read(3,'T.r.s.game.turn');
   const step=await read(3,'T.r.s.game.ops.length');
   await read(actor,'T.r.action("move",T.r.v.game.actions[0])');
   for(let i=0;i<4;i++)await wait(i,'T.r.v.game.n==='+ (step+1));
   console.log('First move after recovery applied once on all seats');
   await read(3,'(()=>{const s=T.r.s;while(s.phase==="game"){if(!T.doMove(s,s.game.turn,T.botMove(s.game)))throw Error()}T.r.broadcast()})()');
   for(let i=0;i<4;i++){
     await wait(i,'T.r.v.phase==="over"&&document.querySelector(".kingBanner")');
     assert.equal(await read(i,'T.r.v.match.limit'),1);
     assert.deepEqual(await read(i,'T.r.v.match'),await read(3,'T.r.v.match'));
     assert.equal(await pages[i].locator('[data-do=ready],[data-do=start]').count(),0);
   }
   console.log('All four report the same final after host change');
   assert.deepEqual(errors,[]);
   console.log('History restore retained seat');
 }catch(e){
   for(const p of pages)if(p&&!p.isClosed())console.error(await p.evaluate(()=>[document.body.innerText.slice(-150),window.T?.a?.saved,window.T?.r?.failed]));
   throw e;
 }finally{await browser.close()}
})();
