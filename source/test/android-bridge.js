const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1000,height:900},acceptDownloads:true});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.evaluate(()=>{
   window.__androidSaved={chunks:0,size:0,filename:'',mime:'',total:0,canceled:false,finished:false};
   window.AndroidApp={
     _size:0,
     beginSave(name,mime,total){ window.__androidSaved.filename=name; window.__androidSaved.mime=mime; window.__androidSaved.total=total; this._size=0; return true; },
     appendSaveChunk(b64){ window.__androidSaved.chunks++; window.__androidSaved.size += atob(b64).length; return true; },
     finishSave(){ window.__androidSaved.finished=true; return '已保存到 下载/听境/'+window.__androidSaved.filename; },
     cancelSave(){ window.__androidSaved.canceled=true; },
     getLastError(){ return ''; }
   };
 });
 await page.setInputFiles('#fileInput','/tmp/stereo-test.wav');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1200);
 await page.click('#exportBtn'); await page.waitForTimeout(200);
 await page.click('#exportStartBtn');
 await page.waitForFunction(()=>!document.querySelector('#exportSaveLink').hidden,{timeout:120000});
 const dlEvents=[]; page.on('download',d=>dlEvents.push(d.suggestedFilename()));
 await page.click('#exportSaveLink');
 await page.waitForFunction(()=>window.__androidSaved.finished,{timeout:60000});
 console.log('saved',await page.evaluate(()=>window.__androidSaved));
 console.log('downloads',dlEvents.length,'url',page.url().slice(0,60));
 await page.screenshot({path:'shots/android-save-mock.png'});
 console.log('errors',errors);
 await browser.close();
})();
