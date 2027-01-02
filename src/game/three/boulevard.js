import { items, resolve, isStructureActive } from "./layout";
import * as T from "three";

// Geometry is baked by world.batch. Road (14 m) -> raised wide sidewalk
// (x = ±7.0..±8.7) -> unified landscaped frontage rail (x = ±8.95) -> station apron.
export function buildBoulevard(box, mesh, glow) {
  const ivory = 0xfff8e9,
    concrete = 0xe3e0d4,
    curb = 0xb5b8b4,
    trim = 0xa4a69e,
    stone = 0xd6d1c2,
    capStone = 0xe6e1d3,
    iron = 0x223344;
  const slab = (x, y, z, width, length, color) =>
    mesh(new T.PlaneGeometry(width, length).rotateX(-Math.PI / 2), color, x, y, z);
  box(0, -0.004, 0, 14, 0.15, 1280, 0x50545c);
  for (const side of [-1, 1]) {
    // Inner through lane, outer access lane, then the darker paved shoulder.
    slab(side * 4.28, 0.074, 0, 3.28, 1280, 0x545961);
    slab(side * 0.15, 0.085, 0, 0.09, 1280, 0xffbb24);
    for (let j = -175; j < 180; j += 5)
      slab(side * 2.64, 0.085, j, 0.105, 2.4, ivory);
    for (const [start, end] of [[-640, -58], [-45, 45], [58, 640]]) {
      const z = (start + end) / 2, length = end - start;
      slab(side * 5.92, 0.086, z, 0.135, length, ivory);
      // Raised high-contrast sidewalk between the road and the station frontage rail.
      box(side * 7.85, 0.045, z, 1.7, 0.2, length, concrete);
      box(side * 7.08, 0.055, z, 0.16, 0.22, length, curb);
      box(side * 8.66, 0.05, z, 0.12, 0.2, length, trim);
    }
    for (let z = -63; z <= 63; z += 2) {
      if (Math.abs(z) >= 45 && Math.abs(z) <= 58) continue;
      slab(side * 7.85, 0.149, z, 1.62, 0.042, 0xa8aaa2);
    }
    // Subtle stone threshold at the central pedestrian gateway (z = 0).
    box(side * 8.95, 0.035, 0, 0.72, 0.12, 3.4, capStone);
    for (const dir of [-1, 1]) {
      // Dropped curbs and level asphalt apron across both station and service driveways.
      for (const [z, slope] of [[45.5, 1], [57.5, -1]]) {
        const ramp = box(side * 7.85, 0.06, z * dir, 1.7, 0.12, 1, concrete);
        ramp.rotation.x = slope * dir * 0.045;
      }
      box(side * 7.85, -0.025, dir * 51.5, 1.7, 0.2, 11, 0x5c6066);
      // Continuous zebra crosswalk across the driveway (GİRİŞ/ÇIKIŞ paint sits further inside).
      for (let z = 46.6; z <= 56.4; z += 0.82) {
        slab(side * 7.85, 0.105, dir * z, 1.42, 0.36, ivory);
      }
      // Unified landscaped frontage wall + rail from the central gateway (1.8) to each gate (44.8).
      const fencePart = (part, ...args) => {
        const object = part(...args);
        object.userData.frontage = true;
        return object;
      };
      const x = side * 8.95;
      const from = 1.8, to = 44.8, spans = 10, step = (to - from) / spans;
      for (let j = 0; j < spans; j++) {
        const z = dir * (from + (j + 0.5) * step);
        fencePart(box, x, 0.21, z, 0.58, 0.32, step, stone);
        fencePart(box, x, 0.38, z, 0.64, 0.06, step, capStone);
        for (const y of [0.62, 0.92])
          fencePart(box, x, y, z, 0.095, 0.095, step, iron);
      }
      for (let k = 0; k <= spans; k++) {
        const t = dir * (from + k * step);
        const gatewayPillar = k === 0;
        const gateEnd = k === spans;
        if (gatewayPillar) {
          // Flanking stone gateway pillars at z = ±1.8 framing the central pedestrian opening.
          fencePart(box, x, 0.61, t, 0.44, 1.12, 0.44, stone);
          fencePart(box, x, 1.19, t, 0.5, 0.08, 0.5, capStone);
          fencePart(glow, x, 1.31, t, 0.24, 0.16, 0.24, 0xffdfa0);
          fencePart(box, x, 1.42, t, 0.3, 0.06, 0.3, iron);
        } else {
          fencePart(box, x, 0.64, t, 0.18, 0.68, 0.18, iron);
          if (gateEnd || k % 2 === 0) {
            fencePart(glow, x, 1.05, t, 0.2, 0.15, 0.2, 0xffd995);
            fencePart(box, x, 1.15, t, 0.24, 0.055, 0.24, iron);
          }
          if (gateEnd) fencePart(box, x - side * 0.1, 0.68, t, 0.025, 0.14, 0.13, 0xff941e);
        }
      }
      // Fuller inset stone planters with layered foliage & warm floral accents (no extra lights).
      for (const offset of [4.3, 15.05, 25.8, 36.55]) {
        const mid = dir * (from + offset);
        const planterPart = (part, ...args) => {
          fencePart(part, ...args).userData.planterZ = mid;
        };
        planterPart(box, x, 0.39, mid, 0.66, 0.28, 2.9, 0xe5dcc7);
        for (let i = -1; i <= 1; i++) {
          const leaf = new T.IcosahedronGeometry(1, 0);
          leaf.scale(0.42, i ? 0.38 : 0.52, 0.68);
          leaf.rotateY(i * 0.21);
          planterPart(mesh, leaf, i ? 0x3e8f48 : 0x216f4c, x, 0.66, mid + i * 0.82);
          planterPart(
            box,
            x - side * 0.16,
            i ? 0.92 : 1.02,
            mid + i * 0.82,
            0.18,
            0.13,
            0.2,
            i === 0 ? 0xf77a63 : i > 0 ? 0xffb347 : 0xfff0c2,
          );
        }
      }
    }
  }
}

// Preserve layouts whose board or other structures occupy the frontage strip.
// Hide just the intersecting pieces inside the existing opaque and bulb batches.
export function frontageMasks(state) {
  const moves = state?.layout3d?.current.moves ?? {};
  const masks = [];
  for (const id of Object.keys(items)) {
    if (state && !isStructureActive(state, id)) continue;
    const p = resolve(moves, id);
    if (Math.abs(p.x) - p.w <= 9.55) masks.push(p);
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
