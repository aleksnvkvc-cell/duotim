/* Rebuild after changing any shared stylesheet: npm install && npm run build:styles */
const fs=require('node:fs');
const path=require('node:path');
const {transform}=require('lightningcss');
const {PurgeCSS}=require('purgecss');
const root=path.resolve(__dirname,'..');
const font=[400,500,600,700,800].map(weight=>`@font-face{font-family:Barlow;font-style:normal;font-weight:${weight};font-display:swap;src:url('fonts/barlow-${weight}-latin-ext.woff2') format('woff2');}`).join('\n');
async function build(){
for(const page of ['index','kontakt']){
 const files=['site.css','architecture.css',...(page==='index'?['architecture-home.css']:[]),'theme.css','premium-ui.css','universal-metal.css'];
 const source=font+'\n'+files.map(file=>fs.readFileSync(path.join(root,'assets',file),'utf8')).join('\n');
 const result=await new PurgeCSS().purge({content:[path.join(root,page+'.html'),path.join(root,'assets','*.js')],css:[{raw:source}],safelist:{greedy:[/emoji/],standard:[/^open$/, /^is-/, /^active$/, /^face$/, /^konf/, /^win-/, /^map-/, /^tb-/, /^back-to-top$/, /^flyer-/, /^day$/, /^night$/],deep:[/^lb$/, /^konf/, /^map/, /^mobile-nav/]}});
 const {code}=transform({filename:page+'-fast.min.css',code:Buffer.from(result[0].css),minify:true});
 fs.writeFileSync(path.join(root,'assets',page+'-fast.min.css'),code);
 console.log(page+': '+Buffer.byteLength(source)+' -> '+code.length+' CSS bytes');
}

}
build().catch(error=>{console.error(error);process.exitCode=1;});
