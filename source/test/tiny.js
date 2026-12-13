const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:320,height:640},deviceScaleFactor:2});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.screenshot({path:'shots/tiny-empty.png',fullPage:true});
 await page.click('#demoBtn'); await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1600);
 await page.evaluate(()=>window.scrollTo(0,0)); await page.waitForTimeout(300);
 console.log(await page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,transport:document.querySelector('#transport').getBoundingClientRect().toJSON()})));
 await page.screenshot({path:'shots/tiny-workspace.png'});
 await browser.close();
})();
