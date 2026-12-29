import * as T from "three";
import { gate, items, laneId, resolve, slots, transform } from "./layout";
import { LANES, SHOPS } from "./sites";
import { level, places } from "./operations";

// ============================================================================
// Network-Driven Ground Corridors, Concrete Aprons, Pedestrian Plazas & Markings
// Strict Y-layer discipline (zero Z-fighting):
//   0.040 : Base ground (grounds.js)
//   0.066 : Unified asphalt driving corridors
//   0.068 : Light concrete service aprons
//   0.070 : Warm light-concrete pedestrian plazas
//   0.071 : Subtle concrete expansion joints & corridor curb trim (0.072)
//   0.078 : Car wash drainage & low-contrast wet track
//   0.085 : Road markings (stop lines, sparse arrows, crosswalks, service borders)
// ============================================================================

const COL_ASPHALT = 0x5c6168;
const COL_ASPHALT_ALT = 0x575c63;
const COL_APRON = 0xdad4c7;
const COL_PLAZA = 0xe4dac6;
const COL_JOINT = 0xc3bdb0;
const COL_CURB = 0xd6d1c3;
const COL_WET = 0x88939b;
const COL_DRAIN = 0x3b4248;
const COL_WHITE = 0xf4efe1;
const COL_YELLOW = 0xe6c156;

const _col = new T.Color();
const _v = new T.Vector3();
const _t = new T.Vector3();

function createBucket() {
  return { pos: [], norm: [], col: [], idx: [] };
}

