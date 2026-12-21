const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');let server;
test.beforeAll(async()=>{server=spawn('python3',['-m','http.server','8772'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,700));});
test.afterAll(()=>server?.kill());
async function prepare(page,status,body){let payload;
 await page.route('**/*',async route=>{const r=route.request();if(r.url().startsWith('https://script.google.com/')&&r.method()==='POST'){payload=JSON.parse(r.postData());await route.fulfill({status,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify(body)});}else if(r.url().startsWith('https://')||r.method()==='POST')await route.abort();else await route.continue();});
 await page.goto('http://localhost:8772/kontakt.html');await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.screenFit)).toBe('ready');
 return ()=>payload;
}
test('request validates required fields and handles a simulated successful response',async({page})=>{
 const payload=await prepare(page,200,{ok:true});const form=page.locator('#upitForm');await form.getByRole('button',{name:'Pošalji upit',exact:true}).click();expect(payload()).toBeUndefined();
 await form.getByLabel('Ime i prezime').fill('Provera obrasca');await form.getByLabel('Telefon',{exact:true}).fill('0600000000');await form.getByLabel('Poruka (šta vam treba, dimenzije, lokacija)').fill('Automatska provera — zahtev se ne šalje vlasniku.');
 await form.getByRole('button',{name:'Pošalji upit',exact:true}).click();await expect(form.getByRole('status')).toContainText('Hvala, upit je poslat');
 expect(payload()).toMatchObject({ime:'Provera obrasca',telefon:'0600000000',stavke:[],web:''});await expect(form.getByLabel('Ime i prezime')).toHaveValue('');
});
test('failed simulated delivery preserves the visitor message and offers another channel',async({page})=>{
 await prepare(page,503,{ok:false});const form=page.locator('#upitForm');await form.getByLabel('Ime i prezime').fill('Provera obrasca');await form.getByLabel('Telefon',{exact:true}).fill('0600000000');await form.getByLabel('Poruka (šta vam treba, dimenzije, lokacija)').fill('Poruka ostaje sačuvana u obrascu.');
 await form.getByRole('button',{name:'Pošalji upit',exact:true}).click();await expect(form.getByRole('status')).toContainText('Prijem upita nije potvrđen');await expect(form.getByLabel('Poruka (šta vam treba, dimenzije, lokacija)')).toHaveValue('Poruka ostaje sačuvana u obrascu.');await expect(form.getByRole('button',{name:'Pošalji upit',exact:true})).toBeEnabled();
});

test('table and full inquiry form fit a screen and submit structured items',async({page})=>{
 for(const size of [{width:360,height:640},{width:390,height:844},{width:768,height:900},{width:1440,height:900}]){
  await page.setViewportSize(size);const payload=await prepare(page,200,{ok:true});
  const table=page.locator('#pregled-stavki'),add=page.getByRole('button',{name:'+ Dodaj stavku',exact:true});
  await expect(table).toBeHidden();await expect(add).toHaveAttribute('aria-expanded','false');
  await add.click();await expect(table).toBeVisible();await expect(add).toHaveAttribute('aria-expanded','true');await page.locator('#kW').fill('125');await page.locator('#kDodaj').click();
  await expect(page.locator('#kList')).toContainText('125 × 140');
  if(size.width===360){for(let i=0;i<3;i++){await page.getByRole('button',{name:'+ Dodaj stavku',exact:true}).click();await page.locator('#kDodaj').click();}}
  await page.locator('#upit').evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-document.querySelector('body > header').getBoundingClientRect().height));
  const box=await page.locator('#upit').evaluate(el=>({height:el.clientHeight,scroll:el.scrollHeight,bottom:el.getBoundingClientRect().bottom,viewport:innerHeight}));expect(box.scroll).toBeLessThanOrEqual(box.height+2);expect(box.bottom).toBeLessThanOrEqual(box.viewport+2);
  const form=page.locator('#upitForm');for(const field of await form.locator('input:not([name=web]),textarea,.page-cta button').all())await expect(field).toBeInViewport();
  await form.getByLabel('Ime i prezime').fill('Provera tabele');await form.getByLabel('Telefon',{exact:true}).fill('0600000000');await form.getByRole('button',{name:'Pošalji upit',exact:true}).click();await expect(form.getByRole('status')).toContainText('Hvala');expect(payload().stavke[0]).toMatchObject({sirina:125,visina:140,komada:1});expect(payload().stavke).toHaveLength(size.width===360?4:1);await expect(table).toBeHidden();await expect(add).toHaveAttribute('aria-expanded','false');
 }
});
