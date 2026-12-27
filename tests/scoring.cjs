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
 豪华七对:'111122m 44p 668899s',清豪华七对:'11112244557799m',
 混七对:'112233445566m 22z',清碰:'11133355577799m',清七对:'11223344556677m',
 混幺九:'111999m 111p 999s 11z',小三元:'123m 234p 55566677z',
 小四喜:'123m 11122233344z',字一色:'11122233355566z',清幺九:'111999m 111999p 11s',
 大三元:'123m 11p 555666777z',大四喜:'33m 111222333444z',
 九莲宝灯:'11123455678999m',十三幺:'19m 19p 19s 12345677z'
};
const expected=[
 ['鸡胡','平胡'],['碰碰胡','混一色'],['七对','清一色','混碰'],
 ['混七对','豪华七对','混幺九','清碰'],['清七对'],['清幺九','清豪华七对'],
 ['小三元','小四喜'],['字一色','大三元','大四喜','九莲宝灯','十三幺','天胡','地胡','人胡']
];
assert.deepEqual(Object.keys(FAN).sort(),expected.flat().sort());
expected.forEach((row,n)=>row.forEach(name=>assert.equal(FAN[name][0],n,name)));
const checked=new Set();
for(const [name,tiles] of Object.entries(cases)){
 const hand=parse(tiles),base=FAN[name][0],score=handValue(hand);
 assert.equal(score?.traits[0],name,name);
 assert.equal(score.fan,base,name);assert.equal(score.value,2**base,name);
 assert.equal(handValue(hand,[],{self:true}).fan,base+Number(['鸡胡','平胡','碰碰胡','混一色','七对'].includes(name)),name);
 assert.equal(!!ronValue(hand.slice(0,-1),[],hand.at(-1)),base>=1,name);
 checked.add(name);
}
// 模拟非首巡弃牌，排除人胡；同一张牌在旧版不触发吃胡。
for(const name of ['碰碰胡','混一色','鸡胡','平胡']){
 const table=newTable(freshDeck(),0);
 table.ops=[[0,'d',21],[1,'d',22]];
 table.h[1]=parse(cases[name]);
 const tile=table.h[1].pop();
 table.h[0][0]=tile;
 table.h[2]=parse('1112223334445p');
 table.h[3]=parse('1112223334445s');
 assert(step(table,0,['d',tile]));
 if(name==='鸡胡'||name==='平胡'){
   assert.equal(table.stage,'play');
   assert.equal(table.turn,1);
   continue;
 }
 assert.equal(table.stage,'ask');
 assert.equal(takeWin({...table,scoring:'gd2'},1),null);
 assert(step(table,1,['h',tile]));
 assert.equal(table.out.wins[0].fan,1);
 assert.deepEqual(table.out.winDelta,[-2,2,0,0]);
}
const boosted=parse('123m 345p 678s 55511z');
assert.equal(ronValue(boosted.slice(0,-1),[],27).fan,1);
assert.equal(ronValue(boosted.slice(0,-1),[],27,{scoring:'gd2'}),null);
const q=newTable(freshDeck(),0);
q.h[0]=parse(cases.鸡胡);q.h[1]=parse(cases.鸡胡);
assert.equal(selfWin(q,0).traits[0],'天胡');
assert.equal(selfWin(q,1).traits[0],'地胡');
assert.equal(selfWin(q,0).value,128);assert.equal(selfWin(q,1).value,128);
q.ops=[[0,'d',27]];q.last=[0,27];q.h[1].pop();
assert.equal(takeWin(q,1).traits[0],'人胡');
assert.equal(takeWin(q,1).value,128);
q.ops.push([1,'x'],[2,'d',27]);assert.equal(takeWin(q,1),null);
for(const k of ['天胡','地胡','人胡'])checked.add(k);
assert.equal(checked.size,Object.keys(FAN).length);
const bonus=parse('123m 456p 11155522z');
assert.equal(handValue(bonus,[],{wind:27}).fan,2);
assert.equal(handValue(bonus,[],{wind:28}).fan,1);
assert.equal(handValue(parse('111555666z 12344m'),[],{self:true,wind:27}).fan,5);
assert.equal(handValue(parse('123m 345p 678s 11z'),[{k:'a',t:31}],{self:true}).fan,2);
assert.equal(handValue(parse('123456m 123p 123s 22z')).fan,0);
assert.equal(handValue(parse('11111234567899m')),null);
for(const [event,fan] of [['海底捞月',3],['杠上开花',3],['河底捞鱼',2]])
 assert.equal(handValue(parse(cases.鸡胡),[],{event:[event],self:event!=='河底捞鱼'}).fan,fan);
const a=newTable(freshDeck(),0);a.ops=[[0,'d',20]];a.h[0]=parse(cases.清一色);
assert(step(a,0,['w']));assert.deepEqual(a.out.winDelta,[12,-4,-4,-4]);
const sky=newTable(freshDeck(),0);sky.h[0]=parse(cases.平胡);
assert(step(sky,0,['w']));assert.deepEqual(sky.out.winDelta,[384,-128,-128,-128]);
assert.equal(handValue(parse('11112222444455m')).traits[0],'清豪华七对');
assert.equal(handValue(parse('11112244m 336677z')).traits[0],'豪华七对');
assert.equal(handValue(parse('1122334455m'),[{k:'a',t:8}]),null);
assert.equal(handValue(parse('11112222444455m'),[],{event:['天胡']}).fan,7);
const prev=newTable(freshDeck(),0);prev.scoring='gd1';prev.h[0]=parse(cases.清一色);
assert.equal(selfWin(prev,0).value,64);
prev.ops=[[0,'d',20]];
assert(step(prev,0,['w']));assert.deepEqual(prev.out.winDelta,[48,-16,-16,-16]);
assert.equal(handValue(parse(cases.豪华七对),[],{scoring:'gd1'}).traits[0],'七对');
assert.equal(handValue(parse(cases.清豪华七对),[],{scoring:'gd1'}).value,32);
const b=newTable(freshDeck(),0);b.h[0]=parse(cases.鸡胡);delete b.scoring;
assert.equal(selfWin(b,0).value,16); // old saved Heavenly Hand
console.log(checked.size,'patterns, bonuses, thresholds, settlement and legacy scoring passed');
for(const size of [2,3,4]){
 const game=newTable(freshDeck(),0,size);
 assert.equal(game.lo,13*size+1);
 assert.deepEqual(game.h.map(h=>h.length),[14,...Array(size-1).fill(13)]);
 game.ops=[[0,'d',20]];game.h[0]=parse(cases.清一色);
 assert(step(game,0,['w']));
 assert.deepEqual(game.out.winDelta,[4*(size-1),...Array(size-1).fill(-4)]);
 assert.deepEqual(kongTransfer(0,'a',0,size),[2*(size-1),...Array(size-1).fill(-2)]);
 assert.deepEqual(kongTransfer(0,'b',1,size),[size-1,...Array(size-1).fill(-1)]);
 assert.deepEqual(kongTransfer(1,'k',0,size),[-3,3,...Array(size-2).fill(0)]);
}
console.log('2/3/4 seats: self-draw and three kong payouts OK');
