import * as T from "three";

// A single dynamic buffer. In battery and reduced-motion modes only the sky changes.
export function createRain(scene) {
  const lines = new Float32Array(6 * 300);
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
  function seed(i, top) {
    const x = Math.random() * 62 - 31,
      z = Math.random() * 62 - 31,
      y = top ? 13 : Math.random() * 13;
    lines[i] = x;
    lines[i + 1] = y;
    lines[i + 2] = z;
    lines[i + 3] = x + 0.08;
    lines[i + 4] = y - 0.45;
    lines[i + 5] = z;
  }
  for (let i = 0; i < lines.length; i += 6) seed(i, false);
  let elapsed = 0;
  return (dt, enabled, preset) => {
    const visible = enabled && preset !== "battery";
    const change = rain.visible !== visible;
    rain.visible = visible;
    if (!visible) return change;
    elapsed += dt;
    if (!change && elapsed < 1 / 30) return false;
    const count = preset === "high" ? 300 : 130;
    geo.setDrawRange(0, count * 2);
    for (let i = 0; i < count * 6; i += 6) {
      lines[i] += 2 * elapsed;
      lines[i + 3] += 2 * elapsed;
      lines[i + 1] -= 12 * elapsed;
      lines[i + 4] -= 12 * elapsed;
      if (lines[i + 1] < 0) seed(i, true);
    }
    attr.needsUpdate = true;
    elapsed = 0;
    return true;
  };
}
