const { chromium } = require('playwright');
const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1100,height:900}, acceptDownloads:true});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html');
 await page.waitForTimeout(400);
 await page.click('#demoBtn');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 await page.waitForTimeout(1500);
 await page.click('#exportBtn');
 await page.waitForTimeout(250);
 // cancel test: start then immediately cancel
 await page.click('#exportStartBtn');
 await page.waitForTimeout(90);
 await page.click('#exportCancelBtn');
 await page.waitForTimeout(900);
 console.log('after cancel start visible',await page.locator('#exportStartBtn').isVisible(),'text',await page.locator('#exportStartBtn').textContent(),'progress hidden',await page.locator('#exportProgress').isHidden(),'cancel',await page.locator('#exportCancelBtn').textContent());
 // choose WAV, export
 await page.click('[data-export-format="wav"]');
 await page.waitForTimeout(200);
 console.log('estimate',await page.locator('#exportSizeEstimate').textContent());
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:120000});
 const resultText=await page.locator('#exportResultText').textContent();
 console.log('result wav',resultText,'start text',await page.locator('#exportStartBtn').textContent(),'visible',await page.locator('#exportStartBtn').isVisible());
 const dlPromise=page.waitForEvent('download',{timeout:20000});
 await page.click('#exportSaveLink');
 const dl=await dlPromise; const path='/tmp/tingjing-export.wav'; await dl.saveAs(path);
 console.log('downloaded',dl.suggestedFilename(),fs.statSync(path).size);
 // validate WAV header
 const b=fs.readFileSync(path); console.log('wav riff',b.subarray(0,4).toString(),'fmt',b.readUInt16LE(20),'ch',b.readUInt16LE(22),'sr',b.readUInt32LE(24),'bits',b.readUInt16LE(34),'data',b.readUInt32LE(40),'file',b.length);
 // re-export new format? change bitrate test disabled? click regenerate
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>document.querySelector('#exportResultText').textContent.includes('MP3')||document.querySelector('#exportResultText').textContent.includes('wav'),{timeout:120000});
 console.log('regenerated',await page.locator('#exportResultText').textContent());
 await page.click('#exportCancelBtn');
 // reload WAV
 await page.setInputFiles('#fileInput', path);
 await page.waitForFunction(()=>document.querySelector('#fileName').textContent.includes('tingjing-export'),{timeout:20000});
 await page.waitForTimeout(2000);
 console.log('reloaded wav meta',await page.locator('#fileMeta').textContent(),'status',await page.locator('#statusText').textContent());
 console.log('errors',errors);
 await browser.close();
})();
