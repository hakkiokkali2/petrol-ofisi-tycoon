import * as T from "three";
import { colors, gate, items, resolve, transform } from "./layout";
export function grounds(scene, box, sign) {
  const g = new T.BufferGeometry(),
    verts = [],
    indices = [];
  const cells = [];
  for (const side of [-1, 1]) {
    const limit = side < 0 ? 52 : 42;
    for (let x = 7; x < 56; x += 2)
      for (let z = 1 - limit; z < limit; z += 2) {
        const a = side * x,
          i = verts.length / 3;
        verts.push(
          a - 1,
          0.04,
          z - 1,
          a - 1,
          0.04,
          z + 1,
          a + 1,
          0.04,
          z + 1,
          a + 1,
          0.04,
          z - 1,
        );
        indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
        cells.push(a + "," + z);
      }
    for (let z = -limit + 1; z < limit; z += 2) {
      if (Math.abs(z) > limit - 6) continue;
      box(side * 5.89, 0.11, z, 0.21, 0.22, 2, 0xe2dfce);
    }
    for (const entry of [true, false]) {
      const [x, z] = gate(side, entry),
        d = side * (entry ? 1 : -1);
      box(x, 1.54, z + (z > 0 ? -3.4 : 3.4), 0.13, 3, 0.15, 0x273c40);
      box(
        x,
        3,
        z + (z > 0 ? -3.4 : 3.4),
        4.9,
        1.1,
        0.18,
        entry ? 0x287e63 : 0xb64834,
      );
      sign(x, 3, z + (z > 0 ? -3.29 : 3.51), entry ? "GİRİŞ" : "ÇIKIŞ", 4.75);
      box(x, 0.085, z, 3.5, 0.014, 0.32, 0xfff3bf);
      for (const h of [-1, 1])
        box(
          x + d * 0.97,
          0.086,
          z + h * 0.45,
          1.52,
          0.014,
          0.29,
          0xfff3bf,
        ).rotation.y = d * h * 0.7;
    }
  }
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
  return (paint) => {
    const color = new T.Color();
    cells.forEach((key, i) => {
      const [x, z] = key.split(",").map(Number);
      const custom = paint[key];
      if (custom) {
        color.set(colors[custom]);
      } else {
        const edgeRoad = Math.abs(x) < 11 || Math.abs(z) >= (x < 0 ? 47 : 37);
        color.set(colors[edgeRoad ? "road" : "concrete"]);
        // Subtle natural slab tone variation on unpainted wide concrete (no flat plastic gray)
        if (!edgeRoad) {
          const slab = ((Math.floor((x + 60) / 6) + Math.floor((z + 60) / 6)) & 1)
            ? 0.014
            : -0.012;
          color.offsetHSL(0, 0, slab);
        }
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
  function applyPivotTransform(id, root, vx, vz, vAngle, vy = 0, sx = 1, sy = 1, sz = 1) {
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
