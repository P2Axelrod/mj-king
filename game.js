(function startNanfeng(){
/* 一局江山 | 广东做牌，四人做牌，1 番起可吃胡。房主和每位玩家用同一套纯函数复盘。 */
'use strict';
const preview=/\/test\/?(?:index\.html)?$/.test(globalThis.location?.pathname||'');
const seq = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)), four=fn=>seq(4,fn);
const SUITS='万筒条', WINDS='东南西北', DIG='一二三四五六七八九', HONORS=['东风','南风','西风','北风','红中','发财','白板'];
const tileName=t=>t<27 ? DIG[t%9]+SUITS[t/9|0] : HONORS[t-27];
const sorted=a=>a.slice().sort((x,y)=>x-y);
const count=a=>{const c=Array(34).fill(0); for(const t of a)c[t]++; return c};
const str=JSON.stringify, clone=x=>JSON.parse(str(x));
const pretty=n=>n>0?'+'+n:String(n);
const encoder=new TextEncoder(), decoder=new TextDecoder();
const bytes=s=>encoder.encode(s), hex=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
const token=(len=16)=>b64(rand(len));
const digest=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(s)));
const sha=async s=>hex(await digest(s));
const commit=(id,i,seed)=>sha(str(['nf-v1/seat',id,i,seed]));
const eq=(a,b)=>str(a)===str(b);
const freshDeck=()=>seq(136,i=>i%34);
// 每轮仅由固定编号、四份随机数生成伪随机流。由拒绝采样消除直接取余的偏差。
async function shuffled(id,seeds,stay){
  const root=await sha(str(['nf-v1/wall',id,seeds]));
  let index=0,p=0,pool=[];
  async function choose(size){
    const edge=Math.floor(4294967296/size)*size;
    for(;;){
      if(p>=pool.length){
        const data=await digest(root+'|'+index++),v=new DataView(data.buffer);
        pool=seq(8,i=>v.getUint32(i*4,false)); p=0;
      }
      const x=pool[p++]; if(x<edge)return x%size;
    }
  }
  const dealer=stay===null ? await choose(4) : stay, deck=freshDeck();
  for(let i=deck.length-1;i>0;i--){const j=await choose(i+1); [deck[i],deck[j]]=[deck[j],deck[i]]}
  return {deck,dealer,seal:await sha(str(['nf-v1/seal',id,dealer,deck]))};
}
function sampleLocal(){
  const num=n=>{let x;do{x=crypto.getRandomValues(new Uint32Array(1))[0]}while(x>=Math.floor(4294967296/n)*n);return x%n};
  const deck=freshDeck();for(let i=135;i;i--){const j=num(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
  return {deck,dealer:num(4),seal:''};
}
const ORPHANS=[0,8,9,17,18,26,27,28,29,30,31,32,33];
// 仅供更新前已发牌的本地存档续局与验牌。
const OLD_FAN={
 鸡胡:[1,'四组一将，没有其他大牌型的普通胡'],平胡:[1,'四组都是顺子，另加一对将'],门前清:[1,'没有碰、明杠或补杠，允许暗杠'],断幺九:[1,'全是二至八的数牌'],缺一门:[1,'万筒条恰好用了两门'],二五八将:[1,'用二、五或八做将'],一般高:[1,'两组完全相同的顺子'],三元刻:[1,'中、发、白任一刻或杠'],门风刻:[1,'本人座风成刻或杠，庄家为东'],双暗刻:[1,'两组暗刻或暗杠'],四归一:[1,'四张相同的牌分开使用，未开杠'],
 碰碰胡:[2,'四组刻子或杠加一对将'],混一色:[2,'一门数牌加字牌'],七对:[2,'不开杠不碰，四张相同可当两对'],一条龙:[2,'同门的 123、456、789 三顺'],三色同顺:[2,'万筒条各一组相同点数的顺子'],三色同刻:[2,'三门同点数各一刻或杠'],混全带幺:[2,'每组和将都带一、九或字牌，有字也有顺子'],三暗刻:[2,'三组暗刻或暗杠，吃胡补成的刻子不算暗刻'],双龙抱:[2,'两对相同顺子，如 123、123、456、456'],金钩钓:[2,'已碰杠四组，只剩一张单吊'],双杠:[2,'开两杠后胡牌'],杠上开花:[2,'开杠后补牌立即自摸'],海底捞月:[2,'摸进最后一张牌自摸'],河底捞鱼:[2,'胡牌墙摸空后打出的最后一张牌'],
 清一色:[4,'只用一门数牌'],混碰:[4,'混一色的碰碰胡'],混七对:[4,'混一色的七对'],豪华七对:[4,'七对里有一组四张相同'],混幺九:[4,'只有一、九和字牌，数牌与字牌都有'],纯全带幺:[4,'每组和将都带一或九，有顺子且无字牌'],小三元:[4,'中发白两组刻或杠，另一种做将'],小四喜:[4,'三种风成刻或杠，另一风做将'],三风刻:[4,'三种风成刻或杠'],三杠:[4,'开三杠后胡牌'],全求人:[4,'四组都靠碰、明杠或补杠，最后吃胡单吊'],一色三同顺:[4,'同门三组相同顺子'],一色三连刻:[4,'同门三个连续点数成刻或杠'],
 清碰:[8,'清一色的碰碰胡'],清七对:[8,'清一色的七对'],双豪华七对:[8,'七对里有两组四张相同'],三豪华七对:[8,'七对里有三组四张相同'],连七对:[8,'同门七个连续点数各一对'],字一色:[8,'全是东南西北中发白'],大三元:[8,'中发白各成刻或杠'],大四喜:[8,'东南西北各成刻或杠'],清幺九:[8,'只有数牌的一和九'],十三幺:[8,'六种一九和七种字牌各一张，再配其中一张'],十三幺十三面:[8,'十三种幺九字牌齐全，胡任一种成对'],九莲宝灯:[8,'同门 1112345678999 再加同门任一张，不碰杠'],纯正九莲:[8,'胡牌前正好是九莲的十三张底牌'],十八罗汉:[8,'四个杠加一对将'],四暗刻:[8,'四组暗刻或暗杠，吃胡只能胡将'],绿一色:[8,'只用二三四六八条和发财'],一色四同顺:[8,'同门四组相同顺子'],一色四连刻:[8,'同门四个连续点数成刻或杠'],天胡:[8,'庄家起手十四张直接胡'],地胡:[8,'闲家首次摸牌自摸，此前无人碰杠']
};
function splitSets(c,trip,runs,done){
 const i=c.findIndex(x=>x>0);
 if(i<0){done(trip,runs);return}
 if(c[i]>=3){c[i]-=3;splitSets(c,[...trip,i],runs,done);c[i]+=3}
 if(i<27&&i%9<7&&c[i+1]&&c[i+2]){
  c[i]--;c[i+1]--;c[i+2]--;splitSets(c,trip,[...runs,i],done);c[i]++;c[i+1]++;c[i+2]++;
 }
}
function legacyHandValue(h,m=[],ctx={}){
 if(h.length+3*m.length!==14)return null;
 const all=h.concat(m.flatMap(x=>Array(!x.k||x.k==='p'?3:4).fill(x.t)));
 if(all.some(t=>!Number.isInteger(t)||t<0||t>33)||count(all).some(n=>n>4))return null;
 const c=count(h),quad=c.includes(4),win=h[h.length-1],base=[],closed=m.every(x=>x.k==='a'),kongs=m.filter(x=>'akb'.includes(x.k)).length;
 const suits=new Set(all.map(t=>t/9|0)),z=suits.delete(3),pure=suits.size===1&&!z,mixed=suits.size===1&&z;
 const end=t=>ORPHANS.includes(t),same=(list,n)=>list.some(t=>t<27&&t%9+n<=9&&seq(n,i=>t+i).every(x=>list.includes(x)));
 let best=null;
 function offer(names){
  const traits=[...new Set([...names,...base].filter(Boolean))].sort((a,b)=>OLD_FAN[b][0]-OLD_FAN[a][0]);
  const value=OLD_FAN[traits[0]][0];
  if(!best||value>best.value)best={value,traits};
  else if(value===best.value){
   for(const x of traits)if(OLD_FAN[x][0]===value&&!best.traits.includes(x))best.traits.push(x);
   best.traits.sort((a,b)=>OLD_FAN[b][0]-OLD_FAN[a][0]);
  }
 }
 if(ctx.event)base.push(...ctx.event);
 if(!m.length&&ORPHANS.every(i=>c[i])&&ORPHANS.some(i=>c[i]===2)){
  offer([c[win]===2&&ctx.known&&'十三幺十三面','十三幺']);return best;
 }
 if(closed)base.push('门前清');
 if(!suits.size)base.push('字一色');
 if(pure)base.push('清一色');
 if(mixed)base.push('混一色');
 if(suits.size===2)base.push('缺一门');
 if(all.every(t=>[19,20,21,23,25,32].includes(t)))base.push('绿一色');
 if(all.every(t=>!end(t)))base.push('断幺九');
 if(suits.size&&all.every(end))base.push(z?'混幺九':'清幺九');
 if(kongs>=2)base.push(['','','双杠','三杠','十八罗汉'][kongs]);
 if(m.length===4)base.push(ctx.ron&&m.every(x=>x.k!=='a')?'全求人':'金钩钓');
 if(!m.length&&pure){
  const off=Math.floor(win/9)*9,need=[3,1,1,1,1,1,1,1,3];
  if(need.every((n,i)=>c[off+i]>=n))base.push(ctx.known&&c[win]>need[win%9]?'纯正九莲':'九莲宝灯');
 }
 if(!m.length&&c.every(n=>!(n%2))){
  const q=c.filter(n=>n===4).length;
  offer([pure&&same(h,7)&&'连七对',['七对','豪华七对','双豪华七对','三豪华七对'][q],pure?'清七对':mixed&&'混七对']);
 }
 for(let p=0;p<34;p++)if(c[p]>=2){
  c[p]-=2;
  splitSets(c,[],[],(trip,runs)=>{
   const sets=trip.concat(m.map(x=>x.t)),a=[],winds=sets.filter(t=>t>=27&&t<31).length,drag=sets.filter(t=>t>=31).length;
   const concealed=trip.length+m.filter(x=>x.k==='a').length-Number(!!ctx.ron&&trip.includes(win)&&p!==win&&!runs.some(t=>win>=t&&win<=t+2));
   if(!runs.length)a.push(pure?'清碰':mixed&&'混碰','碰碰胡');
   if(!sets.length)a.push('平胡');
   if(drag)a.push(drag===3?'大三元':drag===2&&p>=31?'小三元':'三元刻');
   if(winds>=3)a.push(winds===4?'大四喜':p>=27&&p<31?'小四喜':'三风刻');
   if(sets.includes(ctx.wind))a.push('门风刻');
   if(concealed>=2)a.push(['','','双暗刻','三暗刻','四暗刻'][concealed]);
   if(p<27&&p%3===1)a.push('二五八将');
   if(quad)a.push('四归一');
   if(runs.length&&end(p)&&sets.every(end)&&runs.every(t=>t%9===0||t%9===6))a.push(z?'混全带幺':'纯全带幺');
   if(runs.some(t=>t%9===0&&runs.includes(t+3)&&runs.includes(t+6)))a.push('一条龙');
   const triple=list=>list.some(t=>t<9&&list.includes(t+9)&&list.includes(t+18));
   if(triple(runs))a.push('三色同顺');
   if(triple(sets))a.push('三色同刻');
   if(same(sets,3))a.push(same(sets,4)?'一色四连刻':'一色三连刻');
   const freq=count(runs);
   if(freq.includes(4))a.push('一色四同顺');
   else if(freq.includes(3))a.push('一色三同顺');
   else if(freq.includes(2))a.push(freq.filter(n=>n===2).length===2?'双龙抱':'一般高');
   if(!a.includes('平胡')&&![...base,...a].some(x=>x&&OLD_FAN[x][0]>1))a.unshift('鸡胡');
   offer(a);
  });
  c[p]+=2;
 }
 return best;
}
// 广东鸡平胡桌规。番和分分开保存，value 始终是单家应付分数。
const SCORING='gd3';
const FAN={
 鸡胡:[0,'普通四组一将，有顺有刻'],平胡:[0,'四组顺子，字牌也可作将'],
 碰碰胡:[1,'四组刻子或杠和一对将'],混一色:[1,'一门数牌和字牌'],
 七对:[2,'门清，七组对子'],清一色:[2,'只用一门数牌，无字牌'],混碰:[2,'混一色的碰碰胡'],
 混七对:[3,'混一色的七对'],豪华七对:[3,'门清七对，至少一组四张相同的牌，未开杠'],
 混幺九:[3,'数牌一、九和字牌组成，须同时有数牌和字牌'],清碰:[3,'清一色的碰碰胡'],
 清七对:[4,'清一色的七对'],
 清幺九:[5,'全是数牌的一和九'],清豪华七对:[5,'清一色的豪华七对'],
 小三元:[6,'两组三元刻，另一种三元牌作将'],小四喜:[6,'三组风刻，第四种风作将'],
 字一色:[7,'全是字牌'],大三元:[7,'中、发、白各成刻或杠'],大四喜:[7,'东、南、西、北各成刻或杠'],
 九莲宝灯:[7,'门清同门 1112345678999，另加同门任一张'],
 十三幺:[7,'六种一九和七种字牌各一张，其中一种成对'],
 天胡:[7,'庄家起手即胡'],地胡:[7,'闲家首次摸牌自摸，此前无人碰杠'],
 人胡:[7,'闲家胡庄家打出的第一张牌，此前无人开杠']
};
// 加番资格跟随牌型，避免调低基础番后把固定分牌型也纳入加番。
const bonusHands=new Set(['鸡胡','平胡','碰碰胡','混一色','七对']);
// 已发牌的旧局与验牌沿用当时的番数，不给旧版七对追加豪华牌型。
const oldFans={鸡胡:0,平胡:1,碰碰胡:2,混一色:2,七对:2,清一色:4,混碰:4,混七对:4,
 清碰:5,清七对:5,混幺九:5,小三元:5,小四喜:5,字一色:6,清幺九:6,大三元:6,大四喜:6,
 九莲宝灯:6,十三幺:6,天胡:6,地胡:6,人胡:6};
function handValue(h,m=[],ctx={}){
 if(ctx.legacy)return legacyHandValue(h,m,ctx);
 if(h.length+3*m.length!==14)return null;
 const all=h.concat(m.flatMap(x=>Array(x.k==='p'?3:4).fill(x.t)));
 if(all.some(t=>!Number.isInteger(t)||t<0||t>33)||count(all).some(n=>n>4))return null;
 const c=count(h),events=ctx.event||[],common=events.filter(k=>Object.hasOwn(FAN,k));
 const suits=new Set(all.map(t=>Math.floor(t/9))),honors=suits.delete(3);
 const pure=suits.size===1&&!honors,mixed=suits.size===1&&honors;
 const previous=ctx.scoring==='gd1';
 const baseOf=k=>previous?oldFans[k]:FAN[k][0];
 let best=null;
 function score(names,sets=[]){
   const main=[...names,...common].sort((a,b)=>baseOf(b)-baseOf(a))[0];
   const base=baseOf(main),traits=[main];
   let fan=base;
   if(bonusHands.has(main)){
     for(const t of sets){
       if(t>=31){traits.push(tileName(t)+'刻 +1');fan++}
       if(t===ctx.wind){traits.push('门风刻 +1');fan++}
     }
     if(ctx.self){traits.push('自摸 +1');fan++}
     if(fan>5){fan=5;traits.push('封顶')}
     for(const k of events){
       if(Object.hasOwn(FAN,k))continue;
       const floor=k==='河底捞鱼'?2:3;
       if(fan<floor){fan=floor;traits.push(k+'保底 '+floor+' 番')}
       else traits.push(k);
     }
   }
   if(!best||fan>best.fan||(fan===best.fan&&base>best.baseFan))
     best={traits,baseFan:base,fan,value:2**fan};
 }
 if(!m.length&&ORPHANS.every(i=>c[i])&&ORPHANS.some(i=>c[i]===2)){
   score(['十三幺']);return best;
 }
 if(!suits.size)common.push('字一色');
 if(suits.size&&all.every(t=>ORPHANS.includes(t)))common.push(honors?'混幺九':'清幺九');
 if(!m.length&&pure){
   const off=Math.floor(h[0]/9)*9;
   if([3,1,1,1,1,1,1,1,3].every((n,i)=>c[off+i]>=n))common.push('九莲宝灯');
 }
 if(!m.length&&c.every(n=>n%2===0)){
   const luxury=!previous&&c.includes(4);
   score([luxury?(pure?'清豪华七对':'豪华七对'):(pure?'清七对':mixed?'混七对':'七对')]);
 }
 for(let p=0;p<34;p++)if(c[p]>=2){
   c[p]-=2;
   splitSets(c,[],[],(trip,runs)=>{
     const sets=trip.concat(m.map(x=>x.t)),names=[sets.length?'鸡胡':'平胡'];
     if(pure)names.push('清一色');
     if(mixed)names.push('混一色');
     if(!runs.length)names.push(pure?'清碰':mixed?'混碰':'碰碰胡');
     const dragons=sets.filter(t=>t>=31).length,winds=sets.filter(t=>t>=27&&t<31).length;
     if(dragons===3)names.push('大三元');
     else if(dragons===2&&p>=31)names.push('小三元');
     if(winds===4)names.push('大四喜');
     else if(winds===3&&p>=27&&p<31)names.push('小四喜');
     score(names,sets);
   });
   c[p]+=2;
 }
 return best;
}
function contextFor(q,i,ron=false){
 const event=[],wind=27+(i-q.dealer+4)%4;
 if(q.lo===q.hi)event.push(ron?'河底捞鱼':'海底捞月');
 if(!ron){
  let last;for(let j=q.ops.length-1;j>=0;j--)if(!["x","h","w"].includes(q.ops[j][1])){last=q.ops[j];break}
  if(!last&&i===q.dealer)event.push('天胡');
  if(last&&'akb'.includes(last[1]))event.push('杠上开花');
  if(i!==q.dealer&&!q.r[i].length&&q.m.every(a=>!a.length))event.push('地胡');
 }
 if(q.scoring&&ron&&q.ops[0]?.[0]===q.dealer&&q.ops[0][1]==='d'&&
    q.ops.slice(1).every(a=>a[1]==='h'||a[1]==='x'))event.push('人胡');
 return {event,wind,known:true,ron,self:!ron,scoring:q.scoring,legacy:!q.scoring};
}
function ronValue(hand,sets,t,ctx={}){
 const f=handValue([...hand,t],sets,{...ctx,ron:true,known:true});
 // 旧牌谱按原门槛重放，避免新增吃胡响应改变当时的操作顺序。
 const minimum=ctx.legacy||ctx.scoring==='gd1'||ctx.scoring==='gd2'?2:1;
 return f&&(f.fan??f.value)>=minimum?f:null;
}
// 新规则在每种拆法内处理自摸，不能再对总分翻倍。
function selfWin(q,i){
 const f=handValue(q.h[i],q.m[i],contextFor(q,i));
 return q.scoring?f:f && {...f,baseValue:f.value,value:f.value*2};
}
const takeWin=(q,i)=>ronValue(q.h[i],q.m[i],q.last[1],contextFor(q,i,true));
function newTable(deck,dealer){
  const q={scoring:SCORING,deck,dealer,h:four(()=>[]),m:four(()=>[]),r:four(()=>[]),ops:[],kongDelta:four(()=>0),lo:0,hi:136,turn:dealer,stage:'play',picked:true,last:null,out:null};
  for(const n of [4,4,4,1])for(let j=0;j<4;j++)for(let t=0;t<n;t++)q.h[(dealer+j)%4].push(deck[q.lo++]);
  q.h=q.h.map(sorted);q.h[dealer].push(deck[q.lo++]);return q;
}
function options(q,i){
  if(q.turn!==i||q.out)return [];
  const c=count(q.h[i]),makes=q.m[i],left=q.hi-q.lo;
  if(q.stage==='ask'){
    const t=q.last[1];
    const a=[];
    if(takeWin(q,i))a.push(['h',t]);
    if(left>0&&c[t]>=2&&!q.claim.wins.length){
      a.push(['p',t]);
      if(c[t]===3)a.push(['k',t]);
    }
    return [...a,['x']];
  }
  const a=[];
  if(q.picked){
    if(selfWin(q,i))a.push(['w']);
    if(left>0)c.forEach((n,t)=>{
      if(n===4)a.push(['a',t]);
      if(n===1&&makes.some(m=>m.k==='p'&&m.t===t))a.push(['b',t]);
    });
  }
  for(const t of new Set(q.h[i]))a.push(['d',t]);
  return a;
}
// 只在杠成立后记账。补杠由三家付，原来碰牌的来源不影响补杠。
function kongTransfer(i,k,from){
  if(k==='k')return four(j=>j===i?3:j===from?-3:0);
  if(k==='a'||k==='b'){
    const unit=k==='a'?2:1;
    return four(j=>j===i?unit*3:-unit);
  }
  return four(()=>0);
}
function updateKongs(q){
  const net=four(()=>0);
  q.m.forEach((sets,i)=>sets.forEach(({k,from})=>{
    if(k!=='p')kongTransfer(i,k,from).forEach((x,j)=>net[j]+=x);
  }));
  q.kongDelta=net;
}
function resultFor(q,details,winDelta){
  if(details.w<0)q.kongDelta=four(()=>0);
  q.out={...details,winDelta,delta:winDelta.map((n,j)=>n+q.kongDelta[j])};
}
function settle(q,i){
  q.stage='over';q.turn=i;
  const f=i<0?{value:0,traits:['流局']}:selfWin(q,i);
  resultFor(q,{w:i,...f},four(j=>i<0?0:(i===j?3:-1)*f.value));
}
function drawTile(q,i,tail){
  if(q.hi<=q.lo){settle(q,-1);return}
  q.stage='play';q.turn=i;q.picked=true;
  q.h[i]=sorted(q.h[i]);q.h[i].push(tail?q.deck[--q.hi]:q.deck[q.lo++]);
}
// 一张弃牌最多只有一家能碰杠。先询问其余可胡的玩家，最后询问这家，
// 因而该玩家可一次选择胡、碰、杠、过，且不会抢在另一家的胡牌前取走牌。
function discardWindow(q){
  const [from,t]=q.last;
  const waiting=[];let meld=-1;
  for(let d=1;d<4;d++){
    const i=(from+d)%4;
    if(q.hi>q.lo&&q.h[i].filter(x=>x===t).length>=2)meld=i;
    else if(takeWin(q,i))waiting.push(i);
  }
  if(meld!==-1)waiting.push(meld);
  q.claim={waiting,wins:[]};
  nextClaim(q);
}
function nextClaim(q){
  const [from,t]=q.last,{waiting,wins}=q.claim;
  while(waiting.length){
    const i=waiting.shift();
    if(wins.length&&!takeWin(q,i))continue;
    q.turn=i;q.stage='ask';q.picked=false;return;
  }
  delete q.claim;
  if(!wins.length){drawTile(q,(from+1)%4,false);return}
  // 按从点炮者下家起的座次确定下庄，不按响应速度。胡张只在牌河保存一次。
  wins.sort((a,b)=>(a.i-from+4)%4-(b.i-from+4)%4);
  const delta=four(()=>0);
  for(const win of wins){delta[win.i]+=win.value;delta[from]-=win.value}
  q.turn=wins[0].i;q.stage='over';
  resultFor(q,{w:q.turn,from,t,wins},delta);
}
function step(q,i,a){
  if(!Number.isInteger(i)||i<0||i>3||!Array.isArray(a)||!options(q,i).some(x=>eq(x,a)))return false;
  const [k,t]=a,h=q.h[i],m=q.m[i]; q.ops.push([i,...a]);
  const remove=n=>{while(n--)h.splice(h.indexOf(t),1);q.h[i]=sorted(h)};
  if(k==='w'){settle(q,i);return true}
  if(k==='h'||k==='x'){
    if(k==='h')q.claim.wins.push({i,...takeWin(q,i)});
    nextClaim(q);return true;
  }
  if(k==='d'){
    remove(1);q.r[i].push(t);q.last=[i,t];
    discardWindow(q);
    return true;
  }
  if(k==='p'||k==='k'){
    delete q.claim;remove(k==='p'?2:3);m.push({k,t,from:q.last[0]});
    q.r[q.last[0]].pop();q.last=null;q.stage='play';q.picked=false;
    if(k==='p')return true;
  }else if(k==='a'){remove(4);m.push({k,t,from:i})}
  else if(k==='b'){remove(1);m.find(x=>x.k==='p'&&x.t===t).k='b'}
  updateKongs(q);
  drawTile(q,i,true);return true;
}
// 响应权只属于当事人，其他视角暂时没有公开的行动座位。
function seatTurn(q,viewer){
  return q.stage==='ask' && q.turn!==viewer ? null : q.turn;
}
const publicMoves=ops=>ops.filter(a=>a[1]!=='x');
function visible(q,i,ended=!!q.out){
  const cover=(j)=>!ended&&j!==i;
  return {scoring:q.scoring,dealer:q.dealer,turn:seatTurn(q,i),stage:q.stage,picked:q.picked,last:q.last,out:q.out,kongDelta:q.kongDelta,
    left:q.hi-q.lo,n:q.ops.length,r:q.r,h:q.h.map((a,j)=>cover(j)?a.length:a),
    m:q.m.map((set,j)=>set.map(x=>x.k==='a'&&cover(j)?{k:'a',t:-1,from:j}:x)),
    log:publicMoves(q.ops).filter(a=>a[1]!=='h'||ended).map(a=>a[1]==='a'&&cover(a[0])?[a[0],'a']:a),
    offer:q.turn===i&&!q.out?(q.stage==="ask"?takeWin(q,i):q.picked?selfWin(q,i):null):null,actions:options(q,i)};
}
function initialRoom(id,name,bots=false){
  return {id, bots, round:0,rev:1,phase:'lobby',seats:four(i=>!i?{id:'host',name,ready:true,online:true}:bots?{id:'bot'+i,name:['','阿榕','小满','阿舟'][i]===name?'小禾':['','阿榕','小满','阿舟'][i],ready:true,online:true}:null),scores:[0,0,0,0],next:null,game:null,stamp:null};
}
function canDeal(s){return (s.phase==='lobby'||s.phase==='over')&&s.seats.every(p=>p&&p.ready&&p.online)}
function prepare(s){
  if(!canDeal(s))return false;
  delete s.leagueRound;delete s.endedAt;
  s.phase='commit';s.round++;s.game=null;
  s.stamp={id:token(),prior:s.next,commits:four(()=>null),seeds:four(()=>null),seal:null};
  return true;
}
function installGame(s,w){
  s.manual=0;s.term=0;s.base=0;
  s.startScores=s.scores.slice();s.phase='game';s.stamp.seal=w.seal;s.game=newTable(w.deck,w.dealer);
}
function doMove(s,i,a,automatic=false){
  if(s.phase!=='game'||!step(s.game,i,a))return false;
  if(!automatic)s.manual=(s.manual||0)+1;
  // 从本局起分重算，后续补牌、重连及结算都不会重复加杠分。
  const changes=s.game.out?s.game.out.delta:s.game.kongDelta;
  s.scores=s.startScores.map((n,j)=>n+changes[j]);
  if(s.game.out){
    s.endedAt=Date.now();s.phase='over';const {w}=s.game.out;
    s.next=w<0?s.game.dealer:w;
    s.seats.forEach((p,j)=>p.ready=!!(j===(s.owner||0)||s.bots));
  }
  return true;
}
function totalTier(rows,index){
  const p=rows[index];
  return rows.findIndex(x=>x.points===p.points&&x.matches===p.matches&&x.wins===p.wins)+1;
}
// Only send the four display ranks, never a private score ledger.
function refreshHonours(s){
  if(s.bots||!ranks.league)return false;
  const {totals,completed}=ranks.league(),last=completed.at(-1);
  if((s.honours?.sets||0)>completed.length)return false;
  const tiers=players8.map(name=>last?last.find(x=>x.name===name).rank:totalTier(totals,totals.findIndex(x=>x.name===name)));
  const next={sets:completed.length,tiers};
  if(eq(next,s.honours))return false;
  s.honours=next;
  return true;
}
function look(s,i){
  const z=s.stamp,decision=waitingForPlayer(s);
  const rejoining=!decision&&graceLeft(s)>0;
  return clone({id:s.id,honours:s.honours,leagueRound:s.phase==='over'?s.leagueRound:undefined,bots:s.bots,owner:s.owner||0,term:s.term||0,waiting:decision||rejoining,rejoining,me:i,phase:s.phase,rev:s.rev,round:s.round,scores:s.scores,ranking:!s.bots&&s.phase!=='game'?ranks.snapshot():undefined,
    seats:s.seats.map(p=>p&&({name:p.name,ready:p.ready,online:p.online})),
    stamp:z&&{id:z.id,prior:z.prior,commits:z.commits,seal:z.seal,opened:z.seeds.map(Boolean),seeds:s.phase==='over'?z.seeds:null},
    game:s.game&&visible(s.game,i)});
}
async function verify(v,receipt){
  const {stamp:z,game:g,me}=v;
  if(!g||!g.out||!z.seeds||!z.seal)return {ok:false,why:'未保存完整验牌信息'};
  const commits=await Promise.all(z.seeds.map((x,i)=>commit(z.id,i,x)));
  if(!eq(commits,z.commits))return {ok:false,why:'有随机数与开局摘要不符'};
  if(!receipt||receipt.id!==z.id||receipt.seed!==z.seeds[me]||!eq(receipt.lock,z.commits)||receipt.prior!==z.prior||receipt.seal!==z.seal)
    return {ok:false,why:'缺少本机开局记录，或开局记录与结算不符'};
  const w=await shuffled(z.id,z.seeds,z.prior);
  if(w.seal!==z.seal||w.dealer!==g.dealer)return {ok:false,why:'重算牌墙与开局摘要不符'};
  const q=newTable(w.deck,w.dealer);
  if(g.scoring&&![SCORING,'gd2','gd1'].includes(g.scoring))return {ok:false,why:'未识别的计分版本'};
  q.scoring=g.scoring;
  const check=()=>{const saved=receipt.trail[q.ops.length];return !saved||saved===trace(q.h[me],seatTurn(q,me),q.hi-q.lo,q.m[me])};
  if(!check())return {ok:false,why:'起手牌不符'};
  // 公开牌谱省略过牌。按重算的响应顺序补齐匿名的过牌，包括尾张和多响。
  function skipTo(actor,kind){
    while(q.stage==='ask'&&(q.turn!==actor||!['h','p','k'].includes(kind))){
      if(!step(q,q.turn,['x'])||!check())return false;
    }
    return true;
  }
  for(const [i,...a] of g.log){
    if(!skipTo(i,a[0])||!step(q,i,a)||!check())return {ok:false,why:'第 '+(q.ops.length)+' 步手牌或操作不符'};
  }
  if(!skipTo(null,null))return {ok:false,why:'本局末次响应与记录不符'};
  if(!eq(visible(q,me),g))return {ok:false,why:'还原的牌桌与结算不符'};
  return {ok:true,deck:w.deck,front:q.lo,back:q.hi,records:Object.keys(receipt.trail).length};
}
const trace=(h,turn,left,m)=>str([h,turn,left,m]);
function botMove(q){
  const i=q.turn,a=options(q,i),c=count(q.h[i]);
  if(q.stage==='ask'){
    if(a[0][0]==='h')return a[0];
    const t=q.last[1];if(a.length===3)return a[1];
    let connect=0;
    if(t<27)for(const d of [-2,-1,1,2])if(Math.floor((t+d)/9)===Math.floor(t/9))connect+=c[t+d];
    return connect>=3?['x']:a[0];
  }
  if(a[0][0]!=='d')return a[0];
  const keep=t=>{
    let score=(c[t]-1)*6;
    if(t<27){for(const d of [-2,-1,1,2])if(Math.floor((t+d)/9)===Math.floor(t/9)&&c[t+d])score+=Math.abs(d)===1?2.5:1;
      if(t%9>0&&t%9<8)score+=0.4}
    return score;
  };
  return a.sort((x,y)=>keep(x[1])-keep(y[1]))[0];
}

/* 牌面与桌面图案均由本页矢量绘制。 */
const icons={
 book:'<path d="M12 6C8.5 3.8 5 4 2 5v14c3-1 6-1 10 1 4-2 7-2 10-1V5c-4-1-7-1-10 1v14"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',
 user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2c0-7 16-7 16 0v2"/>',
 enter:'<path d="M13 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5M3 12h12m-5-5 5 5-5 5"/>',
 exit:'<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m-1-10h12m-5-5 5 5-5 5" transform="translate(0 0)"/>'.replace('m-1-10','m-1-8'),
 full:'<path d="M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6"/>',
 dice:'<g transform="rotate(15 12 12)"><rect x="4" y="4" width="16" height="16" rx="3"/><path stroke-width="2.7" d="M8 8h.1m3.9 4h.1m3.9 4h.1m-8 0h.1m7.9-8h.1"/></g>',
 shield:'<path d="M12 2c3 2 6 3 9 3 0 10-2 13-9 17C5 19 3 16 3 5c3 0 6-1 9-3Z"/><path d="m8 12 2.5 2.5 5-5"/>',
 bot:'<path d="M12 6V2m-2 0h4M2 11v5m20-5v5"/><rect x="4" y="6" width="16" height="14" rx="4"/><path d="M9 11v2m6-2v2m-4.5 3.5h3"/>',
 x:'<path d="m5 5 14 14m0-14L5 19"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 copy:'<rect x="9" y="8" width="12" height="13" rx="2"/><path d="M5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/>',
 link:'<path d="m9 15 6-6m-5-2 2-2a5 5 0 0 1 7 7l-2 2M7 10l-2 2a5 5 0 0 0 7 7l2-2"/>',
 eye:'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1"/>',
 wifi:'<path d="M2 8Q12 0 22 8M5 12q7-6 14 0M8 16q4-4 8 0"/><circle fill="currentColor" cx="12" cy="19" r=".9"/>',
 rotate:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
 lotus:'<path d="M12 2C6 9 7 14 12 19c5-5 6-10 0-17ZM8 8 3 6c0 8 4 11 9 13M16 8l5-2c0 8-4 11-9 13M4 13l-3-.5Q4 21 12 19q8 2 11-6.5l-3 .5"/>',
};
const icon=(n,size=20)=>'<svg aria-hidden="true" class="icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">'+icons[n]+'</svg>';
const use=(id,x=0,y=0,w=100,h=136)=>'<use href="#'+id+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>';
const many=(n,fn)=>seq(n,fn).join('');
const crimson='#c22d22',navy='#11365a',jade='#007952';
function dotTile(n){
  const dots=[[],[[50,68]],[[50,40],[50,96]],[[26,29],[50,68],[74,107]],[[27,36],[73,36],[27,100],[73,100]],[[27,29],[73,29],[50,68],[27,107],[73,107]],[[27,26],[73,26],[27,69],[73,69],[27,111],[73,111]],[[21,19],[50,30],[79,41],[30,72],[70,72],[30,110],[70,110]],seq(8,i=>[30+40*(i%2),19+33*(i>>1)]),seq(9,i=>[19+31*(i%3),26+42*Math.floor(i/3)])];
  const palette=['','b','gr','gbr','gbbg','gb rbg'.replace(' ',''),'ggrrrr','rrrgggg','bbbbbbbb','gggrrrbbb'][n];
  const d=[0,86,48,40,41,40,39,31,31,30][n];
  return dots[n].map(([x,y],i)=>use('coin'+palette[i],x-d/2,y-d/2,d,d)).join('');
}
const bird=`<g stroke-linejoin="round">
<path fill="#08684a" d="M40 68Q26 107 5 116Q28 115 46 88L28 123Q54 108 54 72Z"/>
<path fill="#123654" d="M48 70Q48 106 38 129Q61 115 59 78Q67 115 86 123Q78 103 71 64Z"/>
<path fill="none" stroke="#c73328" stroke-width="3" d="M67 82L71 105l-7 7m7-7 9 4M60 87l2 21-6 6"/>
<path fill="#13365a" d="M24 28Q32 8 51 13Q70 16 72 43Q87 54 80 76Q74 92 57 89Q32 84 38 55Q46 37 24 28Z"/>
<path fill="#c33329" d="M24 25 5 35l23-2 12-3ZM30 19Q35 5 52 6L41 13Q62 3 68 12L55 16Z"/>
<path fill="#fff4d1" d="M24 25Q43 9 58 26Q45 24 40 37L33 30Z"/><circle cx="37" cy="24" r="5" fill="#1b3045"/><circle cx="38" cy="23" r="1.7" fill="#fffadf"/>
<path fill="#c73825" d="M33 33Q52 36 46 64Q46 77 61 86Q29 78 35 56Q40 42 33 33Z"/>
<path fill="#07805a" stroke="#fff2ce" stroke-width="2.6" d="M55 34Q79 30 82 64L94 94Q74 90 58 74Q39 52 55 34Z"/>
<path fill="none" stroke="#f3e5b6" stroke-width="2.8" d="M53 44Q66 38 75 54M53 52Q64 48 72 62L85 84M54 61Q61 56 67 68L75 80M40 72Q32 96 18 107M45 81Q40 98 36 105M53 88L46 116"/>
<path fill="#b52a1d" d="M77 39 90 32 85 47Z"/></g>`;
function sticks(n){
  if(n===1)return bird;
  const cells=[[],[],[[50,36],[50,100]],[[50,35],[29,99],[71,99]],[[28,36],[72,36],[28,100],[72,100]],[[24,33],[76,33],[50,68],[24,103],[76,103]],seq(6,i=>[20+30*(i%3),36+64*(i>2)]),[[50,25],...seq(6,i=>[19+31*(i%3),68+42*(i>2)])],seq(8,i=>[18+(i%4)*21,37+62*(i>3)]),seq(9,i=>[19+31*(i%3),25+43*Math.floor(i/3)])][n];
  return cells.map(([x,y],i)=>'<g transform="translate('+x+' '+y+') rotate('+(n===8?[19,-19,19,-19,-19,19,-19,19][i]:0)+') scale('+(n===8?'.62 .82':n>6?'.83 .68':n===5?'.88 .9':'1')+')" color="'+((n===5&&i===2)||(n===7&&i===0)||(n===9&&i%3===1)?crimson:n===8||n===6&&i%3===1?navy:jade)+'">'+use('bamboo',-13,-29,26,58)+'</g>').join('');
}
const glyph=(s,y,size,color)=>'<text x="50" y="'+y+'" font-size="'+size+'" font-weight="700" font-family="Nanfeng,STKaiti,KaiTi,serif" text-anchor="middle" fill="'+color+'" stroke="'+color+'" stroke-width="1.7">'+s+'</text>';
function face(t){
  if(t<9)return glyph(DIG[t],56,60,navy)+glyph('萬',123,70,crimson);
  if(t<18)return dotTile(t-8);
  if(t<27)return sticks(t-17);
  if(t<31)return glyph('東南西北'[t-27],100,91,navy);
  if(t===31)return '<path fill="#b5271d" d="M8 32 23 37H43L42 10 59 14 57 36 75 35 82 29 95 39 91 45 90 85 75 89 75 81 57 81 58 123 48 129 42 124 43 81 25 81 25 88 10 91ZM25 44 25 74 43 74 43 44ZM57 44 57 74 75 74 75 43Z" fill-rule="evenodd"/>';
  if(t===32)return glyph('發',101,94,jade);
  return '<g fill="none" stroke="#145399"><rect x="11" y="12" width="78" height="112" rx="6" stroke-width="8"/><rect x="20" y="21" width="60" height="94" rx="3" stroke-width="3"/></g>';
}
function makeDefs(){
  return `<defs>
  <linearGradient id="iv" x1="0" y1="0" x2=".74" y2="1"><stop stop-color="#fffcf2"/><stop offset=".47" stop-color="#fff8df"/><stop offset="1" stop-color="#e7d5aa"/></linearGradient>
  <linearGradient id="bone"><stop stop-color="#ab8960"/><stop offset=".1" stop-color="#f3e0b9"/><stop offset=".34" stop-color="#ddc59b"/><stop offset=".84" stop-color="#b89a70"/><stop offset="1" stop-color="#957748"/></linearGradient>
  <linearGradient id="heel"><stop stop-color="#005349"/><stop offset=".11" stop-color="#48b989"/><stop offset=".3" stop-color="#008364"/><stop offset=".9" stop-color="#006a56"/><stop offset="1" stop-color="#003e34"/></linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffeabb"/><stop offset="1" stop-color="#bb8853"/></linearGradient>
  ${[['b',navy],['g',jade],['r',crimson]].map(([id,c])=>'<symbol viewBox="0 0 100 100" id="coin'+id+'"><circle cx="50" cy="50" r="49" fill="'+c+'"/><g fill="none" stroke="#fff6dc"><circle cx="50" cy="50" r="36" stroke-width="4"/><circle cx="50" cy="50" r="16" stroke-width="4"/>'+many(10,i=>'<path d="M50 19v9" stroke-width="4" transform="rotate('+36*i+' 50 50)"/>')+'</g><circle cx="50" cy="50" r="6" fill="#fff4d5"/></symbol>').join('')}
  <symbol viewBox="0 0 26 58" id="bamboo"><path fill="currentColor" d="M3 1h20l2 9-4 2v11l4 1v10l-4 1v12l4 1-2 9H3L1 48l4-1V35l-4-1V24l4-1V12l-4-2Z"/><path fill="none" stroke="#fbf2cd" stroke-width="2.8" d="M10 12v11m0 12v12M5 7h13M5 29h13M5 52h13"/></symbol>
  ${many(34,i=>'<symbol id="t'+i+'" viewBox="0 0 100 136">'+face(i)+'</symbol>')}
  <g id="cloud" fill="none" stroke="url(#gold)" stroke-width="1.6" stroke-linecap="round">
  <path d="M5 50h120c25 0 24-22 10-22-12 0-12 13-3 13M29 44h76c-19-22 21-33 20-51-3-20-27-14-23-2 2 7 11 6 11-1"/>
  <path d="M50 36h45c-4-10 4-17 11-22C93 13 84 3 76 13c-6 7 1 15 8 10M3 57h85m8 0h21"/></g>
  <g id="reed" fill="currentColor"><path d="M0 0Q-5-85 23-154Q3-75 0 0M28-161Q45-236 108-303Q59-228 33-156Z"/>
  ${many(3,i=>'<g transform="translate('+[1,26,69][i]+' '+[-28,-155,-248][i]+') rotate('+[-24,16,35][i]+')">'+[[-56,.87],[-25,1],[5,.9],[41,.7],[73,.85]].map(([r,s])=>'<path transform="rotate('+r+') scale('+s+')" d="M0 0Q-20-56 6-128Q19-58 0 0"/>').join('')+'</g>')}</g>
  </defs>`;
}
function scenery(){
  const corner='<svg class="corner" viewBox="0 0 93 93" aria-hidden="true"><path stroke="currentColor" fill="none" stroke-width="1.3" d="M1 92V26h25V1h66M7 60V7h53M16 36V16h20v10H16v10H7M30 7V1M7 30H1"/><path fill="currentColor" d="m46 8 4-4 4 4-4 4ZM8 46l4 4-4 4-4-4Z"/></svg>';
  return `<div class="border">${corner.repeat(4)}</div><svg class="reeds leftR" aria-hidden="true" viewBox="0 0 420 540"><use href="#reed" transform="translate(19 7) rotate(141) scale(1.3)"/><use href="#reed" transform="translate(-80 180) rotate(87) scale(.78)"/></svg>
  <svg class="reeds rightR" aria-hidden="true" viewBox="0 0 420 540"><use href="#reed" transform="translate(19 7) rotate(141) scale(1.3)"/><use href="#reed" transform="translate(-80 180) rotate(95) scale(.71)"/></svg>
  <svg class="hills" viewBox="0 0 1440 230" preserveAspectRatio="none"><g fill="none" stroke="currentColor" stroke-width="1">${many(12,i=>'<path opacity="'+(.38-i*.017)+'" d="M-20 '+(60+i*9)+'Q130 '+(23+i*12)+' 245 '+(112+i*7)+'T620 '+(184+i*6)+'T1120 '+(141+i*9)+'T1480 '+(39+i*11)+'"/>')}</g></svg>`;
}
function tile(t,css='',select=null,pressed=false){
  const back=t===-1,tag=select===null?'span':'button',name=back?'暗牌':tileName(t);
  return '<'+tag+' class="tile '+css+(back?' back':'')+(pressed?' lifted':'')+'" title="'+name+'" '+(select===null?'role="img"':'data-do="tile" data-idx="'+select+'" aria-pressed="'+pressed+'"')+' aria-label="'+name+'">'+(back?'':'<svg aria-hidden="true" viewBox="0 0 100 136">'+use('t'+t)+'</svg>')+'</'+tag+'>';
}

/* 不下载脚本。两条公共 WSS 线路只转发密文；同一浏览器的不同标签可本机同步。 */
const routes=['wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081/mqtt'];
function concat(...parts){
  const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let j=0;for(let p of parts){a.set(p,j);j+=p.length}return a;
}
const word=x=>[x>>8,x&255];
function utf(s){const b=bytes(s);return concat(word(b.length),b)}
function packet(kind,...fragments){
  let data=concat(...fragments),n=data.length,head=[kind];
  do{const low=n%128;n=Math.floor(n/128);head.push(low+(n?128:0))}while(n);
  return concat(head,data);
}
// MQTT 3.1.1，短连接恢复靠版本号与最新快照，不保留离线队列。
class Relay{
  constructor(url,topic,receive,notice){
    this.url=url;this.topic=topic;this.receive=receive;this.notice=notice;
    this.tries=0;this.closed=false;this.live=false;this.connect();
  }
  connect(){
    if(this.closed)return;
    const tag=this.tag=token(5);
    this.buffer=new Uint8Array();this.last=Date.now();let socket;
    try{
      socket=this.ws=new WebSocket(this.url,'mqtt');socket.binaryType='arraybuffer';
      socket.onopen=()=>tag===this.tag&&this.raw(packet(0x10,utf('MQTT'),[4,2,0,45],utf('nf'+token(11))));
      socket.onmessage=e=>{if(tag!==this.tag)return;try{this.ingest(new Uint8Array(e.data))}catch{this.down(tag)}};
      socket.onerror=socket.onclose=()=>this.down(tag);
      this.watch=setInterval(()=>{
        if(Date.now()-this.last>(this.live?15500:9000))this.down(tag);
        else if(this.live)this.raw([192,0]);
      },4500);
    }catch{this.down(tag)}
  }
  raw(data){
    try{if(this.ws.readyState===1)this.ws.send(data instanceof Uint8Array?data:Uint8Array.from(data))}
    catch{this.down(this.tag)}
  }
  send(data){if(this.live)this.raw(packet(48,utf(this.topic),bytes(data)))}
  ingest(part){
    this.last=Date.now();
    let b=concat(this.buffer,part);
    while(b.length>1){
      let j=1,n=0,m=1,t;
      do{if(j>=b.length){this.buffer=b;return}if(j>4)throw Error();t=b[j++];n+=(t&127)*m;m*=128}while(t&128);
      if(n>150000)throw Error();
      if(b.length<j+n)break;
      const kind=b[0]>>4,body=b.subarray(j,j+n);
      if(kind===2){
        if(body[1]!==0)throw Error();
        this.raw(packet(130,word(1),utf(this.topic),[0]));
      }else if(kind===9){
        if(body[2]!==0)throw Error();
        this.live=true;this.tries=0;this.notice();
      }else if(kind===3&&(b[0]&7)===0){
        const pos=2+body[0]*256+body[1];
        if(pos<body.length&&decoder.decode(body.subarray(2,pos))===this.topic)this.receive(decoder.decode(body.subarray(pos)));
      }
      b=b.slice(j+n);
    }
    this.buffer=b;
  }
  down(tag){
    if(this.tag!==tag||!tag)return;this.tag=null;clearInterval(this.watch);
    if(this.ws){this.ws.onopen=this.ws.onmessage=this.ws.onclose=this.ws.onerror=null;try{this.ws.close()}catch{}}
    if(this.live){this.live=false;this.notice()}
    if(!this.closed)this.timer=setTimeout(()=>this.connect(),Math.min(8000,600*2**Math.min(this.tries++,4))+Math.random()*450);
  }
  retry(){
    if(this.closed)return;
    this.down(this.tag);clearTimeout(this.timer);this.tries=0;this.connect();
  }
  close(){this.closed=true;this.replacement?.close();this.replacement=null;clearTimeout(this.timer);this.down(this.tag)}
}
const ec={name:'ECDH',namedCurve:'P-256'};
async function generateID(){
  const keys=await crypto.subtle.generateKey(ec,false,['deriveBits']);
  return {pub:b64(new Uint8Array(await crypto.subtle.exportKey('raw',keys.publicKey))),
    key:keys.privateKey};
}
async function aes(raw){return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])}
async function seal(key,data){
  const iv=rand(12);
  return b64(concat(iv,new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes(str(data))))));
}
async function openSeal(key,s){
  const a=un64(s);return JSON.parse(decoder.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.subarray(0,12)},key,a.subarray(12))));
}
// 只使用浏览器发现的本地候选地址。无 STUN/TURN，无音视频权限。
// 由房主发起，信令与原牌局消息均使用原有的逐座加密信道。
class TableLinks{
  constructor(net){
    this.net=net;
    this.instance=typeof globalThis.RTCPeerConnection==='function'?token(10):null;
    this.missing=new Set();this.peers=new Map();this.retry=new Map();this.closed=false;
  }
  active(id){return !!this.peers.get(id)?.ready}
  get count(){let n=0;for(const p of this.peers.values())if(p.ready)n++;return n}
  drop(p,wait=3500,quiet=false){
    if(!p||this.peers.get(p.id)!==p)return;
    this.peers.delete(p.id);clearTimeout(p.limit);clearInterval(p.pulse);p.finish?.();
    if(this.net.host)this.retry.set(p.id,Date.now()+wait);
    try{p.dc?.close()}catch{}
    try{p.pc.close()}catch{}
    if(!this.closed&&!quiet)this.net.notice();
  }
  keep(ids){
    for(const p of this.peers.values())if(!ids.includes(p.id))this.drop(p,0,true);
    for(const id of this.missing)if(!ids.includes(id))this.missing.delete(id);
    for(const id of this.retry.keys())if(!ids.includes(id))this.retry.delete(id);
  }
  current(p){return !this.closed&&this.peers.get(p.id)===p}
  signal(p,kind,sdp){
    if(this.current(p))this.net.send(p.id,{t:'rtc',kind,tag:p.tag,guest:p.guest,sdp});
  }
  make(id,guest,tag){
    const pc=new RTCPeerConnection({iceServers:[]});
    const p={id,guest,tag,pc,ready:false};
    this.peers.set(id,p);
    p.limit=setTimeout(()=>this.drop(p,25000),14000);
    const state=()=>{
      if(!this.current(p))return;
      if(['closed','failed','disconnected'].includes(pc.connectionState)||['closed','failed','disconnected'].includes(pc.iceConnectionState))this.drop(p);
    };
    pc.oniceconnectionstatechange=pc.onconnectionstatechange=state;
    pc.ondatachannel=e=>{
      if(!this.net.host&&this.current(p)&&!p.dc&&e.channel.label==='nf-table')this.attach(p,e.channel);
      else e.channel.close();
    };
    return p;
  }
  attach(p,dc){
    p.dc=dc;
    const write=text=>{try{dc.send(text)}catch{this.drop(p)}};
    const probe=()=>{
      if(!this.current(p))return;
      if(Date.now()-p.lastAck>5800){this.drop(p);return}
      write('?');
    };
    dc.onerror=dc.onclose=()=>this.drop(p);
    dc.onmessage=e=>{
      if(!this.current(p)||typeof e.data!=='string')return;
      if(e.data==='?'){write('!');return}
      if(e.data==='!'){
        p.lastAck=Date.now();
        if(!p.ready){this.missing.delete(p.id);clearTimeout(p.limit);p.ready=true;this.net.notice()}
        return;
      }
      this.net.rx(e.data,false,p.id);
    };
    const opened=()=>{
      if(!this.current(p)||p.pulse)return;
      p.lastAck=Date.now();p.pulse=setInterval(probe,1800);probe();
    };
    dc.onopen=opened;if(dc.readyState==='open')opened();
  }
  async describe(p,desc){
    const pc=p.pc;
    await pc.setLocalDescription(desc);
    if(!this.current(p))return;
    if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
      const t=setTimeout(()=>p.finish(),4000);
      p.finish=()=>{clearTimeout(t);pc.onicegatheringstatechange=null;resolve()};
      pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')p.finish()};
    });
    if(this.current(p)){
      const sdp=pc.localDescription.sdp;
      if(!sdp.includes('a=candidate:')){this.missing.add(p.id);this.drop(p,30000);return}
      this.missing.delete(p.id);
      this.signal(p,desc.type,sdp);
    }
  }
  offer(id,guest){
    if(!this.instance||!this.net.host||this.closed||typeof guest!=='string'||guest.length!==14)return;
    const old=this.peers.get(id);
    if(old?.guest===guest)return;
    if(old)this.drop(old,0,true);
    if(Date.now()<(this.retry.get(id)||0))return;
    let p;
    try{
      p=this.make(id,guest,token(12));
      this.attach(p,p.pc.createDataChannel('nf-table',{ordered:true}));
      p.pc.createOffer().then(desc=>this.describe(p,desc)).catch(()=>this.drop(p,30000));
    }catch{this.drop(p,30000);this.retry.set(id,Date.now()+30000)}
  }
  handle(id,x){
    if(!this.instance||this.closed||typeof x.tag!=='string'||x.tag.length!==16||typeof x.sdp!=='string'||x.sdp.length>24000)return;
    let p=this.peers.get(id);
    try{
      if(this.net.host){
        if(x.kind!=='answer'||!p||p.tag!==x.tag||p.guest!==x.guest||p.answered)return;
        p.answered=true;
        p.pc.setRemoteDescription({type:'answer',sdp:x.sdp}).catch(()=>this.drop(p));
      }else if(x.kind==='offer'&&x.guest===this.instance&&p?.tag!==x.tag){
        this.drop(p,0,true);p=this.make(id,x.guest,x.tag);
        p.pc.setRemoteDescription({type:'offer',sdp:x.sdp}).then(()=>p.pc.createAnswer())
          .then(desc=>this.describe(p,desc)).catch(()=>this.drop(p));
      }
    }catch{this.drop(p)}
  }
  send(id,encoded){
    const p=this.peers.get(id);
    if(!p?.ready)return false;
    if(p.dc.readyState!=='open'||Date.now()-p.lastAck>5800||p.dc.bufferedAmount>131072){
      this.drop(p);return false;
    }
    try{p.dc.send(encoded);return true}catch{this.drop(p);return false}
  }
  close(){this.closed=true;this.keep([])}
}

