import * as T from "three";
import {
  BUILD_HALF_LENGTH,
  EAST_WING_MIN_X,
  REAR_LAND_MAX_Z,
  ROAD_HALF_WIDTH,
  WORLD_HALF_LENGTH,
  WORLD_OUTER_X, eastOuterX, westPlots,
  items,
  resolve,
  slots,
  gate,
} from "./layout";
import { landscape } from "./environment.js";
import { tintGroup, ghostGroup } from "./placement.js";
import { normalizeAngle } from "./motion.js";

// One reusable buffer for cell borders, footprints, access arrows, routes, and premium move animations.
// Strict Z-fighting discipline: every edit overlay sits at y >= 0.10.
export function editLayer({
  scene,
  move,
  paint,
  fixed,
  labels,
  cam,
  cv,
  state,
  renderer,
  invalidate,
}) {
  const group = new T.Group();
  group.visible = false;
  scene.add(group);

  const geo = new T.BufferGeometry();
  const coords = new T.BufferAttribute(new Float32Array(30000), 3);
  const colors = new T.BufferAttribute(new Float32Array(30000), 3);
  geo.setAttribute("position", coords);
  geo.setAttribute("color", colors);
  const lines = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  lines.frustumCulled = false;
  group.add(lines);

  function tile(colorHex, opacity = 0.3, y = 0.114) {
    const o = new T.Mesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    o.rotation.x = -Math.PI / 2;
    o.position.y = y;
    group.add(o);
    return o;
  }

  const area = tile(0xffffff, 0.26, 0.114);
  const blocked = tile(0xff483e, 0.32, 0.116);
  const shadowMesh = tile(0x162028, 0.28, 0.108);
  shadowMesh.visible = false;

  // Post-drop / post-apply settlement pulse ring (lives directly on scene so it completes after commit).
  const ringMat = new T.MeshBasicMaterial({
    color: 0x18ce81,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const ringMesh = new T.Mesh(new T.RingGeometry(0.84, 1.0, 32), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.12;
  ringMesh.visible = false;
  scene.add(ringMesh);

  const ringState = {
    active: false,
    elapsed: 0,
    duration: 0.26,
    baseRadius: 3,
    x: 0,
    z: 0,
  };

  let n = 0,
    restore,
    restoreGhostVis,
    selected,
    lastColor,
    lastGhost = false,
    paintKey,
    landscapeKey,
    gridKey = "",
    gridCount = 0;
  let activeMoves = {};
  let hoverClock = 0;
  const animMap = new Map();
  const color = new T.Color();

  const isReduced = () => Boolean(state.settings?.reduceMotion);

  function line(x, z, u, v, c, y = 0.135) {
    color.setHex(c);
    for (const [a, b] of [
      [x, z],
      [u, v],
    ]) {
      coords.setXYZ(n, a, y, b);
      colors.setXYZ(n++, color.r, color.g, color.b);
    }
  }

  function outline(p, c, pad = 0, y = 0.135) {
    const x = p.x,
      z = p.z,
      w = p.w + pad,
      h = p.h + pad;
    for (const d of [-1, 1]) {
      line(x - w, z + d * h, x + w, z + d * h, c, y);
      line(x + d * w, z - h, x + d * w, z + h, c, y);
    }
  }

  function grid() {
    n = 0;
    const edge = (d) => d < 0 ? WORLD_OUTER_X : eastOuterX(state);
    const max = WORLD_HALF_LENGTH;
    const limit = BUILD_HALF_LENGTH;
    for (const d of [-1, 1]) {
      for (let x = ROAD_HALF_WIDTH; x <= edge(d); x += 2)
        line(d * x, -max, d * x, max, 0x728583, 0.105);
      for (let z = -max; z <= max; z += 2)
        line(ROAD_HALF_WIDTH * d, z, edge(d) * d, z, 0x728583, 0.105);
    }
    for (const d of [-1, 1]) {
      for (const side of [-1, 1])
        line(
          ROAD_HALF_WIDTH * d,
          limit * side,
          edge(d) * d,
          limit * side,
          0xf6af52,
          0.135,
        );
      for (const entry of [false, true]) {
        const [x, z] = gate(d, entry);
        outline({ x, z, w: 2, h: 2 }, entry ? 0x16cf86 : 0xff9030, 0, 0.135);
      }
    }
    if (!state.eastWingUnlocked)
      for (let x = EAST_WING_MIN_X; x <= eastOuterX(state); x += 2)
        line(x, -limit, x, limit, 0xba6656, 0.11);
    if (state.westSouthUnlocked === undefined) {
      if (!state.rearLandUnlocked)
        for (let z = -limit; z <= REAR_LAND_MAX_Z; z += 2)
          line(-WORLD_OUTER_X, z, -ROAD_HALF_WIDTH, z, 0xba6656, 0.11);
    } else for (const plot of westPlots(state)) {
      if (plot.id === "westNorth" ? state.rearLandUnlocked : state.westSouthUnlocked) continue;
      for (let z = Math.max(-limit, plot.minZ); z <= Math.min(limit, plot.maxZ); z += 2)
        line(plot.minX, z, plot.maxX, z, 0xba6656, 0.11);
    }
    gridCount = n;
    gridKey = `${Number(Boolean(state.eastWingUnlocked))}:${Number(Boolean(state.rearLandUnlocked))}:${state.westSouthUnlocked}:${state.westLayout}`;
  }

  function route(curve, c) {
    const pts = curve.getSpacedPoints(60);
    for (let j = 1; j < pts.length; j++) {
      const { x, z } = pts[j - 1],
        b = pts[j];
      line(x, z, b.x, b.z, c, 0.18);
      if (j % 10 === 5) {
        const a = Math.atan2(b.z - z, b.x - x);
        for (const h of [-0.53, 0.53])
          line(
            b.x,
            b.z,
            b.x - Math.cos(a + h) * 1.25,
            b.z - Math.sin(a + h) * 1.25,
            c,
            0.18,
          );
      }
    }
  }

  function fill(o, p, y) {
    o.position.set(p.x, y, p.z);
    o.scale.set(p.w * 2, p.h * 2, 1);
  }

  function settleAmpFor(p) {
    // Small parcels get up to ~2.5% subtle squash/stretch; large buildings get < 1.2%.
    const size = Math.max(4, p.w * 2 + p.h * 2);
    return Math.min(0.026, (0.026 * 6) / size);
  }

  function triggerRing(p, colorHex = 0x18ce81) {
    if (isReduced()) return;
    ringState.active = true;
    ringState.elapsed = 0;
    ringState.duration = 0.26;
    ringState.baseRadius = Math.hypot(p.w, p.h);
    ringState.x = p.x;
    ringState.z = p.z;
    ringMat.color.setHex(colorHex);
    ringMat.opacity = 0.52;
    ringMesh.position.set(p.x, 0.12, p.z);
    ringMesh.scale.setScalar(ringState.baseRadius * 0.85);
    ringMesh.visible = true;
  }

  function ensureAnim(id, m, snapNow = false) {
    const p = resolve(m, id);
    let st = animMap.get(id);
    if (!st) {
      st = {
        x: p.x,
        z: p.z,
        y: 0,
        angle: p.angle,
        targetX: p.x,
        targetZ: p.z,
        targetY: 0,
        targetAngle: p.angle,
        lastSnapAngle: p.angle,
        settleElapsed: 1,
        settleDuration: 0.25,
        settleAmp: settleAmpFor(p),
        w: p.w,
        h: p.h,
      };
      animMap.set(id, st);
    } else {
      st.targetX = p.x;
      st.targetZ = p.z;
      const dAngle = normalizeAngle(p.angle - st.lastSnapAngle);
      if (Math.abs(dAngle) > 1e-4) {
        st.targetAngle += dAngle;
        st.lastSnapAngle = p.angle;
      }
      st.w = p.w;
      st.h = p.h;
      st.settleAmp = settleAmpFor(p);
      if (snapNow) {
        st.x = p.x;
        st.z = p.z;
        st.angle = st.targetAngle;
      }
    }
    return st;
  }

  function show(draft, id, result, active, opts) {
    const ghost = Boolean(opts?.ghost);
    const c = result.error ? 0xef4338 : result.net ? 0x18ce81 : 0xffb837;
    const m = draft.moves;
    activeMoves = m;
    const p = resolve(m, id);
    const wasVisible = group.visible;
    const nextGridKey = `${Number(Boolean(state.eastWingUnlocked))}:${Number(Boolean(state.rearLandUnlocked))}:${state.westSouthUnlocked}:${state.westLayout}`;
    if (!wasVisible || nextGridKey !== gridKey) grid();
    group.visible = true;
    n = gridCount;

    for (const k of Object.keys(items)) {
      if (!active(k) && k !== id) continue;
      const rp = resolve(m, k);
      outline(rp, k === id ? c : 0xf9faf0, 0, 0.135);
      if (k === id) {
        // Crisp double outer highlight frame prioritizes clear border feedback over heavy body tint.
        outline(rp, c, 0.22, 0.14);
      }
    }

    fill(area, p, 0.114);
    area.material.color.setHex(c);
    blocked.visible = !!result.hit;
    if (result.hit) {
      fill(blocked, result.hit, 0.116);
      outline(result.hit, 0xff2518, 0, 0.142);
    }

    const [, , , w, h] = items[id],
      depth = id === "highwayCafe" ? w : h;
    const facing = p.angle + (id === "highwayCafe" ? -Math.PI / 2 : 0);
    const fx = p.x + Math.sin(facing) * depth,
      fz = p.z + Math.cos(facing) * depth;
    for (const angle of [-0.65, 0.65])
      line(
        fx,
        fz,
        fx - Math.sin(facing + angle) * 1.6,
        fz - Math.cos(facing + angle) * 1.6,
        c,
        0.23,
      );

    const net = result.net;
    if (net) {
      const pair =
        net.shops[id] ??
        net.extra[id] ??
        net.lanes[
          id === "freight" ? 12 : id.startsWith("pump") ? +id[4] : -1
        ] ??
        (id === "depot" ? net.depot.fuel : null);
      const routes = pair ? [pair] : [];
      if (id === "depot") routes.push(net.depot.supply);
      if (id.startsWith("pump") && state.investments.dualSideFueling)
        routes.push(net.lanes[6 + Number(id[4])]);
      if (id === "parkingLot") {
        const lane = net.lanes.findIndex(
          (_, i) => i < state.upgrades.pumps && resolve(m, "pump" + i).x * p.x > 0,
        );
        if (lane >= 0) routes.push(net.parking({ lane, slot: 0 }));
      }
      for (const path of routes) {
        route(path.arrival, 0x008a65);
        route(path.exit, 0xf57c19);
      }
    }
    geo.setDrawRange(0, n);
    coords.needsUpdate = colors.needsUpdate = true;

    const prevSelected = selected;
    if (selected !== id || lastColor !== c || lastGhost !== ghost) {
      restore?.();
      restore = undefined;
      if (selected !== id || !ghost) {
        restoreGhostVis?.();
        restoreGhostVis = undefined;
      }
      const root = move.roots[id];
      if (ghost && root) {
        if (!restoreGhostVis) {
          const prevVis = root.visible;
          const childVis = root.children.map((ch) => [ch, ch.visible]);
          root.visible = true;
          for (const [ch] of childVis) ch.visible = true;
          restoreGhostVis = () => {
            root.visible = prevVis;
            for (const [ch, v] of childVis) ch.visible = v;
          };
        }
        restore = ghostGroup(root, c);
      } else {
        restore = tintGroup(root, c);
      }
      selected = id;
      lastColor = c;
      lastGhost = ghost;
    }

    const reduced = isReduced();
    if (!wasVisible || reduced || !move.setPose) {
      move(m);
      if (!reduced && move.setPose) {
        animMap.clear();
        const st = ensureAnim(id, m, true);
        st.targetY = 0.4;
        shadowMesh.visible = true;
        fill(shadowMesh, p, 0.108);
      } else {
        animMap.clear();
        shadowMesh.visible = false;
      }
    } else {
      // Snap untouched parcels while preserving smooth damping on animated/selected parcels.
      for (const k of Object.keys(move.roots)) {
        if (k === id || animMap.has(k)) continue;
        move.clearPose?.(k, m);
      }
      if (prevSelected && prevSelected !== id && animMap.has(prevSelected)) {
        const prevSt = ensureAnim(prevSelected, m, false);
        prevSt.targetY = 0;
        prevSt.settleElapsed = 0;
        prevSt.settleDuration = 0.24;
      }
      // Update any other animated entries (e.g. undo/template load)
      for (const [k] of animMap) {
        if (k !== id) ensureAnim(k, m, false);
      }
      const st = ensureAnim(id, m, false);
      st.targetY = 0.4;
      shadowMesh.visible = true;
    }

    const nextPaintKey = JSON.stringify(draft.paint);
    if (nextPaintKey !== paintKey) {
      paint(draft.paint, state);
      paintKey = nextPaintKey;
    }
    if (!ghost) {
      const nextLandscapeKey = JSON.stringify(m) + "|" + nextPaintKey + "|" + id + "|" + c;
      if (nextLandscapeKey !== landscapeKey) {
        landscape(fixed, { ...state, layout3d: { current: draft } }, labels, id, c);
        landscapeKey = nextLandscapeKey;
        renderer.shadowMap.needsUpdate = true;
      }
    }
    invalidate();
  }

  function onDrop(id) {
    if (!id || isReduced()) return;
    const st = ensureAnim(id, activeMoves, false);
    st.settleElapsed = 0;
    st.settleDuration = 0.25;
    const p = resolve(activeMoves, id);
    triggerRing(p, lastColor ?? 0x18ce81);
    invalidate();
  }

  function commit(draft) {
    const m = draft.moves ?? {};
    activeMoves = m;
    const lastId = selected;
    group.visible = false;
    shadowMesh.visible = false;
    restore?.();
    restore = selected = lastColor = paintKey = landscapeKey = undefined;
    // Commit makes the newly constructed structure genuinely owned; do NOT hide it back.
    restoreGhostVis = undefined;
    lastGhost = false;

    if (isReduced() || !move.setPose) {
      animMap.clear();
      ringState.active = false;
      ringMesh.visible = false;
      move(m);
    } else {
      for (const k of Object.keys(move.roots)) {
        if (!animMap.has(k)) move.clearPose?.(k, m);
      }
      for (const [k] of animMap) {
        const st = ensureAnim(k, m, false);
        st.targetY = 0;
        st.settleElapsed = 0;
        st.settleDuration = 0.26;
      }
      if (lastId) {
        triggerRing(resolve(m, lastId), 0x18ce81);
      }
    }
    paint(draft.paint ?? {}, state);
    landscape(fixed, { ...state, layout3d: { current: draft } }, labels);
    renderer.shadowMap.needsUpdate = true;
    invalidate();
  }

  function hide() {
    group.visible = false;
    shadowMesh.visible = false;
    ringState.active = false;
    ringMesh.visible = false;
    animMap.clear();
    restore?.();
    restoreGhostVis?.();
    restore = restoreGhostVis = selected = lastColor = paintKey = landscapeKey = undefined;
    lastGhost = false;
    const saved = state.layout3d?.current;
    activeMoves = saved?.moves ?? {};
    move.clearAllPoses?.();
    move(activeMoves);
    paint(saved?.paint ?? {}, state);
    landscape(fixed, state, labels);
    renderer.shadowMap.needsUpdate = true;
    invalidate();
  }

  function tick(dt, reduced = isReduced()) {
    const stepDt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    if (reduced) {
      if (animMap.size > 0 || ringState.active) {
        for (const id of animMap.keys()) {
          move.clearPose?.(id, activeMoves);
        }
        animMap.clear();
        ringState.active = false;
        ringMesh.visible = false;
        shadowMesh.visible = false;
        return true;
      }
      return false;
    }

    let animating = false;
    if (group.visible && selected) hoverClock += stepDt;

    const posAlpha = 1 - Math.exp(-stepDt * 20);
    const angAlpha = 1 - Math.exp(-stepDt * 18);
    const liftAlpha = 1 - Math.exp(-stepDt * 18);

    for (const [id, st] of animMap) {
      const isCurrentSelected = group.visible && id === selected;
      st.x += (st.targetX - st.x) * posAlpha;
      st.z += (st.targetZ - st.z) * posAlpha;
      st.angle += (st.targetAngle - st.angle) * angAlpha;
      st.y += (st.targetY - st.y) * liftAlpha;

      const bob = isCurrentSelected
        ? Math.sin(hoverClock * 3.2) * 0.032 * Math.min(1, st.y / 0.4)
        : 0;

      let sy = 1,
        sxz = 1;
      let settling = false;
      if (st.settleElapsed < st.settleDuration) {
        st.settleElapsed = Math.min(st.settleDuration, st.settleElapsed + stepDt);
        const u = st.settleElapsed / st.settleDuration;
        const wave = Math.sin(u * Math.PI * 2) * (1 - u);
        sy = 1 - st.settleAmp * wave;
        sxz = 1 + st.settleAmp * 0.5 * wave;
        settling = st.settleElapsed < st.settleDuration;
      }

      const movedEnough =
        Math.abs(st.targetX - st.x) > 0.004 ||
        Math.abs(st.targetZ - st.z) > 0.004 ||
        Math.abs(st.targetAngle - st.angle) > 0.004 ||
        Math.abs(st.targetY - st.y) > 0.004;

      if (!isCurrentSelected && !settling && !movedEnough) {
        move.clearPose?.(id, activeMoves);
        animMap.delete(id);
        continue;
      }

      move.setPose?.(id, st.x, st.z, st.angle, Math.max(0, st.y + bob), sxz, sy, sxz);

      if (isCurrentSelected) {
        const liftRatio = Math.max(0, Math.min(1, (st.y + bob) / 0.45));
        shadowMesh.visible = true;
        shadowMesh.position.set(st.x, 0.108, st.z);
        shadowMesh.scale.set(
          st.w * 2 + liftRatio * 0.55,
          st.h * 2 + liftRatio * 0.55,
          1,
        );
        shadowMesh.material.opacity = 0.28 - liftRatio * 0.08;
      }
      animating = true;
    }

    if (ringState.active) {
      ringState.elapsed += stepDt;
      const u = Math.min(1, ringState.elapsed / ringState.duration);
      if (u >= 1) {
        ringState.active = false;
        ringMesh.visible = false;
      } else {
        ringMesh.position.set(ringState.x, 0.12, ringState.z);
        ringMesh.scale.setScalar(ringState.baseRadius * (0.85 + 0.45 * u));
        ringMat.opacity = 0.52 * Math.pow(1 - u, 1.4);
        animating = true;
      }
    }

    return animating;
  }

  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), -0.04);

  function project(e) {
    const rect = cv.getBoundingClientRect();
    cam.updateMatrixWorld();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      ),
      cam,
    );
    return ray.ray.intersectPlane(plane, new T.Vector3());
  }

  function pick(e, m, active) {
    const point = project(e);
    let hit,
      min = Infinity;
    scene.updateMatrixWorld();
    for (const id of Object.keys(items)) {
      if (!active(id)) continue;
      const p = resolve(m, id),
        root = move.roots[id];
      if (root) {
        const face = ray.intersectObject(root, true).find((h) => {
          for (let o = h.object; o; o = o.parent) if (!o.visible) return false;
          return true;
        });
        if (face && face.distance < min) {
          hit = id;
          min = face.distance;
        }
      } else {
        const size = new T.Vector3(
          2 * p.w,
          id === "motel" ? 12 : slots[id] ? 2 : 4,
          2 * p.h,
        );
        const near = ray.ray.intersectBox(
          new T.Box3().setFromCenterAndSize(
            new T.Vector3(p.x, size.y / 2, p.z),
            size,
          ),
          new T.Vector3(),
        );
        if (near && near.distanceTo(ray.ray.origin) < min) {
          hit = id;
          min = near.distanceTo(ray.ray.origin);
        }
      }
      if (
        !hit &&
        point &&
        Math.abs(point.x - p.x) <= p.w &&
        Math.abs(point.z - p.z) <= p.h
      )
        hit = id;
    }
    return hit;
  }

  return { show, hide, commit, onDrop, tick, project, pick, cv };
}
