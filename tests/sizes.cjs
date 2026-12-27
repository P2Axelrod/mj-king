// Run from repository root with Playwright installed. Use local channels only.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
async function run(size){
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
   for(let i=0;i<size;i++){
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
   await open(0);await click(0,'create');
   await pages[0].check('input[name=size][value="'+size+'"]');
   await pages[0].fill('#limit','1');await click(0,'openTable');await wait(0,'T.a?.saved');
   const link=await read(0,'T.tableURL(T.r.data.room)');
   assert.equal(await pages[0].locator('.slot').count(),size);
   for(let i=1;i<size;i++){
     assert(await pages[0].locator('[data-do=start]').isDisabled());
     await open(i,link);await click(i,'accept');await click(i,'ready');
   }
   await wait(0,'T.r.v.seats.every(p=>p?.ready)');await click(0,'start');
   for(let i=0;i<size;i++){
     await wait(i,'T.r.v.phase==="game"');
     assert.equal(await read(i,'T.r.v.game.left'),136-13*size-1);
     assert.equal(await pages[i].locator('.board .player').count(),size);
     assert.equal(await pages[i].locator('.board .wind').count(),size);
     assert.equal(await pages[i].locator('.board .river').count(),size);
     assert.equal(await pages[i].locator('#turnClock').count(),1);
   }
   if(process.env.SHOT)await pages[0].screenshot({path:'/tmp/seats'+size+'.png'});
   await read(0,'T.r.suspendTable()');
   // Several guests may promote themselves at the same time. Wait for agreement.
   await wait(1,'T.r.owner!==0');
   await read(0,'T.r.resumeTable()');
   for(let i=0;i<size;i++)await wait(i,'T.r.owner!==0&&!T.r.recovering&&T.r.v.seats.every(p=>p.online)');
   const newHost=await read(0,'T.r.owner');
   for(let i=0;i<size;i++){
     assert.equal(await read(i,'T.r.owner'),newHost);
     assert.equal(await read(i,'T.r.host'),i===newHost);
   }
   await read(newHost,'(()=>{const s=T.r.s;while(s.phase==="game"){if(!T.doMove(s,s.game.turn,T.botMove(s.game)))throw Error()}T.r.broadcast()})()');
   for(let i=0;i<size;i++){
     await wait(i,'T.r.v.phase==="over"&&document.querySelector(".kingBanner")');
     assert.deepEqual(await read(i,'T.r.v.match'),await read(newHost,'T.r.v.match'));
     assert.equal(await pages[i].locator('.report thead th').count(),size+1);
     assert.equal(await read(i,'T.r.v.scores.reduce((a,b)=>a+b)'),0);
     await wait(i,'document.querySelector("[data-do=audit]").textContent.includes("验牌通过")');
     await click(i,'audit');assert((await pages[i].innerText('.modal')).includes('起手发牌 · '+(size*13+1)+' 张'));
     await click(i,'close');await click(i,'hands');assert.equal(await pages[i].locator('.reviewSeat').count(),size);
   }
   assert.deepEqual(errors,[]);console.log(size,'seats: lobby, deal, host recovery, replay, reveal, report OK');
 }finally{await browser.close()}
}
(async()=>{for(const n of [2,3,4])await run(n)})();
