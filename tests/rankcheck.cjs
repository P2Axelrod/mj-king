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
