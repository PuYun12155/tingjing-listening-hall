const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1000,height:900},acceptDownloads:true});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 // developer/version visible
 console.log('footer',await page.locator('.footer-version').textContent(),'author',await page.locator('meta[name=author]').getAttribute('content'));
 // invalid file among valid
 await page.setInputFiles('#fileInput',['/tmp/one.wav','/tmp/notaudio.txt','/tmp/two.wav']);
 await page.waitForFunction(()=>document.querySelectorAll('.track-chip').length>=2,{timeout:20000}); await page.waitForTimeout(1200);
 console.log('tracks after invalid',await page.locator('.track-chip').count(),'toasts',await page.locator('#toastRegion').textContent());
 // remove all tracks
 while(await page.locator('.track-remove').count()){
   await page.locator('.track-remove').first().click(); await page.waitForTimeout(250);
 }
 console.log('empty visible after remove all',await page.locator('#emptyView').isVisible(),'workspace hidden',await page.locator('#workspace').isHidden());
 // load long + short, cancel batch
 await page.setInputFiles('#fileInput',['/tmp/long.wav','/tmp/one.wav']);
 await page.waitForFunction(()=>document.querySelectorAll('.track-chip').length===2,{timeout:20000}); await page.waitForTimeout(1000);
 await page.click('#batchAllBtn'); await page.waitForTimeout(200);
 await page.click('#exportStartBtn');
 await page.waitForTimeout(80);
 await page.click('#exportCancelBtn');
 await page.waitForTimeout(1200);
 console.log('after cancel progress hidden',await page.locator('#exportProgress').isHidden(),'result hidden',await page.locator('#exportResult').isHidden(),'start',await page.locator('#exportStartBtn').isVisible(),'cancelText',await page.locator('#exportCancelBtn').textContent());
 await page.click('#exportCancelBtn');
 console.log('errors',errors);
 await browser.close();
})();
