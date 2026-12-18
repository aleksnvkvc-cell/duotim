const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
let server;
test.beforeAll(async()=>{server=spawn('python3',['-m','http.server','8771']);await new Promise(r=>setTimeout(r,800));});
test.afterAll(()=>server?.kill());
test('homepage scrolls normally without pinned or transformed scenes',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://localhost:8771/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const stage=page.locator('#scena-radovi');
 const top=await stage.evaluate(el=>el.parentElement.getBoundingClientRect().top+scrollY);
 await page.evaluate(y=>scrollTo({top:y+100,behavior:'instant'}),top);
 expect(await stage.evaluate(el=>getComputedStyle(el).position)).toBe('relative');
 await expect(page.getByRole('navigation',{name:'Scene početne stranice'}).getByRole('link',{name:'Radovi',exact:true})).toHaveAttribute('aria-current','step');
 await page.evaluate(y=>scrollTo({top:y+1250,behavior:'instant'}),top);
 await expect.poll(()=>stage.evaluate(el=>el.getBoundingClientRect().bottom)).toBeLessThan(400);
 await expect(page.getByRole('navigation',{name:'Scene početne stranice'}).getByRole('link')).toHaveCount(5);
});
test('reduced motion keeps scenes in normal document flow',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://localhost:8771/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 expect(await page.locator('#scena-radovi').evaluate(el=>getComputedStyle(el).position)).toBe('relative');
 expect(await page.locator('html').evaluate(el=>el.classList.contains('cinema-ready'))).toBe(false);
 const before=await page.locator('.cinema-object').evaluate(el=>el.style.getPropertyValue('--hero-progress'));
 await page.evaluate(()=>scrollTo({top:450,behavior:'instant'}));
 expect(await page.locator('.cinema-object').evaluate(el=>el.style.getPropertyValue('--hero-progress'))).toBe(before);
});
test('hero catalog automatically changes product and description on a phone',async({page})=>{
 await page.setViewportSize({width:360,height:640});
 await page.goto('http://localhost:8771/index.html');
 const host=page.getByRole('region',{name:'Iz kataloga Duo Tim'});
 await expect(host.locator('.hero-slide:not([hidden]) h2')).toHaveText('Prozori i balkonska vrata ↗');
 await expect(host.locator('[data-slide-prev],[data-slide-next]')).toHaveCount(0);
 await expect(host.locator('.hero-slide:not([hidden]) h2')).toHaveText('Ulazna vrata ↗',{timeout:10000});
 await expect(host.locator('.hero-slide:not([hidden]) h2')).toHaveText('Ulazna vrata ↗');
 await expect(host.locator('.hero-slide:not([hidden]) figcaption')).toContainText('Model DT-011');
 await expect(host.locator('output,button')).toHaveCount(0);
 await expect(host.locator('.hero-slide:not([hidden]) a')).toHaveAttribute('href','katalog.html#ulazna');

 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(362);
 await expect(page.getByText('SVETLOST / PROSTOR / DUO TIM',{exact:true})).toHaveCount(0);
});

