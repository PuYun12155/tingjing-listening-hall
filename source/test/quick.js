const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1024,height:900}});
 const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('file://'+process.cwd()+'/dist/听境-高考听力考场模拟器.html');
 await page.waitForTimeout(400);
 // quick play after load
 await page.click('#demoBtn');
 await page.waitForFunction(()=>!document.querySelector('#workspace').hidden,{timeout:15000});
 await page.click('#playBtn');
 await page.waitForTimeout(2500);
 console.log('quick play time',await page.locator('#currentTime').textContent(),'class',await page.locator('#playBtn').getAttribute('class'),'status',await page.locator('#statusText').textContent());
 await page.click('#playBtn');
 // license modal
 await page.click('#licenseBtn'); await page.waitForTimeout(200);
 console.log('license title',await page.locator('#modalTitle').textContent(),'visible',await page.locator('#modalRoot').isVisible(),'toast count',await page.locator('#toastRegion .toast').count());
 await page.screenshot({path:'shots/license.png'});
 await page.keyboard.press('Escape');
 // unsupported file
 await page.setInputFiles('#fileInput','/tmp/notaudio.txt');
 await page.waitForTimeout(1200);
 console.log('unsupported visible empty',await page.locator('#emptyView').isHidden(),'toast',await page.locator('#toastRegion').textContent());
 console.log('errors',errors);
 await browser.close();
})();