class Channel{
  constructor(room,identity,host,receive,notice){
    Object.assign(this,{room,identity,host,receive,notice,pub:identity.pub});
    this.direct=new TableLinks(this);this.keys=new Map();this.seen=new Set();this.relays=[];this.closed=false;
    this.outgoing=Promise.resolve();this.incoming=Promise.resolve();
  }
  async start(){
    this.openTime=Date.now();this.group=await aes(await digest('nf-v1/join/'+this.room));
    this.private=this.identity.key;
    const topic=(preview?'nanfeng/test/v1/':'nanfeng/v1/')+(await sha('nf-v1/room/'+this.room)).slice(0,36);
    if(this.closed)return;
    const rx=this.rx=(string,remote=true,peer=null)=>{if(typeof string!=='string'||string.length>65536||this.closed)return;
      this.incoming=this.incoming.then(()=>this.decode(string,remote,peer)).catch(()=>{});};
    try{this.local=new BroadcastChannel(topic);this.local.onmessage=e=>{this.near=Date.now();rx(e.data,false)}}catch{}
    this.relays=routes.map(url=>new Relay(url,topic,rx,()=>{if(!this.closed)this.notice()}));
  }
  get joined(){return this.relays.filter(x=>x.live).length}
  reconnect(repair=false){
    const now=Date.now();
    if(this.closed||now-(this.retried||0)<2600)return;
    this.retried=now;
    const up=this.relays.filter(r=>r.live);
    for(const r of this.relays)if(!r.live&&(!r.tag||now-r.last>9000))r.retry();
    // 同时保留一条在线线路，即使某一条只响应心跳、不再转发消息。
    const stale=up.find(r=>now-r.last>9500);
    if(stale)stale.retry();
    else if(repair&&up.length>1){
      this.rotation=((this.rotation??-1)+1)%up.length;
      up[this.rotation].retry();
    }else if(repair&&up.length===1){
      const r=up[0];
      if(!r.replacement){
        const backup=new Relay(r.url,r.topic,r.receive,()=>{
          if(!backup.live||this.closed||r.replacement!==backup)return;
          const idx=this.relays.indexOf(r);
          if(idx<0)return;
          r.replacement=null;this.relays[idx]=backup;r.close();
          backup.notice=()=>{if(!this.closed)this.notice()};
          this.notice();
        });
        r.replacement=backup;
        setTimeout(()=>{if(r.replacement===backup){r.replacement=null;backup.close()}},11000);
      }
    }
  }
  async link(pub){
    if(this.keys.has(pub))return this.keys.get(pub);
    if(typeof pub!=='string'||pub.length!==87)throw Error();
    const other=await crypto.subtle.importKey('raw',un64(pub),ec,false,[]);
    const secret=await crypto.subtle.deriveBits({name:'ECDH',public:other},this.private,256);
    const m=await crypto.subtle.importKey('raw',secret,'HKDF',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:bytes(this.room),info:bytes('nf-v1/seat')},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    if(this.keys.size<32)this.keys.set(pub,key);return key;
  }
  send(to,data){
    this.outgoing=this.outgoing.then(async()=>{
      if(this.closed||!this.group)return;
      const envelope={a:this.pub,b:to,id:token(12),box:to?await seal(await this.link(to),data):null};
      const encoded=await seal(this.group,envelope);
      if(this.closed)return;
      if(to&&data.t!=='rtc'&&data.t!=='welcome'&&this.direct.send(to,encoded)){
        if(!['leave','stop','leader','pull'].includes(data.t)&&!data.relay)return;
      }
      if(this.local)try{this.local.postMessage(encoded)}catch{}
      for(const r of this.relays)r.send(encoded);
    }).catch(()=>{if(!this.closed)this.notice('无法发送消息，请重连')});
    return this.outgoing;
  }
  async decode(s,remote,peer){
    if(this.closed||!this.group)return;
    const x=await openSeal(this.group,s);
    if(!x||(peer&&(peer!==x.a||x.b!==this.pub))||x.a===this.pub||this.seen.has(x.id)||typeof x.a!=='string'||x.a.length!==87)return;
    if(x.b!==this.pub&&(x.b!==null||!this.host))return;
    this.seen.add(x.id);if(this.seen.size>600)this.seen.delete(this.seen.values().next().value);
    const data=x.b===null?{t:'hello'}:await openSeal(await this.link(x.a),x.box);
    if(remote&&x.b!==null)this.remoteAt=Date.now();
    if(!this.closed)await this.receive(x.a,data);
  }
  close(){this.closed=true;this.direct.close();this.local?.close();this.relays.forEach(r=>r.close())}
}

