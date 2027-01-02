import * as T from "three";

// A single dynamic buffer. In battery and reduced-motion modes only the sky changes.
export function createRain(scene) {
  const lines = new Float32Array(6 * 1800);
  const geo = new T.BufferGeometry();
  const attr = new T.BufferAttribute(lines, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", attr);
  const rain = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      color: 0xc3d8ed,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  rain.material.opacity = 0;
  const direction = new T.Vector3();
  let cx = 0,
    cz = 0,
    radius = 90;
  function seed(i, top) {
    const x = (Math.random() * 2 - 1) * radius,
      z = (Math.random() * 2 - 1) * radius,
      y = top ? 13 : Math.random() * 13;
    lines[i] = cx + x;
    lines[i + 1] = y;
    lines[i + 2] = cz + z;
    lines[i + 3] = cx + x + 0.08;
    lines[i + 4] = y - 0.45;
    lines[i + 5] = cz + z;
  }
  for (let i = 0; i < lines.length; i += 6) seed(i, false);
  let elapsed = 0;
  return (dt, enabled, preset, camera, reduced) => {
    const off = reduced || preset === "battery";
    const alpha = rain.material.opacity;
    rain.material.opacity = off
      ? 0
      : Math.max(0, Math.min(0.46, alpha + (enabled ? dt : -dt)));
    const visible = rain.material.opacity > 0;
    const change = rain.visible !== visible;
    rain.visible = visible;
    if (!visible) return change;
    elapsed += dt;
    if (!change && elapsed < 1 / 30) return false;
    const count = preset === "high" ? 1800 : 900;
    if (camera) {
      camera.getWorldDirection(direction);
      const depth = (6 - camera.position.y) / direction.y;
      cx = camera.position.x + direction.x * depth;
      cz = camera.position.z + direction.z * depth;
      const halfDepth = camera.top / Math.abs(direction.y);
      radius = Math.max(20, Math.hypot(camera.right, halfDepth) + 12);
    }
    geo.setDrawRange(0, count * 2);
    for (let i = 0; i < count * 6; i += 6) {
      lines[i] += 2 * elapsed;
      lines[i + 3] += 2 * elapsed;
      lines[i + 1] -= 12 * elapsed;
      lines[i + 4] -= 12 * elapsed;
      if (
        change ||
        Math.abs(lines[i] - cx) > radius ||
        Math.abs(lines[i + 2] - cz) > radius
      )
        seed(i, false);
      else if (lines[i + 1] < 0) seed(i, true);
    }
    attr.needsUpdate = true;
    elapsed = 0;
    return true;
  };
}
