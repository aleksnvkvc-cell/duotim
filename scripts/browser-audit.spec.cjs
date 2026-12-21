const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');

async function reveal(page,target){
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const stage=page.locator('.screen-stage').filter({has:target}).last();
 for(let i=0;i<50;i++){
  if(await target.isVisible())return;
  if(await target.locator('xpath=ancestor::*[@data-offer-carousel]').count()){await expect(target).toBeVisible({timeout:35000});return;}
  const next=stage.getByRole('button',{name:/^Dalje:/}).first();
  const prev=stage.getByRole('button',{name:/^Nazad:/}).first();
  if(await next.isVisible()&&await next.isEnabled())await next.click();
  else if(await prev.isVisible()&&await prev.isEnabled()) {while(await prev.isEnabled())await prev.click();}
  else break;
 }
 await expect(target).toBeVisible();
}

let server;
test.beforeAll(async()=>{server=spawn('python3',['-m','http.server','8765'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1200));});
test.afterAll(()=>server?.kill());
for(const width of [360,768,1440]) test('pages at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 for(const name of ['index','usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
  const response=await page.goto('http://localhost:8765/'+name+'.html',{waitUntil:'domcontentloaded'});
  expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
 }
});
test('contact table supports add edit and delete',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.route('https://**/*',r=>r.abort());
 await page.goto('http://localhost:8765/kontakt.html');
 await page.getByRole('button',{name:'+ Dodaj stavku',exact:true}).click();
 await page.locator('#kW').fill('10');await page.locator('#kDodaj').click();await expect(page.locator('#kList tr:not(.inquiry-empty)')).toHaveCount(0);
 await page.locator('#kW').fill('140');await page.locator('#kDodaj').click();await expect(page.locator('#konf')).not.toBeVisible();
 await expect(page.locator('#kList tr:not(.inquiry-empty)')).toHaveCount(1);
 await page.getByRole('button',{name:'Izmeni stavku 1',exact:true}).click();await page.locator('#kW').fill('160');await page.locator('#kDodaj').click();await expect(page.locator('#kList')).toContainText('160 × 140');
 expect(await page.evaluate(()=>window.duotimStavke()[0].sirina)).toBe(160);
 await page.getByRole('button',{name:'Obriši stavku 1',exact:true}).click();await expect(page.locator('#kList .inquiry-empty')).toBeVisible();
});

test('homepage sections fit a desktop screen',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://localhost:8765/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.style.getPropertyValue('--section-screen'))).not.toBe('');
 const sizes=await page.locator('main.arch-home > section:not(.arch-hero), .arch-home .fph-works').evaluateAll(nodes=>nodes.map(el=>({section:el.getAttribute('aria-labelledby')||el.className,height:el.getBoundingClientRect().height,available:innerHeight-document.querySelector('body > header').getBoundingClientRect().height})));
 for(const size of sizes){expect(size.height,size.section).toBeGreaterThanOrEqual(size.available-2);expect(size.height,size.section).toBeLessThanOrEqual(size.available+2);}
});

for(const width of [360,768,1440]) test('closing stage fits one screen at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('http://localhost:8765/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.style.getPropertyValue('--section-screen'))).not.toBe('');
 const sizes=await page.locator('.arch-home .contact-strip').evaluateAll(nodes=>nodes.map(el=>({height:el.getBoundingClientRect().height,available:innerHeight-document.querySelector('body > header').getBoundingClientRect().height})));
 expect(sizes).toHaveLength(1);
 for(const size of sizes) expect(size.height).toBeLessThanOrEqual(size.available+2);
});

test('offer photos preserve intrinsic proportions',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://localhost:8765/index.html');
 const images=page.locator('.offering .offer:not([hidden]) .offer-photo');
 for(const image of await images.all()){
 await reveal(page,image);
 await image.scrollIntoViewIfNeeded();
 await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
 const values=await image.evaluate(img=>({actual:img.clientWidth/img.clientHeight,natural:img.naturalWidth/img.naturalHeight}));
 expect(Math.abs(values.actual-values.natural)).toBeLessThan(.02);
 }
});

for(const size of [{width:1280,height:720},{width:1440,height:900}]) test('complete offer fits screen '+size.width,async({page})=>{
 await page.setViewportSize(size);
 await page.goto('http://localhost:8765/index.html');
 const section=page.locator('section[aria-labelledby="offer"]');
 await section.scrollIntoViewIfNeeded();
 for(const image of await section.locator('.offer:not([hidden]) img').all()){await reveal(page,image);await image.scrollIntoViewIfNeeded();await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);}
 const dimensions=await section.evaluate(el=>({height:el.getBoundingClientRect().height,available:innerHeight-document.querySelector('body > header').getBoundingClientRect().height}));
 expect(dimensions.height).toBeLessThanOrEqual(dimensions.available+2);
});

