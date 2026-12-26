const assert=require('node:assert/strict'),fs=require('node:fs');
const db=new Map(),store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
const make=new Function('localStorage',fs.readFileSync('ranks.js','utf8')+';return createRanks')(store);
const ranks=make(),key='nanfeng/rank/v1';
const game=()=>({id:'NF-'+'R'.repeat(22),stamp:{id:'S'.repeat(22)},phase:'over',
 seats:['东','南','西','北'].map(name=>({name})),game:{out:{delta:[-6,2,4,0],wins:[{i:1},{i:2}],w:1}}});
const before=game();
db.set(key,JSON.stringify({ids:[before.id+'/'+before.stamp.id],rows:[{name:'东',games:1,score:-6,wins:0}]}));
ranks.settle(before);
assert.equal(ranks.snapshot().rows[0].games,1);
function play(mark,extra={}){const s=game();s.stamp.id=mark.repeat(22);ranks.settle({...s,...extra})}
play('T');play('T');play('U',{bots:true});play('V',{phase:'game'});
assert.equal(ranks.snapshot().rows.length,4);
assert.equal(ranks.snapshot().rows.find(p=>p.name==='东').games,2);
assert.equal(ranks.snapshot().rows.filter(p=>p.wins===1).length,2);
assert.equal(make().snapshot().rows.length,4);
ranks.clear();play('T');assert.equal(ranks.snapshot().rows.length,0);
console.log('Legacy scores, deduplication, multi-win, practice, reload and clear OK');
const timed=new Function('localStorage','Date',fs.readFileSync('ranks.js','utf8')+';return createRanks()')(store,class extends Date{static now(){return now}});
let now=Date.parse('2026-12-31T15:59:00Z');
function result(id,out,m=[[],[],[],[]]){
 const s=game();s.stamp.id=id.repeat(22);s.game={out,m};timed.settle(s);
 now+=60000;
}
result('A',{w:0,traits:['清一色','自摸'],fan:4,delta:[48,-16,-16,-16]});
result('B',{w:0,from:2,wins:[{i:0,traits:['七对'],fan:3},{i:1,traits:['平胡'],fan:2}],delta:[8,4,-12,0]});
result('C',{w:-1,delta:[0,0,0,0]},[[{k:'a'},{k:'b'},{k:'k'},{k:'p'}],[],[],[]]);
result('D',{w:1,traits:['鸡胡'],fan:1,delta:[-2,6,-2,-2]});
const {history,rows}=make().details('local'),p=rows.find(x=>x.name==='东');
assert.equal(history.length,4);
assert.equal(history.at(-1).date,'2026-12-31 23:59');
assert.deepEqual([p.self,p.fired,p.best,p.worst,p.k,p.a,p.b,p.peak,p.longest,p.run],[1,0,48,-2,1,1,1,4,2,0]);
assert.deepEqual([...p.types],[['清一色',1],['七对',1]]);
assert.equal(rows.find(x=>x.name==='西').fired,1);
assert.equal(rows.find(x=>x.name==='南').longest,1);
for(const prefix of ['2027','2027-01','2027-01-01'])assert.equal(make().details('local',prefix).history.length,3);
assert.equal(make().details('local','2027').rows.find(x=>x.name==='东').longest,1);
assert(!JSON.stringify(timed.snapshot()).includes('清一色'));
console.log('All ten statistics, multi-win, draw, streak, UTC+8 and calendar filters OK');
