const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
let server;
test.beforeAll(async()=>{server=spawn('python3',['-m','http.server','8771'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,800));});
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
 await expect(host.locator('.hero-slide:not([hidden]) h2')).toHaveText('Prozori i balkonska vrata');
 await expect(host.locator('[data-slide-prev],[data-slide-next]')).toHaveCount(0);
 await expect(host.locator('.hero-slide:not([hidden]) h2')).toHaveText('Ulazna vrata',{timeout:4000});
 await expect(host.locator('.hero-slide:not([hidden]) h2')).toHaveText('Ulazna vrata');
 await expect(host.locator('.hero-slide:not([hidden]) figcaption')).toContainText('kolekciju ulaznih vrata');
 await expect(host.locator('output,button')).toHaveCount(0);
 await expect(page.locator('.fph-header a')).toHaveCount(1);await expect(page.locator('.fph-header a')).toContainText('Pogledaj više');await expect(page.locator('.fph-works button')).toHaveCount(0);await expect(page.locator('[data-offer-carousel] a')).toHaveCount(0);
 await expect(host.locator('a')).toHaveCount(0);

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
test('hero fits within one viewport and keeps full product photography and text visible',async({page})=>{
 for(const viewport of [{width:320,height:568},{width:360,height:640},{width:390,height:844},{width:768,height:900},{width:1366,height:600},{width:1280,height:720},{width:1440,height:900}]){
  await page.setViewportSize(viewport);await page.goto('http://localhost:8771/index.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const slide=page.locator('.hero-slide:not([hidden])');
  await expect.poll(()=>slide.locator('img').evaluate(el=>el.complete&&el.naturalWidth>0)).toBe(true);
  const layout=await slide.evaluate(el=>{const hero=el.closest('.fph-header').getBoundingClientRect(),host=el.parentElement.getBoundingClientRect(),r=el.getBoundingClientRect(),i=el.querySelector('img'),p=i.getBoundingClientRect(),c=el.querySelector('figcaption').getBoundingClientRect(),style=getComputedStyle(i);return{heroHeight:hero.height,hostHeight:host.height,photoHeight:p.height,center:Math.abs((p.left+p.right-r.left-r.right)/2),top:p.top,bottom:p.bottom,heroTop:hero.top,heroBottom:hero.bottom,captionTop:c.top,captionBottom:c.bottom,fit:style.objectFit,position:style.objectPosition,mask:style.maskImage};});
  expect(layout.heroBottom,JSON.stringify(viewport)).toBeLessThanOrEqual(viewport.height+1);expect(layout.heroBottom).toBeGreaterThanOrEqual(viewport.height-3);
  expect(layout.photoHeight).toBeGreaterThanOrEqual(viewport.width<=720?65:100);
  expect(layout.center).toBeLessThanOrEqual(1);
  expect(layout.top).toBeGreaterThanOrEqual(layout.heroTop-1);
  expect(layout.bottom).toBeLessThanOrEqual(layout.captionTop+1);
  expect(layout.captionBottom).toBeLessThanOrEqual(layout.heroBottom+1);
  expect(layout.fit).toBe('contain');expect(layout.position).toBe('50% 50%');expect(layout.mask).toBe('none');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width+2);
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
test('logo sash slides once and dots use a lightweight wave with reduced-motion fallback',async({page})=>{
 await page.goto('http://localhost:8771/index.html');
 await expect(page.locator('.logo-piece')).toHaveCount(9);
 await expect(page.locator('.logo-slide-sash .logo-piece')).toHaveCount(2);
 expect(await page.locator('.logo-slide-sash .logo-piece').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).animationName==='duo-sash-close'))).toBe(true);
 expect(await page.locator('.logo-pieces > .logo-piece').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).animationName==='none'))).toBe(true);
 expect(await page.locator('.identity .chevron path').last().evaluate(el=>getComputedStyle(el).strokeDasharray)).toBe('none');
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
 const host=page.locator('#scena-ponuda [data-offer-carousel]');await host.scrollIntoViewIfNeeded();
 await expect(host.locator('.offer:not([hidden])')).toHaveCount(3);
 const trio=await host.locator('[data-offer-position]').evaluateAll(nodes=>Object.fromEntries(nodes.map(el=>[el.dataset.offerPosition,{left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right}])));
 expect(trio.left.right).toBeLessThan(trio.center.left);expect(trio.center.right).toBeLessThan(trio.right.left);
 await expect(host.locator('[data-offer-position="center"] h3')).toContainText('Prozori');
 expect(await host.locator('[data-offer-position="center"] img').evaluate(el=>el.clientHeight)).toBeGreaterThan(await host.locator('[data-offer-position="right"] img').evaluate(el=>el.clientHeight));
 await expect(host.locator('[data-offer-position="center"] h3')).toContainText('Ulazna',{timeout:4000});
 await expect(page.locator('#scena-ponuda .screen-pagination')).toHaveCount(0);
 for(const img of await host.locator('.offer:not([hidden]) img').all()){await expect.poll(()=>img.evaluate(el=>el.complete&&el.naturalWidth>0)).toBe(true);const ratio=await img.evaluate(el=>({rendered:el.clientWidth/el.clientHeight,native:el.naturalWidth/el.naturalHeight,height:el.clientHeight,nativeHeight:el.naturalHeight}));expect(Math.abs(ratio.rendered-ratio.native)).toBeLessThan(.02);expect(ratio.height).toBeLessThanOrEqual(ratio.nativeHeight*.6+1);}
});
test('works use the same three-photo carousel and load later photographs on demand',async({page})=>{
 await page.clock.install();await page.setViewportSize({width:1440,height:900});await page.goto('http://localhost:8771/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const host=page.locator('#scena-radovi [data-offer-carousel]'),slides=host.locator('.offer');await expect(slides).toHaveCount(10);await expect(slides.filter({has:page.locator('[data-carousel-src]')})).not.toHaveCount(0);
 await host.scrollIntoViewIfNeeded();await expect(host.locator('.offer:not([hidden])')).toHaveCount(3);
 for(const img of await host.locator('.offer:not([hidden]) img').all())await expect.poll(()=>img.evaluate(i=>i.complete&&i.naturalWidth>1)).toBe(true);
 const sizes=await host.locator('[data-offer-position] img').evaluateAll(images=>Object.fromEntries(images.map(img=>[img.parentElement.dataset.offerPosition,img.clientHeight])));expect(sizes.center).toBeGreaterThan(sizes.left);expect(sizes.center).toBeGreaterThan(sizes.right);
 const first=await host.locator('[data-offer-position="center"] h3').textContent();await page.clock.fastForward(3100);await expect(host.locator('[data-offer-position="center"] h3')).not.toHaveText(first);
 await expect(host.locator('button,a')).toHaveCount(0);await expect(page.locator('#scena-radovi .section-more')).toHaveAttribute('href','radovi.html');
});
test('contact details show every contact method together in one screen',async({page})=>{
 for(const viewport of [{width:360,height:640},{width:390,height:844},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(viewport);await page.goto('http://localhost:8771/kontakt.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const section=page.locator('#kontakt-podaci');await section.scrollIntoViewIfNeeded();
  await expect(section.locator('.screen-pagination')).toHaveCount(0);
  await expect(section.locator('a')).toHaveCount(10);
  for(const link of await section.locator('a').all())await expect(link).toBeInViewport();
  await expect(section.getByText('08–17h',{exact:true})).toBeInViewport();
  const box=await section.evaluate(el=>{const r=el.getBoundingClientRect();return{top:r.top,bottom:r.bottom,height:r.height,scroll:el.scrollHeight,viewport:innerHeight};});
  expect(box.bottom).toBeLessThanOrEqual(box.viewport+2);expect(box.scroll).toBeLessThanOrEqual(box.height+2);
 }
});
test('secondary pages occupy full reading screens while preserving profile anchors',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 for(const name of ['usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
  await page.goto('http://localhost:8771/'+name+'.html');await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const layout=await page.locator('main .screen-stage:not([hidden])').evaluateAll(nodes=>nodes.filter(el=>!el.closest('[hidden]')).map(el=>({title:el.querySelector('h1,h2,h3')?.textContent,height:el.getBoundingClientRect().height,available:innerHeight-document.querySelector('body > header').getBoundingClientRect().height,scroll:el.scrollHeight})));
  for(const item of layout){expect(item.height,name+' '+item.title).toBeGreaterThanOrEqual(item.available-2);expect(item.scroll).toBeLessThanOrEqual(item.height+3);}
  await expect(page.locator('main .screen-pagination')).toHaveCount(0);
 }
 await page.goto('http://localhost:8771/profili.html#elvial');await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 await expect(page.locator('.profile-compare-grid .card')).toHaveCount(3);await expect(page.locator('#elvial')).toBeInViewport();
});
test('contact map loads when brought fully into view',async({page})=>{
 await page.setViewportSize({width:360,height:640});
 await page.route(/https:\/\/www\.google\.com\/maps\?/,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Map test</title><p>Map</p>'}));
 await page.goto('http://localhost:8771/kontakt.html');await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const frame=page.locator('#mapa iframe');await expect(frame).not.toHaveAttribute('src',/.+/);
 await frame.scrollIntoViewIfNeeded();await expect(frame).toHaveAttribute('src',/44\.488137,21\.212991/);await expect(frame).toBeVisible();
});
test('hero copy is centered toward the right of the left-hand column',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('http://localhost:8771/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const bounds=await page.locator('h1').evaluate(el=>{const r=el.getBoundingClientRect();return{center:(r.left+r.right)/2,right:r.right,align:getComputedStyle(el).textAlign};});
 expect(bounds.align).toBe('center');expect(bounds.center).toBeGreaterThan(360);expect(bounds.right).toBeLessThanOrEqual(736);
});

test('gallery loads photographs as successive screen panels enter view without manual pagination',async({page})=>{
 await page.setViewportSize({width:360,height:900});
 const requested=new Set();page.on('request',request=>{if(request.url().includes('/assets/gallery/'))requested.add(request.url());});
 await page.goto('http://localhost:8771/radovi.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const first=page.locator('#radovi-kategorija-1 .viewport-panel');
 expect(await first.count()).toBeGreaterThan(1);
 await first.first().scrollIntoViewIfNeeded();
 await expect.poll(()=>first.first().locator('.gallery > a img').evaluateAll(images=>images.every(image=>image.complete&&image.naturalWidth>1))).toBe(true);
 expect(requested.size).toBeLessThan(await page.locator('main .gallery > a > img').count());
 await first.nth(1).scrollIntoViewIfNeeded();
 await expect.poll(()=>first.nth(1).locator('.gallery > a img').evaluateAll(images=>images.every(image=>image.complete&&image.naturalWidth>1&&!image.dataset.gallerySrc))).toBe(true);
 await expect(page.locator('main .screen-pagination')).toHaveCount(0);
});

// Legacy grid styles must not shift captions away from the center of either carousel.
for(const viewport of [{width:360,height:640},{width:390,height:844},{width:1440,height:900}]) test('both carousel captions stay centered '+viewport.width,async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize(viewport);await page.goto('http://localhost:8771/index.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 for(const id of ['scena-radovi','scena-ponuda']){
  const host=page.locator('#'+id+' [data-offer-carousel]');await host.scrollIntoViewIfNeeded();
  await expect(host.locator('.offer:not([hidden])')).toHaveCount(3);
  await expect.poll(()=>host.locator('.offer:not([hidden]) img').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth>1))).toBe(true);
  const layout=await host.locator('.offer:not([hidden])').evaluateAll(items=>items.map(item=>{const center=el=>{const r=el.getBoundingClientRect();return r.left+r.width/2;};const title=item.querySelector('h3'),img=item.querySelector('img'),desc=item.querySelector('p');return {titleOffset:Math.abs(center(title)-center(item)),imageOffset:Math.abs(center(img)-center(item)),descOffset:getComputedStyle(desc).display==='none'?0:Math.abs(center(desc)-center(item)),titleBelow:title.getBoundingClientRect().top>=img.getBoundingClientRect().bottom-1};}));
  for(const item of layout){expect(item.titleOffset).toBeLessThanOrEqual(1);expect(item.imageOffset).toBeLessThanOrEqual(1);expect(item.descOffset).toBeLessThanOrEqual(1);expect(item.titleBelow).toBe(true);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width+2);
 }
});

test('catalog precedes works in the homepage and both menus match on every page',async({page})=>{
 for(const width of [360,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto('http://localhost:8771/index.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  expect(await page.locator('.cinema-scene').evaluateAll(nodes=>nodes.map(el=>el.id))).toEqual(['scena-ponuda','scena-radovi','scena-profili','scena-kontakt']);
  expect(await page.locator('.scene-navigation a').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('href')))).toEqual(['#scena-dom','#scena-ponuda','#scena-radovi','#scena-profili','#scena-kontakt']);
  await expect(page.locator('#scena-ponuda .section-more')).toHaveAttribute('href','katalog.html');
  await expect(page.locator('#scena-radovi .section-more')).toHaveAttribute('href','radovi.html');
 }
 for(const name of ['index','usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
  await page.goto('http://localhost:8771/'+name+'.html');
  const expected=['./','o-nama.html','usluge.html','katalog.html','radovi.html','kontakt.html'];
  expect(await page.locator('nav[aria-label="Glavna navigacija"] a').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('href')))).toEqual(expected);
  expect(await page.locator('#mobileNav > a').evaluateAll(nodes=>nodes.slice(0,6).map(el=>el.getAttribute('href')))).toEqual(expected);
 }
});

// The brand reference changes only the heading's visual treatment, not the hero layout.
test('ALU PVC brand treatment is legible and inside the hero title at all widths',async({page})=>{
 for(const size of [{width:320,height:568},{width:360,height:640},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(size);await page.goto('http://localhost:8771/index.html');
  const mark=page.locator('#home-title .hero-material-lockup');
  await expect(mark).toBeVisible();
  await expect(page.locator('#home-title')).toHaveAttribute('aria-label','ALU i PVC stolarija po meri');
  const info=await mark.evaluate(el=>{const r=el.getBoundingClientRect(),parent=el.closest('.cinema-title').getBoundingClientRect();return {left:r.left,right:r.right,min:parent.left,max:parent.right,alu:getComputedStyle(el.firstElementChild).color,aluBg:getComputedStyle(el.firstElementChild).backgroundColor,pvc:getComputedStyle(el.lastElementChild).color,pvcBg:getComputedStyle(el.lastElementChild).backgroundColor}});
  expect(info.left).toBeGreaterThanOrEqual(info.min-1);expect(info.right).toBeLessThanOrEqual(info.max+1);
  expect(info.alu).toBe('rgb(251, 180, 0)');expect(info.aluBg).toBe('rgb(23, 25, 27)');expect(info.pvc).toBe('rgb(23, 25, 27)');expect(info.pvcBg).toBe('rgb(251, 180, 0)');
 }
});

test('hero retains compact animated branding and no autoplay advertisement',async({page})=>{
 const videoRequests=[];page.on('request',req=>{if(req.url().includes('hero-offers-'))videoRequests.push(req.url());});
 for(const size of [{width:360,height:640},{width:390,height:844},{width:1440,height:900}]){
  await page.setViewportSize(size);await page.goto('http://localhost:8771/index.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  await expect(page.locator('.identity .logo-static')).toBeVisible();
  await expect(page.locator('.identity video,.identity canvas,#duo-intro-run')).toHaveCount(0);
  const band=await page.locator('.identity').evaluate(el=>({height:el.getBoundingClientRect().height,path:el.querySelector('.chevron path:last-child').getAttribute('d')}));
  expect(band.height).toBeLessThanOrEqual(size.width<=720?160:190);
  expect(band.path).toContain('L500 32');
 }
 expect(videoRequests).toHaveLength(0);
});

test('every homepage section fits one screen below the navigation',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const viewport of [{width:320,height:568},{width:360,height:640},{width:390,height:844},{width:768,height:900},{width:1366,height:600},{width:1440,height:900}]){
  await page.setViewportSize(viewport);await page.goto('http://localhost:8771/index.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  await expect(page.locator('.offer-carousel-ready')).toHaveCount(2);
  const layout=await page.locator('.cinema-scene').evaluateAll(sections=>{const header=document.querySelector('body > header').getBoundingClientRect().height;return sections.map(section=>{const r=section.getBoundingClientRect(),w=section.querySelector('.wrap').getBoundingClientRect(),style=getComputedStyle(section);return{id:section.id,height:r.height,available:innerHeight-header,scroll:section.scrollHeight,contentTop:w.top-r.top,contentBottom:r.bottom-w.bottom,paddingTop:parseFloat(style.paddingTop),paddingBottom:parseFloat(style.paddingBottom)}})});
  for(const item of layout){const note=JSON.stringify({viewport,...item});expect(Math.abs(item.height-item.available),note).toBeLessThanOrEqual(2);expect(item.scroll,note).toBeLessThanOrEqual(item.height+2);expect(item.contentTop,note).toBeGreaterThanOrEqual(item.paddingTop-2);expect(item.contentBottom,note).toBeGreaterThanOrEqual(item.paddingBottom-2);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width+2);
 }
});

test('scroll reveals sections once, staggers profile cards, and leaves the work photos stable',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('http://localhost:8771/index.html');
 await expect(page.locator('#scena-profili')).toHaveClass(/duo-pending/);
 const section=page.locator('#scena-profili');
 await section.scrollIntoViewIfNeeded();
 await expect(section).toHaveClass(/duo-visible/);
 const cards=section.locator('.profile');
 await expect(cards.filter({has:page.locator('img')})).toHaveCount(3);
 await expect.poll(()=>cards.evaluateAll(nodes=>nodes.every(el=>el.classList.contains('duo-visible')))).toBe(true);
 expect(await cards.evaluateAll(nodes=>nodes.map(el=>el.style.getPropertyValue('--reveal-delay')))).toEqual(['0ms','100ms','200ms']);
 const work=page.locator('#scena-radovi');
 await work.scrollIntoViewIfNeeded();
 await expect(work).toHaveClass(/duo-visible/);
 await expect.poll(()=>work.locator('img.duo-reveal-photo.duo-visible').count()).toBeGreaterThan(0);
 expect(await work.locator('.offer:not([hidden]) img').evaluateAll(nodes=>nodes.every(img=>{const s=getComputedStyle(img);return s.animationName==='none'&&s.transitionDuration==='0s'&&s.opacity==='1';}))).toBe(true);
 await expect(section).toHaveClass(/duo-visible/);
});

test('scroll reveals leave all content visible with reduced motion',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://localhost:8771/index.html');
 await expect(page.locator('.duo-pending')).toHaveCount(0);
 expect(await page.locator('.cinema-scene > .wrap,.profile').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).opacity==='1'))).toBe(true);
});


