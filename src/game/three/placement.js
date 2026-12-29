import {
  items,
  resolve,
  validatePlan,
  slots,
  laneId,
  getOccupiedParcels,
  isStructureActive,
} from "./layout";
import { hasOwnershipOverride } from "./ownership";
import { network } from "./network.js";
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
export function ghostGroup(root,color,opacity=0.72){
 const originals=[],copies=new Map();
 function clone(m){
  if(!copies.has(m)){
   const c=m.clone();
   if(c.color)c.color.lerp(c.color.clone().setHex(color),.42);
   if(c.emissive){c.emissive.setHex(color);c.emissiveIntensity=.2}
   c.transparent=true;
   c.opacity=Math.min(typeof c.opacity==="number"?c.opacity:1,opacity);
   copies.set(m,c);
  }
  return copies.get(m);
 }
 root?.traverseVisible(o=>{
  if(!o.isMesh)return;
  originals.push([o,o.material]);
  o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
 });
 return ()=>{for(const [o,m] of originals)o.material=m;for(const c of copies.values())c.dispose()};
}
// Keep the lot buildable for players planning a future expansion.
export function parkingWarning(state, moves, opts, net) {
  if (!isStructureActive(state, "parkingLot", opts)) return "";
  const lot = resolve(moves, "parkingLot");
  for (let lane = 0; lane < 6; lane++) {
    const id = laneId(lane);
    if (!isStructureActive(state, id, opts) || resolve(moves, id).x * lot.x < 0) continue;
    if (!net) return "";
    const pair = net.parking({ lane, slot: 0 });
    if (!pair.arrival.routeMeta?.blocked && !pair.exit.routeMeta?.blocked) return "";
  }
  return "Bu tarafta otoparka ulaşabilen bir pompa yok. Buraya pompa kurana kadar otopark yakıt müşterisi alamayacak.";
}

export function checkDraft(s, m, opts) {
  const error = validatePlan(m, s, undefined, opts);
  if (error) return { error };
  const parcels = getOccupiedParcels(s, m, opts);
  const net = network(m, 0, s, opts);
  if (net.error) return { error: net.error };
  const activeLane = (i) => {
    const id = laneId(i);
    if (!isStructureActive(s, id, opts)) return false;
    if (i >= 6 && i < 12 && !s?.investments?.dualSideFueling) return false;
    return true;
  };
  // The nearest routable grid cell must not jump across a neighbour at the door.
  const pairs = [
    ...net.lanes
      .map((v, i) => (activeLane(i) ? [laneId(i), v] : null))
      .filter(Boolean),
    ...Object.entries(net.shops).filter(([id]) => isStructureActive(s, id, opts)),
    ...Object.entries(net.extra).filter(([id]) => isStructureActive(s, id, opts)),
    ...Object.values(net.depot).map((v) => ["depot", v]),
  ];
  const parkingActive = isStructureActive(s, "parkingLot", opts);
  const parkingCandidate = hasOwnershipOverride("parkingLot", opts);
  if (parkingActive) {
    const lot = resolve(m, "parkingLot");
    for (let lane = 0; lane < 6; lane++) {
      if (!isStructureActive(s, laneId(lane), opts)) continue;
      if (resolve(m, laneId(lane)).x * lot.x < 0) continue;
      net.parking({ lane, slot: 0 });
      if (s?.investments?.dualSideFueling) net.parking({ lane: lane + 6, slot: 0 });
      if (net.error) return { error: net.error, hit: lot };
    }
    const lotLevel = Math.max(1, s?.upgrades?.parkingLot ?? 0);
    for (let n = 0; n < Math.min(6, 1 + lotLevel); n++) {
      for (const approach of [10, 22]) {
        const [x, z] = lot.point(23.4 + n * 2.64, approach);
        const hit = parcels.find(
          (q) =>
            q.id !== "parkingLot" &&
            (m[q.id] || m.parkingLot || parkingCandidate || hasOwnershipOverride(q.id, opts)) &&
            Math.abs(x - q.x) < q.w + 1 &&
            Math.abs(z - q.z) < q.h + 1,
        );
        if (hit) return { error: hit.name + " otopark yolunu kapatıyor", hit };
      }
    }
  }
  for (const [id, pair] of pairs) {
    if (!pair || pair.inactive) continue;
    const p = resolve(m, id);
    const idCandidate = hasOwnershipOverride(id, opts);
    const nearby = parcels.filter(
      (q) =>
        q.id !== id &&
        (m[id] || m[q.id] || idCandidate || hasOwnershipOverride(q.id, opts)) &&
        !slots[q.id],
    );
    for (const phase of ["arrival", "exit"]) {
      const curve = pair[phase],
        inbound = phase === "arrival";
      const points = curve.points;
      // Include the link from the road grid to the service stop and the full walking path.
      const edge = inbound ? points.slice(-3) : points.slice(0, 3);
      const margin = pair.walk ? 0.35 : id === "freight" || id === "depot" ? 1.3 : 1;
      for (let i = 1; i < edge.length; i++) {
        const a = edge[i - 1],
          b = edge[i];
        const steps = Math.max(1, Math.ceil(a.distanceTo(b) * 2));
        for (let j = 0; j <= steps; j++) {
          const x = a.x + ((b.x - a.x) * j) / steps,
            z = a.z + ((b.z - a.z) * j) / steps;
          for (const q of nearby) {
            if (Math.abs(x - q.x) < q.w + margin && Math.abs(z - q.z) < q.h + margin)
              return {
                error: q.name + " · " + p.name + (inbound ? " girişi kapalı" : " çıkışı kapalı"),
                hit: q,
              };
          }
        }
      }
    }
  }
  return { error: "", net };
}
