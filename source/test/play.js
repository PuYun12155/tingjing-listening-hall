const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.addInitScript(()=>{
   window.__srcStats={start:0,stop:0,active:0,maxActive:0};
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){window.__srcStats.start++;window.__srcStats.active++;window.__srcStats.maxActive=Math.max(window.__srcStats.maxActive,window.__srcStats.active);return start.apply(this,args)};
   const stop=AudioBufferSourceNode.prototype.stop;
   AudioBufferSourceNode.prototype.stop=function(...args){window.__srcStats.stop++;window.__srcStats.active=Math.max(0,window.__srcStats.active-1);return stop.apply(this,args)};
 });
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html');
 await page.waitForTimeout(500);
 await page.click('#demoBtn');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 await page.waitForTimeout(1800);
 // seek near end (96%) to get a short 2s clip
 const box=await page.locator('#waveCanvas').boundingBox();
 await page.mouse.click(box.x+box.width*0.96, box.y+box.height/2);
 await page.waitForTimeout(1800);
 console.log('region',await page.locator('#regionLabel').textContent());
 await page.click('#playBtn');
 await page.waitForTimeout(600);
 console.log('t1',await page.locator('#currentTime').textContent(),'playing',await page.locator('#playBtn').getAttribute('class'),await page.evaluate(()=>window.__srcStats));
 await page.waitForTimeout(2400);
 console.log('t2 after loop',await page.locator('#currentTime').textContent(),'status',await page.locator('#statusText').textContent(),await page.evaluate(()=>window.__srcStats));
 // switch to original while playing
 await page.click('.ab-switch [data-mode="original"]');
 await page.waitForTimeout(900);
 console.log('orig t',await page.locator('#currentTime').textContent(),'status',await page.locator('#statusText').textContent(),'playing',await page.locator('#playBtn').getAttribute('class'),await page.evaluate(()=>window.__srcStats));
 // switch back processed
 await page.click('.ab-switch [data-mode="processed"]');
 await page.waitForTimeout(900);
 console.log('proc t',await page.locator('#currentTime').textContent(),'status',await page.locator('#statusText').textContent(),await page.evaluate(()=>window.__srcStats));
 // change noise slider while playing
 const slider=page.locator('[data-control="noise.babble"] input[type=range]');
 const sb=await slider.boundingBox();
 await page.mouse.click(sb.x+sb.width*0.8, sb.y+sb.height/2);
 await page.waitForTimeout(2600);
 console.log('after tweak t',await page.locator('#currentTime').textContent(),'status',await page.locator('#statusText').textContent(),'playing',await page.locator('#playBtn').getAttribute('class'),'tweak',await page.locator('#tweakBadge').isVisible(),await page.evaluate(()=>window.__srcStats));
 await page.screenshot({path:'shots/mobile-after-change.png'});
 // pause
 await page.click('#playBtn');
 await page.waitForTimeout(300);
 console.log('paused',await page.locator('#playBtn').getAttribute('class'),await page.locator('#statusText').textContent(),await page.evaluate(()=>window.__srcStats));
 console.log('errors',errors);
 await browser.close();
})();
