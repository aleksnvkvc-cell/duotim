const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
let server;
test.beforeAll(async()=>{server=spawn('python3',['-m','http.server','8769'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1200));});
test.afterAll(()=>server?.kill());
for(const size of [{width:360,height:640},{width:360,height:900},{width:768,height:900},{width:1440,height:900}]) test('all screen stages fit '+size.width+'x'+size.height,async({page})=>{
 await page.setViewportSize(size);
 const failures=[];
 for(const name of ['index','usluge','profili','katalog','radovi','o-nama','kontakt','okolna-sela']){
  await page.goto('http://localhost:8769/'+name+'.html',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
  const inspect=()=>page.locator('main .screen-stage:not([hidden])').evaluateAll(nodes=>nodes.filter(el=>!el.closest('[hidden]')).map(el=>({section:el.id||el.getAttribute('aria-labelledby')||el.querySelector('h2,h1,h3')?.textContent,height:Math.round(el.getBoundingClientRect().height),scroll:el.scrollHeight,available:Math.round(innerHeight-document.querySelector('body > header').getBoundingClientRect().height)})).filter(x=>x.height>x.available+2||x.scroll>x.height+2));
  await expect.poll(inspect,{timeout:5000}).toEqual([]);
  const bad=await inspect();failures.push(...bad.map(x=>({page:name,...x})));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width+2);
 }
 expect(failures).toEqual([]);
});
