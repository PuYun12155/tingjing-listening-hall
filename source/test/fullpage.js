const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:960}});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html');
 await page.waitForTimeout(400); await page.click('#demoBtn');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 await page.waitForTimeout(2500);
 await page.evaluate(()=>window.scrollTo(0,0)); await page.waitForTimeout(500);
 await page.screenshot({path:'shots/desktop-full-v2.png',fullPage:true});
 console.log(await page.evaluate(()=>({h:document.documentElement.scrollHeight, w:document.documentElement.scrollWidth})));
 await browser.close();
})();
