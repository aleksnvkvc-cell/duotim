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
  await expect(page.getByRole('heading',{name:'Naši radovi i područje rada',exact:true})).toHaveCount(1);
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

test('original gold V divides every reading stage and footer without changing layout',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const size of [{width:360,height:640},{width:390,height:844},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(size);
  for(const name of ['index','usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
   await page.goto('http://localhost:8769/'+name+'.html');
   await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
   const report=await page.evaluate(()=>{
    const main=document.querySelector('main[data-screen-layout]');
    const stages=main.classList.contains('arch-home')?[...main.querySelectorAll('.cinema-scene')]:[...main.children].filter(el=>el.matches('section:not([hidden])')).flatMap(el=>el.classList.contains('viewport-stack')?[...el.querySelectorAll(':scope > .viewport-panel')]:[el]).slice(1);
    const targets=[...stages,document.querySelector('body > footer')];
    return targets.map(el=>{const css=getComputedStyle(el,'::before');const bounds=el.getBoundingClientRect();return {label:el.id||el.className,display:css.display,image:css.backgroundImage,height:css.height,position:css.position,events:css.pointerEvents,width:parseFloat(css.width),parent:bounds.width};});
   });
   expect(report.length).toBeGreaterThan(1);
   for(const item of report){
    const note=name+' '+size.width+' '+item.label;
    expect(item.display,note).toBe('block');expect(item.position,note).toBe('absolute');
    expect(item.image,note).toContain('L500 32 L1000 2');expect(item.image,note).toContain('fbb400');
    expect(item.height,note).toBe('36px');expect(item.events,note).toBe('none');
    expect(Math.abs(item.width-item.parent),note).toBeLessThanOrEqual(2);
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width+2);
  }
 }
});