function pushQuad(bucket, cx, y, cz, w, d, colorHex, yaw = 0) {
  const base = bucket.pos.length / 3;
  const hw = w * 0.5;
  const hd = d * 0.5;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const corners = [
    [-hw, -hd],
    [-hw, hd],
    [hw, hd],
    [hw, -hd],
  ];
  _col.setHex(colorHex);
  for (let i = 0; i < 4; i++) {
    const lx = corners[i][0];
    const lz = corners[i][1];
    bucket.pos.push(cx + c * lx + s * lz, y, cz - s * lx + c * lz);
    bucket.norm.push(0, 1, 0);
    bucket.col.push(_col.r, _col.g, _col.b);
  }
  bucket.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function pushArrow(bucket, cx, y, cz, yaw, colorHex) {
  // Clean Turkish station lane arrow (shaft + chevron head), 2.1 m total length
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const rot = (lx, lz) => [cx + c * lx + s * lz, cz - s * lx + c * lz];
  const [sx, sz] = rot(0, -0.35);
  pushQuad(bucket, sx, y, sz, 0.24, 1.35, colorHex, yaw);
  const [lx, lz] = rot(-0.34, 0.36);
  pushQuad(bucket, lx, y, lz, 0.22, 0.88, colorHex, yaw - 0.62);
  const [rx, rz] = rot(0.34, 0.36);
  pushQuad(bucket, rx, y, rz, 0.22, 0.88, colorHex, yaw + 0.62);
}

function buildGeometry(bucket) {
  if (!bucket.pos.length) return null;
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(bucket.pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(bucket.norm, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(bucket.col, 3));
  g.setIndex(bucket.idx);
  g.computeBoundingSphere();
  return g;
}

function snapCell(wx, wz) {
  const ax = Math.abs(wx);
  if (ax < 6 || ax > 56) return null;
  const side = wx < 0 ? -1 : 1;
  const limit = side < 0 ? 52 : 42;
  if (Math.abs(wz) > limit) return null;
  const cx = side * (2 * Math.floor((ax - 6) / 2) + 7);
  const cz = 2 * Math.floor((wz + limit) / 2) + 1 - limit;
  if (Math.abs(cx) < 7 || Math.abs(cx) > 55 || Math.abs(cz) > limit - 1) return null;
  return [cx, cz];
}

function keyOf(cx, cz) {
  return cx + "," + cz;
}

function buildBuildingMasks(moves, state) {
  const masks = [];
  const pumpsCount = state?.upgrades?.pumps ?? 1;
  const heavyOn = Boolean(state?.investments?.heavyTruckBay && (state?.stationExpansion ?? 1) >= 3);

  for (const id of Object.keys(items)) {
    if (slots[id]) continue;
    if (id.startsWith("pump")) {
      const idx = Number(id.slice(4));
      if (idx >= pumpsCount) continue;
      // Only mask the central island concrete plinth; let asphalt flow along both pump faces.
      const p = resolve(moves, id);
      const iw = p.r % 2 ? 2.5 : 1.15;
      const ih = p.r % 2 ? 1.15 : 2.5;
      masks.push({ id, x: p.x, z: p.z, w: iw, h: ih });
      continue;
    }
    if (id === "freight") {
      if (!heavyOn) continue;
      const p = resolve(moves, id);
      const iw = p.r % 2 ? 3.2 : 1.35;
      const ih = p.r % 2 ? 1.35 : 3.2;
      masks.push({ id, x: p.x, z: p.z, w: iw, h: ih });
      continue;
    }
    if (id === "board") {
      const p = resolve(moves, id);
      masks.push({ id, x: p.x, z: p.z, w: p.w + 0.2, h: p.h + 0.2 });
      continue;
    }
    if (SHOPS[id] && id !== "market" && !(state?.facilities?.[id] > 0)) continue;
    if (places[id] && !(level(state, id) > 0)) continue;

    const p = resolve(moves, id);
    // Keep 0.15 m margin inside own parcel so auto-pavement meets building plinth cleanly.
    const pad = id === "parkingLot" || id === "helipad" || id === "airWater" ? 0.1 : -0.15;
    masks.push({ id, x: p.x, z: p.z, w: Math.max(0.8, p.w + pad), h: Math.max(0.8, p.h + pad) });
  }
  return masks;
}

function hitsMask(cx, cz, masks) {
  for (let i = 0; i < masks.length; i++) {
    const m = masks[i];
    if (Math.abs(cx - m.x) < m.w + 0.85 && Math.abs(cz - m.z) < m.h + 0.85) {
      return true;
    }
  }
  return false;
}

export function createPavementLayer(scene) {
  const group = new T.Group();
  group.name = "pavement_layer";
  scene.add(group);

  const surfaceMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const wetMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.06,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const markingMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const surfaceMesh = new T.Mesh(new T.BufferGeometry(), surfaceMat);
  surfaceMesh.receiveShadow = true;
  surfaceMesh.castShadow = false;
  surfaceMesh.visible = false;

  const wetMesh = new T.Mesh(new T.BufferGeometry(), wetMat);
  wetMesh.receiveShadow = true;
  wetMesh.castShadow = false;
  wetMesh.visible = false;

  const markingMesh = new T.Mesh(new T.BufferGeometry(), markingMat);
  markingMesh.receiveShadow = true;
  markingMesh.castShadow = false;
  markingMesh.visible = false;

  group.add(surfaceMesh, wetMesh, markingMesh);

  let lastSig = "";
  let corridorCount = 0;
  let markingCount = 0;
  let rebuildCount = 0;

  function swapGeometry(mesh, nextGeo) {
    const prev = mesh.geometry;
    if (nextGeo) {
      mesh.geometry = nextGeo;
      mesh.visible = true;
    } else {
      mesh.geometry = new T.BufferGeometry();
      mesh.visible = false;
    }
    if (prev) prev.dispose();
  }

  function rebuild(net, moves = {}, paint = {}, state = null) {
    const rev = net?.revision ?? 0;
    const sig =
      rev +
      "|" +
      JSON.stringify(paint || {}) +
      "|" +
      (state?.upgrades?.pumps ?? 1) +
      ":" +
      Number(Boolean(state?.investments?.dualSideFueling)) +
      ":" +
      Number(Boolean(state?.investments?.heavyTruckBay && (state?.stationExpansion ?? 1) >= 3)) +
      ":" +
      Object.keys(SHOPS)
        .map((id) => Number((state?.facilities?.[id] ?? 0) > 0))
        .join("") +
      ":" +
      Object.keys(places)
        .map((id) => Number(level(state, id) > 0))
        .join("");

    if (sig === lastSig) return false;
    lastSig = sig;
    rebuildCount++;

    const masks = buildBuildingMasks(moves, state);
    const painted = paint || {};
    const cellType = new Map(); // "x,z" -> "asphalt" | "plaza" | "apron"
    const cellCoord = new Map();

    const canPlace = (cx, cz, allowNearBuilding = false) => {
      const k = keyOf(cx, cz);
      if (painted[k]) return false;
      if (!allowNearBuilding && hitsMask(cx, cz, masks)) return false;
      return true;
    };

    const markCell = (cx, cz, kind) => {
      const k = keyOf(cx, cz);
      if (painted[k]) return;
      if (hitsMask(cx, cz, masks)) return;
      const existing = cellType.get(k);
      // Asphalt corridors have top priority, then warm pedestrian plaza, then service apron.
      if (existing === "asphalt") return;
      if (existing === "plaza" && kind === "apron") return;
      cellType.set(k, kind);
      cellCoord.set(k, [cx, cz]);
    };

    // 1. Collect active vehicle routes from real network & rasterize into ONE unified corridor set
    const activeCurves = [];
    const arrowRoutes = [];
    if (net) {
      const pumpsCount = state?.upgrades?.pumps ?? 1;
      const dual = Boolean(state?.investments?.dualSideFueling);
      const heavyOn = Boolean(
        state?.investments?.heavyTruckBay && (state?.stationExpansion ?? 1) >= 3,
      );
      for (let i = 0; i < LANES.length; i++) {
        const active =
          i === 12
            ? heavyOn
            : i % 6 < pumpsCount && (i < 6 || dual);
        if (!active || !net.lanes?.[i]) continue;
        activeCurves.push(net.lanes[i].arrival, net.lanes[i].exit);
        if (i === 0 || i === 2 || i === 12) {
          arrowRoutes.push(net.lanes[i].arrival, net.lanes[i].exit);
        }
      }
      for (const id of ["carWash", "tireService", "evCharger"]) {
        if (state && !(state.facilities?.[id] > 0)) continue;
        const pair = net.shops?.[id];
        if (pair) {
          activeCurves.push(pair.arrival, pair.exit);
          if (id === "carWash") arrowRoutes.push(pair.arrival);
        }
      }
      for (const id of ["airWater", "motel", "diner", "fuelSilo", "driverRest", "detailGarage"]) {
        if (state && !(level(state, id) > 0)) continue;
        const pair = net.extra?.[id];
        if (pair) activeCurves.push(pair.arrival, pair.exit);
      }
      if (net.depot?.fuel) {
        activeCurves.push(net.depot.fuel.arrival, net.depot.fuel.exit);
        arrowRoutes.push(net.depot.fuel.arrival);
      }
      if (net.depot?.supply) {
        activeCurves.push(net.depot.supply.arrival, net.depot.supply.exit);
      }
      if (state?.upgrades?.parkingLot > 0 && typeof net.parking === "function") {
        for (const slot of [0, 5]) {
          const pair = net.parking({ lane: 0, slot });
          if (pair) activeCurves.push(pair.arrival, pair.exit);
        }
      }
    }

    for (let c = 0; c < activeCurves.length; c++) {
      const curve = activeCurves[c];
      if (!curve || typeof curve.getPointAt !== "function") continue;
      const len = curve.getLength ? curve.getLength() : 30;
      const steps = Math.max(12, Math.min(120, Math.ceil(len / 1.45)));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        curve.getPointAt(u, _v);
        if (Math.abs(_v.x) < 6.4) continue;
        const snapped = snapCell(_v.x, _v.z);
        if (!snapped) continue;
        markCell(snapped[0], snapped[1], "asphalt");
        // Smooth 3.4 m effective road width by marking the closest side cell when offset from center
        const dx = _v.x - snapped[0];
        const dz = _v.z - snapped[1];
        if (Math.abs(dx) > 0.42) {
          const nx = snapped[0] + (dx > 0 ? 2 : -2);
          if (Math.abs(nx) >= 7 && Math.abs(nx) <= 55) markCell(nx, snapped[1], "asphalt");
        }
        if (Math.abs(dz) > 0.42) {
          const nz = snapped[1] + (dz > 0 ? 2 : -2);
          const lim = snapped[0] < 0 ? 51 : 41;
          if (Math.abs(nz) <= lim) markCell(snapped[0], nz, "asphalt");
        }
      }
    }

    // Connect all 4 station entry/exit gate throats cleanly to asphalt
    for (const side of [-1, 1]) {
      for (const entry of [true, false]) {
        const [gx, gz] = gate(side, entry);
        for (const ox of [-1, 1]) {
          for (const oz of [-2, 0, 2]) {
            const sc = snapCell(gx + ox, gz + oz);
            if (sc) markCell(sc[0], sc[1], "asphalt");
          }
        }
      }
    }

    // 2. Warm light-concrete pedestrian plazas in front of Market & Highway Cafe
    const plazaTargets = [
      { id: "market", uMin: 23, uMax: 37, vMin: -7, vMax: -2 },
    ];
    if (!state || state.facilities?.highwayCafe > 0) {
      plazaTargets.push({ id: "highwayCafe", uMin: 26, uMax: 30, vMin: -1, vMax: 7 });
    }
    for (const pt of plazaTargets) {
      for (let u = pt.uMin; u <= pt.uMax; u += 2) {
        for (let v = pt.vMin; v <= pt.vMax; v += 2) {
          const [wx, wz] = transform(moves, pt.id, u, v);
          const sc = snapCell(wx, wz);
          if (sc) markCell(sc[0], sc[1], "plaza");
        }
      }
    }

    // 3. Light concrete service aprons around active pumps, depot front, and airWater
    const pumpsCount = state?.upgrades?.pumps ?? 1;
    for (let j = 0; j < pumpsCount; j++) {
      const id = "pump" + j;
      const p = resolve(moves, id);
      for (let dx = -4; dx <= 4; dx += 2) {
        for (let dz = -6; dz <= 6; dz += 2) {
          const sc = snapCell(p.x + dx, p.z + dz);
          if (sc) markCell(sc[0], sc[1], "apron");
        }
      }
    }
    if (!state || level(state, "airWater") > 0) {
      const p = resolve(moves, "airWater");
      for (let dx = -6; dx <= 6; dx += 2) {
        for (let dz = -6; dz <= 6; dz += 2) {
          const sc = snapCell(p.x + dx, p.z + dz);
          if (sc) markCell(sc[0], sc[1], "apron");
        }
      }
    }

    // 4. Build merged surface BufferGeometry (single quad per occupied cell -> zero overlap!)
    const surfBucket = createBucket();
    corridorCount = 0;
    for (const [k, kind] of cellType.entries()) {
      const [cx, cz] = cellCoord.get(k);
      if (kind === "asphalt") {
        corridorCount++;
        // Subtle natural variation across asphalt cells
        const shade = ((Math.abs(cx + cz) >> 1) & 1) ? COL_ASPHALT : COL_ASPHALT_ALT;
        pushQuad(surfBucket, cx, 0.066, cz, 2.0, 2.0, shade);
        // Subtle light-stone curb edge where asphalt borders open concrete (no build obstruction)
        const lim = cx < 0 ? 51 : 41;
        for (const [dx, dz, cw, cd] of [
          [2, 0, 0.14, 2.0],
          [-2, 0, 0.14, 2.0],
          [0, 2, 2.0, 0.14],
          [0, -2, 2.0, 0.14],
        ]) {
          const nx = cx + dx;
          const nz = cz + dz;
          if (Math.abs(nx) < 7 || Math.abs(nx) > 55 || Math.abs(nz) > lim) continue;
          const nk = keyOf(nx, nz);
          if (cellType.get(nk) === "asphalt" || painted[nk]) continue;
          if (!hitsMask(nx, nz, masks)) {
            pushQuad(surfBucket, cx + dx * 0.48, 0.072, cz + dz * 0.48, cw, cd, COL_CURB);
          }
        }
      } else if (kind === "plaza") {
        pushQuad(surfBucket, cx, 0.07, cz, 2.0, 2.0, COL_PLAZA);
        // Subtle expansion joint line every 4 m
        if ((Math.abs(cx - 1) % 4) === 0) {
          pushQuad(surfBucket, cx - 0.98, 0.0715, cz, 0.05, 2.0, COL_JOINT);
        }
        if ((Math.abs(cz - 1) % 4) === 0) {
          pushQuad(surfBucket, cx, 0.0715, cz - 0.98, 2.0, 0.05, COL_JOINT);
        }
      } else {
        pushQuad(surfBucket, cx, 0.068, cz, 2.0, 2.0, COL_APRON);
        if ((Math.abs(cx - 1) % 6) === 0) {
          pushQuad(surfBucket, cx - 0.98, 0.071, cz, 0.05, 2.0, COL_JOINT);
        }
      }
    }

    // 5. Car Wash drainage grate & low-contrast wet floor trace (y = 0.078)
    const wetBucket = createBucket();
    if (!state || (state.facilities?.carWash ?? 0) > 0) {
      const [wx, wz, wyaw] = transform(moves, "carWash", SHOPS.carWash.x, SHOPS.carWash.z, 0);
      const sc = snapCell(wx, wz);
      if (!sc || !painted[keyOf(sc[0], sc[1])]) {
        // Exit wet tire track (+0.078) extending past tunnel exit (-Z in local carWash space)
        const [ex, ez] = transform(moves, "carWash", SHOPS.carWash.x, SHOPS.carWash.z - 5.1, 0);
        pushQuad(wetBucket, ex, 0.078, ez, 2.8, 3.2, COL_WET, wyaw);
        // Subtle damp entry threshold (+Z in local carWash space)
        const [ix, iz] = transform(moves, "carWash", SHOPS.carWash.x, SHOPS.carWash.z + 4.8, 0);
        pushQuad(wetBucket, ix, 0.078, iz, 2.6, 1.8, COL_WET, wyaw);
        // Drainage trench bar at tunnel exit mouth
        const [dx, dz] = transform(moves, "carWash", SHOPS.carWash.x, SHOPS.carWash.z - 3.6, 0);
        pushQuad(wetBucket, dx, 0.08, dz, 3.4, 0.34, COL_DRAIN, wyaw);
      }
    }

    // 6. Road markings (y = 0.085): stop lines, crosswalks, service borders, sparse arrows
    const markBucket = createBucket();
    markingCount = 0;

    // 6a. Pump lane stop lines
    const dual = Boolean(state?.investments?.dualSideFueling);
    const heavyOn = Boolean(
      state?.investments?.heavyTruckBay && (state?.stationExpansion ?? 1) >= 3,
    );
    for (let i = 0; i < LANES.length; i++) {
      const active = i === 12 ? heavyOn : i % 6 < pumpsCount && (i < 6 || dual);
      if (!active) continue;
      const l = LANES[i];
      const pid = laneId(i);
      const [sx, sz, syaw] = transform(
        moves,
        pid,
        l.stop,
        l.z + l.direction * 2.35,
        0,
      );
      const sc = snapCell(sx, sz);
      if (sc && painted[keyOf(sc[0], sc[1])]) continue;
      pushQuad(markBucket, sx, 0.085, sz, i === 12 ? 2.6 : 1.95, 0.22, COL_WHITE, syaw);
      markingCount++;
    }

    // 6b. Pedestrian crosswalks in front of Market & Highway Cafe
    const zebraSpots = [
      { id: "market", u: 30, v: -5.4, yaw: 0, bars: 5 },
    ];
    if (!state || (state.facilities?.highwayCafe ?? 0) > 0) {
      zebraSpots.push({ id: "highwayCafe", u: 28.2, v: 3, yaw: Math.PI / 2, bars: 4 });
    }
    for (const z of zebraSpots) {
      const [zx, zz, zyaw] = transform(moves, z.id, z.u, z.v, z.yaw);
      const sc = snapCell(zx, zz);
      if (sc && painted[keyOf(sc[0], sc[1])]) continue;
      const c = Math.cos(zyaw);
      const s = Math.sin(zyaw);
      for (let b = 0; b < z.bars; b++) {
        const off = (b - (z.bars - 1) * 0.5) * 0.64;
        pushQuad(
          markBucket,
          zx + c * off,
          0.085,
          zz - s * off,
          0.32,
          1.75,
          COL_WHITE,
          zyaw,
        );
      }
      markingCount++;
    }

    // 6c. Service bay boundary lines (airWater & unlocked drive-in shops)
    if (!state || level(state, "airWater") > 0) {
      const [ox, oz] = places.airWater;
      const [ax, az, ayaw] = transform(moves, "airWater", ox, oz, 0);
      const sc = snapCell(ax, az);
      if (!sc || !painted[keyOf(sc[0], sc[1])]) {
        for (const side of [-1, 1]) {
          const [bx, bz] = transform(moves, "airWater", ox + side * 2.55, oz, 0);
          pushQuad(markBucket, bx, 0.085, bz, 0.14, 5.2, COL_YELLOW, ayaw);
        }
        markingCount++;
      }
    }
    for (const id of ["carWash", "tireService", "evCharger"]) {
      if (state && !(state.facilities?.[id] > 0)) continue;
      const site = SHOPS[id];
      const [ex, ez, eyaw] = transform(moves, id, site.x, site.z + 5.65, 0);
      const sc = snapCell(ex, ez);
      if (sc && painted[keyOf(sc[0], sc[1])]) continue;
      pushQuad(markBucket, ex, 0.085, ez, 2.4, 0.18, COL_YELLOW, eyaw);
      markingCount++;
    }

    // 6d. Sparse direction arrows on shared corridors (>= 11 m apart, asphalt only)
    const placedArrows = [];
    for (let r = 0; r < arrowRoutes.length; r++) {
      const curve = arrowRoutes[r];
      if (!curve || typeof curve.getPointAt !== "function") continue;
      const len = curve.getLength ? curve.getLength() : 0;
      if (len < 16) continue;
      const count = Math.min(4, Math.floor(len / 15));
      for (let i = 1; i <= count; i++) {
        const u = i / (count + 1);
        curve.getPointAt(u, _v);
        if (Math.abs(_v.x) < 8 || Math.abs(_v.x) > 52) continue;
        const sc = snapCell(_v.x, _v.z);
        if (!sc) continue;
        const k = keyOf(sc[0], sc[1]);
        if (cellType.get(k) !== "asphalt" || painted[k]) continue;
        if (hitsMask(_v.x, _v.z, masks)) continue;
        // Skip near gates and already-placed arrows
        let tooClose = false;
        for (let j = 0; j < placedArrows.length; j++) {
          if (Math.hypot(_v.x - placedArrows[j][0], _v.z - placedArrows[j][1]) < 11.5) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        curve.getTangentAt(u, _t);
        const yaw = Math.atan2(_t.x, _t.z);
        pushArrow(markBucket, _v.x, 0.085, _v.z, yaw, COL_WHITE);
        placedArrows.push([_v.x, _v.z]);
        markingCount++;
      }
    }

    swapGeometry(surfaceMesh, buildGeometry(surfBucket));
    swapGeometry(wetMesh, buildGeometry(wetBucket));
    swapGeometry(markingMesh, buildGeometry(markBucket));
    return true;
  }

  return {
    group,
    rebuild,
    stats() {
      return {
        corridors: corridorCount,
        markings: markingCount,
        rebuilds: rebuildCount,
        geometries:
          Number(surfaceMesh.visible) +
          Number(wetMesh.visible) +
          Number(markingMesh.visible),
      };
    },
    dispose() {
      surfaceMesh.geometry?.dispose();
      wetMesh.geometry?.dispose();
      markingMesh.geometry?.dispose();
      surfaceMat.dispose();
      wetMat.dispose();
      markingMat.dispose();
      scene.remove(group);
    },
  };
}
