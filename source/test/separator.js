const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.setInputFiles('#fileInput',['/tmp/one.wav','/tmp/two.wav']);
 await page.waitForFunction(()=>document.querySelectorAll('.track-chip').length===2,{timeout:15000}); await page.waitForTimeout(900);
 await page.click('#batchAllBtn'); await page.waitForTimeout(200);
 console.log('default names',await page.locator('[data-export-name]').evaluateAll(els=>els.map(e=>e.value)));
 console.log('zip',await page.locator('[data-export-zip]').inputValue());
 await page.screenshot({path:'shots/separator-naming.png'});
 // generate to verify ZIP entries
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:60000});
 console.log('result',await page.locator('#exportResultText').textContent());
 console.log('errors ok');
 await browser.close();
})();
