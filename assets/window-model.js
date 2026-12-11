import {roundedBox} from './three-realism.js?v=1';
export function createWindowModel(T){
 const model=new T.Group();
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

return {model,dispose(){model.traverse(item=>item.geometry?.dispose());[frame,inset,glass,metal].forEach(m=>m.dispose());}};
}
