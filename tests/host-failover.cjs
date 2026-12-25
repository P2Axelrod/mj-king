// Run from repository root with Node 22+. No public relays or dependencies.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('game.js','utf8').split('const $=s=>document.querySelector')[0]
 .replace(/const routes=.*;/,'const routes=[];');
const factory=new Function('BroadcastChannel',fs.readFileSync('ranks.js','utf8')+'\nreturn '+source+'const ranks=createRanks();return {Session,botMove,verify};})();');
const pages=[],errors=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function add(i){
 const page={down:false};
 class Local extends BroadcastChannel{
  set onmessage(fn){super.onmessage=e=>{if(!page.down)fn(e)}}
  postMessage(data){if(!page.down)super.postMessage(data)}
 }
 const test=page.test=factory(Local);
 const r=test.r=await test.Session.create({name:'player'+i,room:i?pages[0].test.r.data.room:'',bots:false},
 {notice(){},save(){},change(r){if(r.failed)errors.push(r.failed)}});
 pages.push(page);await r.start();
}
const seat=i=>pages[i].test.r;
async function wait(predicate){
 for(let n=0;n<800;n++){if(predicate())return;await sleep(10)}
 throw Error('Timed out: '+predicate)
}
async function play(h){
 const host=seat(h),g=host.s.game,n=g.ops.length,i=g.turn;
 await wait(()=>seat(i).v.game.n===n);
 await seat(i).action('move',pages[h].test.botMove(g));
 await wait(()=>g.ops.length>n);
}
(async()=>{try{
 for(let i=0;i<4;i++){
   await add(i);
   await wait(()=>seat(i).v?.me===i);
   if(i)seat(i).action('ready',true);
 }
 await wait(()=>seat(0).v.seats.every(p=>p?.ready));
 await seat(0).action('start');
 await wait(()=>pages.every(p=>p.test.r.v.phase==='game'));
 for(let n=0;n<4;n++)await play(0);
 await wait(()=>pages.every(p=>p.test.r.v.game.n===4));
 const moves=structuredClone(seat(0).s.game.ops);
 pages[0].down=true;
 if(process.env.REAL_TIME){
   await sleep(20500);
 }else{
   seat(0).last.clear();
   pages[3].down=true;
   for(let i=1;i<4;i++)seat(i).lastHost=Date.now()-20000;
   seat(1).status();
   await sleep(350);
   assert(!seat(1).host);
   pages[3].down=false;
 }
 assert(seat(0).paused);
 await wait(()=>pages.slice(1).every(p=>p.test.r.v.owner===1));
 assert.deepEqual(seat(1).s.game.ops.slice(0,4),moves);
 console.log('Takeover OK');
 while(seat(1).s.phase==='game'){
   const g=seat(1).s.game;
   if(g.turn===0){
     const n=g.ops.length;
     await wait(()=>g.ops.length>n);
     console.log('Offline move OK');break;
   }
   await play(1);
 }
 pages[0].down=false;
 seat(1).announce();
 await wait(()=>!seat(0).host&&seat(0).v.owner===1&&seat(1).s.seats[0].online);
 for(let n=0;n<300&&seat(1).s.phase==='game';n++)await play(1);
 await wait(()=>pages.every(p=>p.test.r.v.phase==='over'));
 for(let i=0;i<4;i++){
   const r=seat(i);
   assert.equal((await pages[i].test.verify(r.v,r.data.receipt)).ok,true);
   if(i!==1)r.action('ready',true);
 }
 console.log('Return and verification OK');
 await wait(()=>seat(1).v.seats.every(p=>p?.ready));
 await seat(1).action('start');
 await wait(()=>pages.every(p=>p.test.r.v.phase==='game'&&p.test.r.v.round===2));
 assert.deepEqual(errors,[]);
 console.log('Next round OK');
}finally{
 for(const p of pages)p.test.r.stop();
}})();
