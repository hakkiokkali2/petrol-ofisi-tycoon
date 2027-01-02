import * as T from "three";
import { resolve, isStructureActive } from "./layout";
import { SHOPS } from "./sites";
import { level } from "./operations";

// ============================================================================
// Paket 9B.2 — Lightweight Occlusion-Safe 3D Customer Hit-Testing
// - Zero extra per-customer meshes, zero full-scene mesh Raycaster overhead.
// - Tests tight proportional customer AABBs against ray, then checks solid
//   building AABBs so customers behind walls can NEVER be selected.
// - Always returns a fresh primitive snapshot copy (NEVER a pooled reference!).
// ============================================================================

const _box = new T.Box3();
const _center = new T.Vector3();
const _size = new T.Vector3();
const _hitPt = new T.Vector3();

// Copies primitive fields out of a pooled CustomerRuntimeRecord so callers
// never retain mutable frame-reused pool references.
export function copyCustomerSnapshot(rec) {
  if (!rec) return null;
  return {
    id: String(rec.id || ""),
    token: String(rec.token || ""),
    name: String(rec.name || ""),
    profileId: String(rec.profileId || ""),
    profileLabel: String(rec.profileLabel || ""),
    ageGroup: rec.ageGroup || "adult",
    isLeader: Boolean(rec.isLeader),
    groupId: String(rec.groupId || ""),
    groupSize: Number(rec.groupSize) || 1,
    memberIndex: Number(rec.memberIndex) || 0,
    sourceKind: rec.sourceKind || "parking",
    linkedVehicleKey: rec.linkedVehicleKey ?? null,
    vehicleModel: String(rec.vehicleModel || ""),
    vehicleColorHex: Number(rec.vehicleColorHex) || 0,
    plate: String(rec.plate || ""),
    traitLabel: String(rec.traitLabel || ""),
    regularBadge: String(rec.regularBadge || ""),
    rareLabel: String(rec.rareLabel || ""),
    destination: rec.destination ?? null,
    activity: String(rec.activity || ""),
    spentAmount: Number(rec.spentAmount) || 0,
    purchaseSuccess: Boolean(rec.purchaseSuccess),
    fuelLiters: Number(rec.fuelLiters) || 0,
    fuelType: String(rec.fuelType || ""),
    fuelSpentAmount: Number(rec.fuelSpentAmount) || 0,
    carrying: String(rec.carrying || "none"),
    leftItem: String(rec.leftItem || "none"),
    rightItem: String(rec.rightItem || "none"),
    micro: String(rec.micro || "none"),
    benchSlotId: rec.benchSlotId ?? null,
    x: Number(rec.x) || 0,
    y: Number(rec.y) || 0,
    z: Number(rec.z) || 0,
    yaw: Number(rec.yaw) || 0,
    height: Number(rec.height) || 1.72,
  };
}

function rayHitBoxDist(ray, camPos, cx, cy, cz, w, h, d) {
  _center.set(cx, cy, cz);
  _size.set(w, h, d);
  _box.setFromCenterAndSize(_center, _size);
  const hit = ray.intersectBox(_box, _hitPt);
  if (!hit) return Infinity;
  return _hitPt.distanceTo(camPos);
}

// Checks whether any solid active building AABB sits strictly closer to the camera
// along `ray` than `customerDist` (prevents picking customers behind walls).
export function isOccludedByBuilding(
  ray,
  camPos,
  customerDist,
  state,
  moves,
  officeHeight = 4,
  opts = undefined,
) {
  const m = moves || {};
  const eps = 0.15;

  // 1. Core shop buildings (market, highwayCafe, carWash, tireService, evCharger)
  for (const [id, site] of Object.entries(SHOPS)) {
    const visible = state
      ? isStructureActive(state, id, opts)
      : id === "market";
    if (!visible) continue;
    const pl = resolve(m, id);
    const h = id === "market" ? Math.max(site.height, 8.5) : site.height;
    const w = (id === "highwayCafe") !== !!(pl.r % 2) ? 6.9 : site.width;
    const d = (id === "highwayCafe") !== !!(pl.r % 2) ? site.width : 6.9;
    if (rayHitBoxDist(ray, camPos, pl.x, h * 0.5, pl.z, w, h, d) < customerDist - eps) {
      return true;
    }
  }

  // 2. Management office
  if (!state || isStructureActive(state, "office")) {
    const pl = resolve(m, "office");
    const h = Math.max(4, officeHeight || 4);
    if (rayHitBoxDist(ray, camPos, pl.x, h * 0.5, pl.z, 2 * pl.w, h, 2 * pl.h) < customerDist - eps) {
      return true;
    }
  }

  // 3. Fuel depot solid north tank bund & dock building only (keep south delivery apron unoccluded)
  if (!state || isStructureActive(state, "depot")) {
    const pl = resolve(m, "depot");
    const [dx, dz] = pl.point(17, -26 - 4.4);
    const w = pl.r % 2 ? 4.4 : 21.6;
    const d = pl.r % 2 ? 21.6 : 4.4;
    const h = 4.6;
    if (rayHitBoxDist(ray, camPos, dx, h * 0.5, dz, w, h, d) < customerDist - eps) {
      return true;
    }
  }

  // 4. Unlocked tall solid extra buildings (motel, diner, fuelSilo, driverRest, detailGarage)
  const solidSites = ["motel", "diner", "fuelSilo", "driverRest", "detailGarage"];
  for (let i = 0; i < solidSites.length; i++) {
    const id = solidSites[i];
    if (!state || !isStructureActive(state, id, opts)) continue;
    const lv = level(state, id);
    const pl = resolve(m, id);
    const h = id === "motel" ? 4 + 3 * Math.ceil(Math.max(1, lv) / 2) : 4.2;
    if (rayHitBoxDist(ray, camPos, pl.x, h * 0.5, pl.z, 2 * pl.w * 0.9, h, 2 * pl.h * 0.82) < customerDist - eps) {
      return true;
    }
  }

  return false;
}

// Performs tight-capsule AABB hit-testing against currently visible customers only,
// rejecting occluded hits behind buildings and returning a safe snapshot copy.
export function hitTestCustomers(
  ray,
  camPos,
  customers,
  state,
  moves,
  officeHeight = 4,
  opts = undefined,
) {
  if (!customers || customers.length === 0) return null;

  let bestRec = null;
  let bestDist = Infinity;

  for (let i = 0; i < customers.length; i++) {
    const c = customers[i];
    if (!c || !c.id) continue;
    const h = Math.max(1.05, c.height || 1.72);
    const width = c.ageGroup === "child" ? 0.72 : 0.88;
    const d = rayHitBoxDist(
      ray,
      camPos,
      c.x,
      (c.y || 0) + 0.08 + h * 0.5,
      c.z,
      width,
      h + 0.16,
      width,
    );
    if (d < bestDist) {
      bestDist = d;
      bestRec = c;
    }
  }

  if (!bestRec || !Number.isFinite(bestDist)) return null;
  if (isOccludedByBuilding(ray, camPos, bestDist, state, moves, officeHeight, opts)) {
    return null;
  }

  return copyCustomerSnapshot(bestRec);
}