const TURN_MS=20000,OFFLINE_MS=3000,HEARTBEAT_MS=650;
const REJOIN_MS=30000;
// Housekeeping can change hosts after 3 s. Each human seat gets its own
// recovery window, starting once per outage, independent of whose turn it is.
function setPresence(p,online){
  if(online)delete p.autoAt;
  else if(p.online||!Number.isFinite(p.autoAt))p.autoAt=Date.now()+REJOIN_MS;
  p.online=online;
}
function graceLeft(s){
  if(s?.phase!=='game'||s.bots)return 0;
  const p=s.seats[s.game.turn];
  return !p.online&&!p.bot?Math.max(0,Math.min(REJOIN_MS,(p.autoAt||0)-Date.now())):0;
}
function localBackup(snapshot,sentAt){
  // Keep remaining durations when another phone's wall clock differs.
  if(snapshot?.phase==='game'){
    const now=Date.now();
    for(const p of snapshot.seats)if(!p.online&&!p.bot){
      const left=Number.isFinite(sentAt)&&Number.isFinite(p.autoAt)?p.autoAt-sentAt:REJOIN_MS;
      p.autoAt=now+Math.max(0,Math.min(REJOIN_MS,left));
    }
  }
  return snapshot;
}
// Concurrent hosts can exist during a partition. Prefer more player decisions,
// then a newer election, a fresher starting log, and finally the lower seat.
function orderOf(s){return [s.manual||0,s.term||0,s.base||0,-(s.owner||0)]}
function preferred(a,b){
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i];
  return false;
}
function waitingForPlayer(s){
  if(s.bots||s.phase!=='game')return false;
  const q=s.game;
  return !s.seats[q.turn].online&&(q.stage==='ask'||options(q,q.turn).some(([k])=>k!=='d'));
}
const RULES_ID='nf-gd-v11';
const players8=['xxd','pxb','lyt','zsc'];
const VERSION_NOTE='牌桌版本不同，请让房主用新版网页重新保存邀请文件，四家使用同一版。';
const validCode=x=>/^NF-[A-Za-z0-9_-]{22}$/.test(x);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function receiptFor(z){
  return {id:z.id,prior:z.prior,seed:token(24),lock:null,seal:null,trail:{}};
}
// 旧标签页的快照也要在首次绘制前做同样的处理。
function privateView(v){
  if(v?.game){
    v.game.turn=seatTurn(v.game,v.me);
    v.game.log=publicMoves(v.game.log);
  }
  return v;
}
class Session{
  constructor(saved,hooks){
    this.data=saved;this.hooks=hooks;this.host=!!saved.state;this.bots=!!saved.state?.bots;
    this.s=saved.state;this.v=privateView(saved.v)||null;this.last=new Map();this.started=Date.now();this.lastHost=0;
    this.queue=Promise.resolve();this.pending=saved.pending||null;this.stopped=false;this.failed='';this.dead=false;
  }
  static async create({room,name,bots},hooks){
    if(!bots&&(!globalThis.crypto?.subtle||typeof WebSocket==='undefined'))throw Error('当前窗口不支持加密联机。请使用支持 Web Crypto 和 WebSocket 的 HTML 阅读器并允许联网，或用电脑浏览器打开。');
    if(!bots&&!players8.includes(name))throw Error('请先选择选手');
    const d={room:room||(bots?'practice':'NF-'+token()),name,identity:bots?null:await generateID()};
    if(!room)d.state=initialRoom(d.room,name,bots);
    if(d.state&&!bots)d.state.seats[0].id=d.identity.pub;
    return new Session(d,hooks);
  }
  // Seat order never changes. Only the authority for this table moves.
  get owner(){return this.s?.owner??this.v?.owner??0}
  get guests(){return this.s.seats.filter((_,i)=>i!==this.owner)}
  // A solo survivor must be able to recover without a vote. Every seated
  // browser therefore receives a full snapshot through its own sealed channel.
  get snapshot(){return this.host?this.s:this.data.backup}
  get paused(){return !!this.v?.waiting}
  get eligible(){
    return !this.asleep&&!this.recovering&&!this.host&&this.v?.phase==='game'&&!!this.data.backup&&
      Date.now()-(this.lastHost||this.started)>=OFFLINE_MS;
  }
  switchRole(host){
    this.host=this.net.host=host;
    this.net.direct.close();this.net.direct=new TableLinks(this.net);
    clearTimeout(this.botTimer);clearTimeout(this.electionTimer);this.pending=null;this.last.clear();
    this.lastHost=0;
  }
  armElection(){
    clearTimeout(this.electionTimer);
    if(this.asleep||this.recovering||this.host||this.stopped||this.v?.phase!=='game')return;
    const due=(this.lastHost||this.started)+OFFLINE_MS;
    this.electionTimer=setTimeout(()=>this.serial(()=>this.campaign()),Math.max(0,due-Date.now()));
  }
  campaign(){
    if(!this.eligible||this.failed||this.dead)return;
    const s=this.data.backup,me=this.v.me;
    if(s.stamp.id!==this.v.stamp.id||s.game.ops.length!==this.v.game.n||
       s.seats[me].id!==this.data.identity.pub)return;
    this.switchRole(true);
    this.s=this.data.state=s;
    this.data.backup=this.data.hostID=this.data.v=null;
    s.owner=me;s.term=(s.term||0)+1;s.base=s.game.ops.length;
    s.seats.forEach((p,i)=>setPresence(p,!!p.bot||i===me));
    this.data.turnKey=s.stamp.id+'/'+s.game.ops.length;
    this.broadcast();this.announce();
    this.notice('已接管牌桌，正在同步其他玩家');
  }
  // Announcements are small. Fetch a matching snapshot before changing roles.
  // Repeat for absent seats so a returning former host can find us.
  announce(){
    if(!this.host||!this.s.game)return;
    const s=this.s;
    for(const p of this.guests)if(p&&!p.online)
      this.net.send(p.id,{t:'leader',sid:s.stamp.id,order:orderOf(s)});
  }
  migration(id,x){
    const local=this.snapshot;
    if(!local?.game||x.sid!==local.stamp.id)return;
    const i=local.seats.findIndex(p=>p?.id===id);
    if(i<0||i===this.v.me)return;
    if(x.t==='pull'){
      if(this.host)this.sendOne(i,true);
      return;
    }
    if(!Array.isArray(x.order)||x.order.length!==4||!x.order.every(Number.isSafeInteger)||
       x.order[3]!==-i)return;
    if(preferred(x.order,orderOf(local)))this.net.send(id,{t:'pull',sid:x.sid});
  }
  adopt(id,x){
    const a=this.snapshot,b=x.backup,me=this.v?.me;
    if(!a?.game||!b?.game||a.game.scoring!==b.game.scoring||!x.v||a.id!==b.id||x.v.id!==a.id||
       b.stamp?.id!==a.stamp.id||b.stamp.seal!==a.stamp.seal||
       b.seats?.[b.owner??0]?.id!==id||a.seats[b.owner??0]?.id!==id||
       b.seats[me]?.id!==this.data.identity.pub||x.v.me!==me||
       x.v.rev!==b.rev||x.v.stamp?.id!==b.stamp.id||
       !preferred(orderOf(b),orderOf(a)))return false;
    // Keep verification evidence for the common prefix only. Decisions made
    // after a partition cannot be combined into one legal move sequence.
    let n=0;
    while(n<a.game.ops.length&&eq(a.game.ops[n],b.game.ops[n]))n++;
    const fork=n<a.game.ops.length;
    if(fork){
      const trail=this.data.receipt?.trail||{};
      for(const k of Object.keys(trail))if(Number(k)>n)delete trail[k];
    }
    this.switchRole(false);
    this.s=this.data.state=null;this.data.hostID=id;this.v.rev=0;
    this.notice(fork?'网络恢复，已切换牌谱，部分操作已回退':'已同步新房主');
    return true;
  }
  persist(){
    if(this.stopped||this.dead||this.bots)return;
    this.lastSave=Date.now();this.data.pending=this.pending;
    return this.hooks.save(this.data);
  }
  change(){if(!this.stopped)this.hooks.change(this)}
  issue(reason){this.failed=reason;this.change()}
  notice(x){if(!this.stopped)this.hooks.notice(x)}
  serial(fn){
    this.queue=this.queue.then(()=>{if(!this.stopped)return fn()}).catch(e=>{this.issue('同步暂停，请刷新网页恢复本桌。'+(e.message||''))});
    return this.queue;
  }
  async start(){
    if(this.bots){this.s.seats.forEach(x=>x.online=true);return this.serial(()=>this.begin())}
    if(this.host)for(const p of this.guests)if(p){
      this.last.set(p.id,Date.now());
      if(!p.online&&this.s.phase==='game')setPresence(p,false);
    }
    // Persist the guest key before the host can reserve a seat for it.
    // A mobile browser may disappear before the first state arrives.
    if(!this.host&&!this.v)await this.persist();
    else this.persist();
    if(this.stopped)return;
    this.change();
    const net=this.net=new Channel(this.data.room,this.data.identity,this.host,
      (id,msg)=>this.serial(()=>this.message(id,msg)),
      err=>{if(err)this.notice(err);this.ping(true);this.change()});
    await net.start();if(this.stopped)return;
    if(this.host&&this.s.phase==='game')this.v=look(this.s,this.owner);
    if(this.v?.phase==='game'&&this.snapshot?.game){
      // A restored seat may belong to a former host. Probe before advancing it.
      this.sleepAt=Date.now()-OFFLINE_MS;
      this.resumeTable();
    }else if(this.host)await this.serial(()=>{if(this.host)return this.advance()});
    else {this.armElection();this.ping(true);this.change()}
    this.timer=setInterval(()=>this.ping(false),HEARTBEAT_MS);
    this.checkTimer=setInterval(()=>this.status(),100);
  }
  get lost(){return !this.host&&(!this.lastHost||Date.now()-this.lastHost>=OFFLINE_MS)}
  get asleep(){return !!this.sleepAt&&this.v?.phase==='game'}
  suspendTable(){
    if(this.stopped||this.dead||this.bots||this.sleepAt)return;
    // A second freeze during sync must not let a former host skip recovery.
    this.sleepAt=this.recovering?Date.now()-OFFLINE_MS:Date.now();this.skipCalls=true;this.persist();
    if(!this.asleep)return;
    clearTimeout(this.electionTimer);clearTimeout(this.botTimer);
    this.recovering=0;
  }
  resumeTable(){
    if(this.stopped||this.dead||this.bots||!this.net)return;
    if(!this.asleep){
      this.sleepAt=0;this.wake();return;
    }
    const now=Date.now(),long=now-this.sleepAt>=OFFLINE_MS-HEARTBEAT_MS;
    this.sleepAt=0;
    if(long){
      // Rebuild stale mobile data channels, keeping the existing relay paths.
      this.net.direct.close();this.net.direct=new TableLinks(this.net);
      this.net.reconnect(true);
    }
    if(!this.host||long){
      this.recovering=now+(this.host?2*HEARTBEAT_MS:OFFLINE_MS);
      this.nextProbe=0;
      this.pending=null;
      this.status();this.change();
    }else{
      this.wake();this.bot();
    }
  }
  probe(){
    // Contact every known seat, including a possible new owner.
    const s=this.snapshot;
    if(s?.game)for(const p of s.seats)if(p&&p.id!==this.data.identity.pub)
      this.net.send(p.id,{t:'pull',sid:s.stamp.id});
    if(!this.host)this.ping(true);
  }
  wake(manual=false){
    if(this.stopped||this.bots||!this.net||this.dead)return;
    if(manual)this.net.direct.retry.clear();
    this.net.reconnect(manual);this.ping(true);this.change();
  }
  status(){
    if(this.dead||this.stopped||this.asleep)return;
    const now=Date.now();
    if(this.recovering){
      if(now<this.recovering){
        if(now>=this.nextProbe){this.nextProbe=now+HEARTBEAT_MS;this.probe()}
        return;
      }
      this.recovering=0;
      if(this.host){
        for(const p of this.guests)if(p?.online)this.last.set(p.id,now);
        this.wake();this.bot();
      }
      else {this.armElection();this.ping(true);this.change()}
    }
    if(this.freeNames&&!this.v)return;
    if(!this.lost&&now-this.lastSave>300000)this.persist();
    if(this.eligible&&!this.failed)this.serial(()=>this.campaign());
    if(!this.host&&now-(this.lastHost||this.started)>1500&&now-(this.lastRepair||0)>2600){
      this.lastRepair=now;this.wake(!!this.lastHost||!!this.data.hostID);
    }
    if(this.host){
      if(this.guests.some(p=>p&&!p.online)&&now-(this.lastRepair||0)>8000){
        this.lastRepair=now;this.net.reconnect(false);
      }
      const limit=this.s.phase==='game'?OFFLINE_MS:30000;
      const silent=p=>p?.online&&Date.now()-(this.last.get(p.id)??this.started)>=limit;
      if(this.guests.some(silent))this.serial(()=>{
        if(!this.host||this.asleep||this.recovering)return;
        let dirty=false;
        for(const p of this.guests)if(silent(p)){setPresence(p,false);dirty=true}
        if(dirty){this.broadcast();this.announce()}
      });
    }
    if(now-(this.lastPaint||0)>=900&&(!this.v||this.lost||(!this.net?.joined&&this.v.phase==='lobby'))){
      this.lastPaint=now;this.change();
    }
  }
  ping(force){
    if(this.stopped||this.bots||this.dead||!this.net||this.asleep||(this.host&&this.recovering))return;
    if(this.host){
      this.announce();
      if(force&&this.s)this.sendAll();
      return;
    }
    if(!this.data.hostID){this.net.send(null);return}
    if(this.freeNames&&!this.v)return;
    if(this.pending)this.pending.sent=Date.now();
    this.net.send(this.data.hostID,{
      t:'sync',relay:force||this.lost,term:this.v?.term,sid:this.v?.stamp?.id,
      rtc:this.net.direct.instance,rules:RULES_ID,name:this.data.name,
      rev:force?-1:this.v?.rev||-1,cmd:this.pending?.cmd||null
    });
  }
  async message(id,x){
    if(this.stopped||!x||typeof x.t!=='string')return;
    if(this.asleep&&x.t!=='stop')return;
    if(this.recovering){
      if(x.t==='tick'||x.t==='pull'||(this.host&&x.t==='sync'))return;
    }
    if(x.t==='leader'||x.t==='pull')return this.migration(id,x);
    const changing=x.t==='state'&&(this.host||id!==this.data.hostID);
    if(changing&&!this.adopt(id,x))return;
    if(x.t==='rtc'){
      if(this.host?this.guests.some(p=>p?.id===id):id===this.data.hostID)this.net.direct.handle(id,x);
      return;
    }
    if(this.host){
      const s=this.s;
      if(x.t==='hello'){this.net.send(id,{t:'welcome',rules:RULES_ID});return}
      let i=s.seats.findIndex(p=>p?.id===id);
      if(x.t==='leave'){
        if(i>=0&&i!==this.owner&&['lobby','over'].includes(s.phase)){s.seats[i]=null;s.scores[i]=0;this.broadcast()}
        return;
      }
      if(x.t!=='sync')return;
      if(x.rules!==RULES_ID){
        // Leave a seated old client's recovery record intact during rollout.
        if(i>=0)return;
        return this.net.send(id,{t:'stop',why:VERSION_NOTE});
      }
      let dirty=false;
      if(i<0){
        if(!['lobby','over'].includes(s.phase))return this.net.send(id,{t:'stop',why:'已经开局，请等本局结束后再加入。'});
        i=s.seats.indexOf(null);
        if(i<0)return this.net.send(id,{t:'stop',why:'牌桌已满 4 人，换一桌试试。'});
        if(!players8.includes(x.name)||s.seats.some(p=>p?.name===x.name))
          return this.net.send(id,{t:'pickName',name:x.name,free:players8.filter(n=>!s.seats.some(p=>p?.name===n))});
        s.seats[i]={name:x.name,id,ready:false,online:true};dirty=true;
      }
      if(s.game&&x.sid===s.stamp.id&&x.term!==s.term){
        this.sendOne(i,true);return;
      }
      this.last.set(id,Date.now());
      this.net.direct.offer(id,x.rtc);
      if(!s.seats[i].online){setPresence(s.seats[i],true);dirty=true}
      const c=x.cmd;
      if(c&&c.round===s.round){
        if(c.kind==='ready'&&['lobby','over'].includes(s.phase)&&typeof c.value==='boolean'&&s.seats[i].ready!==c.value){
          s.seats[i].ready=c.value;dirty=true;
        }
        if(c.kind==='move'&&c.term===s.term&&s.phase==='game'&&c.sid===s.stamp.id&&c.n===s.game.ops.length){
          if(doMove(s,i,c.value))dirty=true;
        }
        if(c.kind==='commit'&&s.phase==='commit'&&c.sid===s.stamp.id&&!s.stamp.commits[i]&&/^[0-9a-f]{64}$/.test(c.value)){
          s.stamp.commits[i]=c.value;dirty=true;
        }
        if(c.kind==='seed'&&s.phase==='open'&&c.sid===s.stamp.id&&!s.stamp.seeds[i]&&typeof c.value==='string'&&c.value.length===32){
          if(await commit(c.sid,i,c.value)===s.stamp.commits[i]){s.stamp.seeds[i]=c.value;dirty=true}
        }
      }
      if(dirty)await this.advance();
      else if(x.rev!==s.rev||c)this.sendOne(i,x.relay===true);
      else this.net.send(id,{t:'tick',rev:s.rev,term:s.term,relay:x.relay});
      return;
    }
    if(x.t==='welcome'&&!this.data.hostID){if(x.rules!==RULES_ID){this.dead=true;this.issue(VERSION_NOTE);return}this.data.hostID=id;this.persist();this.ping(true);return}
    if(id!==this.data.hostID)return;
    if(x.t==='pickName'&&!this.v&&x.name===this.data.name&&Array.isArray(x.free)){
      this.freeNames=players8.filter(n=>x.free.includes(n));
      this.issue('选手已被占用，请选择其他选手');return;
    }
    if(!['state','tick','stop'].includes(x.t))return;
    if(x.t==='tick'&&x.term!=null&&x.term!==this.v?.term){this.ping(true);return}
    if(x.t==='state'&&(!x.v||x.v.id!==this.data.room||x.v.rev<(this.v?.rev||0)))return;
    const back=this.lost;this.lastHost=Date.now();
    if(back||changing)this.skipCalls=true;
    if(x.t==='stop'){
      this.net.direct.close();
      // A peer still running the previous release is not a room dissolution.
      if(x.why===VERSION_NOTE){this.issue(VERSION_NOTE);this.stop();return}
      this.dead=true;this.issue(x.why);return;
    }
    if(x.t==='tick'){if(this.v?.rev===x.rev)this.skipCalls=false;this.armElection();if((this.v?.rev||0)<x.rev)this.ping(true);if(back)this.change();return}
    const v=privateView(x.v),c=this.pending?.cmd;
    if(v.phase==='game'&&v.game.stage==='play'){
      const end=Date.now()+Math.min(TURN_MS,Math.max(0,x.remaining??TURN_MS));
      const same=!changing&&!this.v?.waiting&&this.v?.stamp?.id===v.stamp.id&&this.v?.game?.n===v.game.n;
      this.data.turnEnd=same?Math.min(this.data.turnEnd||end,end):end;
      this.data.frozen=v.waiting?Math.max(0,end-Date.now()):null;
    }
    if(c){
      const done=c.round!==v.round||(c.kind==='move'&&(v.phase!=='game'||c.n!==v.game.n))||
        (c.kind==='ready'&&(v.seats[v.me].ready===c.value||!['lobby','over'].includes(v.phase)))||
        (c.kind==='commit'&&(v.phase!=='commit'||!!v.stamp.commits[v.me]))||
        (c.kind==='seed'&&(v.phase!=='open'||!!v.stamp.opened[v.me]));
      if(done)this.pending=null;
    }
    this.data.backup=localBackup(x.backup||null,x.sentAt);
    if(v.phase==='over'&&!v.bots&&v.leagueRound?.[0]===v.stamp?.id&&this.data.receipt?.id===v.stamp.id)
      ranks.observeRound?.(v.leagueRound);
    if(this.recovering){
      this.recovering=0;
      if(!changing)this.notice('已同步最新牌局');
    }
    this.failed='';this.v=this.data.v=v;this.armElection();
    if(this.skipCalls){this.quietView=v;this.skipCalls=false}
    const z=v.stamp;
    if(v.phase==='commit'){
      if(!this.data.receipt||this.data.receipt.id!==z.id)this.data.receipt=receiptFor(z);
      this.persist();
      if(!z.commits[v.me]){
        const value=await commit(z.id,v.me,this.data.receipt.seed);
        this.command('commit',value);
      }
    }
    if(v.phase==='open'){
      const a=this.data.receipt;
      if(!a||a.id!==z.id||(a.lock&&!eq(a.lock,z.commits))||a.prior!==z.prior||await commit(z.id,v.me,a.seed)!==z.commits[v.me]){
        this.issue('开局摘要不一致，已暂停发牌。请房主重新开桌。');return;
      }
      a.lock=z.commits.slice();this.persist();
      if(!z.opened[v.me])this.command('seed',a.seed);
    }
    if(v.game)this.observe(v);
    this.persist();this.change();
    if(changing||!v.seats[v.me]?.online)this.ping(true);
  }
  command(kind,value){
    if(this.stopped||!this.v)return;
    const v=this.v;
    this.pending={sent:0,cmd:{term:v.term,round:v.round,sid:v.stamp?.id,n:v.game?.n,kind,value}};
    this.persist();this.ping(true);this.change();
  }
  observe(v){
    const z=v.stamp,a=this.data.receipt,g=v.game;
    if(!a||a.id!==z.id)return;
    if(v.phase==='game'){
      if(!a.seal)a.seal=z.seal;
      if(a.seal!==z.seal||!eq(a.lock,z.commits))this.failed='开局摘要已变化，请暂停本桌。';
      const sig=trace(g.h[v.me],g.turn,g.left,g.m[v.me]);
      if(a.trail[g.n]&&a.trail[g.n]!==sig)this.failed='手牌记录不一致，请暂停本桌。';
      else a.trail[g.n]=sig;
    }
  }
  sendOne(i,force=false){
    const s=this.s,p=s.seats[i];
    if(!p||(!force&&!p.online))return;
    const remaining=s.phase==='game'&&s.game.stage==='play'?
      this.data.frozen??Math.max(0,this.data.turnEnd-Date.now()):undefined;
    this.net?.send(p.id,{t:'state',relay:force,sentAt:Date.now(),backup:s.game?clone(s):null,v:look(s,i),remaining});
  }
  sendAll(){if(!this.bots)for(let i=0;i<4;i++)if(i!==this.owner)this.sendOne(i)}
  broadcast(){
    if(this.stopped)return;
    if(this.s.phase==='game'&&this.s.game.stage==='play'){
      const key=this.s.stamp.id+'/'+this.s.game.ops.length;
      if(this.data.turnKey!==key){
        this.data.turnKey=key;this.data.turnEnd=Date.now()+TURN_MS;this.data.frozen=null;
      }
      if(waitingForPlayer(this.s)||graceLeft(this.s)){
        this.data.frozen??=Math.max(0,this.data.turnEnd-Date.now());
      }else if(this.data.frozen!=null){
        this.data.turnEnd=Date.now()+this.data.frozen;this.data.frozen=null;
      }
    }
    else this.data.frozen=null;
    this.net?.direct.keep(this.guests.filter(Boolean).map(p=>p.id));
    ranks.settle(this.s);
    if(!this.s.honours||this.s.phase==='over'||this.s.phase==='lobby')refreshHonours(this.s);
    this.s.rev++;
    this.v=look(this.s,this.owner);if(this.v.game)this.observe(this.v);
    this.sendAll();this.persist();this.change();this.bot();
  }
  async begin(){
    if(!prepare(this.s))return;
    const z=this.s.stamp,a=this.data.receipt=receiptFor(z);
    if(this.bots&&!globalThis.crypto?.subtle){
      const w=sampleLocal();if(z.prior!==null)w.dealer=z.prior;installGame(this.s,w);this.broadcast();return;
    }
    z.commits[this.owner]=await commit(z.id,this.owner,a.seed);
    if(this.bots)for(let i=1;i<4;i++){z.seeds[i]=token(24);z.commits[i]=await commit(z.id,i,z.seeds[i])}
    await this.advance();
  }
  async advance(){
    const s=this.s,z=s.stamp;
    if(s.phase==='commit'&&z.commits.every(Boolean)){
      this.data.receipt.lock=z.commits.slice();s.phase='open';z.seeds[this.owner]=this.data.receipt.seed;
    }
    if(s.phase==='open'&&z.seeds.every(Boolean)){
      const w=await shuffled(z.id,z.seeds,z.prior);installGame(s,w);
    }
    this.broadcast();
  }
  action(kind,value){
    if(this.asleep||this.recovering||this.failed||this.stopped||this.pending||!this.v)return;
    if(!this.host){if(this.lost){this.ping(true);this.notice('正在恢复连接');return}this.command(kind,value);return}
    const n=this.s.game?.ops.length,sid=this.s.stamp?.id;
    return this.serial(async()=>{
      if(!this.host||this.asleep||this.recovering)return;
      if(kind==='start'){if(!canDeal(this.s))this.notice('等四家就座并准备后再开局');else await this.begin()}
      else if(kind==='move'&&!this.paused&&this.s.stamp?.id===sid&&n===this.s.game?.ops.length&&doMove(this.s,this.owner,value))this.broadcast();
      else if(kind==='free'&&value>=0&&value!==this.owner&&['lobby','over'].includes(this.s.phase)&&this.s.seats[value]&&!this.s.seats[value].online){
        this.s.seats[value]=null;this.s.scores[value]=0;this.broadcast();
      }
    });
  }
  bot(){
    clearTimeout(this.botTimer);
    if(!this.host||this.stopped||this.s.phase!=='game')return;
    const auto=()=>!this.asleep&&!this.recovering&&this.host&&this.s.phase==='game'&&this.s.game.turn!==this.owner&&
      (this.bots||!this.s.seats[this.s.game.turn].online);
    if(!auto()||waitingForPlayer(this.s))return;
    const game=this.s.game,n=game.ops.length;
    const grace=graceLeft(this.s);
    this.botTimer=setTimeout(()=>this.serial(()=>{
      if(!auto()||game!==this.s.game||game.ops.length!==n||waitingForPlayer(this.s))return;
      if(graceLeft(this.s)>0)return this.bot();
      const q=this.s.game;
      // Never claim, pass, win or declare a kong for an absent human.
      const action=this.bots||!q.picked?botMove(q):['d',q.h[q.turn].at(-1)];
      if(!q.out&&doMove(this.s,q.turn,action,true))this.broadcast();
    }),Math.max(grace,game.stage==='ask'?640:850));
  }
  async leave(){
    if(this.net){
      if(this.host)for(const p of this.guests)if(p)this.net.send(p.id,{t:'stop',why:'房主已解散这桌牌局。'});
      if(!this.host&&!this.dead&&this.data.hostID)this.net.send(this.data.hostID,{t:'leave'});
      await Promise.race([this.net.outgoing,delay(450)]);
    }
    this.stop();
  }
  stop(){this.stopped=true;clearTimeout(this.botTimer);clearTimeout(this.electionTimer);clearInterval(this.timer);clearInterval(this.checkTimer);this.net?.close()}
}

