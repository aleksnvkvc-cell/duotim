const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
let server;
test.beforeAll(async()=>{server=spawn('python3',['-m','http.server','8765']);await new Promise(r=>setTimeout(r,1200));});
test.afterAll(()=>server?.kill());
for(const width of [360,768,1440]) test('pages at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 for(const name of ['index','usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
  const response=await page.goto('http://localhost:8765/'+name+'.html');
  expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
 }
});
test('contact edit delete and validation',async({page})=>{
 await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
 await page.goto('http://localhost:8765/kontakt.html');
 await expect(page.locator('.konf-draw')).toBeVisible();
 await page.locator('#kW').fill('10');
 await page.locator('#kDodaj').click();
 await expect(page.locator('#kList li')).toHaveCount(0);
 await page.locator('#kW').fill('140');
 await page.locator('#kDodaj').click();
 await expect(page.locator('#kList li')).toHaveCount(1);
 await page.getByRole('button',{name:'Izmeni',exact:true}).click();
 await page.locator('#kW').fill('160');
 await page.locator('#kDodaj').click();
 await expect(page.locator('#kList li')).toContainText('160');
 await page.locator('#kAdd').click();
 await expect(page.locator('textarea[name=poruka]')).toHaveValue(/160/);
 await page.getByRole('button',{name:'Obriši',exact:true}).click();
 await expect(page.locator('#kList li')).toHaveCount(0);
 await expect(page.locator('textarea[name=poruka]')).toHaveValue('');
});

test('homepage sections fit a desktop screen',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://localhost:8765/index.html');
 await page.locator('script[src*="screen-sections"]').waitFor({state:'attached'});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.style.getPropertyValue('--section-screen'))).not.toBe('');
 const sizes=await page.locator('main.arch-home > section:not(.arch-hero), .arch-home .fph-works').evaluateAll(nodes=>nodes.map(el=>({section:el.getAttribute('aria-labelledby')||el.className,height:el.getBoundingClientRect().height,available:innerHeight-document.querySelector('body > header').getBoundingClientRect().height})));
 for(const size of sizes){expect(size.height,size.section).toBeGreaterThanOrEqual(size.available-2);expect(size.height,size.section).toBeLessThanOrEqual(size.available+2);}
});

for(const width of [360,768,1440]) test('closing stage fits one screen at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('http://localhost:8765/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.style.getPropertyValue('--section-screen'))).not.toBe('');
 const sizes=await page.locator('.arch-home > .contact-strip').evaluateAll(nodes=>nodes.map(el=>({height:el.getBoundingClientRect().height,available:innerHeight-document.querySelector('body > header').getBoundingClientRect().height})));
 expect(sizes).toHaveLength(1);
 for(const size of sizes) expect(size.height).toBeLessThanOrEqual(size.available+2);
});


test('presentation retains the photograph if Three.js cannot load',async({page})=>{
 await page.route('**/three@*/**',route=>route.abort());
 await page.goto('http://localhost:8765/index.html');
 await expect(page.locator('.three-fallback')).toBeVisible();
 await expect(page.locator('.hero-three button')).toHaveCount(0);
 await expect(page.getByRole('link',{name:'Zatražite ponudu'})).toBeVisible();
});

test('quiet 3D presentation appears across the website',async({page})=>{
 await page.route('**/three@*/**',route=>route.abort());
 for(const name of ['index','usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
 await page.goto('http://localhost:8765/'+name+'.html');
 await expect(page.locator('#hero-three-view')).toHaveCount(1);
 await expect(page.locator('.hero-three button')).toHaveCount(0);
 }
});

test('realistic Three.js presentation renders automatically',async()=>{
 const {chromium}=require('@playwright/test');
 const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 for(const name of ['index','katalog']){
 await page.goto('http://localhost:8765/'+name+'.html');
 await expect(page.locator('#hero-three-view canvas')).toBeVisible({timeout:30000});
 await expect(page.locator('.three-fallback')).toBeHidden();
 }
 }finally{await browser.close();}
});

test('AR / VR starts only by user action and handles denied sessions',async()=>{
 const {chromium}=require('@playwright/test');
 const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:360,height:900}});
 await page.addInitScript(()=>{window.xrRequests=0;Object.defineProperty(navigator,'xr',{configurable:true,value:{isSessionSupported:async()=>true,requestSession:async()=>{window.xrRequests++;throw new Error('Session denied for test');}}});});
 await page.goto('http://localhost:8765/ar-vr.html');
 await expect(page.locator('#xr-stage canvas')).toBeVisible({timeout:30000});
 await expect(page.locator('#xr-ar')).toBeEnabled();
 expect(await page.evaluate(()=>window.xrRequests)).toBe(0);
 await page.locator('#xr-ar').click();
 await expect(page.locator('#xr-status')).toContainText('Sesija nije pokrenuta');
 expect(await page.evaluate(()=>window.xrRequests)).toBe(1);
 await expect(page.locator('#xr-vr')).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(362);
 }finally{await browser.close();}
});
