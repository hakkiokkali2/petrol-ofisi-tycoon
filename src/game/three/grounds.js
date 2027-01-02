import * as T from "three";
import {
  WORLD_HALF_LENGTH,
  WORLD_OUTER_X, eastOuterX, ROAD_HALF_WIDTH,
  colors,
  gate,
  items,
  resolve,
  transform,
} from "./layout";
import { isInLockedLand } from "./landParcels.js";
export function grounds(scene, box) {
  const g = new T.BufferGeometry(),
    verts = [],
    indices = [];
  const cells = [];
  for (const side of [-1, 1]) {
    const limit = WORLD_HALF_LENGTH;
    for (let x = 7; x < (side < 0 ? WORLD_OUTER_X : eastOuterX({ westLayout: "parallel" })); x += 2)
      for (let z = 1 - limit; z < limit; z += 2) {
        const a = side * x,
          i = verts.length / 3;
        // Keep the sidewalk band (|x| <= 8.7) recessed so distant cameras never swallow the sidewalk.
        const gy = x === 7 ? -0.18 : 0.04;
        const x0 = x === 9 && side > 0 ? 8.7 : a - 1;
        const x1 = x === 9 && side < 0 ? -8.7 : a + 1;
        verts.push(
          x0,
          gy,
          z - 1,
          x0,
          gy,
          z + 1,
          x1,
          gy,
          z + 1,
          x1,
          gy,
          z - 1,
        );
        indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
        cells.push(a + "," + z);
      }
  }
  const gates = addGatePaint(scene);
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const col = new T.BufferAttribute(new Float32Array(verts.length), 3);
  g.setAttribute("color", col);
  const ground = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true }),
  );
  ground.receiveShadow = true;
  const group = new T.Group();
  group.add(ground);
  scene.add(group);
  const meadowBase = new T.Color(0x89bb66).offsetHSL(0, -0.16, -0.04);
  return (paint, state = null) => {
    const hidden = state?.westLayout === "parallel" && !state.rearLandUnlocked;
    for (const mesh of gates?.children ?? []) {
      mesh.setMatrixAt(0, hidden ? mesh.userData.hidden : mesh.userData.west);
      mesh.instanceMatrix.needsUpdate = true;
    }
    // East columns are appended last, so legacy saves can hide the extension.
    const columns = (WORLD_OUTER_X + eastOuterX(state) - 2 * ROAD_HALF_WIDTH) / 2;
    g.setDrawRange(0, columns * WORLD_HALF_LENGTH * 6);
    const color = new T.Color();
    cells.forEach((key, i) => {
      const custom = paint[key];
      const [x, z] = key.split(",").map(Number);
      if (state && isInLockedLand(x, z, state)) {
        color.copy(meadowBase);
        const patch =
          (((Math.floor((x + 60) / 4) * 7 + Math.floor((z + 60) / 4) * 13) & 3) -
            1.5) *
          0.012;
        color.offsetHSL(0, 0, patch);
      } else if (custom) {
        color.set(colors[custom]);
      } else if (state) {
        color.set("#747a7e");
      } else {
        color.set("#c3c1b8");
      }
      for (let j = 0; j < 4; j++)
        col.setXYZ(i * 4 + j, color.r, color.g, color.b);
    });
    col.needsUpdate = true;
  };
}
export function attach(scene, objects) {
  const bindings = [];
  const rootMap = {};
  const visualPoses = new Map();
  for (const [id, parts] of Object.entries(objects)) {
    const root = new T.Group();
    scene.add(root);
    for (const obj of parts) if (obj) root.add(obj);
    bindings.push([id, root]);
    rootMap[id] = root;
  }

  // Apply arbitrary visual pose (x, y, z, angle, scale) pivoting cleanly around the parcel's
  // true center (origX, origZ) instead of swinging around world origin (0, 0, 0).
  function applyPivotTransform(
    id,
    root,
    vx,
    vz,
    vAngle,
    vy = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    const spec = items[id];
    const origX = spec ? spec[1] : 0;
    const origZ = spec ? spec[2] : 0;
    const c = Math.cos(vAngle),
      s = Math.sin(vAngle);
    const rx = vx - (c * sx * origX + s * sz * origZ);
    const rz = vz - (-s * sx * origX + c * sz * origZ);
    root.position.set(rx, vy, rz);
    root.rotation.y = vAngle;
    root.scale.set(sx, sy, sz);
  }

  const move = (moves) => {
    visualPoses.clear();
    for (const [id, root] of bindings) {
      const p = resolve(moves, id),
        [x, z] = p.point(0, 0);
      root.position.set(x, 0, z);
      root.rotation.y = p.angle;
      root.scale.set(1, 1, 1);
    }
  };

  move.roots = rootMap;
  move.visualPoses = visualPoses;

  move.setPose = (id, vx, vz, vAngle, vy = 0, sx = 1, sy = 1, sz = 1) => {
    const root = rootMap[id];
    if (!root) return;
    applyPivotTransform(id, root, vx, vz, vAngle, vy, sx, sy, sz);
    const spec = items[id];
    visualPoses.set(id, {
      x: vx,
      y: vy,
      z: vz,
      angle: vAngle,
      origX: spec ? spec[1] : 0,
      origZ: spec ? spec[2] : 0,
    });
  };

  move.clearPose = (id, moves) => {
    visualPoses.delete(id);
    const root = rootMap[id];
    if (!root || !moves) return;
    const p = resolve(moves, id),
      [x, z] = p.point(0, 0);
    root.position.set(x, 0, z);
    root.rotation.y = p.angle;
    root.scale.set(1, 1, 1);
  };

  move.clearAllPoses = () => {
    visualPoses.clear();
    for (const [, root] of bindings) {
      root.scale.set(1, 1, 1);
      root.position.y = 0;
    }
  };

  // Transform a building-local point (u, v, yaw) using the live visual pose if animating,
  // or the logical layout transform otherwise. Returns [x, z, yaw, y].
  move.transformPoint = (moves, id, u, v, yaw = 0) => {
    const vp = visualPoses.get(id);
    if (vp) {
      const du = u - vp.origX;
      const dv = v - vp.origZ;
      const c = Math.cos(vp.angle),
        s = Math.sin(vp.angle);
      return [
        vp.x + c * du + s * dv,
        vp.z - s * du + c * dv,
        yaw + vp.angle,
        vp.y,
      ];
    }
    const [x, z, a] = transform(moves, id, u, v, yaw);
    return [x, z, a, 0];
  };

  return move;
}

