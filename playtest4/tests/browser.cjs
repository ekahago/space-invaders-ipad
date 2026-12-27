// DOM-driven functional/layout checks; native input is checked separately.
// Run with Playwright available: node playtest4/tests/browser.cjs [base URL]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
let base=process.argv[2],server;
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
(async()=>{
  if(!base){
    const root=path.resolve(__dirname,'..');
    server=http.createServer(async(req,res)=>{
      const pathname=new URL(req.url,'http://localhost').pathname;
      const filename=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
      if(!filename.startsWith(root+path.sep)){res.writeHead(403).end();return;}
      try{
        const data=await fs.readFile(filename);
        res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(filename)]||'text/plain');
        res.end(data);
      }catch{res.writeHead(404).end();}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    base='http://127.0.0.1:'+server.address().port+'/';
  }
  for(const [name,engine,options] of [
    ['chromium',chromium,{args:['--no-sandbox']}],
    ['webkit',webkit,{}]
  ].filter(([name])=>!process.env.BROWSERS||process.env.BROWSERS.split(',').includes(name))){
    const browser=await engine.launch({headless:true,timeout:15000,...options});
    try{
      for(const size of [{width:1024,height:768},{width:768,height:1024},{width:390,height:844},{width:1440,height:1000}]){
        const page=await browser.newPage({viewport:size,hasTouch:true,isMobile:true});
        page.setDefaultTimeout(10000);
        const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.goto(base,{timeout:15000});
        await page.evaluate(()=>{soundsEnabled=false;musicEnabled=false;});
        await page.locator('#playButton').evaluate(button=>button.click());
        await page.waitForFunction(()=>state==='playing');
        assert.equal(await page.locator('#overlay').isVisible(),false);
        assert.equal(await page.evaluate(()=>enemies.length),24);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${name} ${size.width} horizontal overflow`);
        const fit=await page.evaluate(()=>({board:document.querySelector('.board').getBoundingClientRect().bottom,controls:document.querySelector('.controls').getBoundingClientRect().bottom,h:innerHeight}));
        if(size.width>=650)assert.ok(fit.controls<=fit.h,`${name} ${size.width}: controls below viewport ${JSON.stringify(fit)}`);
        await page.locator('#pauseButton').evaluate(button=>button.click());
        assert.equal(await page.locator('#message').textContent(),'Paus');
        await page.locator('#playButton').evaluate(button=>button.click());
        await page.evaluate(()=>{
          soundsEnabled=false;enemies.forEach(e=>e.alive=false);startWave(1);
          const left=document.getElementById('leftButton'),fire=document.getElementById('fireButton');
          for(const [el,id] of [[left,21],[fire,22]]){
            // Synthetic events do not establish native capture; test the event handlers
            // with an explicit capture stub; physical iPad testing remains separate.
            el.setPointerCapture=()=>{};
            el.dispatchEvent(new PointerEvent('pointerdown',{pointerId:id,pointerType:'touch',bubbles:true}));
          }
        });
        assert.equal(await page.evaluate(()=>held('left')&&held('fire')),true);
        await page.evaluate(()=>setState('paused'));
        assert.equal(await page.evaluate(()=>pointers.size),0);
        await page.locator('#bossPracticeButton').evaluate(button=>button.click());
        await page.waitForFunction(()=>state==='playing'&&practiceMode&&wave===5);
        await page.evaluate(()=>{bossIntro=0;boss.fireTimer=0;moveBoss();drawScene(10);});
        assert.equal(await page.evaluate(()=>boss.warning.vectors.length),1);
        if(size.width===1024){await page.screenshot({fullPage:true,path:`/tmp/space-preview-${name}.png`});}
        await page.evaluate(()=>{bossIntro=0;boss.hp=1;hitBoss();update();});
        assert.equal(await page.locator('#message').textContent(),'Boss besegrad!');
        assert.equal(await page.locator('#results').isVisible(),true);
        await page.locator('#playButton').evaluate(button=>button.click());
        assert.equal(await page.evaluate(()=>practiceMode&&wave===5),true);
        await page.locator('#restartButton').evaluate(button=>button.click());
        assert.equal(await page.evaluate(()=>!practiceMode&&wave===1),true);
        assert.deepEqual(errors,[],`${name} ${size.width} runtime errors`);
        console.log(`PASS ${name} ${size.width}x${size.height}: start, pause, controls, boss warning, practice win/replay, new run, no overflow/errors`);
        await page.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server?.close());
