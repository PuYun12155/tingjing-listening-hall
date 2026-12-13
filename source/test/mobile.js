const { chromium, devices } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:2});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html');
 await page.waitForTimeout(800);
 await page.screenshot({path:'shots/mobile-empty.png',fullPage:true});
 console.log('doc height empty',await page.evaluate(()=>document.documentElement.scrollHeight),'viewport',await page.evaluate(()=>innerHeight));
 await page.click('#demoBtn');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 await page.waitForTimeout(2200);
 console.log('meta',await page.locator('#fileMeta').textContent());
 console.log('errors',errors);
 await page.screenshot({path:'shots/mobile-workspace-top.png'});
 console.log('transport box', await page.locator('#transport').boundingBox());
 // scroll to effects
 await page.evaluate(()=>window.scrollTo(0,700));
 await page.waitForTimeout(400);
 await page.screenshot({path:'shots/mobile-scrolled.png'});
 // scroll back, play
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.waitForTimeout(300);
 await page.click('#playBtn');
 await page.waitForTimeout(1200);
 console.log('time',await page.locator('#currentTime').textContent());
 await page.screenshot({path:'shots/mobile-playing.png'});
 await page.click('#playBtn');
 // open export bottom sheet
 await page.click('#exportBtn');
 await page.waitForTimeout(400);
 await page.screenshot({path:'shots/mobile-export.png'});
 await browser.close();
})();