test('refreshing the homepage returns to its hero, including after a section anchor',async({page})=>{
 await page.setViewportSize({width:360,height:640});
 await page.goto('http://localhost:8771/index.html#scena-ponuda');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(500);
 await page.reload();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBeLessThan(2);
 await expect(page.locator('h1')).toBeInViewport();
 expect(await page.evaluate(()=>location.hash)).toBe('');
});
test('homepage hero fits the first screen at phone, tablet and desktop sizes',async({page})=>{
 for(const viewport of [{width:360,height:640},{width:360,height:900},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(viewport);await page.goto('http://localhost:8771/index.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const bottom=await page.locator('.fph-header').evaluate(el=>el.getBoundingClientRect().bottom);
  expect(bottom,JSON.stringify(viewport)).toBeLessThanOrEqual(viewport.height+2);
  for(const button of await page.locator('.fph-header .arch-actions a').all())await expect(button).toBeInViewport();
 }
});
test('hero text stays below the silver logo band on short desktop and phone screens',async({page})=>{
 for(const viewport of [{width:1280,height:720},{width:1366,height:600},{width:1440,height:900},{width:360,height:640},{width:390,height:844}]){
  await page.setViewportSize(viewport);await page.goto('http://localhost:8771/index.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const bounds=await page.locator('.fph-header').evaluate(el=>{const hero=el.getBoundingClientRect();return [...el.querySelectorAll('.cinema-title,.fph-intro,.hero-slide:not([hidden]) figcaption')].map(item=>({name:item.className,top:item.getBoundingClientRect().top,upper:hero.top,bottom:item.getBoundingClientRect().bottom,lower:hero.bottom}));});
  for(const b of bounds){expect(b.top,JSON.stringify({viewport,...b})).toBeGreaterThanOrEqual(b.upper);expect(b.bottom,JSON.stringify({viewport,...b})).toBeLessThanOrEqual(b.lower+1);}
  if(viewport.width>720)expect(await page.locator('.bar nav a[aria-current]').evaluate(el=>getComputedStyle(el).color)).toBe('rgb(32, 35, 38)');
 }
});
test('logo assembles once and dots use a lightweight wave with reduced-motion fallback',async({page})=>{
 await page.goto('http://localhost:8771/index.html');
 await expect(page.locator('.logo-piece')).toHaveCount(3);
 await expect.poll(()=>page.locator('.logo-static').evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
 expect(await page.locator('.hero-dots-wave i').nth(1).evaluate(el=>getComputedStyle(el).animationName)).toBe('dot-wave-mid');
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(page.locator('.logo-pieces')).toBeHidden();
 expect(await page.locator('.hero-dots-wave i').nth(1).evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 await expect(page.locator('.logo-static')).toBeVisible();
});

test('section words fit their footer band without overlapping content',async({page})=>{
 for(const viewport of [{width:360,height:640},{width:390,height:844},{width:1280,height:720},{width:1440,height:900}]){
  await page.setViewportSize(viewport);await page.goto('http://localhost:8771/index.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  await expect.poll(()=>page.locator('.cinema-scene').evaluateAll(nodes=>nodes.map(el=>{
   const style=getComputedStyle(el,'::after'),rect=el.getBoundingClientRect(),canvas=document.createElement('canvas'),context=canvas.getContext('2d');context.font=style.font;
   const height=parseFloat(style.height)+(style.boxSizing==='border-box'?0:parseFloat(style.paddingTop)+parseFloat(style.borderTopWidth));
   const footerTop=rect.bottom-parseFloat(style.bottom)-height;
   const contentBottom=Math.max(...[...el.querySelectorAll(':scope > .wrap,:scope > .fph-display,:scope > .fph-bar')].map(item=>item.getBoundingClientRect().bottom));
   return{section:el.id,overlap:contentBottom-footerTop,textWidth:context.measureText(el.dataset.sceneWord).width+parseFloat(style.letterSpacing)*el.dataset.sceneWord.length,width:parseFloat(style.width)};
  }).filter(item=>item.overlap>1||item.textWidth>item.width))).toEqual([]);
 }
});

test('offer rotates a larger center product between two smaller neighbours without manual controls',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('http://localhost:8771/index.html');
 const host=page.locator('[data-offer-carousel]');await host.scrollIntoViewIfNeeded();
 await expect(host.locator('.offer:not([hidden])')).toHaveCount(3);
 const trio=await host.locator('[data-offer-position]').evaluateAll(nodes=>Object.fromEntries(nodes.map(el=>[el.dataset.offerPosition,{left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right}])));
 expect(trio.left.right).toBeLessThan(trio.center.left);expect(trio.center.right).toBeLessThan(trio.right.left);
 await expect(host.locator('[data-offer-position="center"]')).toHaveAttribute('href','katalog.html#prozori');
 expect(await host.locator('[data-offer-position="center"] img').evaluate(el=>el.clientHeight)).toBeGreaterThan(await host.locator('[data-offer-position="right"] img').evaluate(el=>el.clientHeight));
 await expect(host.locator('[data-offer-position="center"]')).toHaveAttribute('href','katalog.html#ulazna',{timeout:10000});
 await expect(page.locator('#scena-ponuda .screen-pagination')).toHaveCount(0);
 for(const img of await host.locator('.offer:not([hidden]) img').all()){await expect.poll(()=>img.evaluate(el=>el.complete&&el.naturalWidth>0)).toBe(true);const ratio=await img.evaluate(el=>({rendered:el.clientWidth/el.clientHeight,native:el.naturalWidth/el.naturalHeight,height:el.clientHeight,nativeHeight:el.naturalHeight}));expect(Math.abs(ratio.rendered-ratio.native)).toBeLessThan(.02);expect(ratio.height).toBeLessThanOrEqual(ratio.nativeHeight*.6+1);}
});
test('extended works slideshow loads new photographs only when their turn approaches',async({page})=>{
 await page.clock.install();await page.setViewportSize({width:1440,height:900});
 await page.goto('http://localhost:8771/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const panels=page.locator('.fph-panel');await expect(panels).toHaveCount(10);
 const added=panels.nth(6).locator('img');await expect(added).not.toHaveAttribute('src',/.+/);
 await page.locator('#scena-radovi').scrollIntoViewIfNeeded();await page.mouse.move(0,0);
 for(let i=1;i<=6;i++){
  await panels.nth(i).locator('img').evaluate(async img=>{if(img.getAttribute('src'))await img.decode();});
  await page.clock.fastForward(6100);
  await expect(panels.nth(i)).not.toHaveAttribute('inert','');
 }
 await expect(added).toHaveAttribute('src','assets/gallery/smederevo-trodelni-prozor-roletna-spolja-t.webp');
 await expect.poll(()=>added.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
});
