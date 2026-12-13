const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 // light mobile
 let page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.click('#themeBtn'); await page.waitForTimeout(250);
 await page.click('#demoBtn'); await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1800);
 await page.evaluate(()=>window.scrollTo(0, 900)); await page.waitForTimeout(500);
 await page.screenshot({path:'shots/light-effects-v2.png'});
 await page.evaluate(()=>window.scrollTo(0, 0)); await page.waitForTimeout(300);
 await page.click('#helpBtn'); await page.waitForTimeout(300);
 await page.screenshot({path:'shots/light-help-v2.png'});
 await page.close();
 // dark mobile noise meter
 page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.click('#demoBtn'); await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(4500);
 await page.locator('.effect-card[data-section="noise"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
 await page.screenshot({path:'shots/noise-card-v2.png'});
 await page.close();
 await browser.close();
})();
