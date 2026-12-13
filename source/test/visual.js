const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:1000},deviceScaleFactor:1});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html');
 await page.waitForTimeout(600);
 await page.click('#demoBtn');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden, {timeout:15000});
 await page.waitForTimeout(2500);
 console.log('title',await page.title());
 console.log('status',await page.locator('#statusText').textContent());
 console.log('meta',await page.locator('#fileMeta').textContent());
 console.log('dims',await page.evaluate(()=>({w:innerWidth,h:innerHeight,scrollH:document.documentElement.scrollHeight,workspaceHidden:document.querySelector('#workspace').hidden})));
 console.log('errors',errors);
 await page.screenshot({path:'shots/desktop-workspace.png',fullPage:true});
 // click play, see time advance
 await page.click('#playBtn');
 await page.waitForTimeout(1400);
 console.log('play class',await page.locator('#playBtn').getAttribute('class'),'time',await page.locator('#currentTime').textContent(),'status',await page.locator('#statusText').textContent());
 await page.screenshot({path:'shots/desktop-playing.png',fullPage:false});
 await page.click('#playBtn');
 // Seek halfway on waveform
 const box=await page.locator('#waveCanvas').boundingBox();
 await page.mouse.click(box.x+box.width*0.55, box.y+box.height/2);
 await page.waitForTimeout(1800);
 console.log('after seek region',await page.locator('#regionLabel').textContent(),'time',await page.locator('#currentTime').textContent());
 // open export modal
 await page.click('#exportBtn');
 await page.waitForTimeout(400);
 await page.screenshot({path:'shots/desktop-export.png',fullPage:false});
 console.log('modal visible',await page.locator('#modalRoot').isVisible(), 'buttons', await page.locator('#formatSwitch button').allTextContents());
 // close
 await page.click('.modal-close');
 await browser.close();
 console.log('errors final',errors);
})();
