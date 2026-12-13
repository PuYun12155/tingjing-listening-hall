const { chromium } = require('playwright');
const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1100,height:900}, acceptDownloads:true});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html');
 await page.waitForTimeout(500);
 await page.click('#demoBtn');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 await page.waitForTimeout(1800);
 // switch to original then processed
 await page.click('.ab-switch [data-mode="original"]');
 console.log('mode original badge',await page.locator('#waveModeBadge').textContent(), 'status',await page.locator('#statusText').textContent());
 await page.click('.ab-switch [data-mode="processed"]');
 await page.waitForTimeout(300);
 // apply preset old speaker
 await page.click('[data-preset="old-speaker"]');
 await page.waitForTimeout(1800);
 console.log('preset status',await page.locator('#statusText').textContent(),'tweak hidden',await page.locator('#tweakBadge').isHidden());
 // change highCut numeric
 const highCut = page.locator('[data-control="quality.highCut"] input[type=number]');
 await highCut.fill('6000'); await highCut.press('Enter'); await highCut.blur();
 await page.waitForTimeout(1800);
 console.log('after control tweak',await page.locator('#tweakBadge').isVisible(), 'status',await page.locator('#statusText').textContent());
 // open export
 await page.click('#exportBtn');
 await page.waitForTimeout(300);
 console.log('result visible before export',await page.locator('#exportResult').isVisible(),'start visible',await page.locator('#exportStartBtn').isVisible());
 await page.screenshot({path:'shots/export-check.png'});
 await page.click('#exportStartBtn');
 console.log('export started');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:120000});
 console.log('result',await page.locator('#exportResultText').textContent());
 console.log('progress',await page.locator('#exportPercent').textContent());
 const dlPromise = page.waitForEvent('download',{timeout:20000});
 await page.click('#exportSaveLink');
 const dl=await dlPromise;
 const path='/tmp/tingjing-export.mp3'; await dl.saveAs(path);
 console.log('download',dl.suggestedFilename(),fs.statSync(path).size);
 await page.screenshot({path:'shots/export-done.png'});
 await page.click('#exportCancelBtn');
 // reload exported MP3
 await page.setInputFiles('#fileInput', path);
 await page.waitForFunction(()=>document.querySelector('#fileName').textContent.includes('tingjing-export'),{timeout:20000});
 await page.waitForTimeout(2500);
 console.log('reloaded meta',await page.locator('#fileMeta').textContent(),'status',await page.locator('#statusText').textContent());
 console.log('errors',errors);
 await browser.close();
 console.log('mp3 head',fs.readFileSync(path).subarray(0,4).toString('hex'));
})();
