const host=document.getElementById('hero-three-view');

let started=false;
async function start(){
 if(started)return;started=true;
 let renderer;
 try{
 const T=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x000000,0);
 const {setupRealism,roundedBox}=await import('./three-realism.js?v=1');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,50);
 camera.position.set(3.4,1.6,6.6);camera.lookAt(0,0,0);
 const disposeStudio=setupRealism(T,renderer,scene);
 const model=new T.Group();scene.add(model);
 const frame=new T.MeshStandardMaterial({color:0xf0f0eb,roughness:.27,metalness:0,envMapIntensity:.65});
 const inset=new T.MeshStandardMaterial({color:0x59606a,roughness:.55});
 const glass=new T.MeshPhysicalMaterial({color:0xe6f3f7,metalness:0,roughness:.055,transmission:.88,thickness:.045,ior:1.5,envMapIntensity:1.3,clearcoat:1,clearcoatRoughness:.06,side:T.DoubleSide});
 const metal=new T.MeshStandardMaterial({color:0xd8dce0,metalness:.85,roughness:.22});
 function box(parent,material,w,h,d,x,y,z=0){const mesh=new T.Mesh(roundedBox(T,w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=material!==glass;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 const w=2.9,h=2.6,t=.13;
 for(const sign of [-1,1]){box(model,frame,t,h,.25,sign*(w-t)/2,0);box(model,frame,w,t,.25,0,sign*(h-t)/2);}
 box(model,frame,.11,h-.2,.24,0,0);
 const leaves=[];
 for(const side of [-1,1]){
 const leaf=new T.Group();leaf.position.set(side*(w/2-t),0,.035);model.add(leaf);
 const lw=w/2-t-.065,lh=h-2*t-.045,cx=-side*lw/2;
 for(const sign of [-1,1]){box(leaf,inset,.065,lh,.1,cx+sign*(lw-.065)/2,0);box(leaf,inset,lw,.065,.1,cx,sign*(lh-.065)/2);box(leaf,frame,.095,lh,.15,cx+sign*(lw-.095)/2,0,.035);box(leaf,frame,lw,.095,.15,cx,sign*(lh-.095)/2,.035);}
 box(leaf,glass,lw-.2,lh-.2,.018,cx,0,.035);
 box(leaf,glass,lw-.2,lh-.2,.018,cx,0,-.035);
 for(const sign of [-1,1]){box(leaf,inset,.018,lh-.17,.05,cx+sign*(lw-.18)/2,0,.045);box(leaf,inset,lw-.17,.018,.05,cx,sign*(lh-.18)/2,.045);}
 const handleX=-side*(lw-.16);
 box(leaf,metal,.075,.18,.035,handleX,0,.16);
 box(leaf,metal,.035,.035,.10,handleX,-.025,.21);
 box(leaf,metal,.04,.19,.045,handleX,-.105,.27);

 for(const y of [-.85,.85])box(model,metal,.06,.17,.1,side*(w/2-t/2),y,.16);
 leaves.push({leaf,side});
 }
 box(model,frame,w+.26,.09,.52,0,-h/2-.05,.1);
 const canvas=renderer.domElement;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Interaktivni ilustrativni 3D model dvokrilnog prozora');
 host.append(canvas);
 function render(){const width=host.clientWidth,height=host.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.zoom=Math.min(1.1,camera.aspect*1.2);camera.updateProjectionMatrix();renderer.render(scene,camera);}
 const resize=new ResizeObserver(render);resize.observe(host);
 model.rotation.y=-.12;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let queued=false;
 function updatePose(){queued=false;if(reduce.matches||document.hidden)return;const rect=host.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight)return;model.rotation.y=-.12+Math.max(-1,Math.min(1,(innerHeight/2-rect.top-rect.height/2)/innerHeight))*.2;render();}
 function onScroll(){if(!queued){queued=true;requestAnimationFrame(updatePose);}}
 window.addEventListener('scroll',onScroll,{passive:true});
 canvas.setAttribute('aria-hidden','true');
 window.addEventListener('pagehide',()=>{resize.disconnect();window.removeEventListener('scroll',onScroll);model.traverse(item=>item.geometry?.dispose());for(const material of [frame,inset,glass,metal])material.dispose();disposeStudio();renderer.dispose();},{once:true});
 host.classList.add('is-ready');render();
 }catch(error){renderer?.dispose();host.querySelector('canvas')?.remove();started=false;}
}
if(!navigator.connection?.saveData){
 const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();start();}},{rootMargin:'150px',threshold:0});observer.observe(host);
}
