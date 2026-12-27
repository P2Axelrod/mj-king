const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-gpu']});
 try{
  const p=await browser.newPage();
  await p.route('**/*',route=>{
    const file=new URL(route.request().url()).pathname.split('/').pop()||'index.html';
    if(file==='game.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(file,'utf8').replace('bootArt();','window.draw=(n,m)=>{clearTimeout(room.botTimer);const v=room.v;v.game.h[3]=n;v.game.h[1]=m;for(const i of [1,3]){v.game.r[i]=Array(20).fill(1);v.game.m[i]=Array(Math.floor((14-v.game.h[i])/3)).fill({k:"k",t:2})}render()};bootArt();')});
    return ['style.css','index.html','ranks.js','teahouse.mp3','calls-yue.mp3'].includes(file)&&fs.existsSync(file)?route.fulfill({path:file}):route.abort();
  });
  await p.addInitScript(()=>{
    // Check decoded audio offsets with system speech unavailable.
    Object.defineProperty(window,'speechSynthesis',{value:null});
    window.played=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(!this.loop&&this.buffer.duration>30)played.push(args[1]);
      return start.apply(this,args);
    };
  });
  await p.goto('https://localhost/mj-king/temp/');await p.click('[data-do=practice]',{timeout:5000});
  await p.click('[data-do=openTable]');await p.waitForSelector('.board');
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[412,780]]){
    await p.setViewportSize({width,height});
    for(const pair of [[13,14],[10,7],[4,1]]){
      await p.evaluate(pair=>draw(...pair),pair);
      const result=await p.locator('.wing .concealed').evaluateAll(els=>els.map(el=>{
        let r=el.getBoundingClientRect();
        return r.width&&r.height&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&Array.from(el.children).every(tile=>{const b=tile.getBoundingClientRect();return tile===document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)})?el.children.length:-1;
      }));
      assert.deepEqual(result,pair);
  
    }
    console.log(width,height,'OK');
  }
  await p.click('[data-do=sound]');
  await p.evaluate(()=>played.length=0);
  await p.click('[data-do=sampleVoice]');
  await p.waitForFunction(()=>played.length>=4,null,{timeout:6500});
  assert.deepEqual(await p.evaluate(()=>played.slice(0,4).map(x=>Math.round(x/.84))),[7,34,35,36]);
  console.log('Cantonese preview OK');
 }finally{await browser.close()}
})();
