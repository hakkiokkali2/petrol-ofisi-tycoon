import { items, resolve, isStructureActive } from "./layout";
import * as T from "three";

// Geometry is baked by world.batch. The two outer metres are shoulders;
// the logical 6 m lot boundary, vehicle paths and editor grid stay untouched.
export function buildBoulevard(box, mesh, glow) {
  const ivory = 0xfff8e9, concrete = 0xd1cfc3, iron = 0x233445;
  const slab = (x, y, z, width, length, color) =>
    mesh(new T.PlaneGeometry(width, length).rotateX(-Math.PI / 2), color, x, y, z);
  box(0, -0.004, 0, 14, 0.15, 1280, 0x50545c);
  for (const side of [-1, 1]) {
    // Inner through lane, outer access lane, then the darker paved shoulder.
    slab(side * 4.28, 0.074, 0, 3.28, 1280, 0x545961);
    slab(side * 0.15, 0.085, 0, 0.09, 1280, 0xffbb24);
    for (let j = -175; j < 180; j += 5)
      slab(side * 2.64, 0.085, j, 0.105, 2.4, ivory);
    for (const [start, end] of [[-640,-58],[-45,45],[58,640]]) {
      const z = (start + end) / 2, length = end - start;
      slab(side * 5.92, 0.086, z, 0.135, length, ivory);
      box(side * 7.8, 0.01, z, 1.3, 0.2, length, concrete);
      box(side * 7.075, 0.015, z, 0.15, 0.23, length, 0x8b9292);
      box(side * 8.5, 0.012, z, 0.1, 0.2, length, 0xa5a69f);
    }
    for (let z = -63; z <= 63; z += 2) {
      if (Math.abs(z) >= 45 && Math.abs(z) <= 58) continue;
      slab(side * 7.8, 0.114, z, 1.28, 0.038, 0x9a9c97);
    }
    for (const dir of [-1, 1]) {
      // Shallow dropped curbs at both station and service driveways.
      for (const [z, slope] of [[45.5, 1], [57.5, -1]]) {
        const ramp = box(side * 7.775, 0.041, z * dir, 1.55, 0.1, 1, concrete);
        ramp.rotation.x = slope * dir * 0.038;
      }
      box(side * 7.775, -0.03, dir * 51.5, 1.55, 0.2, 11, 0x60646a);
      // Break around the existing GİRİŞ/ÇIKIŞ lettering, rather than painting over it.
      for (let z = 46.35; z < 57; z += 0.72) {
        if (Math.abs(z - 50) < 1.95) continue;
        slab(side * 7.8, 0.093, dir * z, 1.24, 0.32, ivory);
      }
      // Low rail sections flank the three pedestrian openings at 0 and ±25.
      const fencePart = (part, ...args) => {
        const object = part(...args);
        object.userData.frontage = true;
        return object;
      };
      for (const [from,to] of [[5.5,21.5],[28.5,44.5]]) {
        const x = side * 6.87;
        for (let j = 0; j < 4; j++) {
          const z = dir * (from + 2 + j * 4);
          fencePart(box, x, 0.165, z, 0.46, 0.19, 4, 0xc7c5b9);
          for (const y of [0.405,0.654])
            fencePart(box, x, y, z, 0.083, 0.084, 4, iron);
        }
        for (let k = 0; k <= 4; k++) {
          const t = dir * (from + k * 4);
          const end = k === 0 || k === 4;
          fencePart(box, x, 0.464, t, 0.148, 0.45, 0.155, iron);
          if (end || k === 2) {
            fencePart(glow, x, 0.743, t, 0.17, 0.13, 0.185, 0xffd995);
            fencePart(box, x, 0.83, t, 0.19, 0.05, 0.2, iron);
          }
          if (end) fencePart(box, x - side * 0.08, 0.56, t, 0.02, 0.117, 0.105, 0xff941e);
        }
        // Faceted foliage in inset stone troughs. No lights or textures per planter.
        for (const offset of [2,14]) {
          const mid = dir * (from + offset);
          const planterPart = (part, ...args) => {
            fencePart(part, ...args).userData.planterZ = mid;
          };
          planterPart(box, x, 0.315, mid, 0.52, 0.21, 2.42, 0xe0d6bf);
          for (let i = -1; i <= 1; i++) {
            const leaf = new T.IcosahedronGeometry(1, 0);
            leaf.scale(0.335, i ? 0.31 : 0.43, 0.57);
            leaf.rotateY(i * 0.19);
            planterPart(mesh, leaf, i ? 0x4b984b : 0x237751, x, 0.53, mid + i * 0.69);
            planterPart(box, x - side * 0.14, i ? 0.755 : 0.84, mid + i * 0.69, 0.145, 0.11, 0.17,
              i ? 0xffad45 : 0xf77a63);
          }
        }
      }
    }
  }
}

// Preserve old layouts whose board or other structures occupy the new shoulder.
// Hide just the intersecting pieces inside the existing opaque and bulb batches.
export function frontageMasks(state) {
  const moves = state?.layout3d?.current.moves ?? {};
  const masks = [];
  for (const id of Object.keys(items)) {
    if (state && !isStructureActive(state, id)) continue;
    const p = resolve(moves, id);
    if (Math.abs(p.x) - p.w <= 7.4) masks.push(p);
  }
  return masks;
}

export function bindFrontage(geometry, parts) {
  const index = geometry.index;
  const original = index.array.slice();
  return masks => {
    let changed = false;
    for (const piece of parts) {
      const hidden = masks.some(p => p.x * piece.x > 0 &&
        Math.abs(p.z - piece.z) <= p.h + piece.radius + 0.25);
      if (piece.hidden === hidden) continue;
      piece.hidden = hidden;
      if (hidden) index.array.fill(0, piece.start, piece.end);
      else index.array.set(original.subarray(piece.start, piece.end), piece.start);
      changed = true;
    }
    if (changed) index.needsUpdate = true;
    return changed;
  };
}
