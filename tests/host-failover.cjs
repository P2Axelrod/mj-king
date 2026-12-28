// Run from repository root with Node 22+. No public relays or dependencies.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('game.js','utf8').split('const $=s=>document.querySelector')[0]
 .replace(/const routes=.*;/,'const routes=[];');
const factory=new Function('BroadcastChannel',fs.readFileSync('ranks.js','utf8')+'\nreturn '+source+'const ranks=createRanks();return {ranks,Session,botMove,verify,newTable,freshDeck,options,waitingForPlayer,setPresence,graceLeft,localBackup,look,doMove};})();');
const pages=[],errors=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function add(i,saved=null){
 const page={down:false};
 class Local extends BroadcastChannel{
  set onmessage(fn){super.onmessage=e=>{if(!page.down)fn(e)}}
  postMessage(data){if(!page.down)super.postMessage(data)}
 }
 const test=page.test=factory(Local);
 const hooks={notice(){},save(){},change(r){if(r.failed)errors.push(r.failed)}};
 const r=test.r=saved?new test.Session(saved,hooks):await test.Session.create(
   {name:['xxd','pxb','lyt','zsc'][i],room:i?pages[0].test.r.data.room:'',bots:false},hooks);
 pages[i]=page;await r.start();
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
async function deal(){
 for(let i=0;i<4;i++){
   await add(i);
   await wait(()=>seat(i).v?.me===i);
   if(i)seat(i).action('ready',true);
 }
 await wait(()=>seat(0).v.seats.every(p=>p?.ready));
 await seat(0).action('start');
 await wait(()=>pages.every(p=>p.test.r.v.phase==='game'));
}
function suspend(i){
 const r=seat(i);r.stop();return structuredClone(r.data);
}
function reset(){
 for(const p of pages)p.test.r.stop();
 pages.length=0;
}
async function solo(){
 await deal();
 const remaining=3;
 const saved=[0,1,2].map(suspend);
 const last=seat(remaining).lastHost;
 await wait(()=>seat(remaining).host);
 const elapsed=Date.now()-last;
 assert(elapsed>=3000&&elapsed<3500,'takeover took '+elapsed);
 console.log('Solo takeover after',elapsed,'ms');
 const r=seat(remaining);
 assert.equal(r.owner,remaining);
 assert.equal(r.s.seats.filter(p=>p.online).length,1);
 const q=r.s.game;
 const n=q.ops.length;
 if(q.turn===remaining)await play(remaining);
 else {
   assert(r.v.waiting);
   await sleep(1200);
   assert.equal(q.ops.length,n,'no immediate takeover discard');
 }
 assert(r.s.seats[0].autoAt>=last+30000,'the former host also has time to return');
 for(let i=0;i<3;i++)await add(i,saved[i]);
 await wait(()=>pages.every(p=>p.test.r.v.owner===remaining)&&r.s.seats.every(p=>p.online));
 await wait(()=>pages.every(p=>p.test.r.v.game.n===r.s.game.ops.length));
 assert(r.s.seats.every(p=>p.autoAt===undefined));
 console.log('All restored, including old host');
 for(let n=0;n<300&&r.s.phase==='game';n++)await play(remaining);
 await wait(()=>pages.every(p=>p.test.r.v.phase==='over'));
 for(let i=0;i<4;i++){
   const player=seat(i);
   assert.equal(pages[i].test.ranks.league().count,1);
   assert.equal((await pages[i].test.verify(player.v,player.data.receipt)).ok,true);
   if(i!==remaining)player.action('ready',true);
 }
 console.log('Verification OK');
 await wait(()=>r.v.seats.every(p=>p?.ready));
 await r.action('start');
 await wait(()=>pages.every(p=>p.test.r.v.phase==='game'&&p.test.r.v.round===2));
 console.log('Next round OK');
 reset();
}
async function simultaneous(){
 await deal();
 suspend(0);
 for(let i=1;i<=3;i++){
   seat(i).lastHost=Date.now()-3001;
   seat(i).campaign();
 }
 await wait(()=>pages.slice(1).every(p=>p.test.r.v.owner===1));
 await wait(()=>seat(1).s.seats.slice(1).every(p=>p.online));
 assert.equal(pages.slice(1).filter(p=>p.test.r.host).length,1);
 console.log('Concurrent elections converged');
 suspend(1);seat(2).lastHost=Date.now()-3001;seat(2).status();
 await wait(()=>seat(2).host&&seat(3).owner===2);
 console.log('Second takeover OK');
 reset();
}
async function partition(){
 await deal();
 // Keep all four sessions running but separate 0+1 from 2+3.
 const before=seat(0).s.game.ops.length;
 for(let i=0;i<4;i++){
   const r=seat(i),send=r.net.send.bind(r.net);
   r.net.send=(id,msg)=>{
     const j=pages.findIndex(p=>p.test.r.data.identity.pub===id);
     if(j>=0&&Math.floor(i/2)!==Math.floor(j/2))return Promise.resolve();
     return send(id,msg);
   };
   pages[i].restore=()=>{r.net.send=send};
 }
 await wait(()=>seat(0).s.seats.slice(2).every(p=>!p.online)&&
   pages.slice(2).every(p=>p.test.r.owner>=2&&p.test.r.owner===seat(2).owner));
 const h=seat(2).owner;
 await wait(()=>seat(h).s.seats.slice(2).every(p=>p.online));
 assert.equal(pages.filter(p=>p.test.r.host).length,2);
 const turn=seat(0).s.game.turn;
 const playing=turn<2?0:h;
 if(seat(playing).s.game.ops.length===before)await play(playing);
 const expected=structuredClone(seat(playing).s.game.ops[0]);
 for(const p of pages)p.restore();
 await wait(()=>pages.every(p=>p.test.r.owner===playing)&&seat(playing).s.seats.every(p=>p.online));
 await wait(()=>pages.every(p=>p.test.r.v.rev===seat(playing).s.rev));
 assert.equal(pages.filter(p=>p.test.r.host).length,1);
 for(const p of pages){
   assert.deepEqual(p.test.r.snapshot.game.ops,seat(playing).s.game.ops);
   assert.deepEqual(p.test.r.snapshot.game.ops[0],expected);
 }
 console.log('2+2 partition healed with matching histories');
 reset();
}
async function resumeClaim(){
 // Find an actual claim in a shuffled round, then suspend its owner.
 for(let tries=0;tries<5;tries++){
   await deal();
   const r=seat(0),t=pages[0].test,q=r.s.game;
   for(let step=0;step<100&&!q.out;step++){
     if(q.stage==='ask'&&q.turn!==0){
       const i=q.turn,n=q.ops.length;
       await wait(()=>seat(i).v.game.n===n);
       const saved=suspend(i);
       r.last.set(r.s.seats[i].id,Date.now()-3001);r.status();
       await wait(()=>r.paused);
       await sleep(1100);
       assert.equal(q.ops.length,n);
       await add(i,saved);
       await wait(()=>!r.paused&&!seat(i).lost&&seat(i).v.seats[i].online);
       const choice=seat(i).v.game.actions[0];
       assert(['p','h','k'].includes(choice[0]));
       seat(i).action('move',choice);
       await wait(()=>q.ops.length>n);
       assert.deepEqual(q.ops[n],[i,...choice]);
       console.log('Reconnected player made original claim');
       reset();return;
     }
     const a=t.options(q,q.turn).find(a=>{
       if(a[0]!=='d')return false;
       const b=structuredClone(r.s);
       return t.doMove(b,q.turn,a)&&b.game.stage==='ask'&&b.game.turn!==0;
     });
     if(a){
       const n=q.ops.length,i=q.turn;
       await wait(()=>seat(i).v.game.n===n);
       await seat(i).action('move',a);
       await wait(()=>q.ops.length>n);
     }else await play(0);
   }
   reset();
 }
 throw Error('No guest claim found');
}
async function offlineChoices(){
 const t=factory(BroadcastChannel);
 // Exercise synthetic hands without altering a live game's verification trail.
 const plain=[0,1,2,3,4,5,10,11,17,20,22,23,30,32];
 const winning=[0,0,0,1,1,1,2,2,2,3,3,3,8];
 const choices={p:[8,8,...plain.slice(0,11)],k:[8,8,8,...plain.slice(0,10)],
   h:winning,w:[...winning,8],a:[8,8,8,8,...plain.slice(0,10)],b:[8,...plain.slice(0,10)],d:plain};
 for(const [kind,hand] of Object.entries(choices)){
   const q=t.newTable(t.freshDeck(),0);
   q.turn=1;q.h[1]=hand;
   if(['p','k','h'].includes(kind)){
     q.stage='ask';q.picked=false;q.last=[0,8];q.r[0]=[8];q.claim={waiting:[],wins:[]};
   }
   if(kind==='b')q.m[1]=[{k:'p',t:8,from:0}];
   const s={game:q,phase:'game',startScores:[0,0,0,0],seats:[0,1,2,3].map(i=>({online:i!==1}))};
   const r=new t.Session({state:s},{change(r){if(r.failed)errors.push(r.failed)}});
   r.broadcast=()=>{};
   assert(t.options(q,1).some(a=>a[0]===kind),kind);
   assert.equal(t.waitingForPlayer(s),kind!=='d',kind);
   const p=s.seats[1];
   t.setPresence(p,false);
   const deadline=p.autoAt;
   assert(t.graceLeft(s)>29000&&t.graceLeft(s)<=30000);
   t.setPresence(p,false);
   assert.equal(p.autoAt,deadline);
   const copy=t.localBackup(structuredClone(s),deadline-12000);
   t.setPresence(copy.seats[1],false);
   assert(t.graceLeft(copy)>11000&&t.graceLeft(copy)<=12000,'preserve remaining delay on migration');
   if(kind==='d'){
     r.bot();
     await sleep(1050);
     assert.equal(q.ops.length,0);
     t.setPresence(p,true);r.bot();
     assert.equal(t.graceLeft(s),0);
     t.setPresence(p,false);
     assert(p.autoAt>deadline,'new disconnect starts a fresh window');
   }
   // Simulate expiry. Even then a human's special choices must wait.
   p.autoAt=Date.now()-1;
   r.bot();
   if(kind==='d'){
     await wait(()=>q.ops.length>0);
     assert.deepEqual(q.ops[0],[1,'d',32]);
   }else{
     assert.equal(r.botTimer,undefined);
     assert.equal(q.ops.length,0);
   }
   s.seats[1].online=true;
   assert(!t.waitingForPlayer(s));
   r.stop();
 }
 console.log('Ordinary discard OK, all six offline choices preserved');
}
(async()=>{try{
 await solo();
 await simultaneous();
 await partition();
 await resumeClaim();
 await offlineChoices();
 assert.deepEqual(errors,[]);
}finally{reset()}})();
