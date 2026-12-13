const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:960}});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html');
 await page.waitForTimeout(500);
 await page.click('#demoBtn');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 await page.waitForTimeout(6000);
 console.log('scrollY',await page.evaluate(()=>scrollY),'toast count',await page.locator('#toastRegion .toast').count());
 await page.screenshot({path:'shots/ghostcheck.png'});
 await page.evaluate(()=>window.scrollTo(0,700));
 await page.waitForTimeout(1500);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.waitForTimeout(1500);
 console.log('scrollY2',await page.evaluate(()=>scrollY));
 await page.screenshot({path:'shots/ghostcheck2.png'});
 await browser.close();
})();
