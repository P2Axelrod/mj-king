const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:360,height:760}});
 await p.addInitScript(()=>{Date.now=()=>Date.parse('2026-12-31T15:59:50Z')});
 await p.route('**/*',route=>{
  const file=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
  if(file==='game.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8').replace('bootArt();','window.r=ranks;bootArt();')});
  return ['style.css','index.html','ranks.js','palace.webp','honours.webp'].includes(file)?route.fulfill({path:file}):route.abort();
 });
 await p.goto('https://p2axelrod.github.io/mj-king/test/');
 await p.waitForSelector('.has-palace #nickname');
 assert.match(await p.title(),/一局江山/);
 assert.equal(await p.locator('.palaceHero h1').textContent(),'一局江山');
 assert.equal(await p.locator('[data-do=rank]').textContent(),'铜雀台');
 for(const [width,height] of [[320,568],[390,664],[412,715],[390,844]]){
  await p.setViewportSize({width,height});
  const hero=await p.locator('.palaceHero').boundingBox();
  assert.equal(hero.x,0);
  assert.equal(hero.width,width);
  const menu=await p.locator('.subGate').boundingBox();
  assert(menu.y+menu.height<=height);
 }
 await p.setViewportSize({width:360,height:760});
 assert.deepEqual(await p.locator('#nickname option:not(:disabled)').allTextContents(),['xxd','pxb','lyt','zsc']);
 assert.equal(await p.locator('input#nickname').count(),0);
 await p.click('[data-do=create]');await p.waitForSelector('#homeError:not([hidden])',{timeout:3000});
 await p.click('[data-do=rank]');
 assert.deepEqual(await p.locator('.leagueBoard table:first-of-type tbody tr').allTextContents(),['xxdMJ King55551','zscMJ Prince51648','pxbMJ Worker40549','lytMJ ATM34445']);
 await p.waitForSelector('.has-honours .season');
 assert.equal(await p.locator('.season .rankArt').textContent(),'铜雀台');
 assert.equal(await p.locator('.royalText strong').textContent(),'xxd');
 assert.equal(await p.locator('.royalText em').textContent(),'55');
 assert.equal(await p.locator('.silk + .scoreChart').count(),1);
 assert.deepEqual(await p.locator('.bars>div').allTextContents(),['xxd55','zsc51','pxb40','lyt34']);
 assert.equal(await p.locator('.traces').count(),0);
 assert.equal(await p.locator('.monthResult').count(),0);
 await p.evaluate(()=>{for(let i=0;i<9;i++)r.settle({id:'test',stamp:{id:String(i).padStart(22,'a')},phase:'over',seats:['xxd','pxb','lyt','zsc'].map(name=>({name})),game:{out:{delta:[-2,3,0,-1],w:1}}})});
 await p.reload();await p.click('[data-do=rank]');
 await p.click('.ledgerDetails summary');
 assert.match(await p.locator('.leagueBoard').innerText(),/1 \/ 8 局/);
 assert.equal(await p.locator('.leagueBoard table').count(),3);
 assert.deepEqual(await p.locator('.eight:last-of-type tbody td:nth-child(2)').allTextContents(),['pxbMJ King','lytMJ Prince','zscMJ Worker','xxdMJ ATM']);
 assert.equal(await p.locator('.eight:first-of-type tbody td:first-child').first().innerText().then(t=>t.split('\n')[0]),'xxd');
 assert.deepEqual(await p.locator('.courtTable tbody tr').evaluateAll(rows=>rows.map(r=>[...r.cells].slice(1).map(c=>c.textContent).join(' '))),['xxd 55 5 51','zsc 52 6 48','pxb 45 6 58','lyt 37 4 45']);
 assert.equal(await p.locator('.traces circle').count(),4);
 await p.evaluate(()=>{Date.now=()=>Date.parse('2026-12-31T16:00:00Z');window.dispatchEvent(new Event('focus'))});
 assert.equal(await p.locator('.season').getAttribute('data-month'),'2027-01');
 assert.equal(await p.locator('.foremost').count(),0);
 assert.equal(await p.locator('.royalText strong').textContent(),'虚位以待');
 await p.click('[data-tab=all]');
 assert.equal(await p.locator('.foremost td:nth-child(3)').textContent(),'55');
 await p.click('[data-tab=past]');
 assert.equal(await p.locator('.monthResult').textContent(),'2026-12xxd55 分');
 await p.click('[data-tab=month]');
 for(const width of [320,360,390,430]){
  await p.setViewportSize({width,height:760});
  assert(await p.locator('.modal').evaluate(el=>el.scrollWidth<=el.clientWidth));
 }
 console.log('Fixed roster, initial and 9-round standings, small-screen layout OK');
 }finally{await b.close()}
})();
