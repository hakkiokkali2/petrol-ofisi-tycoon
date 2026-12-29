import {items,resolve,validatePlan,slots,laneId} from "./layout";
import {network} from "./network.js";
export function placement(id,x,z,r){
 const [, , ,w,h]=items[id];
 const snap=(a,n)=>Math.round((a-n)/2)*2+n;
 return [snap(x,r%2?h:w),snap(z,r%2?w:h),r];
}
export function tintGroup(root,color){
 const originals=[],copies=new Map();
 function clone(m){
 if(!copies.has(m)){
 const c=m.clone();
 // Subtle body tint keeps building details crisp while preserving emissive status cues.
 if(c.color)c.color.lerp(c.color.clone().setHex(color),.38);
 if(c.emissive){c.emissive.setHex(color);c.emissiveIntensity=.24}
 copies.set(m,c)
 }
 return copies.get(m)
 }
 root?.traverseVisible(o=>{
 if(!o.isMesh)return;
 originals.push([o,o.material]);
 o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
 });
 return ()=>{for(const [o,m] of originals)o.material=m;for(const c of copies.values())c.dispose()}
}
export function checkDraft(s,m){
 const error=validatePlan(m,s);
 if(error)return {error};
 const parcels=Object.keys(items).filter(id=>!slots[id]||s.decorations[id]).map(id=>resolve(m,id));
 const net=network(m,0,s);
 if(net.error)return {error:net.error};
 // The nearest routable grid cell must not jump across a neighbour at the door.
 const pairs=[...net.lanes.map((v,i)=>[laneId(i),v]),...Object.entries(net.shops),...Object.entries(net.extra),...Object.values(net.depot).map(v=>["depot",v])];
 if(s.upgrades.parkingLot){
 const lot=resolve(m,"parkingLot");
 for(let lane=0;lane<s.upgrades.pumps;lane++){
 if(resolve(m,laneId(lane)).x*lot.x<0)continue;
 net.parking({lane,slot:0});
 if(s.investments.dualSideFueling)net.parking({lane:lane+6,slot:0});
 if(net.error)return {error:net.error,hit:lot};
 }
 for(let n=0;n<Math.min(6,1+s.upgrades.parkingLot);n++)for(const approach of [10,22]){
 const [x,z]=lot.point(23.4+n*2.64,approach);
 const hit=parcels.find(q=>q.id!=="parkingLot"&&(m[q.id]||m.parkingLot)&&Math.abs(x-q.x)<q.w+1&&Math.abs(z-q.z)<q.h+1);
 if(hit)return {error:hit.name+" otopark yolunu kapatıyor",hit}
 }
 }
 for(const [id,pair] of pairs){
 const p=resolve(m,id);
 const nearby=parcels.filter(q=>q.id!==id&&(m[id]||m[q.id])&&!slots[q.id]);
 for(const phase of ["arrival","exit"]){
 const curve=pair[phase],inbound=phase==="arrival";
 const points=curve.points;
 // Include the link from the road grid to the service stop and the full walking path.
 const edge=inbound?points.slice(-3):points.slice(0,3);
 const margin=pair.walk ? .35 : (id==="freight"||id==="depot") ? 1.3 : 1;
 for(let i=1;i<edge.length;i++){
 const a=edge[i-1],b=edge[i];
 const steps=Math.max(1,Math.ceil(a.distanceTo(b)*2));
 for(let j=0;j<=steps;j++){
 const x=a.x+(b.x-a.x)*j/steps,z=a.z+(b.z-a.z)*j/steps;
 for(const q of nearby){
 if(Math.abs(x-q.x)<q.w+margin&&Math.abs(z-q.z)<q.h+margin)
 return {error:q.name+" · "+p.name+(inbound?" girişi kapalı":" çıkışı kapalı"),hit:q}
 }
 }
 }
 }
 }
 return {error:"",net}
}
