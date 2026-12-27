// node tests/scoring.cjs from repository root
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync('game.js','utf8').split('const $=s=>document.querySelector')[0];
const {kongTransfer,FAN,handValue,ronValue,newTable,freshDeck,selfWin,takeWin,step,contextFor}=new Function(
 require('node:fs').readFileSync('ranks.js','utf8')+';return '+source+'return {kongTransfer,FAN,handValue,ronValue,newTable,freshDeck,selfWin,takeWin,step,contextFor};})();')();
function parse(s){
 return s.split(' ').flatMap(group=>[...group.slice(0,-1)].map(n=>'mpsz'.indexOf(group.at(-1))*9+Number(n)-1));
}
const cases={
 鸡胡:'111234m 345p 678s 11z',平胡:'123456m 345p 678s 11z',
 碰碰胡:'111333m 444p 555s 22z',混一色:'111234456789m 22z',
 七对:'112233m 4455p 6677s',清一色:'11123445678922m',混碰:'111333444555m 22z',
 混七对:'112233445566m 22z',清碰:'11133355577799m',清七对:'11223344556677m',
 混幺九:'111999m 111p 999s 11z',小三元:'123m 234p 55566677z',
 小四喜:'123m 11122233344z',字一色:'11122233355566z',清幺九:'111999m 111999p 11s',
 大三元:'123m 11p 555666777z',大四喜:'33m 111222333444z',
 九莲宝灯:'11123455678999m',十三幺:'19m 19p 19s 12345677z'
};
const checked=new Set();
for(const [name,tiles] of Object.entries(cases)){
 const hand=parse(tiles),base=FAN[name][0],score=handValue(hand);
 assert.equal(score?.traits[0],name,name);
 assert.equal(score.fan,base,name);assert.equal(score.value,2**base,name);
 assert.equal(handValue(hand,[],{self:true}).fan,base>=4?base:base+1,name);
 assert.equal(!!ronValue(hand.slice(0,-1),[],hand.at(-1)),base>=2,name);
 checked.add(name);
}
const q=newTable(freshDeck(),0);
q.h[0]=parse(cases.鸡胡);q.h[1]=parse(cases.鸡胡);
assert.equal(selfWin(q,0).traits[0],'天胡');
assert.equal(selfWin(q,1).traits[0],'地胡');
q.ops=[[0,'d',27]];q.last=[0,27];q.h[1].pop();
assert.equal(takeWin(q,1).traits[0],'人胡');
q.ops.push([1,'x'],[2,'d',27]);assert.equal(takeWin(q,1),null);
for(const k of ['天胡','地胡','人胡'])checked.add(k);
assert.equal(checked.size,Object.keys(FAN).length);
const bonus=parse('123m 456p 11155522z');
assert.equal(handValue(bonus,[],{wind:27}).fan,2);
assert.equal(handValue(bonus,[],{wind:28}).fan,1);
assert.equal(handValue(parse('111555666z 12344m'),[],{self:true,wind:27}).fan,5);
assert.equal(handValue(parse('123m 345p 678s 11z'),[{k:'a',t:31}],{self:true}).fan,2);
assert.equal(handValue(parse('123456m 123p 123s 22z')).fan,1);
assert.equal(handValue(parse('11111234567899m')),null);
for(const [event,fan] of [['海底捞月',3],['杠上开花',3],['河底捞鱼',2]])
 assert.equal(handValue(parse(cases.鸡胡),[],{event:[event],self:event!=='河底捞鱼'}).fan,fan);
const a=newTable(freshDeck(),0);a.ops=[[0,'d',20]];a.h[0]=parse(cases.清一色);
assert(step(a,0,['w']));assert.deepEqual(a.out.winDelta,[48,-16,-16,-16]);
const b=newTable(freshDeck(),0);b.h[0]=parse(cases.鸡胡);delete b.scoring;
assert.equal(selfWin(b,0).value,16); // old saved Heavenly Hand
console.log(checked.size,'patterns, bonuses, thresholds, settlement and legacy scoring passed');
for(const size of [2,3,4]){
 const game=newTable(freshDeck(),0,size);
 assert.equal(game.lo,13*size+1);
 assert.deepEqual(game.h.map(h=>h.length),[14,...Array(size-1).fill(13)]);
 game.ops=[[0,'d',20]];game.h[0]=parse(cases.清一色);
 assert(step(game,0,['w']));
 assert.deepEqual(game.out.winDelta,[16*(size-1),...Array(size-1).fill(-16)]);
 assert.deepEqual(kongTransfer(0,'a',0,size),[2*(size-1),...Array(size-1).fill(-2)]);
 assert.deepEqual(kongTransfer(0,'b',1,size),[size-1,...Array(size-1).fill(-1)]);
 assert.deepEqual(kongTransfer(1,'k',0,size),[-3,3,...Array(size-2).fill(0)]);
}
console.log('2/3/4 seats: self-draw and three kong payouts OK');
