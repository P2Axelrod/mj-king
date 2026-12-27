// Run from project root with Playwright and CHROME_BIN if needed.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:820}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  await p.route('**/*',route=>{
    const file=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
    if(file==='game.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8')
      .replace('bootArt();','window.T={pauseBots:()=>clearTimeout(room.botTimer),get src(){return musicSource},get gain(){return musicGain?.gain.value},announceWord};bootArt();')});
    return ['style.css','index.html','ranks.js','teahouse.mp3'].includes(file)?route.fulfill({path:file}):route.abort();
  });
  await p.addInitScript(()=>{
    localStorage.setItem('nf-audio-temporary','mandarin');
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{}});
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak:u=>window.utter=u,cancel(){}}});
  });
  const click=id=>p.click('[data-do="'+id+'"]');
  await p.goto('https://localhost/mj-king/temp/');
  await click('practice');await click('openTable');
  await p.waitForFunction(()=>T.src?.loop&&T.src.context.state==='running'&&T.gain>.24);
  await p.evaluate(()=>T.pauseBots());
  const duration=await p.evaluate(()=>T.src.buffer.duration);
  assert(Math.abs(duration-64)<.2);
  await p.evaluate(()=>T.announceWord('八万'));
  await p.waitForFunction(()=>T.gain<.08);
  await p.evaluate(()=>utter.onend());
  await p.waitForFunction(()=>T.gain>.24);
  await click('sound');
  await p.locator('#musicLevel').fill('15');
  await p.waitForFunction(()=>T.gain<.17);
  await click('music');assert(await p.evaluate(()=>!T.src));
  await click('music');await p.waitForFunction(()=>T.src!==null);
  await p.click('[data-mode=mute]');assert(await p.evaluate(()=>!T.src));
  await click('sound');await p.click('[data-mode=effects]');
  await p.waitForFunction(()=>!!T.src);
  await click('exit');await click('quit');
  await p.waitForFunction(()=>!T.src);
  await p.reload();await click('practice');await click('openTable');await click('sound');
  assert.equal(await p.inputValue('#musicLevel'),'15');
  assert.deepEqual(errors,[]);
  console.log('Loop, ducking, volume, toggles, exit and preference passed:',duration);
 }finally{await browser.close()}
})();
