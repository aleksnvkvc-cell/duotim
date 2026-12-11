const host=document.getElementById('xr-stage'),status=document.getElementById('xr-status');
const buttons=[document.getElementById('xr-ar'),document.getElementById('xr-vr')];
(async()=>{
let renderer;
try{
 const T=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
 const [{createWindowModel},{setupRealism}]=await Promise.all([import('./window-model.js?v=1'),import('./three-realism.js?v=1')]);
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0,0);renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.1,30);camera.position.set(3,1,7);camera.lookAt(0,0,0);
 const cleanup=setupRealism(T,renderer,scene);const {model,dispose}=createWindowModel(T);scene.add(model);model.rotation.y=-.2;
 const canvas=renderer.domElement;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Probni prostorni prikaz prozora');host.append(canvas);document.getElementById('xr-fallback').hidden=true;
 const render=()=>renderer.render(scene,camera);
 function size(){if(renderer.xr.isPresenting)return;renderer.setSize(host.clientWidth,host.clientHeight,false);camera.aspect=host.clientWidth/host.clientHeight;camera.zoom=Math.min(1,camera.aspect);camera.updateProjectionMatrix();render();}
 const resize=new ResizeObserver(size);resize.observe(host);size();
 let pointer=null;canvas.addEventListener('pointerdown',e=>{pointer=e.clientX;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(pointer===null||renderer.xr.isPresenting)return;model.rotation.y+=(e.clientX-pointer)*.006;pointer=e.clientX;render();});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>pointer=null);
 const modes=['immersive-ar','immersive-vr'];let session=null;
 const supported=await Promise.all(modes.map(async mode=>{try{return !!navigator.xr&&await navigator.xr.isSessionSupported(mode);}catch{return false;}}));
 status.textContent=supported.some(Boolean)?'Izaberite dostupan AR ili VR prikaz. Sesija se pokreće tek nakon vašeg klika.':'AR / VR nije dostupan u ovom pregledniku ili na ovom uređaju. Možete pregledati 3D model.';
 buttons.forEach((button,i)=>{button.disabled=!supported[i];button.addEventListener('click',async()=>{
  if(session)return;
  buttons.forEach(b=>b.disabled=true);
  try{
   // Request synchronously from the user gesture; never request a session on load.
   session=await navigator.xr.requestSession(modes[i],{requiredFeatures:['local']});
   camera.position.set(0,0,0);camera.rotation.set(0,0,0);
   model.position.set(0,-.15,-2.2);model.scale.setScalar(.45);model.rotation.set(0,0,0);
   session.addEventListener('end',()=>{session=null;renderer.setAnimationLoop(null);model.position.set(0,0,0);model.scale.setScalar(1);model.rotation.y=-.2;camera.position.set(3,1,7);camera.lookAt(0,0,0);buttons.forEach((b,j)=>b.disabled=!supported[j]);status.textContent='Sesija je završena. Ponovo ste u 3D pregledu.';size();},{once:true});
   await renderer.xr.setSession(session);renderer.setAnimationLoop(render);status.textContent='AR / VR sesija je aktivna.';
  }catch(error){if(session){await session.end().catch(()=>{});session=null;}buttons.forEach((b,j)=>b.disabled=!supported[j]);status.textContent='Sesija nije pokrenuta. Proverite podršku i dozvole uređaja; 3D pregled ostaje dostupan.';size();}
 });});
 window.addEventListener('pagehide',()=>{session?.end().catch(()=>{});renderer.setAnimationLoop(null);resize.disconnect();dispose();cleanup();renderer.dispose();},{once:true});
}catch(error){renderer?.dispose();host.querySelector('canvas')?.remove();document.getElementById('xr-fallback').hidden=false;status.textContent='3D / AR / VR prikaz nije dostupan. Fotografija i kontakt su dostupni.';}
})();
