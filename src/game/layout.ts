import type { FacilityId, FuelType } from '../core/types';

export const WORLD_W = 800;
export const WORLD_H = 640;

export interface Vec2 {
  x: number;
  y: number;
}

export interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PumpBayLayout {
  index: number;
  pumpX: number;
  pumpY: number;
  laneX: number;
  stopY: number;
  pumpBounds: RectBox;
}

export interface FacilityPlot {
  id: FacilityId;
  x: number;
  y: number;
  w: number;
  h: number;
  bounds: RectBox;
  label: string;
}

// Top 54px kept cleanly open for corner HUD pills (clock/market + mission)
export const FORECOURT_BOUNDS = {
  x: 18,
  y: 196,
  w: 764,
  h: 302,
};

export const HIGHWAY_TOP_Y = 500;
export const HIGHWAY_EAST_Y = 530; // Left -> Right (station side)
export const HIGHWAY_MEDIAN_Y = 564;
export const HIGHWAY_WEST_Y = 598; // Right -> Left (opposite ambient traffic)
export const HIGHWAY_BOTTOM_Y = 628;

export const ENTRY_X = 128;
export const LOWER_ROAD_Y = 448;
export const UPPER_EXIT_Y = 236;
export const SERVICE_APRON_Y = 186;
export const WALKWAY_Y = 169;
export const EXIT_X = 684;

export const TANKER_LANE_X = 72;
export const TANKER_STOP_Y = 346;
export const TANK_HATCH_X = 38;
export const TANK_HATCH_Y = 346;
export const TANK_HATCH_YS: Record<FuelType, number> = {
  benzin: 316,
  dizel: 346,
  lpg: 376,
};

export const CANOPY_RECT: RectBox = {
  x: 156,
  y: 278,
  w: 482,
  h: 132,
};

export const TOTEM_POS: Vec2 = { x: 64, y: 468 };
export const LED_SIGN_POS: Vec2 = { x: 742, y: 474 };

export const PUMP_BAYS: PumpBayLayout[] = [0, 1, 2, 3].map((index) => {
  const pumpX = 186 + index * 118;
  const laneX = pumpX + 38;
  const pumpY = 344;
  return {
    index,
    pumpX,
    pumpY,
    laneX,
    stopY: 344,
    pumpBounds: {
      x: pumpX - 13,
      y: pumpY - 30,
      w: 26,
      h: 60,
    },
  };
});

export const FACILITY_PLOTS: FacilityPlot[] = [
  { id: 'market', label: '7/24 Market', x: 98, y: 108, w: 136, h: 104, bounds: { x: 30, y: 56, w: 136, h: 104 } },
  { id: 'carWash', label: 'Oto Yıkama', x: 249, y: 108, w: 136, h: 104, bounds: { x: 181, y: 56, w: 136, h: 104 } },
  { id: 'tireService', label: 'Lastik & Bakım', x: 400, y: 108, w: 136, h: 104, bounds: { x: 332, y: 56, w: 136, h: 104 } },
  { id: 'evCharger', label: 'EV Hızlı Şarj', x: 551, y: 108, w: 136, h: 104, bounds: { x: 483, y: 56, w: 136, h: 104 } },
  { id: 'highwayCafe', label: 'Otoyol Kafe', x: 702, y: 108, w: 136, h: 104, bounds: { x: 634, y: 56, w: 136, h: 104 } },
];

export const FACILITY_SERVICE_SLOTS: {
  carWash: Vec2;
  tireService: Vec2;
  evSlots: [Vec2, Vec2];
} = {
  carWash: { x: 249, y: SERVICE_APRON_Y },
  tireService: { x: 400, y: SERVICE_APRON_Y },
  evSlots: [
    { x: 528, y: SERVICE_APRON_Y },
    { x: 574, y: SERVICE_APRON_Y },
  ],
};

export interface SampledPath {
  points: Vec2[];
  cumDist: number[];
  totalLength: number;
}

export function buildSmoothPath(controlPoints: Vec2[], cornerRadius = 22, cornerSteps = 7): SampledPath {
  if (controlPoints.length < 2) {
    return { points: [...controlPoints], cumDist: [0], totalLength: 0 };
  }

  const out: Vec2[] = [controlPoints[0]];

  for (let i = 1; i < controlPoints.length - 1; i++) {
    const prev = controlPoints[i - 1];
    const curr = controlPoints[i];
    const next = controlPoints[i + 1];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 1 || len2 < 1) {
      out.push(curr);
      continue;
    }

    const r = Math.min(cornerRadius, len1 * 0.42, len2 * 0.42);
    const pStart = { x: curr.x + (v1x / len1) * r, y: curr.y + (v1y / len1) * r };
    const pEnd = { x: curr.x + (v2x / len2) * r, y: curr.y + (v2y / len2) * r };

    out.push(pStart);
    for (let s = 1; s < cornerSteps; s++) {
      const t = s / cornerSteps;
      const omt = 1 - t;
      out.push({
        x: omt * omt * pStart.x + 2 * omt * t * curr.x + t * t * pEnd.x,
        y: omt * omt * pStart.y + 2 * omt * t * curr.y + t * t * pEnd.y,
      });
    }
    out.push(pEnd);
  }

  out.push(controlPoints[controlPoints.length - 1]);

  const cumDist: number[] = [0];
  let total = 0;
  for (let i = 1; i < out.length; i++) {
    total += Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y);
    cumDist.push(total);
  }

  return { points: out, cumDist, totalLength: total };
}

