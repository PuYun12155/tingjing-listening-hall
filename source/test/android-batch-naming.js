const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1000,height:900},acceptDownloads:true});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.evaluate(()=>{
   window.__saved={chunks:0,size:0,filename:'',mime:'',total:0,finished:false,canceled:false};
   window.AndroidApp={
     beginSave(name,mime,total){ Object.assign(window.__saved,{filename:name,mime,total}); return true; },
     appendSaveChunk(b64){ window.__saved.chunks++; window.__saved.size+=atob(b64).length; return true; },
     finishSave(){ window.__saved.finished=true; return '已保存到 下载/听境/'+window.__saved.filename; },
     cancelSave(){ window.__saved.canceled=true; },
     getLastError(){return '';}
   };
 });
 await page.setInputFiles('#fileInput',['/tmp/one.wav','/tmp/two.wav','/tmp/three.wav']);
 await page.waitForFunction(()=>document.querySelectorAll('.track-chip').length===3,{timeout:15000}); await page.waitForTimeout(900);
 await page.click('#batchAllBtn'); await page.waitForTimeout(200);
 await page.click('[data-export-format="wav"]');
 await page.locator('[data-export-name]').nth(0).fill('第一段副本');
 await page.locator('[data-export-name]').nth(1).fill('第二段副本');
 await page.locator('[data-export-name]').nth(2).fill('第三段副本');
 await page.locator('[data-export-zip]').fill('我的批量听力');
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:120000});
 console.log('result',await page.locator('#exportResultText').textContent());
 const dlEvents=[]; page.on('download',d=>dlEvents.push(d.suggestedFilename()));
 await page.click('#exportSaveLink');
 await page.waitForFunction(()=>window.__saved.finished,{timeout:60000});
 console.log(await page.evaluate(()=>window.__saved));
 console.log('downloads',dlEvents.length,'errors',errors);
 await page.screenshot({path:'shots/android-batch-naming.png'});
 await browser.close();
})();
