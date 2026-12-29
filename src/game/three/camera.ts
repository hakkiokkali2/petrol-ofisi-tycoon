import { WORLD_HALF_LENGTH, WORLD_OUTER_X, resolve } from "./layout";
import { sites, level, places } from "./operations";
import { PUMP_SITES, SHOPS } from "./sites";
import type { RuntimeGameState } from "../../core/types";

const elevation = (24 * Math.PI) / 180;
const azimuth = (35 * Math.PI) / 180;
const cos = Math.cos(azimuth),
  sin = Math.sin(azimuth);
export const offset = {
  x: -90 * sin * Math.cos(elevation),
  y: 90 * Math.sin(elevation),
  z: 90 * cos * Math.cos(elevation),
};

export function groundShift(dx: number, dy: number, unit: number) {
  const forward = dy / Math.sin(elevation);
  return {
    x: (cos * dx - sin * forward) * unit,
    z: (sin * dx + cos * forward) * unit,
  };
}

export function framing(
  s: RuntimeGameState,
  w: number,
  h: number,
  overview = false,
) {
  // Fit projected extents at the chosen angle, leaving room for the left dock and HUD.
  const u: number[] = [],
    v: number[] = [];
  function include(
    x: number,
    z: number,
    width: number,
    depth: number,
    height: number,
  ) {
    for (const a of [x - width / 2, x + width / 2])
      for (const b of [z - depth / 2, z + depth / 2]) {
        u.push(a * cos + b * sin);
        const row = (a * sin - b * cos) * Math.sin(elevation);
        v.push(
          row - Math.cos(elevation),
          row + (height - 1) * Math.cos(elevation),
        );
      }
  }
  if (overview) {
    // Symmetric overview around highway centerline (X = 0): fits full West [-56..-6, ±52]
    // and East [+6..+56, ±52] boundaries at identical scale on mobile and desktop.
    include(0, 0, WORLD_OUTER_X * 2, WORLD_HALF_LENGTH * 2, 12);
  } else {
    include(13.5, 1, 18, 16, 5);
    include(0, 0, 10, 24, 1);
    for (const [j, p] of PUMP_SITES.entries())
      if (s.upgrades.pumps > j) include(p.x, p.z, 7, 10, 3);
    if (s.investments.heavyTruckBay) include(-12, 19, 14, 16, 4);
    for (const [id, site] of Object.entries(SHOPS)) {
      if (id !== "market" && !s.facilities[id as keyof typeof s.facilities])
        continue;
      const cafe = id === "highwayCafe";
      include(
        site.x,
        site.z,
        cafe ? 7 : site.width,
        cafe ? site.width : 7,
        site.height + 0.5,
      );
    }
    for (const id of sites)
      if (level(s, id)) {
        const [x, z] = places[id];
        include(x, z, id === "parkingLot" ? 18 : 10, 12, id === "motel" ? 14 : 6);
      }
    const m = s.layout3d?.current.moves ?? {};
    for (const id of new Set(["office", ...Object.keys(m)])) {
      const p = resolve(m, id);
      include(p.x, p.z, p.w * 2, p.h * 2, id === "motel" ? 14 : 8);
    }
  }
  const left = Math.min(70, w * 0.17),
    right = 12,
    edge = Math.min(h * 0.2, 84);
  const unit = Math.max(
    (Math.max(...u) - Math.min(...u) + 4) / Math.max(1, w - left - right),
    (Math.max(...v) - Math.min(...v) + 3) / Math.max(1, h - 2 * edge),
  );
  const center = groundShift(
    (Math.min(...u) + Math.max(...u) - (left - right) * unit) / 2,
    -(Math.min(...v) + Math.max(...v)) / 2,
    1,
  );
  return { width: unit * w, ...center };
}

export function nearZoom(width: number, w: number, h: number) {
  return Math.min(6, Math.max(1.55, width / (w > h ? 46 : 30)));
}

// Leave headroom for a panned focus, low-angle shots and tall silhouettes.
// A vertical orthographic half-span projects to top / sin(elevation) on land.
export const CAMERA_DISTANCE = 600;
export function fitGround(halfWidth:number, aspect:number, sinElevation:number) {
  const slope = Math.max(0.01, aspect * sinElevation);
  return Math.min(halfWidth, 490 / Math.hypot(1, 1 / slope));
}