export function samplePathAtDistance(path: SampledPath, dist: number): { x: number; y: number; angle: number } {
  const pts = path.points;
  const cd = path.cumDist;
  if (pts.length === 0) return { x: 0, y: 0, angle: 0 };
  if (pts.length === 1) return { x: pts[0].x, y: pts[0].y, angle: 0 };

  const clamped = Math.max(0, Math.min(path.totalLength, dist));

  let lo = 0;
  let hi = cd.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cd[mid] <= clamped) lo = mid;
    else hi = mid;
  }

  const p0 = pts[lo];
  const p1 = pts[Math.min(lo + 1, pts.length - 1)];
  const segLen = Math.max(0.0001, cd[lo + 1] - cd[lo]);
  const t = (clamped - cd[lo]) / segLen;

  return {
    x: p0.x + (p1.x - p0.x) * t,
    y: p0.y + (p1.y - p0.y) * t,
    angle: Math.atan2(p1.y - p0.y, p1.x - p0.x),
  };
}

export function getBayEntryPath(bayIndex: number): SampledPath {
  const bay = PUMP_BAYS[bayIndex];
  return buildSmoothPath(
    [
      { x: -70, y: HIGHWAY_EAST_Y },
      { x: ENTRY_X, y: HIGHWAY_EAST_Y },
      { x: ENTRY_X, y: LOWER_ROAD_Y },
      { x: bay.laneX, y: LOWER_ROAD_Y },
      { x: bay.laneX, y: bay.stopY },
    ],
    22
  );
}

export function getBayExitPath(bayIndex: number): SampledPath {
  const bay = PUMP_BAYS[bayIndex];
  return buildSmoothPath(
    [
      { x: bay.laneX, y: bay.stopY },
      { x: bay.laneX, y: UPPER_EXIT_Y },
      { x: EXIT_X, y: UPPER_EXIT_Y },
      { x: EXIT_X, y: HIGHWAY_EAST_Y },
      { x: WORLD_W + 90, y: HIGHWAY_EAST_Y },
    ],
    22
  );
}

export function getTankerEntryPath(): SampledPath {
  return buildSmoothPath(
    [
      { x: -120, y: HIGHWAY_EAST_Y },
      { x: TANKER_LANE_X, y: HIGHWAY_EAST_Y },
      { x: TANKER_LANE_X, y: TANKER_STOP_Y },
    ],
    24
  );
}

export function getTankerExitPath(): SampledPath {
  return buildSmoothPath(
    [
      { x: TANKER_LANE_X, y: TANKER_STOP_Y },
      { x: TANKER_LANE_X, y: UPPER_EXIT_Y },
      { x: EXIT_X, y: UPPER_EXIT_Y },
      { x: EXIT_X, y: HIGHWAY_EAST_Y },
      { x: WORLD_W + 140, y: HIGHWAY_EAST_Y },
    ],
    24
  );
}

function buildFacilityEntryPath(slot: Vec2): SampledPath {
  // Always travel up ENTRY_X to UPPER_EXIT_Y (well below market plot), head east, then turn north onto apron
  return buildSmoothPath(
    [
      { x: -70, y: HIGHWAY_EAST_Y },
      { x: ENTRY_X, y: HIGHWAY_EAST_Y },
      { x: ENTRY_X, y: UPPER_EXIT_Y },
      { x: slot.x, y: UPPER_EXIT_Y },
      { x: slot.x, y: slot.y },
    ],
    18
  );
}

function buildFacilityExitPath(slot: Vec2): SampledPath {
  return buildSmoothPath(
    [
      { x: slot.x, y: slot.y },
      { x: slot.x, y: UPPER_EXIT_Y },
      { x: EXIT_X, y: UPPER_EXIT_Y },
      { x: EXIT_X, y: HIGHWAY_EAST_Y },
      { x: WORLD_W + 90, y: HIGHWAY_EAST_Y },
    ],
    18
  );
}

export function getCarWashEntryPath(): SampledPath {
  return buildFacilityEntryPath(FACILITY_SERVICE_SLOTS.carWash);
}

export function getCarWashExitPath(): SampledPath {
  return buildFacilityExitPath(FACILITY_SERVICE_SLOTS.carWash);
}

export function getTireServiceEntryPath(): SampledPath {
  return buildFacilityEntryPath(FACILITY_SERVICE_SLOTS.tireService);
}

export function getTireServiceExitPath(): SampledPath {
  return buildFacilityExitPath(FACILITY_SERVICE_SLOTS.tireService);
}

export function getEvEntryPath(slot: 0 | 1): SampledPath {
  return buildFacilityEntryPath(FACILITY_SERVICE_SLOTS.evSlots[slot]);
}

export function getEvExitPath(slot: 0 | 1): SampledPath {
  return buildFacilityExitPath(FACILITY_SERVICE_SLOTS.evSlots[slot]);
}

export function pointInRect(x: number, y: number, rect: RectBox, pad = 0): boolean {
  return (
    x >= rect.x - pad &&
    x <= rect.x + rect.w + pad &&
    y >= rect.y - pad &&
    y <= rect.y + rect.h + pad
  );
}
