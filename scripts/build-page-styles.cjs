/* Rebuild and commit CSS + HTML after editing entry-page or shared styles. */
const fs=require('node:fs');
const path=require('node:path');
const {transform}=require('lightningcss');
const {PurgeCSS}=require('purgecss');
const cheerio=require('cheerio');
const root=path.resolve(__dirname,'..');
const font=[400,500,600,700,800].map(weight=>`@font-face{font-family:Barlow;font-style:normal;font-weight:${weight};font-display:swap;src:url('fonts/barlow-${weight}-latin-ext.woff2') format('woff2');}`).join('\n');
const minify=css=>transform({filename:'entry.css',code:Buffer.from(css),minify:true}).code;
const iconSafelist={greedy:[/emoji/]};
async function build(){
fs.writeFileSync(path.join(root,'assets/local-fonts.css'),minify(font));
for(const page of ['index','kontakt','usluge','profili','katalog','radovi','o-nama','okolna-sela']){
 const file=path.join(root,page+'.html');
 let html=fs.readFileSync(file,'utf8').replace(/<!-- ENTRY_CRITICAL_START -->[\s\S]*?<!-- ENTRY_CRITICAL_END -->/,'<!-- ENTRY_CRITICAL_START --><!-- ENTRY_CRITICAL_END -->');
 const files=['site.css','architecture.css',...(page==='index'?['architecture-home.css']:[]),'theme.css','premium-ui.css','universal-metal.css','entry-performance.css','screen-fit.css',...(page==='index'?['cinematic.css']:[])];
 const source=font+'\n'+files.map(file=>fs.readFileSync(path.join(root,'assets',file),'utf8')).join('\n');
 const result=await new PurgeCSS().purge({content:[{raw:html,extension:'html'},path.join(root,'assets','*.js')],css:[{raw:source}],safelist:{...iconSafelist,standard:[/^screen-/, /^open$/, /^is-/, /^active$/, /^face$/, /^konf/, /^win-/, /^map-/, /^tb-/, /^back-to-top$/, /^flyer-/, /^day$/, /^night$/],deep:[/^lb$/, /^konf/, /^map/, /^mobile-nav/, ...(page==='kontakt'?[/^inquiry/]:[])]}});
 const code=minify(result[0].css);
 fs.writeFileSync(path.join(root,'assets',page+'-fast.min.css'),code);
 // Extract selectors for the real first-screen markup; keep every responsive rule.
 const $=cheerio.load(html);
 $('head').empty();$('script,footer,.lb,.back-to-top').remove();
 if(page==='index'){
  $('main').children().not('.identity,.arch-hero').remove();
  $('.arch-hero .fph-works').remove();
 }else if(page==='kontakt') $('main').children().not('.page-head,#kontakt-podaci').remove();
 else $('main').children().slice(3).remove();
 const criticalResult=await new PurgeCSS().purge({content:[{raw:$.html(),extension:'html'}],css:[{raw:source}],safelist:{greedy:[/emoji/,/mobile-nav/,/screen-ready/,/screen-stage/],standard:[/^open$/, /^screen-ready$/]}});
 // CSS moves from assets/ into HTML, so its image/font URLs need their original base.
 const critical=minify(criticalResult[0].css.replace(/url\((['"]?)(?!data:|https?:|\/|#)([^)'"\s]+)\1\)/g,(_,quote,url)=>`url(${quote}assets/${url}${quote})`)).toString();
 html=html.replace('<!-- ENTRY_CRITICAL_START --><!-- ENTRY_CRITICAL_END -->','<!-- ENTRY_CRITICAL_START --><style id="entry-critical">'+critical+'</style><!-- ENTRY_CRITICAL_END -->');
 fs.writeFileSync(file,html);
 console.log(page+': '+code.length+' CSS bytes, '+Buffer.byteLength(critical)+' critical inline bytes');
}
}
build().catch(error=>{console.error(error);process.exitCode=1;});
