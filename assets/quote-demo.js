(()=>{'use strict';
const form=document.getElementById('quote-demo-form');if(!form)return;
const preview=document.getElementById('quote-demo-text');
const status=document.getElementById('quote-demo-status');
function update(){
const fields=form.elements;
preview.textContent=`Poštovani, zainteresovan/a sam za ${fields.product.value}.\nDimenzije: ${fields.width.value || '—'} × ${fields.height.value || '—'} cm.\nBoja: ${fields.color.value}.\nMolim vas za dogovor oko merenja i ponude.\nMesto ugradnje: [unesite mesto]\nIme i telefon: [unesite podatke]`;
status.textContent='';
}
form.addEventListener('input',update);form.addEventListener('change',update);
form.addEventListener('submit',event=>{event.preventDefault();update();status.textContent='✓ Simulacija završena. Poruka nije poslata. Za stvarni upit otvorite ceo konfigurator.';});
update();
})();