test('both carousel center photos are full size immediately on every rotation',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  await page.setViewportSize(viewport);
  await page.goto('http://localhost:8771/index.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  for(const id of ['scena-ponuda','scena-radovi']){
   const host=page.locator('#'+id+' [data-offer-carousel]');
   await host.scrollIntoViewIfNeeded();
   const metrics=await host.evaluate(el=>new Promise((resolve,reject)=>{
    const read=()=>{const image=el.querySelector('[data-offer-position="center"] img');const cs=getComputedStyle(image);return {width:image.clientWidth,height:image.clientHeight,animation:cs.animationName,transition:cs.transitionDuration,ratio:Number(image.getAttribute('width'))/Number(image.getAttribute('height'))};};
    const current=()=>el.querySelector('[data-offer-position="center"]');
    const before=current();let timer;
    const observer=new MutationObserver(()=>{
     if(current()===before)return;
     observer.disconnect();clearTimeout(timer);
     requestAnimationFrame(()=>{const first=read();setTimeout(()=>resolve([first,read()]),220);});
    });
    observer.observe(el,{subtree:true,attributes:true,attributeFilter:['data-offer-position']});
    timer=setTimeout(()=>{observer.disconnect();reject(new Error('carousel did not rotate'));},8000);
   }));
   for(const m of metrics){
    expect(m.animation).toBe('none');expect(m.transition).toBe('0s');
    expect(m.width).toBeGreaterThan(0);expect(m.height).toBeGreaterThan(0);
    expect(Math.abs((m.width/m.height)/m.ratio-1)).toBeLessThan(.03);
   }
   expect(Math.abs(metrics[0].width-metrics[1].width)).toBeLessThanOrEqual(1);
   expect(Math.abs(metrics[0].height-metrics[1].height)).toBeLessThanOrEqual(1);
  }
 }
});