// Gates never move. Two shared batches survive every layout rebuild.
function addGatePaint(scene) {
  if (typeof document === "undefined" || !document.createElement) return;
  const group = new T.Group();
  group.name = "gate-paint";
  scene.add(group);
  for (const entry of [true, false]) {
    const text = entry ? "GİRİŞ" : "ÇIKIŞ";
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#eeeada";
    ctx.textAlign = "center";
    ctx.font = "900 144px Arial, sans-serif";
    ctx.fillText(text, 256, 338, 474);
    ctx.beginPath();
    ctx.moveTo(256, 20);
    for (const [x, y] of [
      [334, 104],
      [278, 104],
      [278, 192],
      [234, 192],
      [234, 104],
      [178, 104],
    ])
      ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mat = new T.MeshStandardMaterial({
      map,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      roughness: 1,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.09,
    });
    mat.userData.managedSign = true;
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(3.4, 2.55), mat, 2);
    mesh.name = text;
    for (const side of [-1, 1]) {
      const [, z] = gate(side, entry);
      const x = side * 10.75;
      const d = side * (entry ? 1 : -1);
      const matrix = new T.Matrix4()
        .makeRotationY((-d * Math.PI) / 2)
        .multiply(new T.Matrix4().makeRotationX(-Math.PI / 2));
      mesh.setMatrixAt(side > 0 ? 1 : 0, matrix.setPosition(x, 0.092, z));
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.userData.west = new T.Matrix4();
    mesh.getMatrixAt(0, mesh.userData.west);
    mesh.userData.hidden = new T.Matrix4().makeTranslation(0,-5,0);
    group.add(mesh);
  }
  group.userData.dispose = () => {
    for (const mesh of group.children) {
      mesh.material.map.dispose();
      mesh.material.dispose();
      mesh.geometry.dispose();
      mesh.dispose();
    }
    group.clear();
    group.removeFromParent();
  };
  return group;
}
