const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,acceptDownloads:true});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.setInputFiles('#fileInput',['/tmp/one.wav','/tmp/two.wav','/tmp/three.wav']);
 await page.waitForFunction(()=>document.querySelectorAll('.track-chip').length===3,{timeout:15000}); await page.waitForTimeout(1500);
 await page.screenshot({path:'shots/final-batch-mobile.png'});
 await page.click('#batchExportInlineBtn'); await page.waitForTimeout(300);
 console.log('title',await page.locator('#modalTitle').textContent(),'zip field visible',await page.locator('[data-export-zip]').isVisible());
 // scroll modal body to naming section
 await page.locator('#nameGroup').scrollIntoViewIfNeeded(); await page.waitForTimeout(250);
 await page.screenshot({path:'shots/final-naming-mobile.png'});
 console.log('btn boxes',await page.locator('.modal-footer .btn').evaluateAll(els=>els.map(e=>({t:e.textContent.trim(),x:Math.round(e.getBoundingClientRect().x),y:Math.round(e.getBoundingClientRect().y),w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)}))));
 await page.click('#exportCancelBtn'); await page.waitForTimeout(200);
 await page.click('#helpBtn'); await page.waitForTimeout(250);
 const helpText=await page.locator('#modalBody').textContent();
 console.log('help has batch',helpText.includes('多段音频与命名'),'help has developer',helpText.includes('浦允y7'));
 await page.screenshot({path:'shots/final-help-mobile.png'});
 await page.click('.modal-close');
 console.log('errors',errors);
 await browser.close();
})();