const $=s=>document.querySelector(s);
const main=$('#main'),overlay=$('#overlay');
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const hostPage=globalThis.location?.protocol==='https:'?location.origin+location.pathname:'';
const fragment=(globalThis.location?.hash||'').slice(1).replace(/^room=/,'');
let joinCode=validCode(fragment)?fragment:$('meta[name=room]').content;
function tableURL(key){return hostPage&&validCode(key)?hostPage+'#room='+key:''}
window.addEventListener('hashchange',()=>{
 if(room||joining){
  history.replaceState(null,'',location.pathname+location.search+(joinCode?'#room='+joinCode:''));
  toast('请在新标签页打开另一桌邀请');return;
 }
 location.reload();
});
const ranks=createRanks();
const pristine='<!doctype html>\n'+document.documentElement.outerHTML;
function standalone(){
  if(!document.querySelector('link#skin'))return pristine;
  const css=Array.from(document.querySelector('#skin').sheet.cssRules,r=>r.cssText).join('\n');
  return pristine.replace(/<link rel="preload"[^>]*>/g,'')
    .replace(/<link id="skin"[^>]*>/,()=>'<style id="skin">'+css+'</style>')
    .replace(/<script src="[^"]+"[\s\S]*?<\/script>\s*<script id="game-code"[^>]*><\/script>/,
      ()=>'<script>'+createRanks.toString()+'\n('+startNanfeng.toString()+')();</scr'+'ipt>');
}
if(preview)document.title='【测试版】'+document.title;
const sessionKey='nanfeng/v7/'+(preview?'test/':'')+(joinCode||'default');

const line=(...xs)=>xs.join('<span class="sep">·</span>');
const btn=(act,html,cls='flat',extra='')=>'<button type="button" class="'+cls+'" data-do="'+act+'" '+extra+'>'+html+'</button>';
const iconBtn=(act,s,label,cls='roundBtn')=>btn(act,icon(s,20),cls,'aria-label="'+label+'" title="'+label+'"');
const book=()=>btn('rules',icon('book',18)+'玩法','bookBtn');
const full=()=>document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen?iconBtn('full','full','切换全屏','roundBtn outline'):'';
const titles=['','MJ King','MJ Prince','MJ Worker','MJ ATM'];
const crown='<svg viewBox="0 0 32 19" aria-hidden="true"><path d="M2 4l8 5 6-8 6 8 8-5-3 13H5Z" fill="#f4be46" stroke="#fff0ac" stroke-linejoin="round"/><path d="M6 14h20" stroke="#995719"/><path d="M16 6l2 3-2 3-2-3z" fill="#bf3927"/></svg>';
const atm='<svg viewBox="0 0 28 23" aria-hidden="true"><rect x="1" y="1" width="26" height="14" rx="4" fill="#0a503f" stroke="#9ceeb3" stroke-width="2"/><path d="M5 8h18" stroke="#021f1a" stroke-width="4"/><path d="M7 8h14v13H7Z" fill="#65ce93" stroke="#d7ffb5"/><circle cx="14" cy="14" r="3" fill="#14684c"/></svg>';
function award(rank){
  return Number.isInteger(rank)&&titles[rank]?'<span class="mjTitle tier'+rank+'">'+titles[rank]+'</span>':'';
}
function seatRank(v,i){
  const rank=v?.honours?.tiers?.[players8.indexOf(v?.seats[i]?.name)];
  return !v?.bots&&Number.isInteger(rank)&&rank>=1&&rank<=4?rank:0;
}
function avatar(i,rank=0){
  return '<span class="avatar tint'+i+(rank?' tier'+rank:'')+'" aria-hidden="true">'+'梅蘭竹菊'[i]+(rank===1?crown:rank===4?atm:'')+'</span>';
}

