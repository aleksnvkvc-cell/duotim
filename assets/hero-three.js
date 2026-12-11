const host=document.getElementById('hero-three-view');
const load=document.getElementById('hero-three-load');
const controls=document.getElementById('hero-three-controls');
const message=document.getElementById('hero-three-status');
let started=false;
async function start(){
 if(started)return;started=true;load.disabled=true;message.textContent='Učitavanje 3D prozora…';
 let renderer;
 try{
 const T=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x000000,0);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,50);
 camera.position.set(3.4,1.6,6.6);camera.lookAt(0,0,0);
 scene.add(new T.HemisphereLight(0xffffff,0x687889,3));
 const light=new T.DirectionalLight(0xffffff,4);light.position.set(3,5,5);scene.add(light);
 const rim=new T.DirectionalLight(0xfbb400,2);rim.position.set(-4,1,-2);scene.add(rim);
 const model=new T.Group();scene.add(model);
 const frame=new T.MeshStandardMaterial({color:0xf0f0eb,roughness:.32,metalness:.12});
 const inset=new T.MeshStandardMaterial({color:0x59606a,roughness:.55});
 const glass=new T.MeshPhysicalMaterial({color:0xabc9da,metalness:.15,roughness:.14,transparent:true,opacity:.52,side:T.DoubleSide});
 const metal=new T.MeshStandardMaterial({color:0xd8dce0,metalness:.85,roughness:.22});
 function box(parent,material,w,h,d,x,y,z=0){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
 const w=2.9,h=2.6,t=.13;
 for(const sign of [-1,1]){box(model,frame,t,h,.25,sign*(w-t)/2,0);box(model,frame,w,t,.25,0,sign*(h-t)/2);}
 box(model,frame,.11,h-.2,.24,0,0);
 const leaves=[];
 for(const side of [-1,1]){
 const leaf=new T.Group();leaf.position.set(side*(w/2-t),0,.035);model.add(leaf);
 const lw=w/2-t-.065,lh=h-2*t-.045,cx=-side*lw/2;
 for(const sign of [-1,1]){box(leaf,inset,.065,lh,.1,cx+sign*(lw-.065)/2,0);box(leaf,inset,lw,.065,.1,cx,sign*(lh-.065)/2);box(leaf,frame,.095,lh,.15,cx+sign*(lw-.095)/2,0,.035);box(leaf,frame,lw,.095,.15,cx,sign*(lh-.095)/2,.035);}
 box(leaf,glass,lw-.2,lh-.2,.025,cx,0,.025);
 box(leaf,metal,.04,.22,.06,-side*(lw-.16),-.03,.16);
 for(const y of [-.85,.85])box(model,metal,.06,.17,.1,side*(w/2-t/2),y,.16);
 leaves.push({leaf,side});
 }
 box(model,frame,w+.26,.09,.52,0,-h/2-.05,.1);
 const canvas=renderer.domElement;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Interaktivni ilustrativni 3D model dvokrilnog prozora');
 host.append(canvas);
 function render(){const width=host.clientWidth,height=host.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.zoom=Math.min(1.1,camera.aspect*1.2);camera.updateProjectionMatrix();renderer.render(scene,camera);}
 const resize=new ResizeObserver(render);resize.observe(host);
 let opened=false;
 document.getElementById('hero-three-open').addEventListener('click',event=>{opened=!opened;for(const {leaf,side} of leaves)leaf.rotation.y=opened?side*1.05:0;event.currentTarget.setAttribute('aria-pressed',String(opened));event.currentTarget.textContent=opened?'🪟 Zatvori krila':'🪟 Otvori krila';render();});
 document.getElementById('hero-three-turn').addEventListener('click',()=>{model.rotation.y=(model.rotation.y+.45)%(Math.PI*2);render();});
 let pointer=null;
 canvas.addEventListener('pointerdown',event=>{pointer=event.clientX;canvas.setPointerCapture(event.pointerId);});
 canvas.addEventListener('pointermove',event=>{if(pointer===null)return;model.rotation.y+=(event.clientX-pointer)*.008;pointer=event.clientX;render();});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>pointer=null);
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();canvas.hidden=true;controls.hidden=true;load.hidden=false;load.disabled=true;message.textContent='3D prikaz je zaustavljen. Pogledajte modele u katalogu.';});
 window.addEventListener('pagehide',()=>{resize.disconnect();model.traverse(item=>item.geometry?.dispose());for(const material of [frame,inset,glass,metal])material.dispose();renderer.dispose();},{once:true});
 host.classList.add('is-ready');load.hidden=true;controls.hidden=false;message.textContent='Prevucite za rotaciju ili koristite dugmad.';render();
 }catch(error){renderer?.dispose();host.querySelector('canvas')?.remove();load.disabled=false;started=false;message.textContent='3D trenutno nije dostupan. Možete pokušati ponovo ili pogledati katalog.';}
}
load.addEventListener('click',start);
if(!navigator.connection?.saveData&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();start();}},{rootMargin:'150px',threshold:0});observer.observe(host);
}
