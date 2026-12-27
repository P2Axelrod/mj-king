// CHROME_BIN=/path/to/chromium node tests/bot-ui.cjs (requires Playwright)
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{
    const file=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
    if(file==='game.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8')
      .replace(/const routes=.*;/,'const routes=[];')
      .replace('bootArt();','window.session=()=>room;bootArt();')});
    return ['index.html','style.css','ranks.js'].includes(file)?route.fulfill({path:file}):route.abort();
  });
  const click=act=>p.click('[data-do="'+act+'"]');
  const check=(name,n)=>p.check('input[name='+name+'][value="'+n+'"]');
  const open=async()=>{
    await p.goto('https://localhost/mj-king/temp/');
    await p.fill('#nickname','阿榕');await click('create');
    assert.equal(await p.locator('.botChoice').count(),0);
  };
  await open();await check('botCount',2);await check('bot1','hard');
  assert.match(await p.innerText('#tableSummary'),/1 位好友/);
  if(process.env.SHOT)await p.screenshot({path:'/tmp/robot-setup.png'});
  for(const width of [320,360,390,430]){
    await p.setViewportSize({width,height:width===320?568:820});
    assert(await p.evaluate(()=>document.querySelector('.modal').scrollWidth<=document.querySelector('.modal').clientWidth+1));
  }
  await click('openTable');await p.waitForSelector('.slot');
  assert.equal(await p.locator('.slot.empty').count(),1);
  assert.equal(await p.locator('.slot [aria-label$=机器人]').count(),2);
  assert.match(await p.innerText('.slots'),/困难机器人/);
  assert(await p.isDisabled('[data-do=start]'));
  if(process.env.SHOT)await p.screenshot({path:'/tmp/robot-lobby.png'});
  await p.goto('about:blank');await open();
  await check('botCount',3);await check('bot0','easy');await check('bot2','hard');
  await check('size',2);assert.equal(await p.locator('.botChoice').count(),1);
  assert.match(await p.innerText('#tableSummary'),/无需邀请/);
  await check('size',4);await check('botCount',3);
  await click('openTable');await p.waitForSelector('.board');
  assert.deepEqual(await p.evaluate(()=>session().v.seats.slice(1).map(p=>p.bot)),['easy','normal','hard']);
  assert(await p.evaluate(()=>session().bots&&!session().net));
  if(process.env.SHOT)await p.screenshot({path:'/tmp/robot-board.png'});
  assert.deepEqual(errors,[]);
  console.log('Seats, levels, mixed lobby, solo table, nickname and mobile layouts OK');
 }finally{await browser.close()}
})();
