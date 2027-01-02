// Opt in via ?perf=1. Keep measurements local to this scene.
export function performancePanel(host, renderer) {
  if (new URLSearchParams(location.search).get("perf") !== "1") return null;
  const panel = document.createElement("div");
  panel.style.cssText = "position:absolute;left:6px;top:22%;z-index:20;pointer-events:none;white-space:pre;background:#071726e6;color:#bff7dc;padding:7px;border-radius:6px;font:11px/1.5 monospace";
  host.append(panel);
  let last, start, waits = 0, limits = 0;
  const samples = [];
  return {
    wait(limit) {
      if (limit) limits++;
      else waits++;
    },
    frame(now) {
      const gap = now - last;
      last = now;
      if (!start || gap > 1500) {
        start = now;
        samples.length = 0;
        return;
      }
      samples.push(gap);
      if (now - start < 1000) return;
      const fps = Math.round(samples.length * 1000 / (now - start));
      samples.sort((a,b) => a-b);
      const p95 = Math.round(samples[Math.ceil(samples.length * .95) - 1]);
      const {render, memory} = renderer.info;
      panel.textContent = [
        fps + " FPS · p95 " + p95 + " ms",
        render.calls + " çizim · " + render.triangles + " üçgen",
        memory.geometries + " geometri · " + memory.textures + " doku",
        "Servis bekleme " + waits + " · sınır " + limits,
      ].join("\n");
      samples.length = 0;
      start = now;
    },
  };
}
