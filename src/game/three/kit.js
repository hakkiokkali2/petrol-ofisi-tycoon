import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
// A fixed number of geometry buffers for the whole station, including moving parts.
export function kit(scene, fixed = false) {
  const material = new T.MeshStandardMaterial({ roughness: 0.78 });
  const counts = fixed ? [1800, 160, 400, 320] : [3200, 320, 900, 420];
  const layers = [
    new T.BoxGeometry(),
    new RoundedBoxGeometry(1, 1, 1, 1, 0.14),
    new T.CylinderGeometry(0.5, 0.5, 1, 12),
    new T.DodecahedronGeometry(0.5),
  ].map((geo, i) => {
    const layer = new T.InstancedMesh(geo, material, counts[i]);
    layer.frustumCulled = false;
    layer.count = 0;
    layer.castShadow = fixed;
    layer.receiveShadow = true;
    if (!fixed) layer.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(layer);
    return layer;
  });
  let tint;
  const pose = new T.Object3D(),
    base = new T.Object3D(),
    color = new T.Color();
  base.rotation.order = "YXZ";
  function at(x = 0, z = 0, yaw = 0, y = 0, pitch = 0, roll = 0) {
    base.position.set(x, y, z);
    base.rotation.set(pitch, yaw, roll, "YXZ");
    base.updateMatrix();
  }
  function part(i, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
    const o = layers[i],
      n = o.count;
    if (n >= counts[i]) throw Error("3D model budget exceeded " + i);
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    pose.matrix.premultiply(base.matrix);
    o.setMatrixAt(n, pose.matrix);
    o.setColorAt(n, color.set(tint??c));
    o.count++;
  }
  return {
    at,
    tint(value){tint=value},
    box: part.bind(null, 0),
    soft: part.bind(null, 1),
    tube: part.bind(null, 2),
    ball: part.bind(null, 3),
    begin() {
      tint=undefined;at();
      for (const l of layers) l.count = 0;
    },
    end() {
      for (const l of layers) {
        l.visible = l.count > 0;
        if (l.visible)
          for (const a of [l.instanceMatrix, l.instanceColor]) {
            a.clearUpdateRanges();
            a.addUpdateRange(0, l.count * a.itemSize);
            a.needsUpdate = true;
          }
      }
    },
    counts: () => layers.map((l) => l.count),
  };
}
