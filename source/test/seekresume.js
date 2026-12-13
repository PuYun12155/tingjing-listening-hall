const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1000,height:900}});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.click('#demoBtn'); await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1800);
 await page.click('#playBtn'); await page.waitForTimeout(800);
 console.log('playing1',await page.locator('#playBtn').getAttribute('class'),await page.locator('#currentTime').textContent());
 // seek while playing
 let box=await page.locator('#waveCanvas').boundingBox();
 await page.mouse.click(box.x+box.width*0.5, box.y+box.height/2);
 await page.waitForTimeout(2600);
 console.log('after seek playing?',await page.locator('#playBtn').getAttribute('class'),'time',await page.locator('#currentTime').textContent(),'region',await page.locator('#regionLabel').textContent(),'status',await page.locator('#statusText').textContent());
 // seek while a param render is pending
 const slider=page.locator('[data-control="noise.hvac"] input[type=range]');
 const sb=await slider.boundingBox();
 await page.mouse.click(sb.x+sb.width*0.7, sb.y+sb.height/2);
 await page.waitForTimeout(60);
 box=await page.locator('#waveCanvas').boundingBox();
 await page.mouse.click(box.x+box.width*0.2, box.y+box.height/2);
 await page.waitForTimeout(3000);
 console.log('after race playing?',await page.locator('#playBtn').getAttribute('class'),'time',await page.locator('#currentTime').textContent(),'region',await page.locator('#regionLabel').textContent(),'status',await page.locator('#statusText').textContent());
 console.log('errors',errors);
 await browser.close();
})();
