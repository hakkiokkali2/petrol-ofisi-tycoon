import * as T from "three";
import {items,resolve,slots,gate} from "./layout";
import {landscape} from "./environment.js";
import {tintGroup} from "./placement.js";

// One reusable buffer for cell borders, footprints, access arrows and routes.
export function editLayer({scene,move,paint,fixed,labels,cam,cv,state,renderer,invalidate}){
 const group=new T.Group();
 group.visible=false;scene.add(group);
 const geo=new T.BufferGeometry();
 const coords=new T.BufferAttribute(new Float32Array(24000),3),colors=new T.BufferAttribute(new Float32Array(24000),3);
 geo.setAttribute("position",coords);geo.setAttribute("color",colors);
 const lines=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.91,depthWrite:false}));
 lines.frustumCulled=false;group.add(lines);
 function tile(color){
 const o=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color,transparent:true,opacity:.33,depthWrite:false,side:T.DoubleSide}));
 o.rotation.x=-Math.PI/2;group.add(o);return o
 }
 const area=tile(0xffffff),blocked=tile(0xff483e);
 let n=0,restore,selected,lastColor,paintKey,gridCount=0;
 const color=new T.Color();
 function line(x,z,u,v,c,y=.135){
 color.setHex(c);
 for(const [a,b] of [[x,z],[u,v]]){
 coords.setXYZ(n,a,y,b);colors.setXYZ(n++,color.r,color.g,color.b)
 }
 }
 function outline(p,c){
 const {x,z,w,h}=p;
 for(const d of [-1,1]){
 line(x-w,z+d*h,x+w,z+d*h,c);
 line(x+d*w,z-h,x+d*w,z+h,c)
 }
 }
 function grid(){
 n=0;
 for(const d of [-1,1]){
 const max=d<0?52:42;
 for(let x=6;x<=56;x+=2)line(d*x,-max,d*x,max,0x728583,.092);
 for(let z=-max;z<=max;z+=2)line(6*d,z,56*d,z,0x728583,.092);
 }
 for(const d of [-1,1]){
 const limit=d<0?48:38;
 for(const side of [-1,1])line(6*d,limit*side,56*d,limit*side,0xf6af52);
 for(const entry of [false,true]){
 const [x,z]=gate(d,entry);
 outline({x,z,w:2,h:2},entry?0x16cf86:0xff9030);
 }
 }
 if(!state.eastWingUnlocked)for(let x=38;x<=56;x+=2)line(x,-38,x,38,0xba6656);
 if(!state.rearLandUnlocked)for(let z=-48;z<=-34;z+=2)line(-56,z,-6,z,0xba6656);
 gridCount=n
 }
 function route(curve,c){
 const pts=curve.getSpacedPoints(60);
 for(let j=1;j<pts.length;j++){
 const {x,z}=pts[j-1],b=pts[j];
 line(x,z,b.x,b.z,c,.18);
 if(j%10===5){
 const a=Math.atan2(b.z-z,b.x-x);
 for(const h of [-.53,.53])line(b.x,b.z,b.x-Math.cos(a+h)*1.25,b.z-Math.sin(a+h)*1.25,c,.18)
 }
 }
 }
 function fill(o,p){
 o.position.set(p.x,.107,p.z);o.scale.set(p.w*2,p.h*2,1)
 }
 function show(draft,id,result,active){
 const c=result.error?0xef4338:result.net?0x18ce81:0xffb837;
 const m=draft.moves,p=resolve(m,id);
 if(!group.visible)grid();
 group.visible=true;n=gridCount;
 for(const k of Object.keys(items)){
 if(slots[k]&&!active(k))continue;
 outline(resolve(m,k),k===id?c:active(k)?0xf9faf0:0x885947)
 }
 fill(area,p);area.material.color.setHex(c);
 blocked.visible=!!result.hit;
 if(result.hit){
 fill(blocked,result.hit);
 outline(result.hit,0xff2518);
 }
 const [,, ,w,h]=items[id],depth=id==="highwayCafe"?w:h;
 const facing=p.angle+(id==="highwayCafe"?-Math.PI/2:0);
 const x=p.x+Math.sin(facing)*depth,z=p.z+Math.cos(facing)*depth;
 for(const angle of [-.65,.65])line(x,z,x-Math.sin(facing+angle)*1.6,z-Math.cos(facing+angle)*1.6,c,.23);
 const net=result.net;
 if(net){
 const pair=net.shops[id]??net.extra[id]??net.lanes[id==="freight"?12:id.startsWith("pump")?+id[4]:-1]??(id==="depot"?net.depot.fuel:null);
 const routes=pair?[pair]:[];
 if(id==="depot")routes.push(net.depot.supply);
 if(id.startsWith("pump")&&state.investments.dualSideFueling)routes.push(net.lanes[6+Number(id[4])]);
 if(id==="parkingLot"){
 const lane=net.lanes.findIndex((_,i)=>i<state.upgrades.pumps&&resolve(m,"pump"+i).x*p.x>0);
 if(lane>=0)routes.push(net.parking({lane,slot:0}));
 }
 for(const path of routes){route(path.arrival,0x008a65);route(path.exit,0xf57c19)}
 }
 geo.setDrawRange(0,n);coords.needsUpdate=colors.needsUpdate=true;
 if(selected!==id||lastColor!==c){
 restore?.();restore=tintGroup(move.roots[id],c);selected=id;lastColor=c
 }
 move(m);
 const key=JSON.stringify(draft.paint);
 if(key!==paintKey){paint(draft.paint);paintKey=key}
 landscape(fixed,{...state,layout3d:{current:draft}},labels,id,c);
 renderer.shadowMap.needsUpdate=true;invalidate()
 }
 function hide(){
 group.visible=false;restore?.();restore=selected=lastColor=paintKey=undefined;
 const saved=state.layout3d?.current;
 move(saved?.moves??{});paint(saved?.paint??{});landscape(fixed,state,labels);
 renderer.shadowMap.needsUpdate=true;invalidate()
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.04);
 function project(e){
 const rect=cv.getBoundingClientRect();cam.updateMatrixWorld();
 ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),cam);
 return ray.ray.intersectPlane(plane,new T.Vector3())
 }
 function pick(e,m,active){
 const point=project(e);let hit,min=Infinity;
 scene.updateMatrixWorld();
 for(const id of Object.keys(items)){
 if(!active(id))continue;
 const p=resolve(m,id),root=move.roots[id];
 if(root){
 const face=ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
 if(face&&face.distance<min){hit=id;min=face.distance}
 }else{
 const size=new T.Vector3(2*p.w,id==="motel"?12:slots[id]?2:4,2*p.h);
 const near=ray.ray.intersectBox(new T.Box3().setFromCenterAndSize(new T.Vector3(p.x,size.y/2,p.z),size),new T.Vector3());
 if(near&&near.distanceTo(ray.ray.origin)<min){hit=id;min=near.distanceTo(ray.ray.origin)}
 }
 if(!hit&&Math.abs(point.x-p.x)<=p.w&&Math.abs(point.z-p.z)<=p.h)hit=id
 }
 return hit
 }
 return {show,hide,project,pick,cv}
}
