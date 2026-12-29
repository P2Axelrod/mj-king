// Run from the version root with Playwright and CHROME_BIN. No network calls.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const hook=()=>{
 window.simulate=(type,viewer,mode='')=>{
  clearTimeout(room.botTimer);
  const s=room.s,n=s.seats.length,hidden=type==='a',t=7;
  const spots=hidden?[0,1,2,3]:[0,4,5,6];
  const deck=freshDeck().filter(x=>x!==t);
  spots.forEach(at=>deck.splice(at,0,t));
  s.game=newTable(deck,0,n);s.stamp.id+='z';s.scores=s.startScores.slice();
  const play=(i,...args)=>{if(!doMove(s,i,args))throw Error(JSON.stringify([i,args,s.game.stage,options(s.game,i)]))};
  const paint=()=>{room.v=look(s,viewer);render()};
  paint();
  if(!hidden){
   play(0,'d',t);
   while(s.game.stage==='ask'&&s.game.turn!==1)play(s.game.turn,'x');
   paint();
   if(document.querySelector('#kongCue'))throw Error('premature cue');
  }
  if(type==='x')play(1,'x');else play(hidden?0:1,type,t);
  if(mode==='recover')room.recovering=true;
  if(mode==='fresh')frameKey=lastRound='';
  paint();room.recovering=false;
  const el=document.querySelector('#kongCue');
  paint();
  if(el!==document.querySelector('#kongCue'))throw Error('replayed');
  window.repaint=paint;
  return el?.textContent||'';
 };
};
(async()=>{
 const temp=fs.readFileSync('index.html','utf8').includes('临时牌桌');
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
 for(const size of temp?[2,3,4]:[4]){
 const p=await b.newPage({viewport:{width:390,height:800},isMobile:true,hasTouch:true});p.setDefaultTimeout(6500);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{
  const file=new URL(r.request().url()).pathname.split('/').pop()||'index.html';
  if(file==='game.js')return r.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8').replace('bootArt();','('+hook.toString()+')();bootArt();')});
  return fs.existsSync(file)?r.fulfill({path:file}):r.abort();
 });
 const click=a=>p.locator('[data-do='+a+']').first().tap();
 await p.goto('https://example.org/');
 await p.waitForSelector('.has-palace');await click('practice');
 if(temp){await p.locator('input[name=size][value="'+size+'"]').tap();await click('openTable')}
 await p.waitForSelector('.board');
 const run=(...args)=>p.evaluate(args=>simulate(...args),args);
 const count=s=>p.locator('#kongCue '+s).count();
 assert.equal(await run('x',0),'');
 assert.equal(await run('p',1),'');
 assert.equal(await run('k',1,'recover'),'');
 assert.equal(await run('a',0,'fresh'),'');
 assert.match(await run('k',0),/你点杠-3.*明杠\+3/);
 assert.equal(await count('.tile[title="八万"]'),4);
 assert.equal(await p.locator('#kongCue').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
 assert.match(await run('k',1),/点杠-3你明杠\+3/);
 await p.locator('.hand [data-idx="0"]').tap();await p.waitForSelector('.hand .lifted');
 if(size>2)assert.match(await run('k',2),/点杠-3.*明杠\+3/);
 assert.match(await run('a',0),new RegExp('你暗杠\\+'+(size-1)*2));
 assert.equal(await count('.tile.back'),2);
 assert.equal(await count('.tile[title="八万"]'),2);
 await p.setViewportSize({width:844,height:390});
 assert.match(await run('a',1),/暗杠/);
 assert.equal(await count('.tile.back'),4);
 assert.equal(await count('svg'),0);
 await p.waitForSelector('#kongCue',{state:'detached'});
 await p.evaluate(()=>repaint());assert.equal(await p.locator('#kongCue').count(),0);
 await p.emulateMedia({reducedMotion:'reduce'});await run('k',1);
 assert.equal(await p.locator('#kongCue').evaluate(el=>el.getAnimations({subtree:true}).length),0);
 assert.deepEqual(errors,[]);console.log(size,'kong cues, scores, privacy, recovery, input and reduced motion OK');await p.close();
 }
 }finally{await b.close()}
})();
