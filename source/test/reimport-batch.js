const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:800,height:800}});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 const files=['one_考场模拟_标准考场.mp3','two_考场模拟_标准考场.mp3','three_考场模拟_标准考场.mp3'];
 for (const f of files) {
   await page.setInputFiles('#fileInput','/tmp/batch-unzip/'+f);
   await page.waitForFunction(()=>document.querySelectorAll('.track-chip').length>0,{timeout:15000});
   await page.waitForTimeout(500);
   console.log(f, '=>', await page.locator('#fileMeta').textContent(), 'tracks', await page.locator('.track-chip').count());
 }
 console.log('errors',errors);
 await browser.close();
})();
