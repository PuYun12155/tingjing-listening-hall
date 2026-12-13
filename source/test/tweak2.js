const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.click('#demoBtn'); await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1500);
 const slider=page.locator('[data-control="noise.babble"] input[type=range]');
 await slider.evaluate((el)=>{el.value=63;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.waitForTimeout(900);
 console.log('after set',await page.locator('[data-control="noise.babble"] input[type=number]').inputValue(),'badge',await page.locator('#tweakBadge').isVisible());
 await page.screenshot({path:'shots/noise-meter2.png'});
 await slider.evaluate((el)=>{el.value=7;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.waitForTimeout(900);
 console.log('after restore',await page.locator('[data-control="noise.babble"] input[type=number]').inputValue(),'badge hidden',await page.locator('#tweakBadge').isHidden());
 await browser.close();
})();
