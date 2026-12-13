const { chromium } = require('playwright');
const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const errors=[]; const requests=[];
 // desktop layout
 let page=await browser.newPage({viewport:{width:1280,height:960}});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 page.on('request',r=>{if(!r.url().startsWith('file:')) requests.push(r.url())});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(350);
 await page.click('#demoBtn'); await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1600);
 const rail=await page.evaluate(()=>{const r=document.querySelector('#presetRail');return {sw:r.scrollWidth,cw:r.clientWidth}});
 const interference=await page.evaluate(()=>{const b=document.querySelector('.effect-card[data-section=interference] .effect-body');return getComputedStyle(b).display});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
 console.log('desktop rail',rail,'interference',interference,'overflow',overflow);
 await page.close();

 // mobile 390 layout
 page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.click('#demoBtn'); await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1600);
 const mobileInterference=await page.evaluate(()=>{const b=document.querySelector('.effect-card[data-section=interference] .effect-body');return getComputedStyle(b).display});
 console.log('mobile interference',mobileInterference);
 await page.click('#playBtn'); await page.waitForTimeout(700); await page.click('#playBtn'); await page.waitForTimeout(250);
 console.log('pause status',await page.locator('#statusText').textContent(),'time',await page.locator('#currentTime').textContent());
 await page.screenshot({path:'shots/final-390.png'});
 await page.close();

 // tiny 320 success action row
 page=await browser.newPage({viewport:{width:320,height:640},deviceScaleFactor:2,acceptDownloads:true});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.setInputFiles('#fileInput','/tmp/stereo-test.wav');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1300);
 await page.click('#exportBtn'); await page.waitForTimeout(200);
 await page.click('[data-export-format="mp3"]');
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:120000});
 console.log('success buttons',await page.locator('.modal-actions .btn').count());
 const boxes=await page.locator('.modal-actions .btn').evaluateAll(els=>els.map(e=>({text:e.textContent.trim(),x:Math.round(e.getBoundingClientRect().x),y:Math.round(e.getBoundingClientRect().y),w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)})));
 console.log('boxes',boxes,'viewport',await page.evaluate(()=>innerWidth));
 await page.screenshot({path:'shots/final-320-success.png'});
 const dlP=page.waitForEvent('download'); await page.click('#exportSaveLink'); const dl=await dlP; await dl.saveAs('/tmp/final-320.mp3');
 console.log('download',dl.suggestedFilename(),fs.statSync('/tmp/final-320.mp3').size);
 console.log('errors',errors,'external requests',requests);
 await browser.close();
})();
