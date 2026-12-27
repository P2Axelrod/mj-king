const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('ranks.js','utf8');
function device(){
 const m=new Map();
 const store={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size}};
 return new Function('localStorage',src+';return createRanks')(store);
}
const create=device(),another=device(),names=['xxd','pxb','lyt','zsc'];
let r=create();
function base(r){return Object.fromEntries(r.league().totals.map(p=>[p.name,[p.points,p.matches,p.wins]]))}
const start={xxd:[55,5,51],pxb:[40,5,49],lyt:[34,4,45],zsc:[51,6,48]};
assert.deepEqual(base(r),start);
function play(i,d,r,options={}){
 const offset=i%4,seat=j=>(j+offset)%4;
 const s={stamp:{id:String(i).padStart(22,'x')},endedAt:1700000000000+i*60000,id:'room'+Math.floor(i/3),phase:'over',
 seats:names.map((_,j)=>({name:names[seat(j)]})),game:{m:[[],[],[],[]],out:{w:d.some(Boolean)?0:-1,delta:names.map((_,j)=>d[seat(j)])}},...options};
 r.settle(s);return s.leagueRound;
}
const draw=[0,0,0,0];
play(10,draw,r,{bots:true});assert.equal(r.league().count,0);
const first=play(1,[3,1,-4,0],r);r.observeRound(first);
assert.equal(base(r).xxd[2],52);assert.equal(base(r).pxb[2],50);assert.equal(r.league().count,1);
const guest=another();guest.observeRound(first);guest.observeRound(first);
for(let i=2;i<8;i++){r=create();guest.observeRound(play(i,draw,r))}
assert.equal(r.league().count,7);assert.equal(base(r).xxd[0],55);
const last=play(8,draw,guest);r.observeRound(last);r.observeRound(last);
assert.deepEqual(base(r),base(guest));
assert.deepEqual(base(r),{xxd:[60,6,52],pxb:[43,5,50],lyt:[34,4,45],zsc:[52,6,48]});
assert.equal(r.league().count,0);
play(9,draw,r);assert.equal(r.league().count,1);
for(let i=10;i<=16;i++)play(i,draw,r);
assert.equal(r.league().completed.length,2);
assert.deepEqual(r.league().completed[1].map(x=>x.award),[5,5,5,5]);
assert.equal(base(r).lyt[1],5);
function tie(a,b){
 const t=device()();play(2,b,t);play(1,a,t);
 for(let i=3;i<=8;i++)play(i,draw,t);
 return t.league().completed[0];
}
assert.equal(tie([2,4,-5,-1],[2,0,-2,0])[0].name,'xxd');
assert.equal(tie([2,3,-4,-1],[2,1,-3,0])[0].name,'pxb');
assert.deepEqual(tie([2,2,-3,-1],[2,2,-4,0]).map(x=>x.rank),[1,1,3,4]);
console.log('Opening table, positive net, all ties, cross-room, takeover, replay, 7/8/9/16 and draws OK');

// Opening points belong to December 2026 only. Midnight is UTC+8.
const yearEnd=Date.parse('2026-12-31T16:00:00Z'),dec=yearEnd-1;
const make=device(),club=make();
const points=m=>Object.fromEntries(m.rows.map(p=>[p.name,p.points]));
assert.deepEqual(points(club.league(dec).monthly),{xxd:55,zsc:51,pxb:40,lyt:34});
assert.deepEqual(club.league(dec).champions,[]);
assert.deepEqual(club.league(yearEnd).champions[0].leaders,['xxd']);
assert.deepEqual(club.league(yearEnd).monthly.leaders,[]);
for(let i=1;i<=15;i++)play(i,[-4,1,0,3],club,{endedAt:yearEnd-16+i});
assert.deepEqual(points(club.league(dec).monthly),{xxd:55,zsc:56,pxb:43,lyt:35});
assert.equal(base(club).zsc[0],56);
const janFirst=play(16,[-4,1,0,3],club,{endedAt:yearEnd});
club.observeRound(janFirst);
const january=make().league(yearEnd);
assert.equal(january.champions.length,1);
assert.deepEqual(january.champions[0].leaders,['zsc']);
assert.deepEqual(points(january.monthly),{xxd:0,zsc:5,pxb:3,lyt:1});
for(let i=17;i<=24;i++)play(i,[-4,3,0,1],club,{endedAt:yearEnd+i});
const april=club.league(Date.parse('2027-04-03T00:00Z'));
assert.deepEqual(april.champions.map(m=>m.key),['2027-01','2026-12']);
assert.deepEqual(april.champions[0].leaders,['pxb','zsc']);
assert.equal(april.champions[0].rows[0].points,8);
assert.equal(april.monthly.sets,0);
assert.deepEqual(points(april.monthly),{xxd:0,zsc:0,pxb:0,lyt:0});
console.log('December baseline, Shanghai midnight, replay, ties, empty months and archive OK');