const stamp=(s,cls='')=>'<span class="net '+cls+'">'+icon('wifi',16)+s+'</span>';
const band=(lead,tools='')=>'<header class="top">'+lead+'<div class="headtools">'+tools+book()+full()+'</div></header>';
const footer=()=>btn('fair',icon('shield',18)+'四家共同洗牌 · 局后可验牌','foot flat');
let room=null,nickname='',joining=false,selected=-1,selectedAt='',popup='',toastTimer,previousFocus,stickyError='',openDate=0,checkData=null,lastCache=null;
function playerPicker(){
  return '<select id="nickname" aria-label="选手"><option value="" disabled '+(!players8.includes(nickname)?'selected':'')+'>请选择选手</option>'+
    players8.map(n=>'<option '+(nickname===n?'selected':'')+'>'+n+'</option>').join('')+'</select>';
}
function toast(s){
  const box=$('#toast');box.textContent=s;box.classList.add('active');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('active'),3100);
}
function dialog(type,title,html,wide=false){
  if(popup==='rank')clearTimeout(monthTimer);
  if(!popup)previousFocus=document.activeElement;
  popup=type;overlay.innerHTML='<section class="modal '+(wide?'large':'')+'" role="dialog" aria-modal="true" aria-labelledby="dialogTitle"><div class="modHead"><h2 id="dialogTitle">'+title+'</h2>'+iconBtn('close','x','关闭')+'</div><div class="modBody">'+html+'</div></section>';
  main.inert=true;overlay.querySelector('input, .modBody button, .modHead button')?.focus({preventScroll:true});
}
function closeDialog(){
  if(popup==='rank')clearTimeout(monthTimer);
  if(popup==='sound')silence();
  overlay.innerHTML='';main.inert=false;popup='';
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
}
// A record is scoped to a room. The room secret and the entire game stay
// inside the ciphertext. Neither CryptoKey can be exported as raw bytes.
const DAY=86400000, vaultName='nf-return-v1-'+(preview?'test':'live');
let db=null,seatRows=[],active=null;
const roomId=code=>sha(vaultName+'/'+code);
function storageWarning(){
  stickyError='浏览器未能保存座位，请保持本页打开。';
  toast(stickyError);
}
function transaction(mode,fn){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('rooms',mode);
    tx.onabort=()=>reject(tx.error);
    const req=fn(tx.objectStore('rooms'));
    tx.oncomplete=()=>resolve(req?.result);
  });
}
async function openVault(){
  if(!globalThis.indexedDB||!navigator.locks||!globalThis.crypto?.subtle)return;
  db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open(vaultName,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('rooms',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  db.onversionchange=()=>{db.close();db=null};
}
async function listSeats(){
  seatRows=[];
  if(!db)return;
  const rows=[];
  await transaction('readwrite',store=>{
    const cursor=store.openCursor();
    cursor.onsuccess=()=>{
      const p=cursor.result;
      if(!p)return;
      const {id,until,label}=p.value;
      if(until>Date.now()&&/^[0-9a-f]{64}$/.test(id))rows.push({id,until,label});
      else p.delete();
      p.continue();
    };
  });
  seatRows=rows.sort((a,b)=>b.until-a.until);
}
async function claim(id){
  if(!db)return null;
  return new Promise((resolve,reject)=>{
    navigator.locks.request(vaultName+id,{ifAvailable:true},lock=>{
      if(!lock){reject(Error('这桌已在另一个标签页打开，请先关闭或暂离该页面。'));return}
      return new Promise(release=>resolve({id,release,queue:Promise.resolve()}));
    }).catch(reject);
  });
}
async function readSeat(a){
  const row=await transaction('readonly',store=>store.get(a.id));
  if(!row)return null;
  if(!(row.until>Date.now())){
    await transaction('readwrite',store=>store.delete(a.id));
    return null;
  }
  const d=await openSeal(row.key,row.box);
  if(!validCode(d.room)||await roomId(d.room)!==a.id||row.privateKey.extractable||
     row.privateKey.type!=='private'||row.key.extractable)throw Error('本机座位记录无效');
  a.key=row.key;
  d.identity.key=row.privateKey;
  // Never replay an unconfirmed decision after closing the page.
  d.pending=null;
  return d;
}
function localSave(d){
  const a=active;
  if(!a||a.closing||room?.dead)return;
  const {identity,...rest}=d;
  const snapshot=clone({...rest,identity:{pub:identity.pub}});
  const until=Date.now()+DAY,label=d.room.slice(-5);
  a.queue=a.queue.then(async()=>{
    a.key??=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const box=await seal(a.key,snapshot);
    await transaction('readwrite',store=>store.put({id:a.id,label,until,box,key:a.key,privateKey:identity.key}));
    a.saved=true;
    try{sessionStorage.setItem(vaultName,a.id)}catch{}
  }).catch(()=>{a.saved=false;storageWarning()});
  return a.queue;
}
async function releaseSeat(a,erase){
  if(!a)return;
  a.closing=true;
  await a.queue;
  try{
    if(erase){
      await transaction('readwrite',store=>store.delete(a.id));
      try{if(sessionStorage.getItem(vaultName)===a.id)sessionStorage.removeItem(vaultName)}catch{}
    }
  }catch{toast('清除本机座位失败，请清除本站数据。')}
  finally{a.release();if(a===active)active=null}
}
const hooks={save:localSave,notice:toast,change:s=>{
  if(s!==room)return;
  if(s.dead&&active&&!active.closing)releaseSeat(active,true);
  render();
}};
function resumeButtons(){
  const rows=seatRows.filter(x=>x.until>Date.now());
  if(!rows.length)return '';
  return rows.map(({id,label})=>'<div class="pair">'+
    btn('resume','返回牌局 · '+e(label),'gold','data-id="'+id+'"')+
    btn('removeSeat','清除座位','soft','data-id="'+id+'"')+'</div>').join('')+
    '<p class="note">仅限此浏览器 · 最近保存后 24 小时内可返回</p>';
}
async function clearSeat(id){
  closeDialog();
  try{
    const a=await claim(id);
    await releaseSeat(a,true);
    await listSeats();home(true);
  }catch(err){toast(err.message)}
}
// Both illustrations are local assets. Keep the semantic controls usable if a download fails.
const artPending=new Set();
const fontURL=document.querySelector('meta[name="nf-font"]')?.content||'./nanfeng.woff';
// Keep the optional display face and cover music out of the first paint.
let coverPending=false,fontStarted=false,extrasTimer;
async function loadDisplayFont(){
  if(fontStarted||!window.FontFace||!document.fonts)return;
  fontStarted=true;
  try{
    const r=await fetch(fontURL,{priority:'low'});
    if(!r.ok)return;
    const face=new FontFace('Nanfeng',await r.arrayBuffer(),{weight:'700'});
    document.fonts.add(await face.load());
  }catch{} // The system serif stack also works offline.
}
function coverReady(){
  if(!coverPending)return;
  coverPending=false;
  clearTimeout(extrasTimer);
  syncMusic();
  loadDisplayFont();
}
function artURL(name){
  return document.querySelector('meta[name="nf-'+name+'"]')?.content||'./'+name+'.webp?v=jiangshan1';
}
function loadArt(name){
  if(artPending.has(name))return;
  artPending.add(name);
  const img=new Image();
  if(name==='palace'){
    img.fetchPriority='high';
    coverPending=true;
    // Keep music usable if the artwork stalls.
    extrasTimer=setTimeout(coverReady,1800);
  }
  img.onload=()=>{
    document.documentElement.style.setProperty('--'+name,'url("'+img.src+'")');
    document.documentElement.classList.add('has-'+name);
    if(name==='palace')coverReady();
  };
  img.onerror=()=>{artPending.delete(name);if(name==='palace')coverReady()};
  img.src=artURL(name);
}
function palaceHome(invited,edition,quick){
  loadArt('palace');
  const notice=invited?'<p class="inviteHint">好友邀你入局 · '+e(joinCode.slice(-5))+'</p>':'';
  const button=(key,label,style)=>btn(key,'<span>'+label+'</span>','paintBtn '+style);
  const actions=invited?'<div class="inviteActions">'+btn('accept','加入好友牌桌','gold full')+btn('other','其他牌桌','flat')+'</div>':
    '<div class="gateRow">'+button('create','开坛设局','openGate')+button('join','赴宴入局','enterGate')+'</div>';
  return '<section class="palaceHome"><div class="palaceFrame">'+
    '<div class="palaceHero"><div class="artLabel"><h1>一局江山</h1><span role="img" aria-label="最高的山-凌岳、最长的河-长川、最深的沟-潜渊、最广的海-沧溟，共争 MJ KING 王冠"></span>是天才，就证明给我看<br>东南西北，边个话事？</div>'+
    (edition?'<b class="edition">'+edition+'</b>':'')+soundButton().replace('roundBtn','palaceSound')+
    btn('playCover','▶ 轻触播放配乐','musicCue','hidden')+'</div>'+
    '<div class="palaceMenu">'+notice+
    '<div class="entry seatName">'+icon('user',19)+'<label for="nickname">'+(quick?'昵称':'选手')+'</label>'+playerPicker()+'</div>'+
    '<div id="homeError" class="error" role="alert" hidden></div>'+resumeButtons()+actions+
    (quick?'':button('rank','铜雀台','openScroll'))+
    '<div class="gateRow subGate">'+button('practice','单人试炼','soloGate')+button('rules','玩法','rulesGate')+'</div>'+
    '<div class="palaceFoot">'+footer()+full()+'</div></div></div></section>';
}
function home(skipInvite=false){
  clearKongCue();
  if(skipInvite&&joinCode){
    joinCode='';
    if(location.hash&&location.protocol==='https:')history.replaceState(null,'',location.pathname+location.search);
  }
  silence();tableMusic.offset=0;clearInterval(clockTimer);frameKey=lastRound="";
  if(!players8.includes(nickname))nickname="";
  const invited=!skipInvite&&validCode(joinCode);
  document.body.classList.remove('playing');
  main.innerHTML=palaceHome(invited,preview?'测试版':'',false);
  if(musicOn&&soundOn&&musicVolume&&!document.hidden)unlockSound(false);
  else syncMusic();
}
function joinDialog(){
  dialog('join','加入牌桌',`<p class="muted">粘贴房主发来的邀请链接或完整口令，保留字母的大小写。</p><div class="entry">${icon('link')}<input type="text" class="codeIn" id="joincode" placeholder="NF- 开头的口令" autocorrect="off" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="260" aria-label="牌桌口令"></div><p id="joinerr"></p>${btn('dojoin','入座','gold full')}`);
  $('#joincode').focus();
}
function friendlyName(){
  const value=$('#nickname')?.value;
  nickname=players8.includes(value)?value:'';
  return nickname;
}
async function connect(code='',practice=false,id='',legacy=null){
  if(joining||room)return;
  joining=true;stickyError='';selected=-1;checkData=null;lastCache=null;
  try{
    if(!practice)await vaultReady;
    let saved=legacy;
    if(!practice&&db&&(id||code)){
      active=await claim(id||await roomId(code));
      saved=await readSeat(active)||legacy;
      if(!saved&&id)throw Error('座位已过期或被清除，请重新入座。');
    }
    if(saved)nickname=saved.name;
    room=saved?new Session(saved,hooks):await Session.create({room:code,bots:practice,name:friendlyName()||(practice?'试玩':'')},hooks);
    if(!practice&&db&&!active)active=await claim(await roomId(room.data.room));
    closeDialog();openDate=Date.now();render();await room.start();
    if(!practice&&!active)storageWarning();
    if(active)await active.queue;
    if(saved&&room&&!room.dead)toast('已恢复本机座位，正在同步牌桌');
  }catch(err){
    if(room){room.stop();room=null}
    await releaseSeat(active,false);
    closeDialog();home();$('#homeError').hidden=false;$('#homeError').textContent=err?.message||'连接失败，请重试。';
  }finally{joining=false}
}
async function exitGame(temporary=false){
  if(!room||joining)return;
  const old=room,a=active;
  joining=true;
  try{
    if(temporary){
      if(!a||old.dead||a.closing)return;
      old.persist();await a.queue;
      if(!a.saved||old.dead||a.closing){toast('座位未保存，请保留此页面。');return}
      old.stop();
    }
    room=null;closeDialog();
    await Promise.all([releaseSeat(a,!temporary),temporary?null:old.leave()]);
    try{sessionStorage.removeItem(vaultName)}catch{}
    await listSeats().catch(()=>{});
    home(true);
  }finally{joining=false}
}
async function bootSeats(){
  let reloadId='',legacy=null;
  try{
    if(performance.getEntriesByType('navigation')[0]?.type==='reload'||document.wasDiscarded)reloadId=sessionStorage.getItem(vaultName);
    const raw=sessionStorage.getItem(sessionKey);
    if(raw){
      sessionStorage.removeItem(sessionKey);
      const d=JSON.parse(raw);
      if(validCode(d?.room)&&d.identity?.key){
        d.identity.key=await crypto.subtle.importKey('jwk',d.identity.key,ec,false,['deriveBits']);
        legacy=d;
      }
    }
  }catch{}
  const code=validCode(joinCode)?joinCode:'';
  // Never show a new lobby over a pending invite or restored seat.
  const fresh=!code&&!reloadId&&!legacy;
  if(fresh)home();
  const marker=fresh?$('#homeError'):null;
  await vaultReady;
  try{await listSeats()}catch{db=null}
  if(fresh){
    if(marker?.isConnected&&!room&&!joining){
      if(seatRows.length)marker.insertAdjacentHTML('afterend',resumeButtons());
      if(!db&&globalThis.crypto?.subtle)toast('当前浏览器不支持关闭页面后返回牌局');
    }
    return;
  }
  const id=code&&db?await roomId(code):reloadId;
  if(seatRows.some(x=>x.id===id))return connect(code,false,id);
  if(legacy)return connect(legacy.room,false,'',legacy);
  home();
  if(!db&&globalThis.crypto?.subtle)toast('当前浏览器不支持关闭页面后返回牌局');
}
function connectionText(){
  if(!room||room.bots)return '';
  if(room.failed||room.paused)return stamp('已暂停','warn');
  if(!room.host&&room.lost)return stamp(room.lastHost?'重连中':'找房主','warn');
  const n=room.net?.direct?.count||0;
  if(n)return stamp(room.host?'直连 '+n+'/'+room.guests.filter(Boolean).length:'直连','ok');
  if(room.net?.joined)return stamp(room.net.remoteAt&&Date.now()-room.net.remoteAt<25000?'公网同步':'已联网','ok');
  const elapsed=Date.now()-openDate;
  return stamp(!room.host?'本机同步':elapsed>12500?'线路重试中':'连接中','warn');
}
function connection(){
  if(!room||room.bots)return '';
  return btn('network',connectionText(),'network','aria-label="联机状态与重连"');
}
function connectionInfo(){
  if(!room?.net)return;
  const v=room.v,j=room.net.joined;
  const routesHTML=room.net.relays.map((r,i)=>'<div><span>'+['EMQX','Mosquitto'][i]+'</span><b>'+(r.live?'已连通':'连接中')+'</b></div>').join('');
  const links=room.net.direct;
  const seats=v?v.seats.map((p,i)=>{
    if(!p)return '';
    const id=room.host?room.s.seats[i]?.id:room.data.hostID;
    const status=i===v.me?'你':!p.online?'离线':!room.host&&i!==room.owner?'已入座':
      links.active(id)?'WebRTC 直连':links.peers.has(id)?'尝试直连':j?'公共中转':'等待同步';
    return '<div><span>'+e(p.name)+(i===room.owner?' · 房主':'')+'</span><b>'+status+'</b></div>';
  }).join(''):'';
  dialog('network','联机状态','<h3>牌桌连接</h3>'+(seats?'<div class="rules">'+seats+'</div>':'')+
    '<p>'+(links.missing.size?'本机浏览器未提供可用的直连地址，受影响的座位先走备用线路，稍后自动重试。':links.instance?'每位好友单独与房主尝试直连。直连失败时自动使用备用线路。':'此浏览器未提供 WebRTC，继续使用原有线路。')+'</p><h3>公共中转 · '+j+' / 2</h3><div class="rules">'+routesHTML+'</div><p class="note">入座和重新建立直连需要网络。发牌后房主失联 3 秒，任一在线玩家都可接管。热点隔离或浏览器限制可能阻止直连。</p><hr>'+btn('reconnect',icon('rotate',18)+'重新连接','gold full'));
}
const head=()=>band('<div>'+iconBtn('exit','exit','退出牌桌','roundBtn outline')+'<span class="brand">一局江山</span></div>','<span class="connLabel">'+connection()+'</span>');
async function copyURL(){
 if(!room?.host||room.bots)return;
 const url=tableURL(room.data.room);
 if(!url)return;
 try{await navigator.clipboard.writeText(url);toast('已复制邀请链接，请私发给三位好友')}
 catch{
  dialog('url','复制邀请链接','<p>请长按全选并复制下面的完整链接。</p><textarea readonly style="width:100%;font-size:16px;padding:12px" rows="5">'+e(url)+'</textarea>');
  const field=$('#overlay textarea');field.focus();field.select();field.setSelectionRange(0,url.length);
 }
}
function invite(){
 if(hostPage)return `<div class="invitation">
 ${btn('copyurl',icon('copy',19)+'复制邀请链接','gold full')}
 <p class="note">只发给同桌好友。若微信未保留完整链接，请用浏览器打开首页，再粘贴下面的口令。</p>
 <div class="codeLine"><code id="copyCode">${e(room.data.room)}</code>${btn('copy',icon('copy',16)+'复制','flat')}</div></div>`;
  return `<div class="invitation">
    ${btn('invite',icon('download',21)+'保存邀请文件','secondary full')}
    <p class="note">把 HTML 文件发给三位好友。已有原文件的好友可直接使用下方口令。</p>
    <details class="phoneHelp"><summary>iPhone 微信里没有浏览器选项？</summary><p>请好友先将文件存到「文件」，再从支持 JavaScript 和联网的本地 HTML 阅读器中导入。微信预览无法入座时，不用在「其他打开方式」中找 Safari。也可用电脑浏览器打开。</p></details>
    <div class="codeLine"><code id="copyCode">${e(room.data.room)}</code>${btn('copy',icon('copy',16)+'复制','flat')}</div>
    </div>`;
}
function networkNote(){
  if(room.bots)return '';
  const slow=Date.now()-openDate>12500;
  if(room.net?.direct?.count){
    const full=!room.host||room.net.direct.count===room.guests.filter(Boolean).length;
    return '<p class="note">'+e(stickyError||(full?'已入座的好友与房主直连。请保持页面打开。':'部分好友已直连，点网络状态查看各家线路。'))+'</p>';
  }
  const info=room.net?.joined?(active?.saved?'已保留座位，可在同一浏览器返回牌局。':'通过加密消息同步，请保持页面打开。'):slow?
    '公网中转暂未连通，正在自动重试。请换网络或用系统浏览器打开，检查是否允许安全 WebSocket 连接。':'正在连接公共中转，请保持本页打开。';
  return '<p class="note '+(slow&&!room.net?.joined?'warn':'')+'">'+e(stickyError||info)+'</p>';
}
function slot(p,i,me){
  const rank=seatRank(room.v,i);
  if(!p)return '<div class="slot empty"><span class="avatar ghost">'+icon('user',24)+'</span><b>空位</b><span class="meta">待入座</span></div>';
  return `<div class="slot ${me===i?'mine':''}">${avatar(i,rank)}<b>${e(p.name)}${i===me?' · 我':''}</b>${award(rank)}
  <span class="meta ${!p.online?'warn':p.ready?'ok':'muted'}">${!p.online?'已离线':i===room.owner?'房主':p.ready?'已准备':'待准备'}</span>${!p.online&&room.host?btn('free','释放空位','bare','data-i="'+i+'"'):''}</div>`;
}
function readyButton(v){
  const ok=v.seats.every(p=>p&&p.ready&&p.online);
  const host=room.host,ready=v.seats[v.me].ready,game=v.phase==='over';
  const txt=v.bots?'再来一局':host?ok?game?'开始下一局':'开始发牌':v.seats.some(p=>!p)?'等待好友入座':'等待全员准备':ready?'取消准备':game?'准备下一局':'准备';
  return '<div class="primarySlot">'+btn(host?'start':'ready',txt,(ready&&!host?'soft':'gold')+' full',(host&&!ok)||room.pending||room.lost?'disabled':'')+'</div>';
}
function lobby(v){
  const n=v.seats.filter(Boolean).length;
  return `<section class="screen">${head()}<div class="wrap">
    <div><h2>好友牌桌 <span class="accent">${n} / 4</span></h2><div class="subhead">可碰杠 · 1 番起可吃胡</div></div>
    <p class="note">单人接管模式 · 每台设备都保存完整手牌和牌墙，请只和信任的好友同桌。</p>
    <div class="slots">${v.seats.map((p,i)=>slot(p,i,v.me)).join('')}</div>
    ${room.host?invite():'<p class="muted">入座后点击准备，四家到齐由房主发牌。</p>'}
    ${btn('rank','铜雀台','flat accent')}${readyButton(v)}${networkNote()}</div>${footer()}</section>`;
}
function waiting(v){
  const z=v?.stamp,s=v?.phase==='open';
  let n=0;
  if(z)n=(s?z.opened:z.commits).filter(Boolean).length;
  return `<section class="screen">${head()}<div class="wrap"><div class="lantern">${icon(z?'shield':'lotus',39)}</div>
  <h2>${room.failed?'连接提示':z?(s?'合成牌墙':'锁定随机数')+' · '+n+'/4':room.host?'正在开桌':'正在入座'}</h2>
  ${room.failed?'<p class="warn">'+e(room.failed)+'</p>':'<span class="spin"></span><p class="muted">'+(z?'每家独立提供一份随机数，集齐后自动发牌。':'请稍候，正在连接牌桌。')+'</p>'+networkNote()}
  ${room.freeNames?'<div class="pair">'+room.freeNames.map(n=>btn('pickName',n,'gold','data-name="'+n+'"')).join('')+'</div>':''}
  ${(!z&&!room.failed&&Date.now()-openDate>12500)?'<p class="note">请确认房主仍在本桌，口令与大小写完全一致。若在 iPhone 阅读器中，请检查网络访问权限，确认支持安全 WebSocket。</p>':''}
  ${!room.failed&&!room.bots?btn('reconnect',icon('rotate',18)+'重新连接','secondary'):''}${active&&!room.dead&&!room.bots?btn('temporary','返回首页并保留座位','soft'):btn('quit','返回首页','soft')}</div></section>`;
}
function rules(){
  const levels=[...new Set(Object.values(FAN).map(([fan])=>fan))].sort((a,b)=>a-b);
  dialog('rules','本桌玩法',`<h3>广东鸡平胡 · 1 番起可吃胡</h3>
  <p>共 136 张，万、筒、条和东南西北中发白各 4 张。无花牌、无百搭，不买马。首局随机定庄，庄家 14 张先打，闲家 13 张，按逆时针轮流摸打。</p>
  <h3>倒计时与音效</h3><p>轮到出牌时，桌中央保留余牌数，出牌人所在方向亮起金色的 20 秒倒计时。自己在下方，下家在右，对家在上，上家在左。最后 5 秒提醒出牌人，超时仍可操作，不自动打牌。响应碰、杠、胡时不公开行动人。点喇叭可试听粤语女声、调整背景音乐或静音。出牌报牌名，碰、杠、胡和自摸报动作。</p>
  <h3>出牌与碰杠</h3><p>点一张手牌选中，再点一次或点「出牌」打出。系统自动摸牌，新摸的牌放在最后。点牌河可以放大查看已出的牌。碰了必须先打牌。可明杠、暗杠、补杠，杠后从牌尾补一张。不吃顺子，不抢杠胡。别家出牌时，吃胡优先于碰杠。只有本人看到操作提示，选「过」不记入公开牌谱。</p>
  <h3>杠牌计分</h3><div class="rules"><div>暗杠 · 其他三家各付 2 分<b>得 6 分</b></div><div>补杠 · 其他三家各付 1 分<b>得 3 分</b></div><div>明杠 · 仅点杠者付 3 分<b>得 3 分</b></div></div>
  <p>开杠后立即记分，多次杠可累加。若流局，本局杠分全部退回。碰牌不计分。</p>
  <h3>鸡平胡 · 本桌计分</h3>
  <p>四组一将、七对或十三幺可胡。吃胡按加番后的总番数计算，满 1 番即可吃胡，0 番不可吃胡。自摸不限。每多 1 番分数翻倍，杠分另算。同一手只选总分最高的合法拆法，主牌型不相加。</p>
  <div class="rules">${levels.map(n=>'<div>'+n+' 番<b>'+(2**n)+' 分</b></div>').join('')}</div>
  <h3>主牌型</h3>
  ${levels.map(n=>{const rows=Object.entries(FAN).filter(([k,v])=>v[0]===n);return '<details class="fans"><summary>'+n+' 番 · '+(2**n)+' 分　'+rows.map(([k])=>k).join('、')+'</summary>'+rows.map(([k,v])=>'<div><b>'+k+'</b><span>'+v[1]+'</span></div>').join('')+'</details>'}).join('')}
  <h3>加番与封顶</h3><p>鸡胡、平胡、碰碰胡、混一色和普通七对可加番。自摸、门风刻、中发白每一刻各加 1 番，杠也算刻。庄家为东，不计圈风。普通牌最多 5 番。杠上开花、海底捞月至少 3 番，河底捞鱼至少 2 番，保底不重复加。</p>
  <p>其余主牌型按表中固定分结算。自摸由其他玩家各付一份。例如混一色自摸无其他加番时为 2 番，每家付 4 分。清一色自摸固定 2 番，每家付 4 分。7 番为每家 128 分。</p>
  ${room?.v?.game&&room.v.game.scoring!==SCORING?'<p class="warn">本局沿用旧规则，吃胡须满 2 番。下一局起满 1 番即可吃胡。</p>':''}
  <p>吃胡时由点炮者付一份，其他人不扣分。支持一炮多响，每位选择吃胡的玩家都按自己的番数得分，点炮者支付总和。</p><p>赢家下局坐庄。多人吃胡时，从点炮者下家起按摸牌顺序选第一位赢家坐庄。末张打完无人胡则流局，不计分，原庄连庄。</p>
  <h3>好友联机</h3><p>房主复制邀请链接，私发给三位好友用浏览器打开。建议连接同一热点或 Wi-Fi，入座后自动尝试直连。点网络图标查看各家线路。也可以转发原网页和完整口令。四人联网发牌后，房主失联 3 秒即可单人接管。每次判定真人离线后，保留 30 秒回桌时间，原房主也一样。其他人照常操作，轮到离线者时才等剩余时间。到期只代打普通出牌，碰、杠、胡或自摸始终等本人回来。若网络中断产生多个房主，重连后优先保留真人操作次数较多的牌谱，其他分支的操作可能回退。主动解散仍会结束牌局。对局中切到后台会保留座位并停止心跳，超过 3 秒按离线处理。回到前台自动同步，若已换房主则跟随新房主。短暂断线会重试，也可点顶部网络状态重新连接。支持本机存储时，可暂离或关闭页面。在同一浏览器内打开原邀请或点击首页「返回牌局」，最近保存后 24 小时有效。退出、解散或清除本站数据会丢失座位。</p>
  <hr>${btn('fair',icon('shield')+'洗牌与隐私说明','soft full')}`,true);
}
function fair(){
  dialog('fair','洗牌与验牌',`<h3>四家各出一份随机数</h3><p>每局由四个浏览器分别生成随机数。先公开各自的 SHA-256 摘要，四份固定后再把随机数交给房主网页。房主按座次合并，使用 Fisher–Yates 算法洗牌，通过拒绝采样选取交换位置。分数、玩家昵称和输赢都不参与洗牌。</p>
  <h3>边打边留记录</h3><p>开局时各家留存牌墙摘要，局中记录自己看到的手牌。结算后公开四份随机数和牌谱，网页会重算牌墙，按顺序还原摸打，核对手牌与结果。</p>
  <h3>熟人局的边界</h3><p>为支持单人接管，每位玩家的浏览器都保存完整牌局。本机重连备份使用 IndexedDB 加密保存，同源脚本仍可调用本机密钥，可通过本地数据查看牌墙和他人手牌。请只和信任的好友同桌。验牌能检查已完成的牌局，无法阻止房主查看本机数据或中途关桌。试玩的四份随机数均由当前页面生成。</p>
  <h3>联机与隐私</h3><p>同一热点或 Wi-Fi 下优先尝试 WebRTC 数据直连。仅交换加密的连接信息，不使用麦克风和摄像头。直连双方可能获知彼此的网络地址。只有创建或加入好友桌才连接 EMQX 和 Mosquitto 公共测试中转，用于入座、协商和直连失败时转发牌局。消息经浏览器加密，玩家间通过加密通道同步牌局与接管消息。中转能看到网络地址、消息大小与时间，服务可能不稳定。请用昵称，邀请链接和口令只发给同桌好友。</p>
  <p class="note">网页仅在当前标签页保存本桌恢复数据，不读取手机文件、照片、通讯录、位置或麦克风。关闭标签页可能无法回桌。</p>
  <hr>${btn('close','知道了','gold full')}`,true);
}
function bootArt(){
  $('#art').innerHTML=makeDefs();$('#scenery').innerHTML=scenery();
}
const who=(v,i)=>i===v.me?'你':e(v.seats[i]?.name||'原玩家');
const wind=(v,i)=>WINDS[(i-v.game.dealer+4)%4];
function badge(v,i,cls=''){
  const p=v.seats[i],active=i===seatTurn(v.game,v.me),rank=seatRank(v,i);
  return '<div class="player '+(rank?'decorated tier'+rank+' ':'')+cls+(active?' active':'')+(!p.online?' offline':'')+'">'+avatar(i,rank)+'<div class="pInfo"><div class="pName"><b class="nick">'+e(p.name)+'</b>'+(i===v.game.dealer?'<em class="dealer">庄</em>':'')+'</div>'+award(rank)+'<div class="pSub">'+(p.online?wind(v,i)+' · '+pretty(v.scores[i])+' 分':'离线')+'</div></div></div>';
}
function melds(set,own=false){
  return '<div class="sets">'+set.map(x=>'<div class="set" title="'+({a:'暗杠',p:'碰',k:'明杠',b:'补杠'}[x.k])+'">'+many(x.k==='p'?3:4,i=>tile(x.k==='a'&&own&&(i===0||i===3)?-1:x.t))+'</div>').join('')+'</div>';
}
function backRow(g,i){
  const n=g.h[i];return '<div class="rowBack" aria-label="手牌 '+n+' 张"><div class="concealed" aria-hidden="true">'+many(n,j=>'<i class="'+(j===n-1&&g.turn===i&&g.stage==='play'&&g.picked?'separate':'')+'"></i>')+'</div>'+melds(g.m[i])+'</div>';
}
function pond(v,i,side){
  const g=v.game,r=g.r[i],max=side?20:18,mark=g.last?.[0]===i;
  const cells=r.slice(-max).map((t,j)=>tile(t,mark&&j===Math.min(max,r.length)-1?'recent':'')).join('');
  return '<button class="river '+(side?'lateral':'straight')+'" data-do="river" data-i="'+i+'" aria-label="查看'+who(v,i)+'的牌河，共'+r.length+'张">'+cells+(r.length>max?'<span class="more">+'+(r.length-max)+'</span>':'')+'</button>';
}
function compass(v){
  const g=v.game;
  return `<div class="hub"><div class="core">
    <div class="counter"><b>${g.left}</b><small>余牌</small></div>
    ${many(4,d=>{
      const i=(d+v.me)%4,face=wind(v,i);
      if(g.stage!=='play'||g.turn!==i)return '<span class="wind wd'+d+(g.stage==='ask'&&i===v.me&&g.turn===i?' on':'')+'">'+face+'</span>';
      const label=(i===v.me?'你':face+'家')+'出牌';
      return '<span class="wind wd'+d+' turnClock" id="turnClock" role="timer" aria-label="'+label+'" title="'+label+'"><span>'+face+'</span><b id="seconds">20s</b></span>';
    })}
    </div></div>`;
}
function wing(v,i,side){
  return '<div class="wing '+side+'"><div class="op">'+badge(v,i)+backRow(v.game,i)+'</div>'+pond(v,i,true)+'</div>';
}
const argText={p:'碰',k:'明杠',a:'暗杠',b:'补杠',d:'打出',x:'过',w:'自摸',h:'吃胡'};
const hasKong=g=>g.m.some(sets=>sets.some(m=>m.k!=='p'));
let soundOn=true,audioBus=null,clockTimer=0,lastSecond=-1,frameKey='',lastPublic=0,lastRound='',bannerUntil=0,bannerText='';
try{soundOn=sessionStorage.getItem('nf-sound')!=='off'}catch{}
// Speak only confirmed public moves. Never pass a hand, nickname or room code
// to the speech engine. An exposed or concealed kong uses the same call.
const soundKey='nf-audio-'+(preview?'test':'live');
let cantonese=true,voiceOn=true,speaker=null,reading=null,speechTimer=0,voiceWarned=false;
const calls=[];
try{
  speaker=window.SpeechSynthesisUtterance&&window.speechSynthesis;
  speaker?.getVoices();
}catch{speaker=null}
try{
  const mode=localStorage.getItem(soundKey);
  if(mode){soundOn=mode!=='mute';cantonese=mode!=='mandarin';voiceOn=mode==='voice'||mode==='mandarin'}
}catch{}
// Cache each loop separately. Only the current screen can start a source.
const coverMusic={name:'山河争鼎',meta:'nf-intro',url:'./coronation.mp3',offset:0};
const tableMusic={name:'茶楼小憩',meta:'nf-track',url:'./teahouse.mp3',offset:0};
const musicKey=soundKey+'-music';
let musicOn=true,musicVolume=30,currentMusic=null,musicSleeping=false;
function musicURL(track){
  return document.querySelector('meta[name="'+track.meta+'"]')?.content||track.url;
}
function musicScene(){
  if(!room)return main.querySelector('.palaceHome')?coverMusic:null;
  return room.v?.phase==='game'&&!room.failed?tableMusic:null;
}
try{
  const pref=JSON.parse(localStorage.getItem(musicKey));
  if(pref){
    musicOn=pref.on!==false;
    if(Number.isFinite(pref.level))musicVolume=Math.max(0,Math.min(100,pref.level));
  }
}catch{}
function saveMusic(){
  try{localStorage.setItem(musicKey,str({on:musicOn,level:musicVolume}))}catch{}
}
function mixMusic(){
  if(!currentMusic)return;
  const {gain}=currentMusic,now=gain.context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(musicVolume/100*(reading ? .18 : 1),now,reading ? .025 : .14);
}
function pauseMusic(fade=false){
  if(!currentMusic)return;
  const {track,source,gain,start}=currentMusic;
  currentMusic=null;
  const now=source.context.currentTime;
  track.offset=(now-start)%source.buffer.duration;
  if(fade&&source.context.state==='running'){
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,.035);
    source.stop(now+.16);
  }else{
    gain.disconnect();
    source.stop();
  }
}
function updateMusicCue(){
  const cue=main.querySelector('.musicCue');
  if(!cue)return;
  cue.hidden=!!room||!musicOn||!soundOn||!musicVolume||!audioBus||
    (audioBus.state==='running'&&!coverMusic.failed);
  cue.textContent=coverMusic.failed?'重试配乐':'▶ 轻触播放配乐';
}
async function syncMusic(){
  const scene=musicScene();
  const enabled=musicOn&&soundOn&&!document.hidden&&!musicSleeping;
  const track=enabled?scene:null;
  if(currentMusic&&(currentMusic.track!==track||currentMusic.source.context!==audioBus)){
    pauseMusic(enabled&&currentMusic.track===coverMusic&&!!room);
  }
  if(!room)updateMusicCue();
  if(!track||currentMusic||!audioBus||track.loading||track.failed)return;
  if(track===coverMusic&&coverPending)return;
  if(!track.buffer){
    track.loading=true;
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),18000);
    try{
      const response=await fetch(musicURL(track),{signal:abort.signal,priority:'low'});
      if(!response.ok)throw Error('music');
      track.buffer=await audioBus.decodeAudioData(await response.arrayBuffer());
    }catch{track.failed=true}
    finally{clearTimeout(timer);track.loading=false}
    // Switching tables, hiding the page or muting may have happened during decoding.
    syncMusic();
    return;
  }
  if(audioBus.state!=='running')return;
  try{
    const source=audioBus.createBufferSource(),gain=audioBus.createGain();
    source.buffer=track.buffer;source.loop=true;
    gain.gain.value=0;source.connect(gain);gain.connect(audioBus.destination);
    source.onended=()=>{source.disconnect();gain.disconnect()};
    const start=audioBus.currentTime-track.offset;
    source.start(0,track.offset);
    currentMusic={track,source,gain,start};mixMusic();
  }catch{track.failed=true;updateMusicCue()}
}
function musicPanel(){
  const track=room?tableMusic:coverMusic;
  return '<h3>背景音乐 · '+track.name+'</h3>'+
    btn('music',track.failed?'重新加载音乐':musicOn?'关闭背景音乐':'开启背景音乐','soft full','aria-pressed="'+musicOn+'"')+
    '<label style="display:flex;align-items:center;gap:12px;margin:16px 0">音量<input id="musicLevel" aria-label="背景音乐音量" type="range" min="0" max="100" value="'+musicVolume+'" style="min-width:0;flex:1;accent-color:#efcc8a"><output id="levelText">'+musicVolume+'%</output></label>'+
    '<p class="note">'+(!soundOn?'全部静音中，选择下方声音模式即可恢复。':'封面《山河争鼎》，牌局《茶楼小憩》。共用开关和音量，报牌时自动降低音量。')+'</p><hr><h3>报牌与音效</h3>';
}
document.addEventListener('input',ev=>{
  if(ev.target.id!=='musicLevel')return;
  musicVolume=ev.target.valueAsNumber;
  $('#levelText').textContent=musicVolume+'%';
  mixMusic();saveMusic();updateMusicCue();
});
function callName([,kind,t]){
  if(kind==='d')return Number.isInteger(t)&&t>=0&&t<34?tileName(t):'';
  switch(kind){
    case 'p':return '碰';
    case 'a':case 'b':case 'k':return '杠';
    case 'h':return '胡';
    case 'w':return '自摸';
    default:return '';
  }
}
// The 38 calls are a single audio sprite in tile order followed by the four
// public actions. Silence on both sides of every slot protects MP3 boundaries.
const yueWords=[...seq(34,tileName),'碰','杠','胡','自摸'];
const slotSeconds=.84;
let yueBuffer=null,yueLoading=false,yueFailed=false;
function yueURL(){return document.querySelector('meta[name="nf-yue"]')?.content||'./calls-yue.mp3?v=clear-c'}
async function loadYue(){
  if(!audioBus||yueBuffer||yueLoading||yueFailed)return;
  yueLoading=true;
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),7000);
  try{
    const result=await fetch(yueURL(),{signal:abort.signal});
    if(!result.ok)throw Error();
    const buffer=await audioBus.decodeAudioData(await result.arrayBuffer());
    if(Math.abs(buffer.duration-yueWords.length*slotSeconds)>.12)throw Error();
    yueBuffer=buffer;
  }catch{yueFailed=true}
  finally{clearTimeout(timer);yueLoading=false}
  nextCall();
}
function playYue(word){
  const i=yueWords.indexOf(word);
  if(i<0)return nextCall();
  const src=audioBus.createBufferSource();
  src.buffer=yueBuffer;src.connect(audioBus.destination);reading=src;
  src.onended=()=>{
    src.disconnect();
    if(reading!==src)return;
    reading=null;mixMusic();nextCall();
  };
  mixMusic();
  // Keep sprite offsets stable, skipping the silent padding between calls.
  const length=word==='碰'||word==='杠' ? .41:word==='白板' ? .79:.72;
  src.start(0,i*slotSeconds,length);
}
function silence(){
  calls.length=0;clearTimeout(speechTimer);
  if(reading){
    const old=reading;reading=null;mixMusic();
    try{if(old.stop)old.stop();else speaker?.cancel()}catch{}
  }
}
function speechUnavailable(){
  if(!voiceWarned){toast('语音未能播放，请检查普通话语音包或换用系统浏览器');voiceWarned=true}
}
function nextCall(){
  if(reading||!calls.length||document.hidden)return;
  if(cantonese&&audioBus&&!yueFailed){
    if(!yueBuffer){loadYue();return}
    try{return playYue(calls.shift())}catch{yueFailed=true;silence();toast('粤语音频播放失败');return}
  }
  if(!speaker){silence();toast('未能播放语音，请检查网络或浏览器音频权限');return}
  if(cantonese&&!voiceWarned){toast('粤语音频暂不可用，已改用系统语音');voiceWarned=true}
  const word=calls.shift();
  try{
    const u=reading=new SpeechSynthesisUtterance(word);
    const voices=speaker.getVoices().filter(v=>/^(zh(?:[-_](CN|Hans|SG|TW))?|cmn)(?:$|[-_])/i.test(v.lang)&&!/yue|cantonese/i.test(v.lang+' '+v.name));
    const rank=v=>(v.localService?4:0)+(/CN|Hans/i.test(v.lang)?2:0);
    const voice=voices.sort((a,b)=>rank(b)-rank(a))[0];
    if(voice)u.voice=voice;
    u.lang=voice?.lang||'zh-CN';u.rate=1.08;u.volume=1;
    const finish=failed=>{
      if(reading!==u)return;
      reading=null;mixMusic();clearTimeout(speechTimer);
      if(failed){try{speaker.cancel()}catch{}speechUnavailable()}
      nextCall();
    };
    u.onend=()=>finish(false);u.onerror=()=>finish(true);
    speechTimer=setTimeout(()=>finish(true),2600);
    mixMusic();speaker.speak(u);
  }catch{silence();speechUnavailable()}
}
function announceWord(word){
  if(!word||!soundOn||!voiceOn||document.hidden)return;
  // Normal play preserves ordering; don't recite a long queue after lag.
  if(calls.length>=2)calls.shift();
  calls.push(word);nextCall();
}
function voiceSettings(){
  const mode=!soundOn?'mute':!voiceOn?'effects':cantonese?'voice':'mandarin';
  const option=(id,name)=>btn('audioMode',(mode===id?'✓ ':'')+name,mode===id?'gold full':'soft full','data-mode="'+id+'"');
  dialog('sound','声音设置',musicPanel()+
    '<p>粤语女声 · 条子报「索」，胡牌报「食糊」。暗杠不报牌名。</p>'+
    btn('sampleVoice',cantonese?'试听粤语「八万、碰、杠、食糊」':'试听普通话「八万、碰、杠、胡」','flat accent')+
    option('voice','粤语女声和音效')+
    (speaker?option('mandarin','普通话系统语音和音效'):'')+
    option('effects','仅音效（不报牌）')+option('mute','全部静音'));
}
function chooseAudio(mode){
  silence();voiceWarned=false;
  soundOn=mode!=='mute';voiceOn=mode==='voice'||mode==='mandarin';
  cantonese=mode!=='mandarin';yueFailed=false;
  try{localStorage.setItem(soundKey,mode)}catch{}
  closeDialog();unlockSound();render();
  main.querySelector('.palaceSound')?.setAttribute('aria-pressed',String(soundOn));
  if(voiceOn)announceWord('八万');
  else if(soundOn){fx('turn');toast('仅音效')}
  else toast('已静音');
}
function unlockSound(gesture=true){
  if(!soundOn&&popup!=='sound'){syncMusic();return}
  try{
    const AudioAPI=window.AudioContext||window.webkitAudioContext;
    if(!AudioAPI)return;
    if(!audioBus||audioBus.state==='closed'){
      audioBus=new AudioAPI();
      audioBus.onstatechange=syncMusic;
    }
    if(audioBus.state!=='running')audioBus.resume().catch(()=>{});
    syncMusic();
    if(gesture&&cantonese&&voiceOn)loadYue();
  }catch{}
}
// Native select controls may consume the click. Resume while the gesture is active.
function resumeCover(){
  if(!room&&musicOn&&soundOn&&audioBus?.state!=='running')unlockSound(false);
}
document.addEventListener('pointerup',resumeCover,{passive:true});
document.addEventListener('touchend',resumeCover,{passive:true});
document.addEventListener('keydown',resumeCover);
function fx(kind){
  if(!soundOn||!audioBus||document.hidden)return;
  try{
    const ctx=audioBus;
    function strike(freq,duration,vol,offset=0,wood=false){
      const source=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+offset;
      source.type=wood?'triangle':'sine';
      source.frequency.setValueAtTime(freq,t);
      source.frequency.exponentialRampToValueAtTime(freq*(wood?.48:.985),t+duration);
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.003);
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
      source.connect(gain);gain.connect(ctx.destination);source.start(t);source.stop(t+duration+.01);
    }
    if(kind==='tick')strike(870,.088,.11);
    else if(kind==='time'){strike(680,.19,.15);strike(680,.22,.12,.21)}
    else if(kind==='turn'){strike(720,.26,.16);strike(1445,.19,.045)}
    else if(kind==='win'){strike(970,.65,.14);strike(1946,.43,.06);strike(2620,.25,.025)}
    else for(let j=0;j<(kind==='p'?2:kind==='d'?1:3);j++){
      strike(930-j*90,.092,.21,.082*j,true);strike(2440,.04,.06,.082*j+.007,true);
    }
  }catch{}
}
function soundButton(){
  return btn('sound','<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(soundOn?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>','roundBtn','aria-label="声音设置" aria-pressed="'+soundOn+'"');
}
function pongInfo(v,i,t){
  const x=v.game.m[i].find(m=>m.t===t&&(m.k==='p'||m.k==='b'));
  if(!x)return null;
  const name=j=>j===v.me?'你':v.seats[j]?.name||wind(v,j)+'家';
  return name(i)+'碰了'+name(x.from)+'的'+tileName(t);
}
function clockPulse(){
  const v=room?.v,g=v?.game;
  if(!g||v.phase!=='game'||g.stage!=='play')return;
  const n=Math.max(0,Math.ceil(Math.min(TURN_MS,(room.data.turnEnd||Date.now()+TURN_MS)-Date.now())/1000));
  const el=$('#seconds');if(!el)return;
  // Reuse the turn clock. A reconnect countdown is never a discard warning.
  const warn=g.turn===v.me&&n>0&&n<=5&&!v.waiting&&!v.rejoining&&
    !room.recovering&&!room.lost&&!room.pending&&!room.paused;
  el.closest('.board')?.classList.toggle('finalSeconds',warn);
  if(v.rejoining&&!room.recovering&&!room.lost){
    const left=Math.ceil(graceLeft(room.snapshot)/1000);
    const text=left?left+'s':'代打';
    if(el.textContent!==text)el.textContent=text;
    $('#turnClock').classList.remove('urgent');
    return;
  }
  const label=room.recovering?'同步':v.waiting?'暂停':n?n+'s':'超时';
  if(el.textContent!==label)el.textContent=label;
  if(room.recovering||v.waiting){$('#turnClock').classList.remove('urgent');return}
  $('#turnClock').classList.toggle('urgent',n<=5);
  if(n!==lastSecond&&n<=5&&g.turn===v.me&&!room.lost&&!room.pending)fx(n?'tick':'time');
  lastSecond=n;
}
// This layer survives table redraws. Only use the same public view as the hand.
let kongTimer;
function clearKongCue(){
  clearTimeout(kongTimer);
  document.getElementById('kongCue')?.remove();
}
function showKongCue(v,i,k,t){
  const hidden=k==='a';
  const from=hidden?i:v.game.m[i].find(x=>x.k==='k'&&x.t===t)?.from;
  if(!v.seats[from]||(!hidden&&from===i))return;
  const net=kongTransfer(i,k,from);
  const direction=(from-v.me+4)%4;
  const side=(j,title,cls)=>'<span class="kongSide '+cls+'"><bdi>'+who(v,j)+'</bdi><strong>'+title+'</strong><b>'+pretty(net[j])+'</b></span>';
  const faces=many(4,n=>tile(hidden&&(v.me!==i||n===0||n===3)?-1:t));
  clearKongCue();
  bannerUntil=0;
  const cue=document.createElement('div');
  cue.id='kongCue';
  cue.className=hidden?'concealedKong':'openKong source'+direction;
  cue.setAttribute('role','status');
  cue.innerHTML='<div class="kongFlash" aria-hidden="true">'+
    many(24,n=>'<i style="--angle:'+15*n+'deg"></i>')+'</div>'+
    '<div class="kongTiles" aria-hidden="true">'+faces+'</div>'+
    '<div class="kongRibbon">'+(hidden?'':side(from,'点杠','pays')+'<i aria-hidden="true"></i>')+
    side(i,hidden?'暗杠':'明杠','earns')+'</div>';
  document.body.append(cue);
  kongTimer=setTimeout(clearKongCue,2200);
}
function updateCues(v){
  clearInterval(clockTimer);
  const g=v?.game;
  if(!g||room.failed)return;
  const id=v.stamp.id,key=id+'/'+g.n+'/'+v.phase;
  if(frameKey!==key){
    const fresh=id!==lastRound;
    if(fresh){silence();clearKongCue();bannerUntil=0;lastPublic=0}
    const live=!fresh&&!room.recovering&&room.quietView!==v&&!room.lost&&!document.hidden;
    if(!live||g.log.length<lastPublic)silence();
    if(live&&g.log.length>lastPublic){
      // Multiple ron claims become public together at settlement.
      const moves=g.log.slice(lastPublic);
      if(v.phase==='over'&&g.out?.wins)announceWord('胡');
      else if(moves.length===1)announceWord(callName(moves[0]));
      else if(v.phase==='over'&&g.out?.w>=0)announceWord('自摸');
    }
    const a=g.log[g.log.length-1];
    if(v.phase==='over'){
      if(live&&g.out.w>=0)fx('win');
    }else{
      if(live&&a&&g.log.length>lastPublic){
        const [i,k,t]=a;
        if(['d','p','a','b','k'].includes(k))fx(k);
        if(k==='a'||k==='k')showKongCue(v,i,k,t);
        if(k==='p'){
          clearKongCue();
          bannerText=pongInfo(v,i,t);
          bannerUntil=Date.now()+2900;
        }
      }
      if(live&&g.turn===v.me&&g.stage==='play')fx('turn');
      if(live&&g.stage==='ask'&&g.turn===v.me)fx('turn');
    }
    lastPublic=g.log.length;lastRound=id;frameKey=key;lastSecond=-1;
  }
  if(v.phase!=='game')return;
  if(bannerText&&bannerUntil>Date.now()){
    const banner=$('#pongNotice');
    banner.textContent=bannerText;banner.hidden=false;
    setTimeout(()=>banner.hidden=true,bannerUntil-Date.now());
  }
  if(g.stage==='play'){clockPulse();clockTimer=setInterval(clockPulse,240)}
}