test('the original logo closes horizontally like a sliding door on desktop and mobile',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 for(const viewport of [{width:360,height:640},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(viewport);await page.goto('http://localhost:8771/index.html');
  const result=await page.locator('.logo-assembly').evaluate(logo=>{
   const staticLogo=logo.querySelector('.logo-static'),overlay=logo.querySelector('.logo-pieces');
   const moving=[...logo.querySelectorAll('.logo-slide-sash .logo-piece')],fixed=[...logo.querySelectorAll('.logo-pieces > .logo-piece')];
   const animations=logo.getAnimations({subtree:true});
   const sample=time=>{
    animations.forEach(a=>{a.pause();a.currentTime=time;});
    const transform=el=>{const value=getComputedStyle(el).transform;const m=new DOMMatrixReadOnly(value==='none'?undefined:value);return [m.a,m.b,m.c,m.d,m.e,m.f];};
    return {moving:moving.map(transform),fixed:fixed.map(transform),staticOpacity:getComputedStyle(staticLogo).opacity,overlayOpacity:getComputedStyle(overlay).opacity,width:logo.clientWidth};
   };
   return {start:sample(0),middle:sample(650),end:sample(1450),clip:getComputedStyle(logo.querySelector('.logo-slide-sash')).clipPath,iterations:animations.map(a=>a.effect.getTiming().iterations)};
  });
  expect(result.clip).not.toBe('none');
  for(const [i,opening] of result.start.moving.entries()){
   expect(opening[4]).toBeGreaterThan(result.start.width*.11);
   expect(result.middle.moving[i][4]).toBeLessThan(opening[4]);
   expect(result.middle.moving[i][4]).toBeGreaterThan(0);
   expect(result.end.moving[i][4]).toBeCloseTo(0,2);
  }
  for(const step of [result.start,result.middle,result.end]){
   for(const matrix of [...step.moving,...step.fixed]){expect(matrix.slice(0,4)).toEqual([1,0,0,1]);expect(matrix[5]).toBe(0);}
   expect(step.fixed.every(m=>m[4]===0)).toBe(true);
  }
  expect(result.start.staticOpacity).toBe('0');expect(result.start.overlayOpacity).toBe('1');
  expect(result.end.staticOpacity).toBe('1');expect(result.end.overlayOpacity).toBe('0');
  expect(result.iterations.every(n=>n===1)).toBe(true);
 }
});


