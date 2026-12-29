import * as T from "three";
import { items, laneId, resolve, slots, transform } from "./layout";
import { LANES, SHOPS } from "./sites";
import { level, places } from "./operations";
import { getLockedLandRects } from "./landParcels.js";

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

const COL_ASPHALT = 0x747a7e;
const COL_APRON = 0xd0cec5;
const COL_PLAZA = 0xd9d6cc;
const COL_WET = 0x88939b;
const COL_DRAIN = 0x3b4248;
const COL_WHITE = 0xf4efe1;
const COL_YELLOW = 0xe6c156;

const _col = new T.Color();
function createBucket() {
  return { pos: [], norm: [], col: [], idx: [] };
}

function pushQuad(bucket, cx, y, cz, w, d, colorHex, yaw = 0) {
  if (
    bucket.painted?.(
      cx,
      cz,
      ...(Math.abs(Math.sin(yaw)) > 0.5 ? [d / 2, w / 2] : [w / 2, d / 2]),
    )
  )
    return;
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
  if (Math.abs(cx) < 7 || Math.abs(cx) > 55 || Math.abs(cz) > limit - 1)
    return null;
  return [cx, cz];
}

function keyOf(cx, cz) {
  return cx + "," + cz;
}

function buildBuildingMasks(moves, state) {
  const masks = [];
  const pumpsCount = state?.upgrades?.pumps ?? 1;
  const heavyOn = Boolean(
    state?.investments?.heavyTruckBay && (state?.stationExpansion ?? 1) >= 3,
  );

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
    if (SHOPS[id] && id !== "market" && !(state?.facilities?.[id] > 0))
      continue;
    if (places[id] && !(level(state, id) > 0)) continue;

    const p = resolve(moves, id);
    // Keep 0.15 m margin inside own parcel so auto-pavement meets building plinth cleanly.
    const pad =
      id === "parkingLot" || id === "helipad" || id === "airWater"
        ? 0.1
        : -0.15;
    masks.push({
      id,
      x: p.x,
      z: p.z,
      w: Math.max(0.8, p.w + pad),
      h: Math.max(0.8, p.h + pad),
    });
  }
  return masks;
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
  let asphaltArea = 0;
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
    const movesKey = net?.topologyKey ?? JSON.stringify(moves || {});
    const sig =
      rev +
      "|" +
      movesKey +
      "|" +
      JSON.stringify(paint || {}) +
      "|" +
      (state?.upgrades?.pumps ?? 1) +
      ":" +
      Number(Boolean(state?.investments?.dualSideFueling)) +
      ":" +
      Number(
        Boolean(
          state?.investments?.heavyTruckBay &&
            (state?.stationExpansion ?? 1) >= 3,
        ),
      ) +
      ":" +
      Number(Boolean(state?.rearLandUnlocked)) +
      ":" +
      Number(Boolean(state?.eastWingUnlocked)) +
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
    const lockedRects = getLockedLandRects(state);
    const painted = paint || {};
    // Partition owned station forecourts at actual rectangle edges. Owned yard
    // stays uniform asphalt while locked parcels remain untouched natural grass.
    const surfBucket = createBucket();
    const holes = Object.keys(painted).map((key) => {
      const [x, z] = key.split(",").map(Number);
      return { x, z, w: 1, h: 1 };
    });
    const overlapsPaint = (x, z, w, h) =>
      holes.some(
        (q) => Math.abs(q.x - x) < q.w + w && Math.abs(q.z - z) < q.h + h,
      );
    const aprons = masks.map((q) => {
      const pump = q.id.startsWith("pump") || q.id === "freight";
      const plaza = [
        "office",
        "market",
        "highwayCafe",
        "diner",
        "motel",
      ].includes(q.id);
      const p = resolve(moves, q.id);
      const extra = plaza ? 1.65 : pump ? 0.15 : 0.75;
      return { x: p.x, z: p.z, w: p.w + extra, h: p.h + extra, plaza };
    });
    asphaltArea = 0;
    for (const side of [-1, 1]) {
      const limit = side < 0 ? 52 : 42;
      const local = aprons.filter((q) => q.x * side > 0);
      const localLocked = lockedRects.filter((q) => q.x * side > 0);
      const edge =
        side < 0 ? 56 : state && !state.eastWingUnlocked ? 38 : 56;
      const rects = [...local, ...holes, ...masks, ...localLocked].filter(
        (q) => q.x * side > 0,
      );
      const cuts = (axis, size, min, max) =>
        [
          ...new Set([
            min,
            max,
            ...rects
              .flatMap((q) => [q[axis] - q[size], q[axis] + q[size]])
              .filter((v) => v > min && v < max),
          ]),
        ].sort((a, b) => a - b);
      const xs = cuts("x", "w", side < 0 ? -edge : 6, side < 0 ? -6 : edge);
      const zs = cuts("z", "h", -limit, limit);
      for (let i = 1; i < xs.length; i++) {
        const x = (xs[i - 1] + xs[i]) / 2,
          w = xs[i] - xs[i - 1];
        let start = zs[0],
          prev;
        for (let j = 1; j <= zs.length; j++) {
          const z = (zs[j - 1] + zs[j]) / 2;
          const inside = (q) =>
            Math.abs(x - q.x) < q.w && Math.abs(z - q.z) < q.h;
          const apron = local.find(inside);
          const kind =
            j === zs.length ||
            localLocked.some(inside) ||
            holes.some(inside) ||
            masks.some(inside)
              ? 0
              : apron
                ? apron.plaza
                  ? 3
                  : 2
                : 1;
          if (kind === prev) continue;
          if (prev) {
            const d = zs[j - 1] - start;
            if (prev === 1) asphaltArea += w * d;
            pushQuad(
              surfBucket,
              x,
              prev === 1 ? 0.066 : prev === 2 ? 0.068 : 0.07,
              start + d / 2,
              w,
              d,
              prev === 1 ? COL_ASPHALT : prev === 2 ? COL_APRON : COL_PLAZA,
            );
          }
          start = zs[j - 1];
          prev = kind;
        }
      }
    }

    // 5. Car Wash drainage grate & low-contrast wet floor trace (y = 0.078)
    const wetBucket = createBucket();
    wetBucket.painted = overlapsPaint;
    if (!state || (state.facilities?.carWash ?? 0) > 0) {
      const [wx, wz, wyaw] = transform(
        moves,
        "carWash",
        SHOPS.carWash.x,
        SHOPS.carWash.z,
        0,
      );
      const sc = snapCell(wx, wz);
      if (!sc || !painted[keyOf(sc[0], sc[1])]) {
        // Exit wet tire track (+0.078) extending past tunnel exit (-Z in local carWash space)
        const [ex, ez] = transform(
          moves,
          "carWash",
          SHOPS.carWash.x,
          SHOPS.carWash.z - 5.1,
          0,
        );
        pushQuad(wetBucket, ex, 0.078, ez, 2.8, 3.2, COL_WET, wyaw);
        // Subtle damp entry threshold (+Z in local carWash space)
        const [ix, iz] = transform(
          moves,
          "carWash",
          SHOPS.carWash.x,
          SHOPS.carWash.z + 4.8,
          0,
        );
        pushQuad(wetBucket, ix, 0.078, iz, 2.6, 1.8, COL_WET, wyaw);
        // Drainage trench bar at tunnel exit mouth
        const [dx, dz] = transform(
          moves,
          "carWash",
          SHOPS.carWash.x,
          SHOPS.carWash.z - 3.6,
          0,
        );
        pushQuad(wetBucket, dx, 0.08, dz, 3.4, 0.34, COL_DRAIN, wyaw);
      }
    }

    // 6. Road markings (y = 0.085): stop lines, crosswalks, service borders, sparse arrows
    const markBucket = createBucket();
    markBucket.painted = overlapsPaint;
    markingCount = 0;

    const pumpsCount = state?.upgrades?.pumps ?? 1;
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
      pushQuad(
        markBucket,
        sx,
        0.085,
        sz,
        i === 12 ? 2.6 : 1.95,
        0.22,
        COL_WHITE,
        syaw,
      );
      markingCount++;
    }

    // 6b. Pedestrian crosswalks in front of Market & Highway Cafe
    const zebraSpots = [{ id: "market", u: 30, v: -5.4, yaw: 0, bars: 5 }];
    if (!state || (state.facilities?.highwayCafe ?? 0) > 0) {
      zebraSpots.push({
        id: "highwayCafe",
        u: 28.2,
        v: 3,
        yaw: Math.PI / 2,
        bars: 4,
      });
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
          const [bx, bz] = transform(
            moves,
            "airWater",
            ox + side * 2.55,
            oz,
            0,
          );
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
        asphaltArea,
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
