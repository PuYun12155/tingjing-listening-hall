const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:800,height:800}});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.setInputFiles('#fileInput',['/tmp/batch-unzip/one_考场模拟_标准考场.mp3','/tmp/batch-unzip/two_考场模拟_标准考场.mp3','/tmp/batch-unzip/three_考场模拟_标准考场.mp3']);
 await page.waitForFunction(()=>document.querySelectorAll('.track-chip').length===3,{timeout:20000}); await page.waitForTimeout(1000);
 console.log(await page.locator('.track-meta').allTextContents());
 // select each and print meta
 for(let i=1;i<3;i++){
   await page.locator('.track-select').nth(i).click(); await page.waitForTimeout(350);
   console.log('active',i+1,await page.locator('#fileMeta').textContent());
 }
 await browser.close();
})();