test('hero keeps the previous decoded photo visible on a slow image request',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 let release;const gate=new Promise(resolve=>{release=resolve;});
 await page.route('**/assets/katalog/dt-011-studio.webp',async route=>{await gate;await route.continue();});
 await page.goto('http://localhost:8771/index.html',{waitUntil:'domcontentloaded'});
 const current=page.locator('.hero-slide:not([hidden])');
 await expect(current.locator('h2')).toHaveText('Prozori i balkonska vrata');
 await page.waitForTimeout(3400);
 await expect(current.locator('h2')).toHaveText('Prozori i balkonska vrata');
 expect(await current.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 release();
 await expect(current.locator('h2')).toHaveText('Ulazna vrata',{timeout:5000});
 expect(await current.locator('img').evaluate(img=>img.complete&&img.naturalWidth>1)).toBe(true);
 expect(await current.evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
});

test('catalog and works gallery images remain static and fully opaque',async({page})=>{
 for(const name of ['katalog','radovi']){
  await page.goto('http://localhost:8771/'+name+'.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const image=page.locator('.screen-stage .gallery img').first();
  await image.scrollIntoViewIfNeeded();
  const style=await image.evaluate(el=>{const s=getComputedStyle(el);return {animation:s.animationName,opacity:s.opacity,transition:s.transitionDuration};});
  expect(style).toEqual({animation:'none',opacity:'1',transition:'0s'});
 }
});
