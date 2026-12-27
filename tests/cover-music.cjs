// Run from a version root with Playwright and CHROME_BIN. No live services.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
async function check(allow){
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:[
  '--disable-gpu','--autoplay-policy='+(allow?'no-user-gesture-required':'document-user-activation-required')
 ]});
 try{
  const p=await b.newPage({viewport:{width:390,height:720},hasTouch:true,isMobile:true});
  const errors=[];p.on('pageerror',err=>errors.push(err.message));
  p.setDefaultTimeout(6500);
  const temp=fs.readFileSync('index.html','utf8').includes('临时牌桌');
  let hold,fail=false;
  await p.route('**/*',async r=>{
   const file=new URL(r.request().url()).pathname.split('/').pop()||'index.html';
   if(file==='coronation.mp3'){
    if(fail)return r.abort();
    if(hold)await new Promise(resolve=>hold(resolve));
   }
   if(file==='game.js')return r.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8').replace('bootArt();',
    'window.bgm=()=>({playing:currentMusic?.track.name,level:musicVolume,on:musicOn,ready:!!coverMusic.buffer,failed:!!coverMusic.failed,state:audioBus?.state});bootArt();')});
   return fs.existsSync(file)?r.fulfill({path:file}):r.abort();
  });
  await p.addInitScript(()=>{
   const start=AudioBufferSourceNode.prototype.start;
   window.loops=[];
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop){
     const log={duration:this.buffer.duration,offset:args[1],ended:false};
     loops.push(log);this.addEventListener('ended',()=>log.ended=true);
    }
    return start.apply(this,args);
   };
  });
  const click=name=>p.locator('[data-do='+name+']').first().tap();
  const playing=name=>p.waitForFunction(name=>bgm().playing===name,name);
  await p.goto('https://localhost/mj-king/'+(temp?'temp/':''));
  await p.waitForSelector('.palaceHome');
  await p.waitForFunction(()=>bgm().ready||bgm().failed);
  assert.equal(await p.evaluate(()=>bgm().failed),false);
  if(!allow){
   await p.waitForSelector('.musicCue');
   assert.equal(await p.evaluate(()=>loops.length),0);
   await p.touchscreen.tap(200,150);
  }
  await playing('山河争鼎');
  assert.equal(await p.locator('.musicCue').isVisible(),false);
  await click('rules');await click('close');
  assert.equal(await p.evaluate(()=>loops.length),1);
  assert.equal(Math.round(await p.evaluate(()=>loops[0].duration)),48);
  await p.evaluate(()=>document.dispatchEvent(new Event('freeze')));
  await playing(undefined);
  await p.evaluate(()=>document.dispatchEvent(new Event('resume')));
  await playing('山河争鼎');
  assert(await p.evaluate(()=>loops.at(-1).offset>0));
  await click('sound');
  await p.fill('#musicLevel','43');await click('music');await playing(undefined);
  await p.reload();await p.waitForSelector('.palaceHome');
  assert(await p.evaluate(()=>!bgm().on&&bgm().level===43&&!bgm().playing));
  await click('sound');await click('music');await playing('山河争鼎');
  await p.tap('[data-mode=mute]');await playing(undefined);
  await p.reload();await p.waitForSelector('.palaceHome');await p.touchscreen.tap(160,110);
  assert.equal(await p.evaluate(()=>loops.length),0);
  await click('sound');await p.tap('[data-mode=effects]');await playing('山河争鼎');
  async function practice(){
   await click('practice');
   if(temp)await click('openTable');
   await p.waitForSelector('.board');await playing('茶楼小憩');
  }
  await practice();
  await p.waitForFunction(()=>loops.filter(x=>!x.ended).length===1);
  assert.equal(Math.round(await p.evaluate(()=>loops.at(-1).duration)),64);
  await click('exit');await click('quit');await playing('山河争鼎');
  if(allow){
   fail=true;await p.reload();await p.waitForSelector('.musicCue');
   await p.waitForFunction(()=>bgm().failed);fail=false;
   await click('playCover');await playing('山河争鼎');
   let release;
   hold=resolve=>{release=resolve};
   await p.reload({waitUntil:'domcontentloaded'});await practice();release();
   await p.waitForFunction(()=>bgm().ready);
   assert(await p.evaluate(()=>bgm().playing==='茶楼小憩'&&loops.length===1));
  }
  assert.deepEqual(errors,[]);
  console.log(allow?'Autoplay, retry and delayed fetch OK':'Gesture activation OK','– loop, pause, settings, switch and return OK');
 }finally{await b.close()}
}
(async()=>{await check(true);await check(false)})();
