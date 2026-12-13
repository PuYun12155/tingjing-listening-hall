const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html'); await page.waitForTimeout(300);
 await page.click('#demoBtn'); await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000}); await page.waitForTimeout(1500);
 console.log('badge initial',await page.locator('#tweakBadge').isHidden());
 const slider=page.locator('[data-control="noise.babble"] input[type=range]');
 await slider.evaluate((el)=>{el.value=el.max;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.waitForTimeout(1000);
 console.log('badge after',await page.locator('#tweakBadge').isVisible(),'meter count',await page.locator('#noiseLayerCount').textContent());
 console.log('meter height',await page.locator('[data-noise-layer="babble"] .noise-layer-bar i').evaluate(el=>getComputedStyle(el).height));
 await page.screenshot({path:'shots/noise-meter.png'});
 // set back to preset value 7 via number? range map to 7
 await slider.evaluate((el)=>{el.value=70;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.waitForTimeout(1000);
 // preset babble is 7; slider pos 70 maps to 7 on linear 0-100
 console.log('badge restored',await page.locator('#tweakBadge').isHidden(),'value',await page.locator('[data-control="noise.babble"] input[type=number]').inputValue());
 // reset section test
 await page.locator('[data-control="noise.hiss"] input[type=number]').fill('40'); await page.locator('[data-control="noise.hiss"] input[type=number]').press('Enter'); await page.locator('[data-control="noise.hiss"] input[type=number]').blur();
 await page.waitForTimeout(1000);
 console.log('badge after hiss',await page.locator('#tweakBadge').isVisible());
 await page.click('[data-reset-section="noise"]');
 await page.waitForTimeout(800);
 console.log('badge after reset',await page.locator('#tweakBadge').isHidden(),'hiss',await page.locator('[data-control="noise.hiss"] input[type=number]').inputValue());
 // change preset
 await page.click('[data-preset="classroom"]'); await page.waitForTimeout(1200);
 console.log('preset classroom badge hidden',await page.locator('#tweakBadge').isHidden(),'desc',await page.locator('#presetDesc').textContent());
 await browser.close();
})();
