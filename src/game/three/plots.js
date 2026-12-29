import { buildDepot } from "./depot";
import { createMarket } from "./market.js";
import { createPump } from "./models/pump.js";
import * as T from "three";
import { PUMP_SITES, SHOPS } from "./sites";

// Each changing plot owns its geometry. Batch once and toggle on purchase.
export function buildPlots({
  scene,
  box,
  mesh,
  sign,

  pump,
  shop,

  batch,
}) {
  const ink = 0x263741,
    cream = 0xf7efe2,
    red = 0xc83c35,
    green = 0x297763;
  function group(draw, fixed = true) {
    const start = scene.children.length;
    draw();
    const result = new T.Group();
    for (const child of scene.children.slice(start)) result.add(child);
    batch(result);
    result.traverse((o) => {
      if (o.isMesh) o.castShadow = fixed;
    });
    scene.add(result);
    return result;
  }
  const pumps = PUMP_SITES.map(({ x, z, direction }, j) => {
    const p = createPump(x, z, {
      label: String(j + 1),
      primarySide: -direction,
    });
    scene.add(p.group);
    return p;
  });
  const pads = pumps.map((p) => p.group);
  const freightPump = createPump(-12, 19, {
    variant: "heavy",
    label: "TIR",
  });
  scene.add(freightPump.group);
  const freight = freightPump.group;
  const plots = {},
    guests = {},
    markers = {};
  let market;
  for (const [id, { x, z, label, width }] of Object.entries(SHOPS)) {
    const walk = id === "market" || id === "highwayCafe";
    if (id === "market") {
      market = createMarket(x, z);
      plots[id] = market.group;
      scene.add(market.group);
    } else
      plots[id] = group(() => {
        if (walk) {
          shop(x, z, width, 1, label);
          for (let dx of [-2.4, 2.4]) {
            const a = x + dx;
            box(a, 0.52, z + 6.1, 0.13, 0.95, 0.13, ink);
            mesh(
              new T.CylinderGeometry(0.76, 0.76, 0.1, 12),
              0xc5854b,
              a,
              1,
              z + 6.1,
            );
            for (let s of [-1, 1])
              box(a + s * 0.89, 0.33, z + 6.1, 0.53, 0.6, 0.53, green);
          }
        } else {
          const accent =
            id === "carWash"
              ? 0x347b99
              : id === "tireService"
                ? 0xe7a539
                : green;
          for (let side of [-1, 1]) {
            box(x + side * 1.95, 1.8, z, 0.25, 3.6, 4.6, cream);
            box(x + side * 1.73, 0.085, z, 0.12, 0.045, 10, 0xf8db91);
          }
          box(x, 3.62, z, 4.9, 0.55, 5, accent);
          box(x, 3.97, z, 4.64, 0.17, 4.7, cream);
          sign(x, 3.6, z + 2.52, label, 3.6);
          if (id === "carWash") {
            for (let side of [-1, 1])
              for (let n = 0; n < 8; n++)
                mesh(
                  new T.CylinderGeometry(0.42, 0.42, 0.3, 10),
                  n % 2 ? 0x467fa3 : 0x9ac8d7,
                  x + side * 1.48,
                  0.38 + n * 0.31,
                  z + 1.45,
                );
          } else if (id === "tireService") {
            for (let n = 0; n < 4; n++)
              mesh(
                new T.CylinderGeometry(0.42, 0.42, 0.27, 12),
                ink,
                x + 2.28,
                0.2 + n * 0.29,
                z + 2.6,
              );
            box(x - 1.48, 0.6, z + 1.9, 0.52, 1, 0.62, red);
          } else {
            box(x + 1.57, 1.12, z + 1.55, 0.64, 2.2, 0.65, green);
            box(x + 1.57, 1.46, z + 1.9, 0.49, 0.48, 0.06, ink);
          }
        }
      });
    if (id !== "market")
      markers[id] = group(() => {
        box(x, 0.055, z, width, 0.022, 5.6, 0xb0b49d);
        box(x, 0.83, z, 0.14, 1.6, 0.16, ink);
        box(x, 1.5, z, 3.75, 0.86, 0.16, cream);
        sign(x, 1.5, z + 0.1, "+ " + label, 3.5);
      }, false);
    if (id === "highwayCafe") {
      for (const part of [plots[id], markers[id]]) {
        part.rotation.y = -Math.PI / 2;
        part.position.set(x + z, 0, z - x);
      }
    }
    guests[id] = new T.Group();
    guests[id].visible = false;
  }
  const trucks = buildDepot({ scene, group, box, mesh });
  return {
    freight,
    freightPump,
    pads,
    pumps,
    plots,
    guests,
    markers,
    trucks,
    market,
  };
}
