const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 const [fc] = await Promise.all([page.waitForEvent('filechooser',{timeout:5000}),page.click('#pickFileBtn')]);
 console.log('file chooser opened',!!fc);
 await fc.setFiles('/tmp/stereo-test.wav');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 console.log('loaded',await page.locator('#fileMeta').textContent());
 await browser.close();
})();
