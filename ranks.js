function createRanks(){
  const key=/\/test\/?(?:index\.html)?$/.test(globalThis.location?.pathname||'')?'nanfeng/test/rank/v1':'nanfeng/rank/v1';
  let memory={rows:[],ids:[]}, temporary=false;
  function read(){
    if(!temporary)try{
      const data=JSON.parse(localStorage.getItem(key));
      if(data && (!Array.isArray(data.rows)||!Array.isArray(data.ids)))throw Error();
      memory=data||{rows:[],ids:[]};
    }catch{temporary=true}
    return memory;
  }
  function save(data){
    memory=data;
    try{localStorage.setItem(key,JSON.stringify(data));temporary=false}
    catch{temporary=true}
  }
  function snapshot(){
    return {rows:read().rows.slice(0,50),temporary};
  }
  function settle(s){
    if(s.bots||s.phase!=='over'||!s.game?.out||s.rankId===s.stamp.id)return;
    const data=read(),id=s.stamp.id;
    if(!data.ids.includes(id)&&!data.ids.includes(s.id+'/'+id)&&s.seats.every(Boolean)){
      const players=new Map(data.rows.map(p=>[p.name,p]));
      const out=s.game.out;
      s.seats.forEach(({name},i)=>{
        const p=players.get(name)||{name,score:0,games:0,wins:0};
        p.games++;
        p.score+=out.delta[i];
        if(out.wins?out.wins.some(x=>x.i===i):out.w===i)p.wins++;
        players.set(name,p);
      });
      data.rows=[...players.values()].sort((a,b)=>b.score-a.score||b.wins-a.wins||a.name.localeCompare(b.name,'zh'));
      data.ids.push(id);
      try{
        const record=enqueue(s);
        (data.rounds??=[]).push(record);
      }catch{warning='本局数据异常，未加入云同步'}
      save(data);
    }
    s.rankId=s.stamp.id;
  }
  // Only this device's host settlements are queued. Never include s.id (the invite).
  const repo='P2Axelrod/mj-king-data',path='/contents/'+(key.includes('/test/')?'test':'live')+'/scores-v3.json';
  const legacyPath=path.replace('v3.json','v1.json'),prevPath=path.replace('v3.json','v2.json');
  const request=globalThis.fetch?.bind(globalThis);
  const queueKey=key+'/outbox';
  let credential='',cloud=null,warning='',busy=false,epoch=0,notify=()=>{},retry,volatile=false;
  const outbox=new Map();
  // v1 holds four [name, delta, win] tuples. v2 prepends settlement time
  // and extends each tuple with result, exposed/concealed/added kongs, fan, pattern.
  const seatsOf=r=>r.length===5?r.slice(1):r;
  function check(record){
    const bad=()=>{throw Error('战绩格式异常，已停止写入')};
    if(!Array.isArray(record)||record.length!==2||typeof record[0]!=='string'||!/^[\w-]{22}$/.test(record[0])||
       !Array.isArray(record[1])||![4,5].includes(record[1].length))bad();
    const v2=record[1].length===5,seats=seatsOf(record[1]);
    if(v2&&(!Number.isSafeInteger(record[1][0])||record[1][0]<1||record[1][0]>4102444800000))bad();
    for(const p of seats){
      if(!Array.isArray(p)||p.length!==(v2?9:3))bad();
      const [name,delta,win,result,k,a,b,fan,pattern]=p;
      if(typeof name!=='string'||!name||Array.from(name).length>8||!Number.isInteger(delta)||Math.abs(delta)>=10000||![0,1].includes(win))bad();
      if(v2&&(!['自摸','吃胡','点炮','流局',''].includes(result)||+['自摸','吃胡'].includes(result)!==win||
        ![k,a,b].every(n=>Number.isInteger(n)&&n>=0&&n<=4)||k+a+b>4||
        !(fan===null||win&&Number.isInteger(fan)&&fan>=0&&fan<=64)||typeof pattern!=='string'||pattern.length>24))bad();
    }
    if(seats.reduce((n,p)=>n+p[1],0)!==0)bad();
    return record;
  }
  function parse(records){
    if(!Array.isArray(records))throw Error('战绩格式异常');
    const map=new Map(records.map(check));
    if(map.size!==records.length)throw Error('存在重复局号，已停止写入');
    return map;
  }
  function merge(rounds,id,r){
    const prev=rounds.get(id);
    if(prev){
      const fields=Math.min(prev.length,r.length)===4?3:9;
      const scores=x=>JSON.stringify(seatsOf(x).map(p=>p.slice(0,fields)));
      if(scores(prev)!==scores(r))throw Error('同局已有不同结果，已保留两边记录，请核对');
      if(prev.length>=r.length)return false;
    }
    rounds.set(id,r);return true;
  }
  // Opening figures are applied once when deriving the standings, never uploaded as games.
  const opening=[['xxd',55,5,51],['pxb',40,5,49],['lyt',34,4,45],['zsc',51,6,48]];
  const members=opening.map(x=>x[0]);
  const ledgerKey=key+'/league';
  let ledger=new Map(),cloudLeague=null,ledgerVolatile=false;
  function eligible(r){
    return r.length===5&&members.every(name=>r.slice(1).some(p=>p[0]===name));
  }
  try{ledger=parse(JSON.parse(localStorage.getItem(ledgerKey)||'[]'))}catch{ledgerVolatile=true}
  function observeRound(record){
    if(!record)return;
    try{
      const [id,r]=check(record);
      if(!eligible(r)||!merge(ledger,id,r))return;
      localStorage.setItem(ledgerKey,JSON.stringify([...ledger]));
    }catch{ledgerVolatile=true}
  }
  // Only the eighth settlement earns points. Use UTC+8 even on devices abroad.
  const monthKey=time=>new Date(time+28800000).toISOString().slice(0,7);
  function standings(records,now){
    const thisMonth=monthKey(now);
    const months=new Map();
    function monthFor(key){
      if(!months.has(key))months.set(key,{key,sets:0,rows:members.map(name=>({name,points:0,matches:0,wins:0}))});
      return months.get(key);
    }
    // December opening points already belong to totals. Seed only the month here.
    const december=monthFor('2026-12');
    december.opening=true;
    opening.forEach(([,points,matches,wins],i)=>Object.assign(december.rows[i],{points,matches,wins}));
    const monthly=monthFor(thisMonth);
    const totals=opening.map(([name,points,matches,wins])=>({name,points,matches,wins}));
    const blank=()=>members.map(name=>({name,net:0,wins:0,high:-Infinity}));
    let group=blank(),count=0;
    const completed=[],periods=[];
    const order=(a,b)=>b.net-a.net||b.wins-a.wins||b.high-a.high;
    const rounds=[...records].filter(([,r])=>eligible(r))
      .sort(([i,a],[j,b])=>a[0]-b[0]||(i<j?-1:i>j?1:0));
    for(const [,r] of rounds){
      for(const [name,score] of seatsOf(r)){
        const i=members.indexOf(name),p=group[i];
        p.net+=score;p.high=Math.max(p.high,score);
        if(score>0){p.wins++;totals[i].wins++;monthFor(monthKey(r[0])).rows[i].wins++}
      }
      if(++count<8)continue;
      const month=monthFor(monthKey(r[0]));
      month.sets++;periods.push(month.key);
      group.sort(order);
      group.forEach((p,i)=>{
        p.rank=i&&order(group[i-1],p)===0?group[i-1].rank:i+1;
        p.award=[5,3,1,0][p.rank-1];
        const seat=members.indexOf(p.name),row=totals[seat];
        month.rows[seat].points+=p.award;
        row.points+=p.award;if(p.rank===1){row.matches++;month.rows[seat].matches++}
      });
      completed.push(group);group=blank();count=0;
    }
    totals.sort((a,b)=>b.points-a.points||b.matches-a.matches||b.wins-a.wins);
    for(const month of months.values()){
      month.rows.sort((a,b)=>b.points-a.points);
      month.leaders=(month.sets||month.opening)?month.rows.filter(p=>p.points===month.rows[0].points).map(p=>p.name):[];
    }
    const champions=[...months.values()].filter(m=>m.key<thisMonth&&(m.sets||m.opening)).sort((a,b)=>b.key.localeCompare(a.key));
    return {totals,completed,periods,count,current:group.sort(order),monthly,champions};
  }
  function league(now=Date.now()){
    const combined=new Map(cloudLeague||[]);
    for(const [id,r] of ledger)if(!combined.has(id))combined.set(id,r);
    for(const [id,r] of outbox)if(!combined.has(id))combined.set(id,r);
    return {...standings(combined,now),synced:!!cloudLeague,extra:combined.size-(cloudLeague?.size||0),ledgerVolatile};
  }
  function summary(rounds,prefix=''){
    const players=new Map(),history=[];
    for(const [id,r] of rounds){
      const time=r.length===5?r[0]:0;
      const date=time?new Date(time+28800000).toISOString().slice(0,16).replace('T',' '):'';
      if(prefix&&!date.startsWith(prefix))continue;
      history.push({id,date,time,seats:seatsOf(r)});
    }
    history.sort((a,b)=>a.time-b.time);
    for(const {time,seats} of history)for(const [name,score,win,kind,k,a,b,fan,pattern] of seats){
      const p=players.get(name)||{name,games:0,score:0,wins:0,best:0,worst:0,known:0,self:0,fired:0,k:0,a:0,b:0,peak:null,run:0,longest:0,types:new Map()};
      p.games++;p.score+=score;p.wins+=win;
      p.best=Math.max(p.best,score);p.worst=Math.min(p.worst,score);
      if(time){
        p.known++;p.self+=+(kind==='自摸');p.fired+=+(kind==='点炮');p.k+=k;p.a+=a;p.b+=b;
        p.run=win?p.run+1:0;p.longest=Math.max(p.longest,p.run);
        if(fan!=null)p.peak=Math.max(p.peak??0,fan);
        if(pattern)p.types.set(pattern,(p.types.get(pattern)||0)+1);
      }
      players.set(name,p);
    }
    const rows=[...players.values()].sort((a,b)=>b.score-a.score||b.wins-a.wins||a.name.localeCompare(b.name,'zh'));
    return {rows,history:history.reverse()};
  }
  function details(source,prefix){
    const rounds=source==='cloud'?cloud:parse(read().rounds||[]);
    return summary(rounds||new Map(),prefix);
  }
  function remember(id,seats){
    try{
      const k=queueKey+'/'+id;
      if(seats)localStorage.setItem(k,JSON.stringify(seats));
      else localStorage.removeItem(k);
    }catch{volatile=true}
  }
  try{
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(k?.startsWith(queueKey+'/')){
        const [id,seats]=check([k.slice(queueKey.length+1),JSON.parse(localStorage.getItem(k))]);
        outbox.set(id,seats);
      }
    }
  }catch{volatile=true}
  function enqueue(s){
    const out=s.game.out;
    const seats=s.seats.map(({name},i)=>{
      const win=out.wins?out.wins.find(w=>w.i===i):out.w===i?out:null;
      const kind=win?(out.wins?'吃胡':'自摸'):out.w<0?'流局':out.from===i?'点炮':'';
      const counts=['k','a','b'].map(k=>(s.game.m?.[i]||[]).filter(x=>x.k===k).length);
      return [name,out.delta[i],+!!win,kind,...counts,win?.fan??null,win?.traits?.[0]||''];
    });
    const record=check([s.stamp.id,[s.endedAt||Date.now(),...seats]]);
    if(eligible(record[1])){
      s.leagueRound=record;
      observeRound(record);
    }
    const [id,r]=record;
    outbox.set(id,r);remember(id,r);
    if(credential)queueMicrotask(sync);
    return record;
  }
  function status(){
    return {connected:!!credential,busy,warning,pending:outbox.size,volatile,rows:cloud&&summary(cloud).rows};
  }
  function disconnect(){
    epoch++;clearTimeout(retry);credential='';cloud=null;cloudLeague=null;busy=false;warning='';notify();
  }
  async function api(url,version,body){
    if(version!==epoch||!credential)throw Error();
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);
    try{
      const r=await request('https://api.github.com/repos/'+repo+url,{
        method:body?'PUT':'GET',mode:'cors',cache:'no-store',credentials:'omit',redirect:'error',
        referrerPolicy:'no-referrer',signal:c.signal,
        headers:{Authorization:'Bearer '+credential,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},
        body:body?JSON.stringify(body):undefined
      });
      if(r.status===404&&(url===path||url===legacyPath||url===prevPath)&&!body)return null;
      if(!r.ok)throw Object.assign(Error(({401:'令牌无效或已过期',403:'权限不足或请求受限',404:'找不到私有仓库，请检查邀请和授权',409:'版本冲突，请重试',422:'写入冲突或文件无效'})[r.status]||'GitHub 暂不可用'),{status:r.status});
      return await r.json();
    }finally{clearTimeout(timer)}
  }
  async function sync(){
    if(busy||!credential)return;
    clearTimeout(retry);busy=true;warning='';notify();
    const version=epoch;
    let again=false;
    try{
      for(let n=0;n<3;n++){
        const meta=await api('',version);
        if(meta.private!==true||meta.full_name!==repo)throw Error('仓库非私有或名称不符，已停止同步');
        const decode=file=>{
          if(!file)return new Map();
          if(!file.sha||file.type!=='file'||file.encoding!=='base64'||!file.content)throw Error('云端文件异常或过大，未覆盖');
          const raw=atob(file.content);
          return parse(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)))));
        };
        const old=decode(await api(legacyPath,version));
        for(const [id,r] of decode(await api(prevPath,version)))merge(old,id,r);
        const file=await api(path,version);
        if(version!==epoch)return;
        const rounds=decode(file),combined=new Map(old);
        for(const [id,r] of rounds)merge(combined,id,r);
        const batch=[...outbox];
        let changed=false;
        for(const [id,r] of batch)if(merge(combined,id,r)){
          rounds.set(id,r);changed=true;
        }
        if(changed){
          const bytes=new TextEncoder().encode(JSON.stringify([...rounds]));
          if(bytes.length>950000)throw Error('云端战绩文件接近上限，请先归档');
          let raw='';
          for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
          try{
            await api(path,version,{message:'保存好友牌局结算',content:btoa(raw),...(file?{sha:file.sha}:{})});
          }catch(err){if(n<2&&[409,422].includes(err.status))continue;throw err}
        }
        if(version!==epoch)return;
        cloud=combined;cloudLeague=rounds;
        for(const [id,seats] of batch)if(outbox.get(id)===seats){outbox.delete(id);remember(id,null)}
        again=outbox.size>0;break;
      }
    }catch(err){
      if(version!==epoch)return;
      if(err.status===401||err.status===404||err.message.includes('仓库非私有')){credential='';cloud=null;cloudLeague=null}
      warning=err instanceof TypeError||err instanceof SyntaxError||err.name==='AbortError'?'网络或文件异常，未确认同步':err.message;
      if(credential&&(err.status>=500||err instanceof TypeError||err.name==='AbortError'))retry=setTimeout(sync,60000);
    }finally{
      if(version===epoch){busy=false;notify();if(again)queueMicrotask(sync)}
    }
  }
  function connect(secret,cb){
    if(globalThis.location?.origin!=='https://p2axelrod.github.io'||window.top!==window||
      !/^\/mj-king\/(test\/)?(index\.html)?$/.test(location.pathname))return;
    disconnect();notify=cb;credential=secret;
    return sync();
  }
  return {snapshot,details,settle,league,observeRound,connect,disconnect,status,sync,clear(){disconnect();ledger.clear();try{localStorage.removeItem(ledgerKey)}catch{}for(const id of outbox.keys())remember(id,null);outbox.clear();save({rows:[],ids:read().ids})}};
}
