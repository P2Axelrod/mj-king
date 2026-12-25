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
    const data=read(),id=s.id+'/'+s.stamp.id;
    if(!data.ids.includes(id)&&s.seats.every(Boolean)){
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
    }
    s.rankId=s.stamp.id;
  }
  return {snapshot,settle,clear(){save({rows:[],ids:read().ids})}};
}
