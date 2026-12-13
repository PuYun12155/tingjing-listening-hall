const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1000,height:900},acceptDownloads:true});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html');
 await page.waitForTimeout(400); await page.click('#demoBtn');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 await page.waitForTimeout(1500);
 await page.click('#exportBtn'); await page.waitForTimeout(300);
 // initial estimate MP3
 console.log('mp3 estimate',await page.locator('#exportSizeEstimate').textContent());
 await page.click('[data-export-format="wav"]'); await page.waitForTimeout(200);
 console.log('wav estimate',await page.locator('#exportSizeEstimate').textContent());
 await page.click('[data-export-format="mp3"]');
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:120000});
 console.log('mp3 result',await page.locator('#exportResultText').textContent(),'start',await page.locator('#exportStartBtn').textContent());
 const dlP=page.waitForEvent('download'); await page.click('#exportSaveLink'); const dl=await dlP; await dl.saveAs('/tmp/final-export.mp3');
 console.log('mp3 size',fs.statSync('/tmp/final-export.mp3').size);
 // swap to WAV and regenerate
 await page.click('[data-export-format="wav"]');
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>document.querySelector('#exportResultText').textContent.includes('.wav'),{timeout:120000});
 console.log('wav result',await page.locator('#exportResultText').textContent());
 const dlP2=page.waitForEvent('download'); await page.click('#exportSaveLink'); const dl2=await dlP2; await dl2.saveAs('/tmp/final-export.wav');
 console.log('wav size',fs.statSync('/tmp/final-export.wav').size);
 console.log('errors',errors);
 await browser.close();
})();
