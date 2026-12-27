const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  function install(){
    clearTimeout(room.botTimer);
    const base=clone(room.v);
    window.inPlay=()=>{room.v=clone(base);render();allHands(room.v)};
    window.finish=(n,me)=>{
      const v=room.v=clone(base),g=v.game;
      v.phase='over';v.me=me;v.bots=false;v.stamp.seal=null;
      v.seats.forEach((p,i)=>p.name=['甲','乙','丙','丁'][i]);
      g.h=seq(4,i=>seq(i===3?7:13,t=>t));g.m=[[],[],[],[{k:'p',t:16},{k:'a',t:21}]];
      g.stage='over';g.out={w:n<0?-1:0,delta:[6,-2,-2,-2],winDelta:[6,-2,-2,-2],traits:['平胡'],value:2};
      if(n===0)g.h[0].push(8);
      if(n>0)Object.assign(g.out,{wins:seq(n,i=>({i,traits:['平胡'],value:2})),from:3,t:8});
      render();
    };
  }
  await p.route('**/*',route=>{
    const file=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
    if(file==='game.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8')
      .replace('bootArt();','window.install=('+install.toString()+');bootArt();')});
    return ['index.html','style.css','ranks.js'].includes(file)?route.fulfill({path:file}):route.abort();
  });
  await p.goto('https://localhost/mj-king/temp/');await p.click('[data-do=practice]');
  await p.click('[data-do=openTable]');await p.waitForSelector('.board');await p.evaluate(()=>install());
  for(const [n,me,width] of [[0,0,320],[1,2,360],[2,3,390],[3,1,430],[-1,1,768]]){
    await p.setViewportSize({width,height:844});
    await p.evaluate(([n,me])=>finish(n,me),[n,me]);
    const before=await p.evaluate(()=>JSON.stringify(document.querySelector('.totals').innerText));
    assert.equal(await p.locator('.handReview').count(),0);
    await p.click('[data-do=hands]');
    assert.equal(await p.locator('.reviewSeat').count(),4);
    assert.equal(await p.locator('.reviewTiles .recent').count(),n<0?0:n||1);
    assert.equal(await p.locator('.reviewTiles .tile').count(),46+(n<0?0:n||1));
    assert.equal(await p.locator('.reviewSet .tile').count(),7);
    assert.equal(await p.locator('.handReview .back').count(),0);
    assert.equal(await p.locator('.reviewName:has-text("你")').count(),1);
    assert.equal(await p.locator('.reviewName:has-text("点炮")').count(),n>0?1:0);
    assert(await p.locator('.modal').evaluate(el=>el.scrollWidth<=el.clientWidth));
    await p.click('.modBody [data-do=close]');
    assert.equal(await p.evaluate(()=>JSON.stringify(document.querySelector('.totals').innerText)),before);
    await p.click('[data-do=hands]');await p.evaluate(()=>inPlay());
    assert.equal(await p.locator('.handReview,[data-do=hands]').count(),0);
  }
  assert.deepEqual(errors,[]);
  console.log('Review: self-draw, discard wins x1/2/3, draw, seat labels, melds, return, new game OK');
 }finally{await browser.close()}
})();