function logLine(v,a,detail=false){
  if(!a)return '庄家先出牌';
  const [i,k,t]=a;
  if(k==='p'){const info=pongInfo(v,i,t);if(info)return e(info)}
  let text=who(v,i)+' '+argText[k]+(a.length>2?' <strong>'+tileName(t)+'</strong>':'');
  if(!['k','a','b'].includes(k))return text;
  const from=k==='k'?v.game.m[i].find(x=>x.k==='k'&&x.t===t).from:null;
  const net=kongTransfer(i,k,from);
  text+=' <b class="accent">'+pretty(net[i])+' 分</b>';
  if(detail){
    text+=k==='k'?' · '+who(v,from)+'点杠 −3 分':' · 其余三家各付 '+(net[i]/3)+' 分';
    if(v.game.out?.w===-1)text+='（流局已退）';
  }
  return text;
}
function moveBar(v){
  const g=v.game,me=v.me,mine=g.turn===me,ask=g.stage==='ask',h=g.h[me],a=g.actions;
  const disconnected=room.lost||v.seats.some(p=>!p.online);
  const locking=room.recovering||room.pending||room.lost||room.paused;
  const history=g.log[g.log.length-1];
  const away=v.seats.filter(p=>!p.online).map(p=>e(p.name));
  const ron=ask&&mine&&a.some(x=>x[0]==='h')?g.offer:null;
  let hint=mine?(ask?((ron?ron.traits[0]+' '+(ron.fan??ron.value)+' 番':a.some(x=>x[0]==='k')?'可碰或杠':'可碰')+' · '+tileName(g.last[1])):selected!==-1?'已选 '+tileName(h[selected])+' · 再点打出':g.offer?g.offer.traits[0]+' '+(g.offer.fan??g.offer.value)+' 番 · 每家 '+g.offer.value+' 分':'轮到你出牌'):(ask?'等待下一步':who(v,g.turn)+' 出牌中');
  if(room.pending)hint='同步中…';
  if(room.paused)hint=v.rejoining?'等待 '+e(v.seats[g.turn].name)+' 回桌 · 倒计时后代打':'牌局暂停，等待离线玩家回来操作';
  else if(room.lost)hint=room.eligible?'正在接管牌桌…':'正在重连房主…';
  else if(away.length&&!mine)hint=away.join('、')+' 已离线';
  if(room.recovering)hint='正在同步最新牌局…';
  const special=a.filter(x=>x[0]!=='d');
  let actions=special.map((x,j)=>{
    const k=x[0],text=k==='k'?'杠':argText[k];
    return btn('move',((k==='a'||k==='b')?tile(x[1]):'')+text,'moveBtn '+(k==='w'||k==='h'?'huBtn':k==='x'?'soft':'gold'),'data-j="'+j+'" '+(locking?'disabled':''));
  }).join('');
  if(mine&&!ask)actions+=btn('discard','出牌','moveBtn '+(selected!==-1?'gold':'soft'),(selected===-1||locking)?'disabled':'');
  if(room.lost||away.length&&!mine)actions=btn('reconnect','重新连接','moveBtn soft');
  return `<div class="turnBar${mine&&!locking?' canAct':''}">
    <div class="infoSelf">${badge(v,me,'myBadge')}${melds(g.m[me],true)}</div>
    <div class="promptArea"><div class="promptText"><span class="lastMove">${logLine(v,history)}</span><span class="turnHint ${mine?'bright':''} ${disconnected?'warn':''}" aria-live="polite">${hint}</span></div>
    <div class="moves${ron?' withRon':''}">${actions}</div></div></div>`;
}
function table(v){
  const g=v.game,me=v.me,right=(me+1)%4,up=(me+2)%4,left=(me+3)%4;
  const h=g.h[me],can=g.turn===me&&g.stage==='play';
  const card=(t,i)=>tile(t,can&&g.picked&&i===h.length-1?'drawn':'',i,i===selected);
  const two=h.length>7;
  const cuts=two?[h.slice(0,7).map(card).join(''),h.slice(7).map((t,i)=>card(t,i+7)).join('')]:[h.map(card).join('')];
  return `<section class="board">
    <header class="gameTop"><div>${iconBtn('exit','exit','退出牌桌')}<span class="roundLabel">${v.bots?"试玩":"好友桌"} · 第 ${v.round} 局</span></div>
    <div class="miniTools">${connection()}${soundButton()}${iconBtn('records','list','牌局记录')}${iconBtn('rules','book','玩法')}${full()}</div></header>
    <div id="pongNotice" role="status" hidden></div>
    <div class="op opposite">${badge(v,up)}${backRow(g,up)}</div>
    <div class="arena">${wing(v,left,'west')}
    <div class="middle"><div class="lane">${pond(v,up,false)}</div>${compass(v)}<div class="lane bottomLane">${pond(v,me,false)}</div></div>
    ${wing(v,right,'east')}</div>
    <div class="controls">${moveBar(v)}<div class="hand ${can?'yourTurn':''}">${cuts.map(r=>'<div class="chunk">'+r+'</div>').join('')}</div></div>
  </section>`;
}
function river(v,i){
  const g=v.game,a=g.r[i];
  const origin=g.m[i].filter(m=>m.k==='p'||m.k==='b').map(m=>'<p>'+e(pongInfo(v,i,m.t))+(m.k==='b'?'（已补杠）':'')+'</p>').join('');
  dialog('river',who(v,i)+'的牌河',`<p class="muted">按打出顺序排列，共 ${a.length} 张。</p><div class="cardGroup">${a.map(t=>tile(t)).join('')||'暂无弃牌'}</div><h3>碰杠</h3><div class="cardGroup">${g.m[i].length?melds(g.m[i],i===v.me):'暂无碰杠'}</div>${origin}`,true);
}
function records(v){
  const g=v.game;
  dialog('records','牌局记录',`<div class="between"><b>第 ${v.round} 局 · 余 ${g.left} 张</b>${btn('fair',icon('shield',16)+'验牌说明','bare')}</div>
  <p class="note">牌墙摘要</p><div class="mono note">${e(v.stamp.seal||'此浏览器的试玩模式不支持验牌')}</div>
  <div class="rules">${four(i=>'<div><span>'+wind(v,i)+' · '+who(v,i)+'</span><b>'+(hasKong(g)?'杠分 '+pretty(g.kongDelta[i])+' · ':'')+'总分 '+pretty(v.scores[i])+'</b></div>').join('')}</div>
  <h3>最近操作</h3><div class="log">${g.log.map((a,j)=>'<div><small>'+(j+1)+'</small><span>'+logLine(v,a,true)+'</span></div>').reverse().join('')||'等待庄家打出第一张牌'}</div>`,true);
}
function isWinner(g,i){
  return g.out.wins?g.out.wins.some(x=>x.i===i):g.out.w===i;
}
function shownHand(g,i,withMelds=true){
  const winner=isWinner(g,i);
  // 多响共用一张弃牌，亮牌时才把这张牌附到各自手牌旁。
  const cards=winner&&g.out.wins?[...g.h[i],g.out.t]:g.h[i];
  return cards.map((t,j)=>tile(t,winner&&j===cards.length-1?'recent':'')).join('')+(withMelds?melds(g.m[i]):'');
}
function allHands(v){
  if(v?.phase!=='over'||!v.game?.out||!v.game.h.every(Array.isArray))return;
  const g=v.game,out=g.out,labels={p:'碰',a:'暗杠',k:'明杠',b:'补杠'};
  const seats=four(i=>i).sort((a,b)=>Number(isWinner(g,b))-Number(isWinner(g,a)));
  const rows=seats.map(i=>{
    const won=isWinner(g,i);
    const label=won?(out.wins?'吃胡':'自摸'):out.from===i?'点炮':'';
    const original=v.leagueRound?.[1]?.[i+1]?.[0];
    const name=original||v.seats[i]?.name||'原玩家';
    const me=i===v.me&&v.seats[i]?.name===name?'（你）':'';
    const groups=g.m[i].map(x=>'<div class="reviewSet"><small>'+labels[x.k]+'</small>'+
      many(x.k==='p'?3:4,()=>tile(x.t))+'</div>').join('');
    return '<section class="reviewSeat'+(won?' won':'')+'"><div class="reviewName"><b>'+
      wind(v,i)+' · '+e(name)+me+'</b>'+(label?'<span>'+label+'</span>':'')+
      '<strong>'+pretty(out.delta[i])+' 分</strong></div>'+
      '<div class="reviewTiles">'+shownHand(g,i,false)+'</div>'+
      (groups?'<div class="reviewSets">'+groups+'</div>':'')+'</section>';
  }).join('');
  const hint=out.w<0?'流局':(out.wins?.length>1?'一炮多响 · 共用同一张胡牌':'金色标记为胡牌');
  dialog('hands','四家手牌','<div class="handReview"><div class="note">第 '+v.round+' 局 · '+hint+'</div>'+
    rows+'</div>'+btn('close','返回结算','soft full'),true);
}
function proofView(v){
  if(!checkData?.ok)return dialog('audit','本局验牌','<p class="warn">'+e(checkData?.why||'正在校验')+'</p>');
  const z=v.stamp,n=checkData.front,b=checkData.back;
  const showRow=(a,k,max)=>'<p class="note">'+k+'</p><div class="cardGroup compact">'+a.map((t,i)=>tile(t,i===max?'recent':'')).join('')+'</div>';
  dialog('audit','本局验牌',`<h3 class="ok">${icon('check')} 牌墙与本局记录一致</h3>
    <p>已核对四份随机数、开局牌墙摘要、${checkData.records} 份本机手牌记录与 ${v.game.n} 步操作，杠分与胡牌分均已核对。以下从牌头排到牌尾，杠后从末端取牌。</p>
    <h3>136 张牌的顺序</h3>
    ${showRow(checkData.deck.slice(0,53),'起手发牌 · 53 张（含庄家第 14 张）')}
    ${n>53?showRow(checkData.deck.slice(53,n),'正常摸牌 · '+(n-53)+' 张'):''}
    ${n<b?showRow(checkData.deck.slice(n,b),'尚未摸取 · '+(b-n)+' 张'):''}
    ${b<136?showRow(checkData.deck.slice(b),'杠后补牌 · '+(136-b)+' 张，按牌墙原序'):''}
    <details><summary>查看随机数与摘要</summary><p class="note">本局编号</p><code class="mono">${e(z.id)}</code><p class="note">牌墙摘要</p><code class="mono">${e(z.seal)}</code>
    ${four(i=>'<hr><b>'+who(v,i)+'</b><p class="note">随机数</p><code class="mono">'+e(z.seeds[i])+'</code><p class="note">开局摘要</p><code class="mono">'+e(z.commits[i])+'</code>').join('')}</details>
    ${btn('records','查看本局操作','soft full')}`,true);
}
function fanDetails(f){
  return f.traits.map((name,i)=>e(name)+(i===0&&f.baseFan!=null?' '+f.baseFan+' 番':'')).join(' · ');
}
function over(v){
  const g=v.game,w=g.out.w,ready=v.seats.filter(p=>p?.ready&&p.online).length;
  const won=g.out.wins;
  const title=w<0?'本局流局':!won?who(v,w)+'自摸':won.length===1?who(v,w)+'吃胡':won.length===2?'一炮双响':'一炮三响';
  const notes=w<0?(hasKong(g)?'杠分已全部退回，四家本局均为 0 分，庄家连庄':'牌已摸完，庄家连庄'):won?
    who(v,g.out.from)+'打出'+tileName(g.out.t)+' · 点炮扣 '+(-g.out.winDelta[g.out.from])+' 分'+(won.length>1?'<br>下局庄家 · '+who(v,w):''):
    fanDetails(g.out)+'<br><strong class="accent">'+(g.out.fan??g.out.value)+' 番</strong> · 每家付 '+g.out.value+' 分';
  const status=(!v.stamp.seal?'试玩环境不支持验牌':!checkData?'正在核对牌序…':checkData.ok?'验牌通过 · 查看牌墙':'核对未通过 · 查看详情');
  const h=w<0?'':won?'<div class="ronResults">'+won.map(x=>
    '<div><p><b>'+who(v,x.i)+'</b> · '+fanDetails(x)+' · <strong class="accent">'+(x.fan??x.value)+' 番　+'+x.value+' 分</strong></p><div class="cardGroup showHand">'+shownHand(g,x.i)+'</div></div>'
  ).join('')+'</div>':'<div class="cardGroup showHand">'+shownHand(g,w)+'</div>';
  return `<section class="screen end">${head()}<div class="wrap">
    <div><p class="accent">第 ${v.round} 局 · 结算</p><h2>${title}</h2><p class="muted">${notes}</p></div>
    ${h}
    ${btn('hands',icon('eye',20)+'查看四家手牌','soft reviewButton')}
    <div class="totals"><div class="scorehead"><span>座位</span><span>杠分</span><span>胡分</span><span>本局</span><span>总分</span></div>
    ${four(i=>'<div class="'+(isWinner(g,i)?'winner':'')+'"><span>'+avatar(i,seatRank(v,i))+'<b class="nick">'+who(v,i)+'</b>'+(v.bots?'':!v.seats[i]?'空位':!v.seats[i].online?(room.host?btn('free','释放','bare','data-i="'+i+'"'):'离线'):v.seats[i].ready?icon('check',16):'')+'</span><span>'+pretty(g.kongDelta[i])+'</span><span>'+pretty(g.out.winDelta[i])+'</span><b class="'+(g.out.delta[i]>0?'accent':'')+'">'+pretty(g.out.delta[i])+'</b><span>'+pretty(v.scores[i])+'</span></div>').join('')}</div>
    <div class="scorelinks">${btn('rank','铜雀台','flat accent')}${btn('audit',icon('shield',17)+status,'flat '+(checkData?.ok?'ok':'warn'))}${btn('records','牌局记录','flat')}</div>
    ${!v.bots&&v.leagueRound&&ranks.league?leagueProgress():''}
    ${!v.bots&&room.host&&v.seats.some(p=>!p)?invite():''}
    ${readyButton(v)}
    ${!v.bots?'<p class="note">'+ready+' / 4 已准备 · 开始下一局后会更新验牌记录</p>':''}</div></section>`;
}
// Keep ciphertext in this tab only. Use a separate non-exportable key, never a room key.
const cloudSlot='nf-cloud-session-v1-'+(preview?'test':'live');
let cloudGeneration=0,cloudUntil=0,cloudTimer,restoring=false;
async function sessionCipher(create){
  const candidate=create?await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']):null;
  const store=await new Promise((resolve,reject)=>{
    const req=indexedDB.open(cloudSlot,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('keys');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>resolve(req.result);
  });
  try{
    return await new Promise((resolve,reject)=>{
      const tx=store.transaction('keys',create?'readwrite':'readonly');
      const keys=tx.objectStore('keys'),get=keys.get('tab');
      get.onsuccess=()=>{if(!get.result&&create)keys.add(candidate,'tab')};
      tx.onabort=()=>reject(tx.error);
      tx.oncomplete=()=>resolve(get.result||candidate);
    });
  }finally{store.close()}
}
function resetCloudSession(forget=true){
  ++cloudGeneration;clearTimeout(cloudTimer);cloudUntil=0;restoring=false;
  if(forget)try{sessionStorage.removeItem(cloudSlot)}catch{}
}
function expireCloud(){
  if(!cloudUntil||Date.now()<cloudUntil)return;
  resetCloudSession();ranks.disconnect();
  if(popup==='statistics'&&statSource==='cloud')showRanks();
  toast('自动连接已到期，请重新授权');
}
function armCloud(until){
  cloudUntil=until;clearTimeout(cloudTimer);
  cloudTimer=setTimeout(expireCloud,Math.max(0,until-Date.now()));
}
async function authorizeCloud(secret,remember){
  resetCloudSession();
  const generation=cloudGeneration;
  showRanks();
  await ranks.connect(secret,cloudUpdate);
  if(!remember||generation!==cloudGeneration||!ranks.status().connected)return;
  if(!ranks.status().rows){toast('尚未验证同步，本次未保存授权');return}
  try{
    const until=Date.now()+12*3600000;
    const box=await seal(await sessionCipher(true),{secret,until,slot:cloudSlot});
    if(generation!==cloudGeneration||!ranks.status().connected)return;
    sessionStorage.setItem(cloudSlot,box);armCloud(until);
    if(popup==='rank')showRanks();
    toast('已开启本标签页自动连接');
  }catch{toast('浏览器无法保存授权，本次仅在刷新前有效')}
}
async function restoreCloud(){
  if(!cloudAllowed()||restoring||ranks.status().connected)return;
  const generation=cloudGeneration;
  try{
    const box=sessionStorage.getItem(cloudSlot);
    if(!box)return;
    restoring=true;
    const saved=await openSeal(await sessionCipher(false),box);
    if(generation!==cloudGeneration)return;
    if(saved.slot!==cloudSlot||!Number.isSafeInteger(saved.until)||saved.until<=Date.now()||
      saved.until>Date.now()+12*3600000||!validCloudToken(saved.secret))throw Error();
    armCloud(saved.until);
    await ranks.connect(saved.secret,cloudUpdate);
  }catch{
    if(generation===cloudGeneration){resetCloudSession();toast('自动连接已失效，请在铜雀台重新授权')}
  }finally{if(generation===cloudGeneration)restoring=false}
}
function validCloudToken(s){return typeof s==='string'&&/^[A-Za-z0-9_-]{20,255}$/.test(s)}
function cloudAllowed(){
  return !!ranks.status&&window.top===window&&location.origin==='https://p2axelrod.github.io'&&
    /^\/mj-king\/(test\/)?(index\.html)?$/.test(location.pathname);
}
let statSource='local',statPeriod='',statPage=0,statTab=0;
function statsButton(source){
  return ranks.details?btn('statistics','详细统计与逐局明细','secondary full','data-source="'+source+'"'):'';
}
function showStatistics(){
  const cloud=statSource==='cloud';
  if(cloud&&!ranks.status().rows)return showRanks();
  const all=ranks.details(statSource),dates=all.history.map(x=>x.date).filter(Boolean);
  const {rows,history}=statPeriod?ranks.details(statSource,statPeriod):all;
  const opts=['<option value="">全部时间</option>'];
  for(const [size,label] of [[4,'按年'],[7,'按月'],[10,'按日']]){
    const values=[...new Set(dates.map(x=>x.slice(0,size)))];
    if(values.length)opts.push('<optgroup label="'+label+'">'+values.map(x=>'<option '+(x===statPeriod?'selected':'')+'>'+x+'</option>').join('')+'</optgroup>');
  }
  const tabs=['玩家统计','逐局明细'].map((s,i)=>btn('statTab',s,i===statTab?'gold':'soft','data-i="'+i+'"')).join('');
  let html='<div class="between"><select aria-label="统计时间" id="statPeriod">'+opts.join('')+'</select>'+btn('rank','返回铜雀台','flat accent')+'</div>'+
    '<div class="pair">'+tabs+'</div><p class="muted">共 '+history.length+' 局 · 北京时间 · 按昵称汇总</p>';
  if(!history.length)html+='<p>暂无逐局记录。新版好友局结算后可查看。</p>';
  if(!cloud)html+='<p class="muted">本机仅统计本设备作为房主保存的逐局记录。旧版累计分仍保留在铜雀台。</p>';
  if(!statPeriod&&dates.length<all.history.length)html+='<p class="muted">含 '+(all.history.length-dates.length)+' 局旧记录，仅计入局数、胜率和输赢分。按日期筛选时不包含旧记录。</p>';
  if(!statTab){
    html+=rows.map(p=>{
      const detail=n=>p.known?n:'—';
      const metrics=[['胡牌',p.wins+' / '+p.games],['自摸',detail(p.self)],['点炮',detail(p.fired)],['明杠',detail(p.k)],['暗杠',detail(p.a)],['补杠',detail(p.b)],['单局赢最多',pretty(p.best)],['单局输最多',pretty(p.worst)],['最高番',p.peak??'—'],['当前连胜',detail(p.run)],['最长连胜',detail(p.longest)],['胜率',Math.round(100*p.wins/p.games)+'%']];
      const types=[...p.types].sort((a,b)=>b[1]-a[1]).map(([name,n])=>e(name)+' × '+n);
      return '<section class="statCard"><div class="between"><strong>'+e(p.name)+'</strong><b>'+pretty(p.score)+' 分</b></div><div class="statGrid">'+metrics.map(([label,value])=>'<div>'+label+'<b>'+value+'</b></div>').join('')+'</div><small>胡牌牌型　'+(types.join(' · ')||'—')+'</small></section>';
    }).join('');
    html+='<p class="muted">连胜按所选时间内连续胡牌计算，流局中断。一炮多响只记一次点炮。单局输赢含杠分，流局保留杠次数。牌型按结算主牌型统计。</p>';
  }else{
    html+=history.slice(statPage*10,statPage*10+10).map(({id,date,seats})=>{
      const lines=seats.map(([name,score,win,kind,k,a,b,fan,pattern])=>{
        const parts=[kind??(win?'胡牌':''),pattern,fan!=null?fan+' 番':'',k?'明杠×'+k:'',a?'暗杠×'+a:'',b?'补杠×'+b:''].filter(Boolean);
        return '<div class="statLine"><strong>'+e(name)+'</strong><small>'+e(parts.join(' · '))+'</small><b>'+pretty(score)+'</b></div>';
      });
      return '<section class="statCard"><div class="between"><time>'+(date||'旧记录 · 时间未知')+'</time><small>#'+e(id.slice(-6))+'</small></div>'+lines.join('')+'</section>';
    }).join('');
    if(history.length>10)html+='<div class="pair">'+btn('statPrev','上一页','soft',statPage?'':'disabled')+btn('statNext','下一页','soft',(statPage+1)*10>=history.length?'disabled':'')+'</div>';
  }
  dialog('statistics',(cloud?'云榜':'本机')+'战绩',html,true);
  $('#statPeriod').onchange=ev=>{statPeriod=ev.target.value;statPage=0;showStatistics()};
}
function cloudPanel(list){
  if(!cloudAllowed())return '';
  const c=ranks.status();
  const info=c.busy?'同步中…':c.warning||(c.connected?(cloudUntil?'已连接 · 刷新后自动连接至 '+new Date(cloudUntil).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}):'已连接 · 仅本页'):'未连接');
  return '<h3>逐局净分 · GitHub</h3><p class="muted">'+e(info)+' · 本机待传 '+c.pending+' 局</p>'+
    (c.volatile?'<p class="warn">待传记录可能无法保留，请在关闭前同步。</p>':'')+
    (c.rows?list(c.rows.slice(0,50),true)+statsButton('cloud'):'')+
    (c.connected?'<div class="pair">'+btn('cloudSync','刷新并补传','gold',c.busy?'disabled':'')+btn('cloudOff',cloudUntil?'断开并忘记':'断开','soft')+'</div>':
     room?'<p>请在首页的铜雀台连接 GitHub。房主结算后可回首页补传。</p>':btn('cloudOpen','连接私有仓库','secondary full'))+
    '<p class="muted">本机当房主的好友局会保留待传记录。连接后自动补传，按昵称统计，试玩不计入。云榜仅在已授权设备显示。</p>';
}
function cloudLogin(){
  if(room||!cloudAllowed())return;
  if(restoring){toast('正在恢复连接，请稍候');return}
  dialog('cloud','连接私有积分榜',
    '<p>P2Axelrod/mj-king-data · '+(preview?'测试':'正式')+'榜</p>'+
    '<p>本次打开网页期间，会自动上传本机作为房主的结算，包括待传的 '+ranks.status().pending+' 局。仓库成员可查看四人昵称、分数变化、结算时间、自摸、点炮、杠次数、胡牌牌型、番数和随机局号。旧版累计分不上传。</p>'+
    '<p>仅使用自己的短期 GitHub 令牌。仓库所有者请仅授权此仓库 Contents 读写。协作者使用经典令牌的 repo 权限范围更大，可访问其他私有仓库，请谨慎选择。</p>'+
    '<div class="entry"><input id="cloudKey" type="password" aria-label="GitHub 访问令牌" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="本次使用的访问令牌"></div>'+
    '<label style="display:flex;align-items:center;gap:9px;margin:14px 0"><input style="width:20px;height:20px;accent-color:#ffe09a" type="checkbox" id="cloudRemember">刷新后自动连接（12 小时）</label>'+
    '<p class="muted">仅在个人设备上勾选。令牌加密保存在本标签页，恢复标签页时也可能恢复授权。同源脚本仍可使用授权。可在铜雀台断开并忘记。不勾选则刷新后重新输入。</p>'+
    '<div class="pair">'+btn('rank','取消','soft')+btn('cloudConnect','连接并同步','gold')+'</div>');
}
function cloudUpdate(){
  if(room?.host&&!room.bots&&!room.stopped&&ranks.status().rows&&!ranks.status().busy){
    const current=room;
    current.serial(()=>{
      if(current===room&&current.host&&refreshHonours(current.s))current.broadcast();
    });
  }
  if(cloudUntil&&!ranks.status().connected&&ranks.status().warning)resetCloudSession();
  if(popup==='rank')showRanks();
  else if(ranks.status().warning)toast('积分榜未同步，请在铜雀台检查');
}
function leagueProgress(){
  const {count,completed}=ranks.league();
  const winners=completed.at(-1)?.filter(p=>p.rank===1).map(p=>p.name).join('、');
  const text=count||!winners?'本场已完成 '+count+' / 8 局':'八局结算 · '+winners+' 第一名 +5 分';
  return btn('rank',text+'　查看积分','secondary full');
}
// The artwork supplies the calligraphy, crown and landscape. All numbers are live DOM text.
function rankArt(title,inline=false){
  loadArt('honours');
  return '<div class="rankArt'+(inline?' inReport':'')+'"><span class="artLabel">'+title+'</span></div>';
}
function throne(label,names,score,extra=''){
  const text=names.join('、'),size=Array.from(text).length;
  const namesHTML=size>8?names.map(n=>'<bdi>'+e(n)+'</bdi>').join(''):e(text||'虚位以待');
  return '<div class="throne '+extra+'"><div class="regalia"></div><div class="royalText'+(!names.length?' vacant':'')+(size>3?' several':'')+'"><b>'+e(label)+'</b>'+
    '<strong>'+namesHTML+'</strong><span>'+(names.length?'<em>'+e(score)+'</em> 分':'等待首场结算')+'</span></div></div>';
}
// Never manufacture a history from a starting balance. Show a snapshot until there are two observations.
function scoreChart(title,rows,unit){
  const palette=['#ffdc72','#ff625a','#54e5bc','#7cc5ff','#d5a5ff','#ffc28a'];
  const color=i=>palette[i%palette.length];
  const length=Math.max(0,...rows.map(p=>p.path.length));
  const points=rows.flatMap(p=>p.path.filter(Number.isFinite));
  const high=Math.max(0,...points),low=length>1?Math.min(...points):0,span=high-low||1;
  const key=rows.map((p,i)=>'<span style="--lineColor:'+color(i)+'">'+e(p.name)+'</span>').join('');
  let body;
  if(length<=1){
    body='<div class="bars">'+rows.map((p,i)=>'<div><span>'+e(p.name)+'</span><i><b style="background:'+color(i)+';width:'+(100*(p.path[0]||0)/span)+'%"></b></i><b>'+e(p.path[0]||0)+'</b></div>').join('')+'</div>';
  }else{
    const y=x=>high===low?51:+(94-87*(x-low)/span).toFixed(2);
    const x=j=>+(6+348*j/(length-1)).toFixed(2);
    const traces=rows.map((p,i)=>{
      let path='';
      p.path.forEach((v,j)=>{
        if(!Number.isFinite(v))return;
        path+=!Number.isFinite(p.path[j-1])?'M'+x(j)+' '+y(v):'L'+x(j)+' '+y(v);
      });
      const last=p.path.length-1;
      return '<g stroke="'+color(i)+'"><path d="'+path+'" stroke-width="2" fill="none"/>'+
        (Number.isFinite(p.path[last])?'<circle cx="'+x(last)+'" cy="'+y(p.path[last])+'" r="2.7" fill="'+color(i)+'"/>':'')+'</g>';
    }).reverse().join('');
    body='<div class="plot"><div class="scale"><span>'+high+'</span><span>'+(low===high?'':low)+'</span></div><svg class="traces" role="img" aria-label="'+title+'走势" viewBox="0 0 360 102">'+(low<=0?'<path stroke="#ebda9866" d="M0 '+y(0)+'H360"/>':'')+traces+'</svg></div>'+
      '<div class="chartKey">'+key+'</div>';
  }
  return '<section class="scoreChart"><div class="between"><b>'+title+(length>1?'走势':'对比')+'</b><small>'+e(unit)+'</small></div>'+body+'</section>';
}
function artDialog(title,html){
  const old=popup==='rank'?overlay.querySelector('.modal'):null;
  const y=old?.scrollTop||0,expanded=old?.querySelector('.ledgerDetails')?.open;
  dialog('rank',title,html,true);
  const panel=overlay.querySelector('.modal');
  panel.classList.add('dynastyRank');
  if(expanded&&panel.querySelector('.ledgerDetails'))panel.querySelector('.ledgerDetails').open=true;
  panel.scrollTop=y;
}
let boardTab='month',monthTimer;
function seasonBoard(board){
  const {monthly:m,champions,totals,completed}=board;
  const month=boardTab==='month';
  const tabs=[['month','本月'],['all','总榜'],['past','历代雀王']].map(([id,label])=>
    btn('rankTab',label,'','data-tab="'+id+'" aria-pressed="'+(boardTab===id)+'"')).join('');
  let html='<section class="season" data-month="'+m.key+'">'+rankArt('铜雀台')+'<nav class="rankTabs">'+tabs+'</nav>';
  if(boardTab==='past'){
    const past=champions.filter(x=>x.leaders.length);
    html+=past.length?throne('最近一期 · '+past[0].key,past[0].leaders,past[0].rows[0].points)+
      '<div class="silk"><div class="archive">'+past.map(x=>'<div class="monthResult"><small>'+x.key+'</small><b>'+e(x.leaders.join('、'))+'</b><span>'+x.rows[0].points+' 分</span></div>').join('')+'</div></div>':
      '<p class="rankNote">暂无已结算的月度冠军。每月月底按北京时间评选。</p>';
  }else{
    const rows=month?m.rows:totals;
    const sets=month?completed.filter((_,i)=>board.periods[i]===m.key):completed;
    const rank=i=>month?rows.findIndex(p=>p.points===rows[i].points)+1:totalTier(rows,i);
    const leaders=month?m.leaders:rows.filter((_,i)=>rank(i)===1).map(x=>x.name);
    const label=month?'本月':'总榜';
    const path=rows.map(p=>{
      let sum=p.points;
      const values=[sum];
      for(let i=sets.length-1;i>=0;i--){sum-=sets[i].find(x=>x.name===p.name).award;values.push(sum)}
      return {name:p.name,path:values.reverse()};
    });
    html+=throne(label+(leaders.length>1?'并列领先':leaders.length?'领跑':'积分'),leaders,rows[0].points)+
      '<div class="silk"><table class="courtTable"><thead><tr><th>名次</th><th>选手</th><th>积分</th><th>胜场</th><th>胜局</th></tr></thead><tbody>'+
      rows.map((p,i)=>{
        const first=leaders.includes(p.name);
        return '<tr'+(first?' class="foremost"':'')+'><td>'+(first?crown:'')+(leaders.length?rank(i):'—')+'</td><td>'+e(p.name)+'</td><td>'+p.points+'</td><td>'+p.matches+'</td><td>'+p.wins+'</td></tr>';
      }).join('')+'</tbody></table></div>'+
      scoreChart((month?'本月':'累计')+'积分',path,(month?m.key+' · ':'')+(sets.length?'已结算 '+sets.length+' 场':month&&!m.opening?'尚未结算':'线下起分'));
  }
  return html+'<div class="decree"><span class="artLabel">是天才，就证明给我看</span></div>'+
    '<p class="rankNote">'+(month?'每 8 局结算一次积分，按第 8 局归属月份，胜局按单局日期统计。':boardTab==='past'?'每月月底按北京时间评选，同分并列。':'总榜依次比较积分、胜场和胜局。')+'</p></section>';
}
function watchMonth(){
  clearTimeout(monthTimer);
  const panel=overlay.querySelector('.season');
  if(!panel)return;
  const now=Date.now(),d=new Date(now+28800000);
  if(panel.dataset.month!==d.toISOString().slice(0,7)){showRanks();return}
  const next=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)-28800000;
  monthTimer=setTimeout(watchMonth,Math.min(DAY,next-now+50));
}
function eightBoard(board){
  const {totals,completed,count,current,synced,extra,ledgerVolatile}=board;
  const table=(headers,rows,tiers=[],nameCol=0)=>'<table class="rank eight"><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map((row,i)=>'<tr>'+row.map((cell,j)=>'<td>'+e(cell)+(j===nameCol&&tiers[i]?'<div>'+award(tiers[i])+'</div>':'')+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const last=completed.at(-1);
  const finalTable=g=>table(['名次','选手','净分','胜局','积分'],g.map(p=>[p.rank,p.name,pretty(p.net),p.wins,pretty(p.award)]),g.map(p=>p.rank),1);
  const info=synced?'云榜已载入'+(extra?' · 含 '+extra+' 局本机补充记录':''):'历史起分 + 本机记录 · 连接云榜可合并其他房间';
  return '<div class="leagueBoard"><div class="between"><strong>八局积分榜 · 总榜称号</strong><small>新增 '+completed.length+' 场</small></div>'+
    table(['选手','积分','胜场数','胜局数'],totals.map(p=>[p.name,p.points,p.matches,p.wins]),totals.map((_,i)=>totalTier(totals,i)))+
    '<p class="muted">'+info+'</p>'+(ledgerVolatile?'<p class="warn">部分本机记录未能保存，请核对云榜。</p>':'')+
    '<div class="between"><strong>本场进度</strong><b>'+count+' / 8 局</b></div>'+
    '<div class="eightTrack">'+many(8,i=>'<i class="'+(i<count?'lit':'')+'"></i>')+'</div>'+
    (count?table(['选手','净分','胜局','单局最高'],current.map(p=>[p.name,pretty(p.net),p.wins,pretty(p.high)])):'')+
    (last?'<h3>上场结算 · 牌桌称号</h3>'+finalTable(last):'<p class="muted">首场结束前，牌桌使用总榜称号。</p>')+
    '<details><summary>计分规则</summary><p>跨房累计，每 8 局一场，流局也计入。净分大于 0 即记胜局，含杠分。依次按累计净分、胜局数、单局最高净分排名。前四名加 5、3、1、0 分，第一名记一胜场。完全相同则并列同奖，下一名跳位。总榜依次比较积分、胜场、胜局。牌桌称号由房主按最近完整八局同步。</p></details></div>';
}
function showRanks(tab){
  if(tab)boardTab=tab;
  const v=room?.v,owner=!room||room.host;
  const history=owner?ranks.snapshot():v?.ranking;
  function list(rows,stats){
    if(!rows.length)return '<p class="muted">暂无战绩</p>';
    return '<table class="rank"><thead><tr><th>名次</th><th>昵称</th><th>净分</th>'+(stats?'<th>局数</th><th>胡牌</th><th>胡牌率</th>':'')+'</tr></thead><tbody>'+
      rows.map((p,i)=>'<tr><td>'+(i+1)+'</td><td>'+e(p.name)+'</td><td>'+pretty(p.score)+'</td>'+(stats?'<td>'+p.games+'</td><td>'+p.wins+'</td><td>'+Math.round(100*p.wins/p.games)+'%</td>':'')+'</tr>').join('')+'</tbody></table>';
  }
  const current=v?v.seats.map((p,i)=>p&&{name:p.name,score:v.scores[i]}).filter(Boolean).sort((a,b)=>b.score-a.score):[];
  const board=v?.bots?null:ranks.league();
  const lead=board?seasonBoard(board):rankArt('铜雀台');
  artDialog('铜雀台',lead+'<div class="rankExtras">'+
    (board?'<details class="ledgerDetails"><summary>八局明细与称号 · '+board.count+' / 8 局</summary>'+eightBoard(board)+'</details>':'')+(v?'<h3>本桌总分</h3>'+list(current,false):'')+
    (v?.bots?'<p>单人试玩不计入历史。</p>':cloudPanel(list)+'<h3>'+(room?'房主':'本机')+'净分历史 · 前 50 名</h3>'+
    (history?list(history.rows,true):'<p>暂无房主数据</p>')+
    '<p class="muted">仅统计好友牌桌。同名合并，胡牌率按胡牌局数计算。房主会向同桌分享历史榜。</p>'+
    (history?.temporary?'<p class="warn">本地存储不可用，当前记录仅在本页有效。</p>':'')+
    (owner?statsButton('local'):'')+
    (owner&&history?.rows.length?btn('resetRank','清空本机战绩','flat warn'):''))+'</div>');
  watchMonth();
}
function render(){
  if(popup==='rank'||popup==='resetRank'||popup==='statistics'){
    if(room?.v?.phase==='game')closeDialog();
    else if(popup==='rank')showRanks();
  }
  if(!room)return;
  const v=room.v,phase=v?.phase;
  if(popup==='network'&&room.net)connectionInfo();
  const sig=v?.stamp?.id+'-'+v?.game?.n;
  if(sig!==selectedAt){selected=-1;selectedAt=sig}
  if(popup==='hands'&&(phase!=='over'||v?.stamp?.id!==lastCache))closeDialog();
  const playing=phase==='game'&&!room.failed;
  if(!playing||room.recovering||room.lost)clearKongCue();
  syncMusic();
  document.body.classList.toggle('playing',playing);
  if(!v||room.failed||['commit','open'].includes(phase)){
    if(popup&&['hands','records','audit','river'].includes(popup))closeDialog();
    clearInterval(clockTimer);main.innerHTML=waiting(v);return;
  }
  if(phase==='game')main.innerHTML=table(v);
  else if(phase==='lobby')main.innerHTML=lobby(v);
  else if(phase==='over'){
    if(popup==='river')closeDialog();
    if(lastCache!==v.stamp.id){
      lastCache=v.stamp.id;checkData=null;
      verify(v,room.data.receipt).catch(()=>({ok:false,why:'校验失败，请比对开局摘要。'})).then(x=>{
        if(room?.v?.stamp?.id===v.stamp.id){checkData=x;render()}
      });
    }
    main.innerHTML=over(v);
  }
  updateCues(v);
}
function exitDialog(){
  if(!room)return;
  const inProgress=room.v&&!['lobby','over'].includes(room.v.phase);
  const block=!room.host&&inProgress&&!room.failed;
  const msg=room.bots?'退出后将结束本次试玩。':room.host?'选择解散会清除本机座位，并通知在线好友离桌。':block?'退出会清除座位，其他玩家可能一直等你碰、杠或胡。临时离开请选择暂离。':'确认离开这张牌桌？';
  const pause=active&&!room.dead&&room.v&&!room.bots?btn('temporary','暂离并保留座位 · 24 小时','gold full'):'';
  dialog('exit',room.host&&!room.bots?'解散牌桌':'离开牌桌','<p>'+msg+'</p>'+pause+'<div class="pair">'+btn('close','留在牌桌','soft')+btn('quit',room.host&&!room.bots?'解散':room.bots?'退出':'退出并清除','alert')+'</div>');
}
function makeInvitation(code){
  if(!validCode(code))throw Error('牌桌口令无效');
  return standalone().replace(/<meta name="room" content="[^"]*">/,'<meta name="room" content="'+code+'">')
    .replace('<div id="fileInvite"></div>','<div id="fileInvite" style="border:1px solid #efcc8a66;border-radius:14px;padding:14px"><p>本桌口令 · 仅发给同桌好友</p><code style="display:block;font-size:16px;overflow-wrap:anywhere;color:#f5d396;-webkit-user-select:text;user-select:text">'+code+'</code></div>');
}
async function exportInvitation(){
  if(!room?.host||room.bots)return;
  const code=room.data.room;
  let html;try{html=makeInvitation(code)}catch{toast('无法打包样式，请分享网页和牌桌口令');return}
  if(!html.includes('name="room" content="'+code+'"')){toast('请把原网页和口令一起发给好友');return}
  for(const [name,src] of [[tableMusic.meta,musicURL(tableMusic)],[coverMusic.meta,musicURL(coverMusic)],['nf-yue',yueURL()],['nf-font',fontURL],['nf-palace',artURL('palace')],['nf-honours',artURL('honours')]]){
    if(document.querySelector('meta[name="'+name+'"]'))continue;
    try{
      const response=await fetch(src);
      if(!response.ok)throw Error();
      const blob=await response.blob();
      const url=await new Promise((resolve,reject)=>{
        const file=new FileReader();file.onload=()=>resolve(file.result);file.onerror=reject;file.readAsDataURL(blob);
      });
      html=html.replace('</head>',()=>'<meta name="'+name+'" content="'+url+'"></head>');
    }catch{/* Invitations remain usable if the optional music is unavailable. */}
  }
  const u=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');a.download='一局江山-入座-'+code.slice(-5)+'.html';a.href=u;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),65000);
  toast('请把下载的邀请文件发给三位好友');
}
async function copyCode(){
  if(!room||room.bots)return;
  try{await navigator.clipboard.writeText(room.data.room);toast('口令已复制，发给同桌好友即可')}
  catch{
    const node=$('#copyCode');if(node){const r=document.createRange();r.selectNodeContents(node);getSelection().removeAllRanges();getSelection().addRange(r);toast('已选中口令，请长按复制')}
  }
}
function play(a){
  if(!room||room.v?.phase!=='game'||!a)return;
  const g=room.v.game;
  if(!g.actions.some(x=>eq(x,a)))return;
  if(a[0]==='d'&&g.actions.some(x=>x[0]==='w')){
    dialog('skipwin','放弃本次自摸？','<p>现在可以自摸。继续出牌会放弃此次机会。</p><div class="pair">'+btn('close','再想想','soft')+btn('skipwin','继续出牌','gold','data-val="'+a[1]+'" data-step="'+g.n+'"')+'</div>');return;
  }
  room.action('move',a);
}
function selectTile(i){
  const v=room?.v;
  if(!v||v.phase!=='game')return;
  const g=v.game,t=g.h[v.me][i];if(t===undefined)return;
  if(room.recovering||room.pending||room.lost||room.paused){room.ping(true);toast('正在同步牌桌');return}
  if(v.me!==g.turn){toast(tileName(t)+' · 还没轮到你');return}
  if(g.stage==='ask'){toast('请先选择下方的操作');return}
  if(i===selected)play(['d',t]);
  else {
    selected=i;
    const hand=main.querySelector('.hand'),bar=main.querySelector('.turnBar');
    if(!hand||!bar)return render();
    for(const el of hand.querySelectorAll('[data-idx]')){
      const pressed=Number(el.dataset.idx)===i;
      if(el.getAttribute('aria-pressed')===String(pressed))continue;
      el.classList.toggle('lifted',pressed);
      el.setAttribute('aria-pressed',String(pressed));
    }
    bar.outerHTML=moveBar(v);
  }
}
async function clickButton(b){
  const d=b.dataset,v=room?.v;
  switch(d.do){
    case 'close':closeDialog();break;
    case 'sound':voiceSettings();break;
    case 'playCover':
      coverMusic.failed=false;syncMusic();break;
    case 'music':{
      const track=room?tableMusic:coverMusic;
      musicOn=track.failed||!musicOn;track.failed=false;
      saveMusic();syncMusic();voiceSettings();break;
    }
    case 'audioMode':chooseAudio(d.mode);break;
    case 'sampleVoice':
      silence();voiceWarned=false;
      yueFailed=false;calls.push('八万','碰','杠','胡');nextCall();
      break;
    case 'rules':rules();break;
    case 'fair':fair();break;
    case 'pickName':
      if(room&&!room.v&&room.freeNames?.includes(d.name)){
        nickname=room.data.name=d.name;room.freeNames=null;room.failed='';room.ping(true);render();
      }break;
    case 'resume':connect('',false,d.id);break;
    case 'removeSeat':
      dialog('remove','清除本机座位？','<p>不会解散牌桌。清除后无法恢复原座位，其他玩家可能需要等待。</p><div class="pair">'+btn('close','取消','soft')+btn('erase','清除','alert','data-id="'+d.id+'"')+'</div>');break;
    case 'erase':clearSeat(d.id);break;
    case 'temporary':exitGame(true);break;
    case 'create':connect();break;
    case 'practice':connect('',true);break;
    case 'accept':connect(joinCode);break;
    case 'other':friendlyName();home(true);break;
    case 'join':if(friendlyName())joinDialog();else toast('请先选择选手');break;
    case 'dojoin':{
      const code=$('#joincode').value.match(/NF-[A-Za-z0-9_-]{22}(?![A-Za-z0-9_-])/);
      if(code)connect(code[0]);else $('#joinerr').textContent='口令格式不对，请复制 NF- 开头的完整口令。';
      break;
    }
    case 'full':try{
      if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
    }catch{toast('当前浏览器不支持全屏')};break;
    case 'network':connectionInfo();break;
    case 'reconnect':closeDialog();room?.wake(true);toast('正在重新连接，保留当前座位…');break;
    case 'copyurl':await copyURL();break;
    case 'copy':copyCode();break;
    case 'invite':exportInvitation();break;
    case 'ready':room.action('ready',!v.seats[v.me].ready);break;
    case 'start':room.action('start');break;
    case 'free':room.action('free',Number(d.i));break;
    case 'exit':exitDialog();break;
    case 'quit':exitGame();break;
    case 'tile':selectTile(Number(d.idx));break;
    case 'discard':if(selected>=0)play(['d',v.game.h[v.me][selected]]);break;
    case 'skipwin':closeDialog();if(v.game.n===Number(d.step))room.action('move',['d',Number(d.val)]);break;
    case 'move':play(v.game.actions.filter(a=>a[0]!=='d')[Number(d.j)]);break;
    case 'river':river(v,Number(d.i));break;
    case 'records':records(v);break;
    case 'hands':allHands(v);break;
    case 'rankTab':showRanks(d.tab);break;
    case 'rank':showRanks('month');if(cloudAllowed()&&ranks.status().connected)ranks.sync();break;
    case 'statistics':statSource=d.source;statPeriod='';statPage=statTab=0;showStatistics();break;
    case 'statTab':statTab=Number(d.i);statPage=0;showStatistics();break;
    case 'statNext':statPage++;showStatistics();break;
    case 'statPrev':statPage--;showStatistics();break;
    case 'cloudOpen':cloudLogin();break;
    case 'cloudConnect':{
      if(room||popup!=='cloud'||!cloudAllowed())break;
      const input=$('#cloudKey'),secret=input.value.trim();input.value='';
      if(!validCloudToken(secret)){toast('请检查访问令牌格式');break}
      await authorizeCloud(secret,$('#cloudRemember').checked);break;
    }
    case 'cloudSync':if(cloudAllowed())ranks.sync();break;
    case 'cloudOff':if(cloudAllowed()){resetCloudSession();ranks.disconnect()}break;
    case 'resetRank':
      if(!room||room.host)dialog('resetRank','清空本机战绩？','<p>将清空本机历史、八局记录和待传记录，无法撤销。已上传的云榜、本桌总分不变。</p>'+btn('close','取消')+btn('confirmRank','确认清空','secondary'));
      break;
    case 'confirmRank':
      if(popup==='resetRank'&&(!room||room.host)){
        resetCloudSession();ranks.clear();room?.broadcast();showRanks();
      }
      break;
    case 'audit':proofView(v);break;
  }
}
document.addEventListener('click',ev=>{
  unlockSound();
  if(ev.target===overlay){closeDialog();return}
  const b=ev.target.closest('button[data-do]');if(b&&!b.disabled)clickButton(b).catch(err=>toast('操作未完成，请重试。'+(err.message||'')));
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&popup){closeDialog();return}
  if(ev.key==='Enter'&&ev.target.id==='joincode'){ev.preventDefault();$('#overlay [data-do=dojoin]').click()}
  if(popup&&ev.key==='Tab'){
    const f=Array.from(overlay.querySelectorAll('button:not(:disabled),input,summary'));const i=f.indexOf(document.activeElement);
    if(ev.shiftKey&&i===0){f[f.length-1].focus();ev.preventDefault()}else if(!ev.shiftKey&&i===f.length-1){f[0].focus();ev.preventDefault()}
  }
});
function background(){
  clearKongCue();
  musicSleeping=true;silence();pauseMusic();room?.suspendTable();
}
function foreground(){
  expireCloud();
  if(document.hidden)return;
  musicSleeping=false;
  if(popup==='rank')watchMonth();
  if(room?.sleepAt){
    selected=-1;
    if(popup==='skipwin')closeDialog();
    room.resumeTable();
  }else if(!room?.recovering)room?.wake();
  if(audioBus||(!room&&musicOn&&musicVolume))unlockSound(false);
  syncMusic();clockPulse();
}
window.addEventListener('online',()=>{foreground();if(cloudAllowed()&&ranks.status().pending)ranks.sync()});
window.addEventListener('focus',foreground);
document.addEventListener('visibilitychange',()=>document.hidden?background():foreground());
document.addEventListener('freeze',background);
document.addEventListener('resume',foreground);
window.addEventListener('pageshow',ev=>{
  if(ev.persisted&&room?.stopped)location.reload();
  else if(ev.persisted){restoreCloud();foreground()}
  else syncMusic();
});
window.addEventListener('pagehide',ev=>{
  resetCloudSession(false);
  if(cloudAllowed()&&ranks.status().connected)ranks.disconnect();
  background();
  if(!ev.persisted&&room&&!room.bots){room.stop();releaseSeat(active,false)}
});
const vaultReady=openVault().catch(()=>{db=null});
bootSeats().then(()=>{if(!coverPending)loadDisplayFont()});
bootArt();
// A newly opened invitation can inherit an opener's sessionStorage copy.
// Only reloads, restored history entries and discarded tabs may reuse it.
if(cloudAllowed()){
  const navigation=performance.getEntriesByType('navigation')[0]?.type;
  if(navigation==='reload'||navigation==='back_forward'||document.wasDiscarded)restoreCloud();
  else resetCloudSession();
}

})();



