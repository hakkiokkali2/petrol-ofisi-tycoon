import { DEPOT_SHIFT } from "./sites";
import * as T from "three";

// The depot behind the market has a separate approach from the pump lanes.
export function buildDepot({ scene, group, box, mesh }) {
  const steel = 0xe3e6dc,
    ink = 0x29343a,
    red = 0xc54131;
  const apron = group(() => {
    for (const z of [-21, -16.4]) {
      for (let j = 0; j < 7; j++)
        box(7 + j * 3.35, 0.046, z + 1.85, 2, 0.01, 0.11, 0xf3e4b4);
    }
    for (let x of [8, 11]) {
      mesh(new T.CylinderGeometry(1.28, 1.28, 3.2, 12), steel, x, 1.64, -13.9);
      mesh(new T.CylinderGeometry(1.3, 1.3, 0.45, 12), red, x, 2.5, -13.9);
    }

  });
  apron.position.z = DEPOT_SHIFT;
  function truck(tanker) {
    const color = tanker ? red : 0x286d75;
    const vehicle = group(() => {
      box(0, 0.72, 0, 2.38, 0.45, 7.15, ink);
      box(0, 1.76, 2.5, 2.4, 2.17, 2.06, color);
      box(0, 2.15, 2.64, 2.43, 0.79, 1.86, 0x324c5d);
      box(0, 1.16, 3.55, 1.21, 0.38, 0.09, ink);
      for (let side of [-1, 1]) {
        box(0.9 * side, 1.16, 3.56, 0.38, 0.27, 0.09, steel);
        for (const z of [-2.55, -1.24, 2.48]) {
          mesh(
            new T.CylinderGeometry(0.53, 0.53, 0.4, 12),
            ink,
            side * 1.1,
            0.59,
            z,
          ).rotation.z = Math.PI / 2;
          mesh(
            new T.CylinderGeometry(0.29, 0.29, 0.04, 10),
            steel,
            side * 1.31,
            0.59,
            z,
          ).rotation.z = Math.PI / 2;
        }
      }
      if (tanker) {
        mesh(
          new T.CylinderGeometry(1.19, 1.19, 4.66, 14),
          steel,
          0,
          2.06,
          -1.14,
        ).rotation.x = Math.PI / 2;
        for (const z of [-2.5, 0.1])
          mesh(
            new T.CylinderGeometry(1.22, 1.22, 0.34, 14),
            color,
            0,
            2.06,
            z,
          ).rotation.x = Math.PI / 2;
      } else {
        box(0, 2, -1.11, 2.32, 2.29, 4.65, steel);
        for (const side of [-1, 1])
          box(1.17 * side, 2, -1.11, 0.05, 0.58, 4.38, color);
      }
    }, false);
    vehicle.visible = false;
    return vehicle;
  }
  return { apron,fuel: truck(true), supply: truck(false) };
}
