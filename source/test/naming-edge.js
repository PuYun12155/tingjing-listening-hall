const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 // file chooser multiple
 const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#pickFileBtn')]);
 await fc.setFiles(['/tmp/one.wav','/tmp/two.wav','/tmp/three.wav']);
 await page.waitForFunction(()=>document.querySelectorAll('.track-chip').length===3,{timeout:20000});
 await page.waitForTimeout(1000);
 console.log('tracks after chooser',await page.locator('.track-chip').count(),'meta',await page.locator('#fileMeta').textContent());
 console.log('ruler',await page.locator('#timeRuler span').allTextContents());
 await page.screenshot({path:'shots/batch-mobile-v3.png'});
 // open batch export, inspect naming at mobile
 await page.click('#batchAllBtn'); await page.waitForTimeout(300);
 console.log('default name',await page.locator('[data-export-name]').first().inputValue(),'zip',await page.locator('[data-export-zip]').inputValue());
 await page.screenshot({path:'shots/naming-mobile-v3.png'});
 // change a name and generate
 await page.locator('[data-export-name]').nth(0).fill('第一段 自定义.mp3');
 await page.locator('[data-export-name]').nth(1).fill('第一段 自定义');
 await page.locator('[data-export-name]').nth(2).fill('第三段');
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:120000});
 console.log('dedup names',await page.locator('[data-export-name]').evaluateAll(els=>els.map(e=>e.value)));
 console.log('result',await page.locator('#exportResultText').textContent());
 // change name after success hides result, revert shows
 await page.locator('[data-export-name]').nth(2).fill('第三段改名');
 await page.waitForTimeout(200);
 console.log('after rename result hidden',await page.locator('#exportResult').isHidden(),'start',await page.locator('#exportStartBtn').textContent());
 await page.locator('[data-export-name]').nth(2).fill('第三段');
 await page.waitForTimeout(200);
 console.log('reverted result visible',await page.locator('#exportResult').isVisible());
 // close and reopen all: remembered custom names and result
 await page.click('#exportCancelBtn'); await page.waitForTimeout(250);
 await page.click('#batchAllBtn'); await page.waitForTimeout(250);
 console.log('reopen names',await page.locator('[data-export-name]').evaluateAll(els=>els.map(e=>e.value)),'result visible',await page.locator('#exportResult').isVisible());
 console.log('errors',errors);
 await browser.close();
})();
