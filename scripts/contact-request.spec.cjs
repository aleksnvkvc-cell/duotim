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
