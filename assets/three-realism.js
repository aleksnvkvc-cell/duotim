/* Shared studio lighting and bevelled product geometry for Three.js viewers. */
export function roundedBox(T,w,h,d){
 const radius=Math.min(w,h,d)*.12;
 const shape=new T.Shape(),x=-w/2,y=-h/2;
 shape.moveTo(x+radius,y);shape.lineTo(x+w-radius,y);shape.quadraticCurveTo(x+w,y,x+w,y+radius);shape.lineTo(x+w,y+h-radius);shape.quadraticCurveTo(x+w,y+h,x+w-radius,y+h);shape.lineTo(x+radius,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-radius);shape.lineTo(x,y+radius);shape.quadraticCurveTo(x,y,x+radius,y);
 const geometry=new T.ExtrudeGeometry(shape,{depth:Math.max(.001,d-2*radius),bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:radius*.45,bevelThickness:radius,curveSegments:3});
 geometry.translate(0,0,-d/2+radius);return geometry;
}
export function setupRealism(T,renderer,scene,{groundY=-1.48}={}){
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const studio=new T.Scene();studio.background=new T.Color(0x9ba5ae);
 const panels=[];
 function panel(color,intensity,w,h,x,y,z,rx=0,ry=0){const material=new T.MeshBasicMaterial({color,side:T.DoubleSide});material.color.multiplyScalar(intensity);const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);studio.add(mesh);panels.push(mesh);}
 panel(0xffffff,5,5,3,-3,3,4,0,.5);panel(0xd9e9ff,3,2,5,4,2,1,0,-.9);panel(0xffffff,4,6,3,0,5,0,Math.PI/2);panel(0x343b42,1,9,6,0,0,-4);
 const pmrem=new T.PMREMGenerator(renderer);const environment=pmrem.fromScene(studio,.08, .1,30);scene.environment=environment.texture;
 panels.forEach(mesh=>{mesh.geometry.dispose();mesh.material.dispose();});pmrem.dispose();
 const ambient=new T.HemisphereLight(0xeaf2ff,0x41464d,1.4);scene.add(ambient);
 const key=new T.DirectionalLight(0xfff6e8,3.2);key.position.set(-3,5,6);key.castShadow=true;key.shadow.mapSize.set(512,512);key.shadow.camera.left=-4;key.shadow.camera.right=4;key.shadow.camera.top=4;key.shadow.camera.bottom=-4;key.shadow.normalBias=.025;key.shadow.bias=-.0003;key.shadow.radius=3;scene.add(key);
 const fill=new T.DirectionalLight(0xc9dcff,1.5);fill.position.set(4,1,-3);scene.add(fill);
 const ground=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({color:0x000000,opacity:.22}));ground.rotation.x=-Math.PI/2;ground.position.y=groundY;ground.receiveShadow=true;scene.add(ground);
 return ()=>{environment.dispose();key.shadow.map?.dispose();ground.geometry.dispose();ground.material.dispose();};
}
