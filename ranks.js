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
      save(data);
      try{enqueue(s)}catch{warning="本局数据异常，未加入云同步"}
    }
    s.rankId=s.stamp.id;
  }
  // Only this device's host settlements are queued. Never include s.id (the invite).
  const repo='P2Axelrod/mj-king-data',path='/contents/'+(key.includes('/test/')?'test':'live')+'/scores-v1.json';
  const request=globalThis.fetch?.bind(globalThis);
  const queueKey=key+'/outbox';
  let credential='',cloud=null,warning='',busy=false,epoch=0,notify=()=>{},retry,volatile=false;
  const outbox=new Map();
  function check(record){
    if(!Array.isArray(record)||record.length!==2||typeof record[0]!=='string'||!/^[\w-]{22}$/.test(record[0])||
       !Array.isArray(record[1])||record[1].length!==4||
       !record[1].every(p=>Array.isArray(p)&&p.length===3&&typeof p[0]==='string'&&p[0].length>0&&
        Array.from(p[0]).length<=8&&Number.isInteger(p[1])&&Math.abs(p[1])<10000&&(p[2]===0||p[2]===1))||
       record[1].reduce((n,p)=>n+p[1],0)!==0)throw Error('战绩格式异常，已停止写入');
    return record;
  }
  function parse(records){
    if(!Array.isArray(records))throw Error('战绩格式异常');
    const map=new Map(records.map(check));
    if(map.size!==records.length)throw Error('存在重复局号，已停止写入');
    return map;
  }
  function total(rounds){
    const players=new Map();
    for(const seats of rounds.values())for(const [name,score,win] of seats){
      const p=players.get(name)||{name,games:0,score:0,wins:0};
      p.games++;p.score+=score;p.wins+=win;players.set(name,p);
    }
    return [...players.values()].sort((a,b)=>b.score-a.score||b.wins-a.wins||a.name.localeCompare(b.name,'zh'));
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
    const [id,seats]=check([s.stamp.id,s.seats.map(({name},i)=>[name,out.delta[i],+(out.wins?out.wins.some(w=>w.i===i):out.w===i)])]);
    outbox.set(id,seats);remember(id,seats);
    if(credential)queueMicrotask(sync);
  }
  function status(){
    return {connected:!!credential,busy,warning,pending:outbox.size,volatile,rows:cloud&&total(cloud)};
  }
  function disconnect(){
    epoch++;clearTimeout(retry);credential='';cloud=null;busy=false;warning='';notify();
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
      if(r.status===404&&url===path&&!body)return null;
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
        const file=await api(path,version);
        if(version!==epoch)return;
        let rounds=new Map();
        if(file){
          if(!file.sha||file.type!=='file'||file.encoding!=='base64'||!file.content)throw Error('云端文件异常或过大，未覆盖');
          const raw=atob(file.content);
          rounds=parse(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)))));
        }
        const batch=[...outbox];
        let changed=false;
        for(const [id,players] of batch){
          if(!rounds.has(id)){rounds.set(id,players);changed=true}
          else if(JSON.stringify(players)!==JSON.stringify(rounds.get(id)))throw Error('同局已有不同结果，已保留两边记录，请核对');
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
        cloud=rounds;
        for(const [id,seats] of batch)if(outbox.get(id)===seats){outbox.delete(id);remember(id,null)}
        again=outbox.size>0;break;
      }
    }catch(err){
      if(version!==epoch)return;
      if(err.status===401||err.status===404||err.message.includes('仓库非私有')){credential='';cloud=null}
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
  return {snapshot,settle,connect,disconnect,status,sync,clear(){disconnect();for(const id of outbox.keys())remember(id,null);outbox.clear();save({rows:[],ids:read().ids})}};
}
