const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  p.setDefaultTimeout(4500);p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  await p.route('**/*',route=>{
    const file=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
    if(file==='game.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8')
      .replace('bootArt();','window.playOut=()=>{const s=room.s;clearTimeout(room.botTimer);while(s.phase==="game"){if(!doMove(s,s.game.turn,botMove(s.game)))throw Error()}room.broadcast();return s.scores};window.session=()=>room;bootArt();')});
    return ['index.html','style.css','ranks.js','palace.webp','honours.webp','teahouse.mp3','calls-yue.mp3'].includes(file)?route.fulfill({path:file}):route.abort();
  });
  const click=act=>p.click('[data-do="'+act+'"]');
  await p.goto('https://localhost/mj-king/temp/');
  await p.waitForSelector('.has-palace #nickname');
  assert.match(await p.title(),/一局江山/);
  await p.fill('#nickname','这是八个字的昵称');
  assert.equal(await p.locator('[data-do=rank]').count(),0);
  await click('practice');await p.fill('#limit','0');await click('openTable');
  assert.match(await p.innerText('#limitError'),/整数/);
  await p.fill('#limit','2');await click('openTable');
  await p.waitForSelector('.board');
  await p.evaluate(()=>playOut());await click('rank');
  await p.waitForSelector('.has-honours .report');
  assert.equal(await p.locator('.report .rankArt').textContent(),'铜雀台');
  assert.equal(await p.locator('.rankTabs,.season,.courtTable').count(),0);
  assert.equal(await p.locator('.report').count(),1);assert.equal(await p.locator('.kingBanner').count(),0);
  await p.click('.modal [data-do=close]');await click('start');await p.waitForSelector('.board');
  const scores=await p.evaluate(()=>playOut());
  await p.waitForSelector('.kingBanner');assert.equal(await p.locator('[data-do=start]').count(),0);
  assert.deepEqual((await p.locator('.report tbody tr:first-child td').allTextContents()).map(Number),scores.sort((a,b)=>b-a));
  const m=await p.evaluate(async()=>{await session().action('start');return session().s.match});
  assert.equal(m.played,2);assert.equal(m.limit,2);assert(m.rows.every(x=>x.games===2));
  for(const width of [320,360,390,430]){
    await p.setViewportSize({width,height:844});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  if(process.env.SHOT)await p.screenshot({path:'/tmp/end-report.png',fullPage:true});
  assert.deepEqual(errors,[]);
  console.log('Two rounds, score panel, final ranking, hard stop and phone layout OK');
 }finally{await browser.close()}
})();
