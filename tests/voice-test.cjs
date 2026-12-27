// Run from project root with Playwright. Exercise public game cues with a
// deterministic speech engine, independent of installed operating system voices.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
  const p=await b.newPage({viewport:{width:390,height:820}});
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.addInitScript(()=>{
    localStorage.setItem('nf-audio-temporary','mandarin');
    window.words=[];
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(text){this.text=text}}});
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{lang:'zh-CN',localService:true}],
      speak(u){words.push(u.text);queueMicrotask(()=>u.onend())},cancel(){}
    }});
  });
  await p.route('**/*',route=>{
    const f=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
    if(f==='game.js'){
      const body=fs.readFileSync(f,'utf8').replace('bootArt();',
        'window.test={callName,updateCues,voiceSettings,setRoom:r=>room=r};bootArt();');
      return route.fulfill({contentType:'application/javascript',body});
    }
    return ['index.html','style.css','ranks.js'].includes(f)?route.fulfill({path:f}):route.abort();
  });
  await p.goto('https://localhost/mj-king/temp/');
  await p.waitForSelector('#nickname');
  const tiles=await p.evaluate(()=>Array.from({length:34},(_,i)=>test.callName([0,'d',i])));
  assert.deepEqual(tiles,[...Array.from('万筒条').flatMap(s=>Array.from('一二三四五六七八九',n=>n+s)),'东风','南风','西风','北风','红中','发财','白板']);
  await p.evaluate(()=>{
    const r={};test.setRoom(r);
    let id='1',log=[],n=0;
    window.cue=(op,out,quiet=false)=>{
      if(op){n++;if(op[1]!=='x')log.push(op)}
      const v={me:0,stamp:{id},phase:out?'over':'game',seats:Array(4).fill({name:'玩家'}),
        game:{n,log,stage:out?'over':'ask',turn:null,out,m:[[],[],[],[]]}};
      if(quiet)r.quietView=v;
      test.updateCues(v);
    };
    window.resetRound=()=>{id+='a';n=0;log=[];cue()};
    cue([0,'d',3]); // old log on page load
    cue([1,'d',7]);cue();cue([0,'x']);
  });
  assert.deepEqual(await p.evaluate(()=>words),['八万']);
  for(const op of [[1,'p',7],[2,'a'],[3,'b',3],[2,'k',4]])await p.evaluate(op=>cue(op),op);
  await p.evaluate(()=>cue([1,'h',3],{w:1,wins:[{i:1},{i:2}]}));
  await p.evaluate(()=>{resetRound();cue([0,'w'],{w:0})});
  await p.evaluate(()=>{resetRound();cue([2,'d',12],null,true);cue();test.setRoom(null);test.voiceSettings()});
  assert.deepEqual(await p.evaluate(()=>words),['八万','碰','杠','杠','杠','胡','自摸']);
  await p.click('[data-do=sampleVoice]');
  assert.deepEqual(await p.evaluate(()=>words.slice(-4)),['八万','碰','杠','胡']);
  await p.click('[data-mode=mute]');
  await p.evaluate(()=>{test.setRoom({});cue([0,'d',7])});
  assert.equal(await p.evaluate(()=>words.length),11);
  assert.deepEqual(errors,[]);
  console.log('34 tiles, claims, wins, replay suppression, preview and mute passed');
 }finally{await b.close()}
})();
