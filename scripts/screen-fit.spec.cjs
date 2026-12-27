const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
let server;
test.beforeAll(async()=>{server=spawn('python3',['-m','http.server','8769'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1200));});
test.afterAll(()=>server?.kill());
for(const size of [{width:320,height:568},{width:360,height:640},{width:360,height:900},{width:768,height:900},{width:844,height:390},{width:1440,height:900}]) test('screen stages remain readable '+size.width+'x'+size.height,async({page})=>{
 await page.setViewportSize(size);
 const failures=[];
 for(const name of ['index','usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
  await page.goto('http://localhost:8769/'+name+'.html',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const inspect=()=>page.locator('main .screen-stage:not([hidden])').evaluateAll(nodes=>nodes.filter(el=>!el.closest('[hidden]')).map(el=>({section:el.id||el.getAttribute('aria-labelledby')||el.querySelector('h2,h1,h3')?.textContent,height:Math.round(el.getBoundingClientRect().height),scroll:el.scrollHeight,available:Math.round(innerHeight-document.querySelector('body > header').getBoundingClientRect().height)})).filter(x=>((innerWidth>720&&innerHeight>600)&&x.height>x.available+2)||x.scroll>x.height+3));
  await expect.poll(inspect,{timeout:5000}).toEqual([]);
  const bad=await inspect();failures.push(...bad.map(x=>({page:name,...x})));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width+2);
 }
 expect(failures).toEqual([]);
});

test('mobile navigation closes and restores keyboard focus',async({page})=>{
 await page.setViewportSize({width:360,height:640});
 await page.goto('http://localhost:8769/index.html');
 const menu=page.locator('#menuBtn'),nav=page.locator('#mobileNav');
 await menu.click();await expect(nav).toBeVisible();
 await expect(menu).toHaveAttribute('aria-expanded','true');
 await page.keyboard.press('Escape');await expect(nav).not.toBeVisible();
 await expect(menu).toBeFocused();
 await menu.click();await page.setViewportSize({width:1440,height:900});
 await expect(menu).toHaveAttribute('aria-expanded','false');
});
test('small inquiry screen contains its table and preserves all form fields',async({page})=>{
 await page.setViewportSize({width:320,height:568});
 await page.goto('http://localhost:8769/kontakt.html');
 await page.getByRole('button',{name:'+ Dodaj stavku',exact:true}).click();
 await expect(page.locator('#konf')).toBeVisible();
 await page.locator('#kDodaj').click();
 await expect(page.locator('#konf')).not.toBeVisible();
 await expect(page.locator('#pregled-stavki')).toBeVisible();
 await expect(page.locator('#pregled-stavki')).toHaveAttribute('tabindex','0');
 const geometry=await page.locator('#pregled-stavki').evaluate(el=>({left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,viewport:innerWidth,scroll:el.scrollWidth,width:el.clientWidth}));
 expect(geometry.left).toBeGreaterThanOrEqual(-1);
 expect(geometry.right).toBeLessThanOrEqual(geometry.viewport+1);
 expect(geometry.scroll).toBeGreaterThanOrEqual(geometry.width);
 for(const name of ['ime','telefon','poruka']) await expect(page.locator('[name="'+name+'"]')).toBeVisible();
});


test('About page has unique headings at desktop and mobile sizes',async({page})=>{
 for(const size of [{width:320,height:568},{width:360,height:640},{width:844,height:390},{width:1440,height:900}]){
  await page.setViewportSize(size);
  await page.goto('http://localhost:8769/o-nama.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  await expect(page.locator('main h1')).toHaveCount(1);
  await expect(page.getByRole('heading',{name:'Od Vlaškog Dola do vašeg doma',exact:true})).toHaveCount(1);
  const titles=await page.locator('main h1,main h2,main h3').allTextContents();
  expect(new Set(titles.map(t=>t.trim())).size).toBe(titles.length);
  await expect(page.locator('main .faq')).toHaveCount(0);
 }
});


test('secondary pages keep each visible heading and FAQ question unique after screen splitting',async({page})=>{
 for(const size of [{width:320,height:568},{width:360,height:640},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(size);
  for(const name of ['usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
   await page.goto('http://localhost:8769/'+name+'.html');
   await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
   const labels=await page.locator('main h1,main h2,main h3,main summary').evaluateAll(nodes=>nodes.filter(el=>!el.closest('[hidden]')).map(el=>el.textContent.trim().replace(/\s+/g,' ')));
   expect(labels.filter((label,i)=>labels.indexOf(label)!==i),name+' '+size.width).toEqual([]);
   await expect(page.locator('main .screen-pagination')).toHaveCount(0);
  }
 }
});

test('gold V is present only beneath the homepage hero logo',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const size of [{width:360,height:640},{width:390,height:844},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(size);
  for(const name of ['index','usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
   await page.goto('http://localhost:8769/'+name+'.html');
   await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
   if(name==='index'){
    await expect(page.locator('main .identity .chevron')).toHaveCount(1);
    await expect(page.locator('main .identity .chevron')).toBeVisible();
    await expect(page.locator('main .identity .chevron path').last()).toHaveAttribute('d','M0 2 L500 32 L1000 2');
   }else await expect(page.locator('main .identity .chevron')).toHaveCount(0);
   const repeated=await page.evaluate(()=>[...document.querySelectorAll('main section,main .viewport-panel,body > footer')].filter(el=>['::before','::after'].some(p=>getComputedStyle(el,p).backgroundImage.includes('L500 32 L1000 2'))).map(el=>el.id||el.className));
   expect(repeated,name+' '+size.width).toEqual([]);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width+2);
  }
 }
});

test('soft logo watermark stays behind content on all pages without motion or layout shift',async({page})=>{
 for(const size of [{width:360,height:640},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(size);
  for(const name of ['index','usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
   await page.goto('http://localhost:8769/'+name+'.html');
   await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
   const inspect=()=>page.evaluate(()=>{
    const main=document.querySelector('main[data-screen-layout]'),css=getComputedStyle(main,'::before');
    return {image:css.backgroundImage,position:css.position,display:css.display,filter:css.filter,opacity:Number(css.opacity),z:css.zIndex,pointer:css.pointerEvents,animation:css.animationName,isolation:getComputedStyle(main).isolation,width:parseFloat(css.width)};
   });
   const w=await inspect(),label=name+' '+size.width;
   expect(w.image,label).toContain('logo-white.png');expect(w.position,label).toBe('fixed');
   expect(w.display,label).toBe('block');expect(w.filter,label).toContain('blur(');
   expect(w.opacity,label).toBeGreaterThan(0);expect(w.opacity,label).toBeLessThanOrEqual(.12);
   expect(w.z,label).toBe('-1');expect(w.pointer,label).toBe('none');
   expect(w.animation,label).toBe('none');expect(w.isolation,label).toBe('isolate');
   expect(w.width,label).toBeLessThan(size.width);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width+2);
   if(name==='index'){
    const extra=await page.evaluate(()=>[getComputedStyle(document.querySelector('.fph-header'),'::after').backgroundImage,getComputedStyle(document.querySelector('.closing-simple'),'::before').backgroundImage]);
    expect(extra[0]).toContain('logo-white.png');expect(extra[1]).toContain('logo-light.png');
   } 
  }
 }
});


test('hero location is centered slightly right without clipping at every viewport',async({page})=>{
 for(const size of [{width:320,height:568},{width:360,height:640},{width:360,height:900},{width:768,height:900},{width:844,height:390},{width:1440,height:900}]){
  await page.setViewportSize(size);
  await page.goto('http://localhost:8769/index.html');
  await page.evaluate(()=>document.fonts.ready);
  const label=page.locator('.fph-header .cinema-title > .eyebrow');
  await expect(label).toHaveText('Vlaški Do · Opština Žabari');
  const geometry=await label.evaluate(el=>{
   const r=el.getBoundingClientRect(),range=document.createRange();
   range.selectNodeContents(el);
   const t=range.getBoundingClientRect();
   return {offset:(t.left+t.right-r.left-r.right)/2,left:t.left,right:t.right,boxLeft:r.left,boxRight:r.right,viewport:innerWidth};
  });
  expect(geometry.offset).toBeGreaterThanOrEqual(10);
  expect(geometry.offset).toBeLessThanOrEqual(49);
  expect(geometry.left).toBeGreaterThanOrEqual(Math.max(0,geometry.boxLeft)-1);
  expect(geometry.right).toBeLessThanOrEqual(Math.min(geometry.viewport,geometry.boxRight)+1);
 }
});


test('work process uses three steps and keeps the inquiry available',async({page})=>{
 for(const size of [{width:360,height:640},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(size);
  await page.goto('http://localhost:8769/index.html');
  await expect(page.locator('[aria-label="Način rada"] span')).toHaveText(['Merenje','Izrada po meri','Profesionalna montaža']);
  await expect(page.locator('#scena-kontakt a.btn')).toHaveAttribute('href','kontakt.html#konf');
  await page.goto('http://localhost:8769/usluge.html');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  await expect(page.locator('main .steps h3')).toHaveText(['Merenje','Izrada po meri','Profesionalna montaža']);
  await expect(page.locator('main .steps .step-n')).toHaveText(['1','2','3']);
  await expect(page.locator('main')).not.toContainText(/predračun/i);
 }
});


test('gold dots stay left of the centered logo above the V divider',async({page})=>{
 for(const size of [{width:320,height:568},{width:360,height:640},{width:360,height:900},{width:768,height:900},{width:844,height:390},{width:1440,height:900}]){
  await page.setViewportSize(size);
  await page.goto('http://localhost:8769/index.html');
  await expect(page.locator('.identity .hero-dots-wave')).toBeVisible();
  await expect(page.locator('.hero-dots-wave')).toHaveCount(1);
  const g=await page.locator('.identity').evaluate(el=>{
   const d=el.querySelector('.hero-dots-wave').getBoundingClientRect();
   const l=el.querySelector('.logo-assembly').getBoundingClientRect();
   const b=el.querySelector('.duo-brand-stage').getBoundingClientRect();
   return {left:d.left,right:d.right,top:d.top,bottom:d.bottom,width:d.width,logoLeft:l.left,logoCenter:(l.left+l.right)/2,stageTop:b.top,stageBottom:b.bottom,identityTop:el.getBoundingClientRect().top,identityBottom:el.getBoundingClientRect().bottom,filter:getComputedStyle(el.querySelector('.hero-dots-wave')).filter,background:getComputedStyle(el).backgroundColor,window:innerWidth};
  });
  expect(g.left).toBeGreaterThanOrEqual(0);
  expect(g.width).toBeGreaterThan(25);
  expect(g.filter).toBe('none');
  expect(g.background).toBe('rgb(174, 177, 180)');
  if(size.width>720)expect(g.left).toBeLessThanOrEqual(1);
  expect(g.right).toBeLessThanOrEqual(g.logoLeft-4);
  expect(g.top).toBeGreaterThanOrEqual(g.identityTop-1);
  expect(g.bottom).toBeLessThanOrEqual(g.identityBottom+1);
  expect((g.bottom-g.top)/(g.stageBottom-g.stageTop)).toBeCloseTo(1.12,2);
  expect(Math.abs((g.top+g.bottom)-(g.stageTop+g.stageBottom))).toBeLessThanOrEqual(2);
  expect(Math.abs(g.logoCenter-g.window/2)).toBeLessThanOrEqual(2);
  await expect(page.locator('.fph-header')).not.toContainText(/hero-dots-wave/);
  expect(await page.locator('.fph-header').evaluate(el=>getComputedStyle(el,'::after').backgroundImage)).toContain('logo-white.png');
 }
});


test('catalog reserves the final first-screen geometry before viewport code runs',async({page})=>{
 for(const size of [{width:360,height:640},{width:412,height:823},{width:1440,height:900}]){
  await page.setViewportSize(size);
  let release;const gate=new Promise(resolve=>{release=resolve;});
  await page.route('**/assets/panels/viewport.js?*',async route=>{await gate;await route.continue();});
  await page.goto('http://localhost:8769/katalog.html',{waitUntil:'commit'});
  const head=page.locator('main > .page-head');
  await expect(head).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  const original=await head.evaluate(el=>({top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom}));
  release();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const final=await head.evaluate(el=>({top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom}));
  expect(Math.abs(final.top-original.top)).toBeLessThanOrEqual(3);
  expect(Math.abs(final.bottom-original.bottom)).toBeLessThanOrEqual(3);
  await page.unroute('**/assets/panels/viewport.js?*');
 }
});

test('catalog preserves every model link in its original document order',async({page})=>{
 await page.setViewportSize({width:360,height:640});
 await page.goto('http://localhost:8769/katalog.html');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 const links=await page.locator('main .catalog-grid a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')));
 expect(links.length).toBe(128);
 const response=await page.request.get('http://localhost:8769/katalog.html');
 const baseline=await page.evaluate(source=>[...new DOMParser().parseFromString(source,'text/html').querySelectorAll('main .catalog-grid a')].map(a=>a.getAttribute('href')),await response.text());
 expect(links).toEqual(baseline);
});
