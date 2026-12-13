const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1000,height:900},acceptDownloads:true});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.setInputFiles('#fileInput',['/tmp/one.wav','/tmp/two.wav','/tmp/three.wav']);
 await page.waitForFunction(()=>document.querySelectorAll('.track-chip').length===3,{timeout:15000}); await page.waitForTimeout(1200);
 // batch WAV export
 await page.click('#batchAllBtn'); await page.waitForTimeout(200);
 await page.click('[data-export-format="wav"]');
 console.log('estimate wav',await page.locator('#exportSizeEstimate').textContent());
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:120000});
 console.log('wav result',await page.locator('#exportResultText').textContent());
 const dlP=page.waitForEvent('download'); await page.click('#exportSaveLink'); const dl=await dlP; await dl.saveAs('/tmp/batch-wav.zip');
 // switch format after result: should hide result
 await page.click('[data-export-format="mp3"]'); await page.waitForTimeout(200);
 console.log('after switch mp3: result hidden',await page.locator('#exportResult').isHidden(),'save hidden',await page.locator('#exportSaveLink').isHidden(),'start',await page.locator('#exportStartBtn').textContent(),'progress hidden',await page.locator('#exportProgress').isHidden());
 // switch back wav -> result should show
 await page.click('[data-export-format="wav"]'); await page.waitForTimeout(150);
 console.log('back wav: result visible',await page.locator('#exportResult').isVisible(),'save visible',await page.locator('#exportSaveLink').isVisible());
 // close
 await page.click('#exportCancelBtn'); await page.waitForTimeout(200);
 // current export
 await page.click('#exportBtn'); await page.waitForTimeout(200);
 console.log('current title',await page.locator('#modalTitle').textContent(),'summary',await page.locator('.export-summary').textContent());
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:60000});
 console.log('current result',await page.locator('#exportResultText').textContent(),'save',await page.locator('#exportSaveLink').textContent());
 await page.click('#exportCancelBtn');
 console.log('errors',errors,'wav zip size',fs.statSync('/tmp/batch-wav.zip').size);
 await browser.close();
})();
