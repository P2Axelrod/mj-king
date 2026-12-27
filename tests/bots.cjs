// Run node tests/bots.cjs at the project root. Offline, no public relays.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('game.js','utf8').split('const $=s=>document.querySelector')[0]
 .replace(/const routes=.*;/,'const routes=[];')
 .replace("game.stage==='ask'?640:850","8");
const factory=new Function('BroadcastChannel',fs.readFileSync('ranks.js','utf8')+';return '+source+
 'return {Session,botMove,verify,newTable,freshDeck,options,initialRoom,distanceCalculator,count,step};})();');
const {newTable,botMove,freshDeck,initialRoom,options,distanceCalculator,count}=factory(BroadcastChannel);
const tiles=s=>s.split(' ').flatMap(g=>[...g.slice(0,-1)].map(n=>9*'mpsz'.indexOf(g.at(-1))+Number(n)-1));
const dist=distanceCalculator();
for(const [s,n] of [['11122233344455m',-1],['1112223334445m',0],['1122m 113344p 779s',0],
 ['19m 19p 19s 1234567z',0],['19m 19p 19s 12345677z',-1],['111122m 44p 668899s',-1],
 ['123456m 123s 67p 33z',0],['123456m 123s 67p 34z',1]]){
 assert.equal(dist(count(tiles(s)),0),n,s);
}
assert.equal(dist(count(tiles('123m 123s 67p 33z')),1),0);
assert.throws(()=>initialRoom('a','test',false,2,3,['x']));
assert.throws(()=>initialRoom('a','test',false,2,3,['easy','easy']));
for(const size of [2,3,4])for(let n=0;n<size;n++){
 const s=initialRoom('a','阿榕',n===size-1,1,size,['normal','hard','easy'].slice(0,n));
 assert.equal(s.seats.filter(p=>p?.bot).length,n);
 assert.equal(new Set(s.seats.filter(Boolean).map(p=>p.name)).size,n+1);
}
const q=newTable(freshDeck(),0);q.ops=[[0,'d',21]];
q.h[0]=tiles('123456m 123s 67p 33z 7z');
for(const level of ['normal','hard']){
 const choice=botMove(q,level);
 assert.deepEqual(choice,['d',33]);
 const other=structuredClone(q);
 other.h[1].fill(33);other.deck.reverse();other.h[2].fill(12);
 assert.deepEqual(botMove(other,level),choice);
}
// 同一手牌：简单看搭子，普通选进张，困难领先时在尾局更重视防守。
const late=structuredClone(q);
late.h[0]=tiles('123m 123p 123s 44z 5m 6p 7s');
late.lo=124;late.r=[[],[0],[0],[0]];
assert.deepEqual(botMove(late,'easy'),['d',14]);
assert.deepEqual(botMove(late,'normal'),['d',4]);
assert.deepEqual(botMove(late,'hard',[50,0,-10,-40]),['d',0]);
assert.deepEqual(botMove(late,'hard',[-50,0,10,40]),['d',4]);
q.h[0]=tiles('123m 123s 555z 33p 45m 6m');
for(const level of ['easy','normal','hard'])assert.deepEqual(botMove(q,level),['w']);
console.log('Robot slots, names, distances, waits, hidden information and legal wins OK');

const pages=[],errors=[];
async function add(i,size,levels){
 const api=factory(BroadcastChannel);
 const room=await api.Session.create({name:['甲一','乙二','丙三'][i],room:i?pages[0].room.data.room:'',bots:false,size,levels,limit:2},
 {notice(){},save(){},change(r){if(r.failed)errors.push(r.failed)}});
 pages.push({room,api});
 await room.start();await wait(()=>room.v?.me===i);
}
const wait=async pred=>{
 for(let n=0;n<1800;n++){
   assert.deepEqual(errors,[]);
   if(pred())return;
   await new Promise(resolve=>setTimeout(resolve,8));
 }
 throw Error('Timed out: '+pred);
};
async function play(size,levels,transfer){
 const humans=size-levels.length;
 for(let i=0;i<humans;i++)await add(i,size,levels);
 let host=pages[0].room;
 for(let round=1;round<=2;round++){
   for(const {room} of pages)if(!room.host)room.action('ready',true);
   await wait(()=>host.v.seats.every(p=>p?.ready));
   assert.equal(host.guests.length,humans-1);
   await host.action('start');await wait(()=>pages.every(p=>p.room.v.phase==='game'));
   if(transfer&&round===1){
     host.suspendTable();
     await wait(()=>pages[1].room.host);
     host.resumeTable();host=pages[1].room;
     await wait(()=>pages.every(({room})=>room.owner===1&&!room.recovering&&room.v.seats.every(p=>p.online)));
   }
   assert.deepEqual(host.v.seats.filter(p=>p.bot).map(p=>p.bot),levels);
   const s=host.s,g=s.game;
   while(!g.out){
     const i=g.turn,n=g.ops.length;
     if(!s.seats[i].bot){
       const r=pages[i].room;
       await wait(()=>r.v.game?.n===n&&!r.pending);
       await r.action('move',botMove(g));
     }
     await wait(()=>g.ops.length>n);
     assert(g.ops.length<500);
   }
   await wait(()=>pages.every(p=>p.room.v.phase==='over'&&!p.room.pending));
   for(const {room,api} of pages){
     const audit=await api.verify(room.v,room.data.receipt);
     assert(audit.ok,audit.why);
     assert.equal(room.v.match.played,round);
     assert.equal(room.v.match.rows.length,size);
     assert.equal(room.v.scores.reduce((a,b)=>a+b),0);
     assert(room.v.seats.every(p=>!p.bot||p.ready&&p.online));
     assert.deepEqual(room.v.match,host.s.match);
   }
 }
 console.log(humans,'humans +',levels,'two rounds, recovery, verification and scoring OK');
}
(async()=>{
 for(const args of [[4,['normal','hard'],true],[3,['easy'],false],[4,['hard'],false]]){
   try{await play(...args)}finally{for(const p of pages)p.room.stop();pages.length=0}
 }
})();
