const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1000,height:900},acceptDownloads:true});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.setInputFiles('#fileInput',['/tmp/one.wav','/tmp/two.wav','/tmp/three.wav']);
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 await page.waitForTimeout(2200);
 console.log('batch count',await page.locator('#batchCount').textContent(),'tracks',await page.locator('.track-chip').count(),'active name',await page.locator('#fileName').textContent());
 console.log('meta',await page.locator('#fileMeta').textContent(),'inline',await page.locator('#inlineEstimate').textContent());
 console.log('all visible',await page.locator('#batchAllBtn').isVisible(),'inline multi',await page.locator('#batchExportInlineBtn').isVisible());
 await page.screenshot({path:'shots/batch-list.png',fullPage:false});
 // select second
 await page.locator('.track-select').nth(1).click();
 await page.waitForTimeout(1200);
 console.log('after select',await page.locator('#fileName').textContent(),'active index',await page.locator('.track-chip.is-active .track-number').textContent(),'meta',await page.locator('#fileMeta').textContent());
 // remove third
 await page.locator('.track-remove').nth(2).click();
 await page.waitForTimeout(500);
 console.log('after remove count',await page.locator('.track-chip').count(),'batch',await page.locator('#batchCount').textContent());
 // add chip opens file chooser? just check exists
 console.log('add chip',await page.locator('.track-add-chip').isVisible());
 console.log('errors',errors);
 await page.screenshot({path:'shots/batch-list-2.png'});
 await browser.close();
})();
