// Per-match results live in the replicated table snapshot, never a global leaderboard.
function createRanks(){
  const validLimit=n=>Number.isInteger(n)&&n>=1&&n<=99;
  const validName=n=>typeof n==='string'&&n===n.trim()&&Array.from(n).length<=8&&
    /[^\s\p{Cf}]/u.test(n)&&!/[\p{Cc}\u202a-\u202e\u2066-\u2069<>]/u.test(n);
  function fresh(limit=8){
    if(!validLimit(limit))throw Error('请输入 1 到 99 的整数局数');
    return {limit,played:0,draws:0,rows:[],names:[]};
  }
  function settle(s){
    const m=s.match,g=s.game,out=g?.out;
    if(!m||!out||s.phase!=='over'||s.round!==m.played+1||m.played>=m.limit)return;
    m.names=s.seats.map(p=>p.name);
    const players=s.seats.map(({name},i)=>{
      let row=m.rows.find(p=>p.name===name);
      if(!row){
        row={name,score:0,games:0,positive:0,self:0,ron:0,fire:0,gave:0,
          pong:0,open:0,hidden:0,added:0,kongNet:0,highest:null,best:null};
        m.rows.push(row);
      }
      row.games++;
      row.score+=out.delta[i];
      // Only this temporary match, including any seats replaced between rounds.
      if(!row.trend)row.trend=row.games===1?[0]:[];
      row.trend[m.played+1]=row.score;
      row.positive+=Number(out.delta[i]>0);
      row.best=Math.max(row.best??-Infinity,out.delta[i]);
      row.kongNet+=g.kongDelta[i];
      const win=out.wins?out.wins.find(x=>x.i===i):out.w===i?out:null;
      if(win){
        if(out.wins)row.ron++;else row.self++;
        if(win.fan!=null)row.highest=Math.max(row.highest??0,win.fan);
      }
      // One discard, even when several players win.
      if(out.wins&&out.from===i)row.fire++;
      return row;
    });
    g.m.forEach((sets,i)=>{
      for(const {k,from} of sets){
        if(k==='p'||k==='b')players[i].pong++;
        if(k==='k'){players[i].open++;players[from].gave++}
        if(k==='a')players[i].hidden++;
        if(k==='b')players[i].added++;
      }
    });
    m.draws+=Number(out.w<0);
    m.played++;
  }
  function ranked(m){
    const rows=m.rows.map(p=>({...p})).sort((a,b)=>b.score-a.score);
    rows.forEach((p,i)=>{p.rank=i&&rows[i-1].score===p.score?rows[i-1].rank:i+1});
    return rows;
  }
  const done=s=>s?.match?.played>=s?.match?.limit;
  return {validName,validLimit,fresh,settle,ranked,done};
}