// Deferred styles must not be required to render the real first screen.
for(const width of [360,1440]) for(const name of ['index','kontakt','usluge','profili','katalog','radovi','o-nama','okolna-sela']) test('critical screen survives delayed styles '+name+' '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const url='http://localhost:8765/'+name+'.html';
 const selector='body > header, .arch-home > .identity, .fph-header, main > .page-head, main > #kontakt-podaci';
 const measure=()=>page.locator(selector).evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};}));
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 await page.evaluate(()=>document.fonts.ready);
 const normal=await measure();
 await page.route('**/*-fast.min.css*',route=>route.abort());
 await page.reload({waitUntil:'domcontentloaded'});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 await page.evaluate(()=>document.fonts.ready);
 await expect(page.locator('h1')).toBeVisible();
 const critical=await measure();
 expect(critical.length).toBe(normal.length);
 critical.forEach((rect,i)=>Object.keys(rect).forEach(key=>expect(Math.abs(rect[key]-normal[i][key]),name+' '+key).toBeLessThan(1)));
});


for(const width of [360,1440]) test('featured heading stays above the work display '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('http://localhost:8765/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const boxes=await page.locator('.fph-works').evaluate(el=>{const bar=el.querySelector('.section-heading').getBoundingClientRect(),display=el.querySelector('.work-carousel').getBoundingClientRect();return {headingBottom:bar.bottom,displayTop:display.top};});
 expect(boxes.headingBottom).toBeLessThanOrEqual(boxes.displayTop+1);
});

for(const width of [360,1440]) test('rounded interface keeps its responsive layout '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const [name,selector] of [['index','.hero-slide:not([hidden]) img'],['radovi','.gallery a img'],['katalog','.catalog-grid img'],['kontakt','.contact-list a']]){
  await page.goto('http://localhost:8765/'+name+'.html');await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const el=page.locator(selector).first();await expect(el).toBeAttached();
  expect(await el.evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThanOrEqual(12);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
 }
});

for(const width of [360,1440]) test('catalogue exposes all public models without manual pagination '+width,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('http://localhost:8765/katalog.html');await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const groups=page.locator('main.catalog-page > .catalog-group');await expect(groups).toHaveCount(7);
 await expect(groups.locator('.catalog-grid>a')).toHaveCount(40);await expect(groups.locator('.catalog-grid>a:not(.screen-off)')).toHaveCount(40);
 await expect(page.locator('main.catalog-page .screen-pagination')).toHaveCount(0);
 for(const a of await groups.locator('.catalog-grid>a').all())await expect(a).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
});
test('both home slideshows have subtle depth without new controls',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('http://localhost:8765/index.html');await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 for(const id of ['scena-radovi','scena-ponuda']){
  const host=page.locator('#'+id+' [data-offer-carousel]');await host.scrollIntoViewIfNeeded();await expect(host.locator('.offer:not([hidden])')).toHaveCount(3);
  for(const pos of ['left','right'])expect(await host.locator('[data-offer-position='+pos+'] img').evaluate(el=>getComputedStyle(el).transform)).not.toBe('none');
  await expect(host.locator('button')).toHaveCount(0);
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 expect(await page.locator('#scena-ponuda [data-offer-position=left] img').evaluate(el=>getComputedStyle(el).transform)).toBe('none');
});

test('catalogue image proportions and work showcase hierarchy',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://localhost:8765/katalog.html');await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const img=page.locator('main.catalog-page>.catalog-group img');await img.evaluateAll(images=>images.forEach(i=>i.loading='eager'));
 await expect.poll(()=>img.evaluateAll(images=>images.every(i=>i.complete&&i.naturalWidth>0))).toBe(true);
 const ratios=await img.evaluateAll(images=>images.map(i=>Math.abs((i.clientWidth/i.clientHeight)/(i.naturalWidth/i.naturalHeight)-1)));
 expect(Math.max(...ratios)).toBeLessThan(.03);
 await page.goto('http://localhost:8765/index.html');await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const host=page.locator('#scena-radovi [data-offer-carousel]');await host.scrollIntoViewIfNeeded();
 const sizes=await host.locator('[data-offer-position]').evaluateAll(items=>Object.fromEntries(items.map(a=>[a.dataset.offerPosition,{image:a.querySelector('img').clientHeight,title:parseFloat(getComputedStyle(a.querySelector('h3')).fontSize)}])));
 expect(sizes.center.image).toBeGreaterThan(320);expect(sizes.center.title).toBeGreaterThan(sizes.left.title);expect(sizes.center.title).toBeGreaterThan(sizes.right.title);
});

test('catalogue previews preserve full resolution links',async({page})=>{
 await page.goto('http://localhost:8765/katalog.html');
 const previews=page.locator('main.catalog-page>.catalog-group .catalog-grid a:has(img[src*="/previews/"])');
 await expect(previews).toHaveCount(26);
 for(const a of await previews.all()){
  const source=await a.locator('img').getAttribute('src'),full=await a.getAttribute('href');
  expect(full).not.toContain('/previews/');expect(full.split('/').pop()).toBe(source.split('/').pop());
  expect(await a.locator('img').getAttribute('loading')).toBe('lazy');
 }
});
