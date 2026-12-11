const {chromium}=require('playwright');
const fs=require('fs');
const {spawn}=require('child_process');
(async()=>{
const server=spawn('python3',['-m','http.server','8765'],{stdio:'ignore'});
const browser=await chromium.launch({headless:true});
try{
const page=await browser.newPage({viewport:{width:1440,height:1200},reducedMotion:'reduce'});
await page.goto('http://127.0.0.1:8765/kontakt.html',{waitUntil:'networkidle'});
await page.locator('#konfSvg rect').first().waitFor();
await page.addStyleTag({content:'.upit-grid{grid-template-columns:1fr 1.15fr!important}.konf-body{grid-template-columns:1fr 1fr!important}#upit .sec-head{display:none}#upit{min-height:0!important;padding:16px 0!important}#upit .wrap{width:1280px;max-width:none}#model-load,#model-status{display:none!important}'});
const target=page.locator('#upit .upit-grid');
fs.mkdirSync('/tmp/calculator-frames',{recursive:true});
let n=0;const lines=[];
async function shot(seconds){const path='/tmp/calculator-frames/frame-'+String(n++).padStart(2,'0')+'.png';await target.screenshot({path});lines.push("file '"+path+"'","duration "+seconds);}
await shot(1.8);
await page.locator('#kW').fill('160');await shot(1.4);
await page.locator('#kH').fill('150');await shot(1.4);
await page.locator('#kBoja').selectOption('#3b3f45');await shot(1.6);
await page.locator('#kRol').check();await shot(1.4);
await page.locator('#kDodaj').click();await shot(1.5);
await page.locator('#kVrsta').selectOption({label:'Vrata'});
await page.locator('#kW').fill('100');await page.locator('#kH').fill('210');
await page.locator('#kBoja').selectOption('#f3f3f0');await page.locator('#kRol').uncheck();await shot(1.5);
await page.locator('#kDodaj').click();await shot(1.8);
await page.locator('#kVrsta').selectOption({label:'Prozor'});
await page.locator('#kMat').selectOption({label:'ALU'});
await page.locator('#kW').fill('120');await page.locator('#kH').fill('120');
await page.locator('#kBoja').selectOption('#3b3f45');await shot(1.5);
await page.locator('#kDodaj').click();await shot(2);
await page.locator('#kAdd').click();await shot(3);
await page.locator('[name="ime"]').fill('Primer kupca');await shot(1.4);
await page.locator('[name="telefon"]').fill('06X XXX XXXX');await shot(2.4);
lines.push(lines[lines.length-2]);fs.writeFileSync('/tmp/calculator-frames/list.txt',lines.join('\n'));
}finally{await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exit(1)});

// Homepage video preview.
