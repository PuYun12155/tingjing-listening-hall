const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:800,height:800}});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.setInputFiles('#fileInput','/tmp/48k.wav');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1200);
 console.log('meta',await page.locator('#fileMeta').textContent(),'sr hint',await page.locator('[data-hint="quality.sampleRate"]').textContent());
 await browser.close();
})();
