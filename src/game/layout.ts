import type { FacilityId, FuelType, StationExpansionTier } from '../core/types';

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

export interface FacilityServiceSlotMap {
  carWash: Vec2[];
  tireService: Vec2[];
  evSlots: Vec2[];
}

export interface StationLayout {
  tier: StationExpansionTier;
  worldW: number;
  worldH: number;
  forecourtBounds: RectBox;
  highwayTopY: number;
  highwayEastY: number;
  highwayMedianY: number;
  highwayWestY: number;
  highwayBottomY: number;
  entryX: number;
  exitX: number;
  lowerRoadY: number;
  upperExitY: number;
  serviceApronY: number;
  walkwayY: number;
  tankerLaneX: number;
  tankerStopY: number;
  tankHatchX: number;
  tankHatchY: number;
  tankHatchYs: Record<FuelType, number>;
  canopyRect: RectBox;
  totemPos: Vec2;
  ledSignPos: Vec2;
  pumpBays: PumpBayLayout[];
  facilityPlots: FacilityPlot[];
  facilityServiceSlots: FacilityServiceSlotMap;
  landscapingTrees: Vec2[];
  parkingPockets: RectBox[];
}

interface TierGeometrySpec {
  tier: StationExpansionTier;
  worldW: number;
  worldH: number;
  plotTopY: number;
  plotW: number;
  plotH: number;
  plotGap: number;
  walkwayY: number;
  serviceApronY: number;
  upperExitY: number;
  canopyRect: RectBox;
  pumpCount: number;
  pumpStartX: number;
  pumpSpacing: number;
  laneOffset: number;
  lowerRoadY: number;
  highwayTopY: number;
  highwayEastY: number;
  highwayMedianY: number;
  highwayWestY: number;
  highwayBottomY: number;
  forecourtBounds: RectBox;
  tankHatchX: number;
  tankerLaneX: number;
  entryX: number;
  exitX: number;
  totemPos: Vec2;
  ledSignPos: Vec2;
  carWashOffsets: number[];
  tireOffsets: number[];
  evOffsets: number[];
  parkingPockets: RectBox[];
  extraTrees: Vec2[];
}

const FACILITY_META: ReadonlyArray<{ id: FacilityId; label: string }> = [
  { id: 'market', label: '7/24 Market' },
  { id: 'carWash', label: 'Oto Yıkama' },
  { id: 'tireService', label: 'Lastik & Bakım' },
  { id: 'evCharger', label: 'EV Hızlı Şarj' },
  { id: 'highwayCafe', label: 'Otoyol Kafe' },
];

const TIER_SPECS: Record<StationExpansionTier, TierGeometrySpec> = {
  1: {
    tier: 1,
    worldW: 880,
    worldH: 680,
    plotTopY: 58,
    plotW: 138,
    plotH: 108,
    plotGap: 24,
    walkwayY: 176,
    serviceApronY: 194,
    upperExitY: 244,
    canopyRect: { x: 180, y: 288, w: 494, h: 132 },
    pumpCount: 4,
    pumpStartX: 212,
    pumpSpacing: 126,
    laneOffset: 40,
    lowerRoadY: 464,
    highwayTopY: 538,
    highwayEastY: 568,
    highwayMedianY: 602,
    highwayWestY: 636,
    highwayBottomY: 668,
    forecourtBounds: { x: 20, y: 186, w: 840, h: 350 },
    tankHatchX: 38,
    tankerLaneX: 76,
    entryX: 140,
    exitX: 740,
    totemPos: { x: 216, y: 510 },
    ledSignPos: { x: 814, y: 510 },
    carWashOffsets: [0],
    tireOffsets: [0],
    evOffsets: [-26, 26],
    parkingPockets: [],
    extraTrees: [
      { x: 340, y: 516 },
      { x: 470, y: 516 },
      { x: 600, y: 516 },
    ],
  },
  2: {
    tier: 2,
    worldW: 1060,
    worldH: 760,
    plotTopY: 60,
    plotW: 144,
    plotH: 112,
    plotGap: 52,
    walkwayY: 182,
    serviceApronY: 204,
    upperExitY: 262,
    canopyRect: { x: 188, y: 312, w: 668, h: 142 },
    pumpCount: 5,
    pumpStartX: 224,
    pumpSpacing: 136,
    laneOffset: 42,
    lowerRoadY: 506,
    highwayTopY: 604,
    highwayEastY: 638,
    highwayMedianY: 674,
    highwayWestY: 710,
    highwayBottomY: 744,
    forecourtBounds: { x: 22, y: 194, w: 1016, h: 408 },
    tankHatchX: 40,
    tankerLaneX: 80,
    entryX: 148,
    exitX: 924,
    totemPos: { x: 234, y: 560 },
    ledSignPos: { x: 992, y: 560 },
    carWashOffsets: [0],
    tireOffsets: [0],
    evOffsets: [-50, 0, 50],
    parkingPockets: [],
    extraTrees: [
      { x: 360, y: 572 },
      { x: 510, y: 572 },
      { x: 660, y: 572 },
      { x: 810, y: 572 },
      { x: 1018, y: 330 },
      { x: 1018, y: 438 },
    ],
  },
  3: {
    tier: 3,
    worldW: 1220,
    worldH: 840,
    plotTopY: 62,
    plotW: 150,
    plotH: 114,
    plotGap: 76,
    walkwayY: 186,
    serviceApronY: 214,
    upperExitY: 282,
    canopyRect: { x: 204, y: 340, w: 818, h: 152 },
    pumpCount: 6,
    pumpStartX: 240,
    pumpSpacing: 138,
    laneOffset: 44,
    lowerRoadY: 554,
    highwayTopY: 674,
    highwayEastY: 710,
    highwayMedianY: 748,
    highwayWestY: 786,
    highwayBottomY: 822,
    forecourtBounds: { x: 24, y: 200, w: 1172, h: 472 },
    tankHatchX: 44,
    tankerLaneX: 88,
    entryX: 160,
    exitX: 1094,
    totemPos: { x: 260, y: 620 },
    ledSignPos: { x: 1156, y: 620 },
    carWashOffsets: [-28, 28],
    tireOffsets: [-28, 28],
    evOffsets: [-52, 0, 52],
    parkingPockets: [
      { x: 380, y: 594, w: 220, h: 58 },
      { x: 660, y: 594, w: 220, h: 58 },
    ],
    extraTrees: [
      { x: 340, y: 626 },
      { x: 630, y: 626 },
      { x: 930, y: 626 },
      { x: 1010, y: 626 },
      { x: 1178, y: 354 },
      { x: 1178, y: 480 },
    ],
  },
  4: {
    tier: 4,
    worldW: 1380,
    worldH: 920,
    plotTopY: 64,
    plotW: 156,
    plotH: 118,
    plotGap: 102,
    walkwayY: 194,
    serviceApronY: 226,
    upperExitY: 304,
    canopyRect: { x: 226, y: 372, w: 898, h: 160 },
    pumpCount: 6,
    pumpStartX: 264,
    pumpSpacing: 152,
    laneOffset: 46,
    lowerRoadY: 602,
    highwayTopY: 744,
    highwayEastY: 782,
    highwayMedianY: 824,
    highwayWestY: 866,
    highwayBottomY: 904,
    forecourtBounds: { x: 26, y: 210, w: 1328, h: 532 },
    tankHatchX: 48,
    tankerLaneX: 96,
    entryX: 176,
    exitX: 1226,
    totemPos: { x: 280, y: 678 },
    ledSignPos: { x: 1304, y: 678 },
    carWashOffsets: [-32, 32],
    tireOffsets: [-32, 32],
    evOffsets: [-75, -25, 25, 75],
    parkingPockets: [
      { x: 390, y: 648, w: 230, h: 64 },
      { x: 680, y: 648, w: 230, h: 64 },
      { x: 960, y: 648, w: 210, h: 64 },
      { x: 1272, y: 374, w: 72, h: 156 },
    ],
    extraTrees: [
      { x: 352, y: 680 },
      { x: 650, y: 680 },
      { x: 935, y: 680 },
      { x: 1316, y: 310 },
      { x: 1316, y: 572 },
    ],
  },
};

function buildStationLayout(spec: TierGeometrySpec): StationLayout {
  const pumpY = Math.round(spec.canopyRect.y + spec.canopyRect.h / 2);
  const pumpBays: PumpBayLayout[] = [];
  for (let index = 0; index < spec.pumpCount; index++) {
    const pumpX = spec.pumpStartX + index * spec.pumpSpacing;
    const laneX = pumpX + spec.laneOffset;
    pumpBays.push({
      index,
      pumpX,
      pumpY,
      laneX,
      stopY: pumpY,
      pumpBounds: {
        x: pumpX - 13,
        y: pumpY - 30,
        w: 26,
        h: 60,
      },
    });
  }

  const totalPlotsW = FACILITY_META.length * spec.plotW + (FACILITY_META.length - 1) * spec.plotGap;
  const sideMargin = Math.round((spec.worldW - totalPlotsW) / 2);
  const facilityPlots: FacilityPlot[] = FACILITY_META.map((meta, idx) => {
    const left = sideMargin + idx * (spec.plotW + spec.plotGap);
    const centerX = Math.round(left + spec.plotW / 2);
    const centerY = Math.round(spec.plotTopY + spec.plotH / 2);
    return {
      id: meta.id,
      label: meta.label,
      x: centerX,
      y: centerY,
      w: spec.plotW,
      h: spec.plotH,
      bounds: {
        x: left,
        y: spec.plotTopY,
        w: spec.plotW,
        h: spec.plotH,
      },
    };
  });

  const carWashPlot = facilityPlots[1];
  const tirePlot = facilityPlots[2];
  const evPlot = facilityPlots[3];

  const facilityServiceSlots: FacilityServiceSlotMap = {
    carWash: spec.carWashOffsets.map((dx) => ({ x: carWashPlot.x + dx, y: spec.serviceApronY })),
    tireService: spec.tireOffsets.map((dx) => ({ x: tirePlot.x + dx, y: spec.serviceApronY })),
    evSlots: spec.evOffsets.map((dx) => ({ x: evPlot.x + dx, y: spec.serviceApronY })),
  };

  // Curated landscaping trees inside facility plot gaps, outer upper margins, and frontage boulevard
  const landscapingTrees: Vec2[] = [];
  const cornerTreeOffsetX = Math.max(18, Math.round(sideMargin * 0.45));
  const plotMidY = Math.round(spec.plotTopY + spec.plotH * 0.5);
  landscapingTrees.push(
    { x: cornerTreeOffsetX, y: plotMidY },
    { x: spec.worldW - cornerTreeOffsetX, y: plotMidY }
  );

  for (let i = 0; i < facilityPlots.length - 1; i++) {
    const leftEdge = facilityPlots[i].bounds.x + facilityPlots[i].bounds.w;
    const rightEdge = facilityPlots[i + 1].bounds.x;
    const gapMidX = Math.round((leftEdge + rightEdge) / 2);
    if (spec.tier === 1) {
      landscapingTrees.push({ x: gapMidX, y: plotMidY });
    } else {
      landscapingTrees.push(
        { x: gapMidX, y: spec.plotTopY + 30 },
        { x: gapMidX, y: spec.plotTopY + spec.plotH - 26 }
      );
    }
  }

  for (const t of spec.extraTrees) {
    landscapingTrees.push({ x: t.x, y: t.y });
  }

  return {
    tier: spec.tier,
    worldW: spec.worldW,
    worldH: spec.worldH,
    forecourtBounds: { ...spec.forecourtBounds },
    highwayTopY: spec.highwayTopY,
    highwayEastY: spec.highwayEastY,
    highwayMedianY: spec.highwayMedianY,
    highwayWestY: spec.highwayWestY,
    highwayBottomY: spec.highwayBottomY,
    entryX: spec.entryX,
    exitX: spec.exitX,
    lowerRoadY: spec.lowerRoadY,
    upperExitY: spec.upperExitY,
    serviceApronY: spec.serviceApronY,
    walkwayY: spec.walkwayY,
    tankerLaneX: spec.tankerLaneX,
    tankerStopY: pumpY,
    tankHatchX: spec.tankHatchX,
    tankHatchY: pumpY,
    tankHatchYs: {
      benzin: pumpY - 30,
      dizel: pumpY,
      lpg: pumpY + 30,
    },
    canopyRect: { ...spec.canopyRect },
    totemPos: { ...spec.totemPos },
    ledSignPos: { ...spec.ledSignPos },
    pumpBays,
    facilityPlots,
    facilityServiceSlots,
    landscapingTrees,
    parkingPockets: spec.parkingPockets.map((r) => ({ ...r })),
  };
}

const CACHED_LAYOUTS: Record<StationExpansionTier, StationLayout> = {
  1: buildStationLayout(TIER_SPECS[1]),
  2: buildStationLayout(TIER_SPECS[2]),
  3: buildStationLayout(TIER_SPECS[3]),
  4: buildStationLayout(TIER_SPECS[4]),
};

export function getStationLayout(tier: number = 1): StationLayout {
  const safe = Number.isFinite(tier) ? Math.floor(tier) : 1;
  const clamped = Math.max(1, Math.min(4, safe)) as StationExpansionTier;
  return CACHED_LAYOUTS[clamped];
}

// Backwards-compatible Tier-1 default exports so existing consumers compile seamlessly
const DEFAULT_LAYOUT = CACHED_LAYOUTS[1];

export const WORLD_W = DEFAULT_LAYOUT.worldW;
export const WORLD_H = DEFAULT_LAYOUT.worldH;
export const FORECOURT_BOUNDS: RectBox = DEFAULT_LAYOUT.forecourtBounds;

export const HIGHWAY_TOP_Y = DEFAULT_LAYOUT.highwayTopY;
export const HIGHWAY_EAST_Y = DEFAULT_LAYOUT.highwayEastY;
export const HIGHWAY_MEDIAN_Y = DEFAULT_LAYOUT.highwayMedianY;
export const HIGHWAY_WEST_Y = DEFAULT_LAYOUT.highwayWestY;
export const HIGHWAY_BOTTOM_Y = DEFAULT_LAYOUT.highwayBottomY;

export const ENTRY_X = DEFAULT_LAYOUT.entryX;
export const LOWER_ROAD_Y = DEFAULT_LAYOUT.lowerRoadY;
export const UPPER_EXIT_Y = DEFAULT_LAYOUT.upperExitY;
export const SERVICE_APRON_Y = DEFAULT_LAYOUT.serviceApronY;
export const WALKWAY_Y = DEFAULT_LAYOUT.walkwayY;
export const EXIT_X = DEFAULT_LAYOUT.exitX;

export const TANKER_LANE_X = DEFAULT_LAYOUT.tankerLaneX;
export const TANKER_STOP_Y = DEFAULT_LAYOUT.tankerStopY;
export const TANK_HATCH_X = DEFAULT_LAYOUT.tankHatchX;
export const TANK_HATCH_Y = DEFAULT_LAYOUT.tankHatchY;
export const TANK_HATCH_YS: Record<FuelType, number> = DEFAULT_LAYOUT.tankHatchYs;

export const CANOPY_RECT: RectBox = DEFAULT_LAYOUT.canopyRect;
export const TOTEM_POS: Vec2 = DEFAULT_LAYOUT.totemPos;
export const LED_SIGN_POS: Vec2 = DEFAULT_LAYOUT.ledSignPos;

export const PUMP_BAYS: PumpBayLayout[] = DEFAULT_LAYOUT.pumpBays;
export const FACILITY_PLOTS: FacilityPlot[] = DEFAULT_LAYOUT.facilityPlots;

export const FACILITY_SERVICE_SLOTS: {
  carWash: Vec2;
  tireService: Vec2;
  evSlots: [Vec2, Vec2];
} = {
  carWash: DEFAULT_LAYOUT.facilityServiceSlots.carWash[0],
  tireService: DEFAULT_LAYOUT.facilityServiceSlots.tireService[0],
  evSlots: [
    DEFAULT_LAYOUT.facilityServiceSlots.evSlots[0],
    DEFAULT_LAYOUT.facilityServiceSlots.evSlots[1],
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

function clampIndex(idx: number, length: number): number {
  if (length <= 0) return 0;
  const safe = Number.isFinite(idx) ? Math.floor(idx) : 0;
  return Math.max(0, Math.min(length - 1, safe));
}

export function buildFacilityEntryPathForLayout(layout: StationLayout, slot: Vec2): SampledPath {
  return buildSmoothPath(
    [
      { x: -70, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.upperExitY },
      { x: slot.x, y: layout.upperExitY },
      { x: slot.x, y: slot.y },
    ],
    18
  );
}

export function buildFacilityExitPathForLayout(layout: StationLayout, slot: Vec2): SampledPath {
  return buildSmoothPath(
    [
      { x: slot.x, y: slot.y },
      { x: slot.x, y: layout.upperExitY },
      { x: layout.exitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 90, y: layout.highwayEastY },
    ],
    18
  );
}

export function getBayEntryPathForLayout(layout: StationLayout, bayIndex: number): SampledPath {
  const bay = layout.pumpBays[clampIndex(bayIndex, layout.pumpBays.length)];
  return buildSmoothPath(
    [
      { x: -70, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.lowerRoadY },
      { x: bay.laneX, y: layout.lowerRoadY },
      { x: bay.laneX, y: bay.stopY },
    ],
    22
  );
}

export function getBayExitPathForLayout(layout: StationLayout, bayIndex: number): SampledPath {
  const bay = layout.pumpBays[clampIndex(bayIndex, layout.pumpBays.length)];
  return buildSmoothPath(
    [
      { x: bay.laneX, y: bay.stopY },
      { x: bay.laneX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 90, y: layout.highwayEastY },
    ],
    22
  );
}

export function getTankerEntryPathForLayout(layout: StationLayout): SampledPath {
  return buildSmoothPath(
    [
      { x: -120, y: layout.highwayEastY },
      { x: layout.tankerLaneX, y: layout.highwayEastY },
      { x: layout.tankerLaneX, y: layout.tankerStopY },
    ],
    24
  );
}

export function getTankerExitPathForLayout(layout: StationLayout): SampledPath {
  return buildSmoothPath(
    [
      { x: layout.tankerLaneX, y: layout.tankerStopY },
      { x: layout.tankerLaneX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 140, y: layout.highwayEastY },
    ],
    24
  );
}

export function getCarWashEntryPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slots = layout.facilityServiceSlots.carWash;
  return buildFacilityEntryPathForLayout(layout, slots[clampIndex(slotIndex, slots.length)]);
}

export function getCarWashExitPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slots = layout.facilityServiceSlots.carWash;
  return buildFacilityExitPathForLayout(layout, slots[clampIndex(slotIndex, slots.length)]);
}

export function getTireServiceEntryPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slots = layout.facilityServiceSlots.tireService;
  return buildFacilityEntryPathForLayout(layout, slots[clampIndex(slotIndex, slots.length)]);
}

export function getTireServiceExitPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slots = layout.facilityServiceSlots.tireService;
  return buildFacilityExitPathForLayout(layout, slots[clampIndex(slotIndex, slots.length)]);
}

export function getEvEntryPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slots = layout.facilityServiceSlots.evSlots;
  return buildFacilityEntryPathForLayout(layout, slots[clampIndex(slotIndex, slots.length)]);
}

export function getEvExitPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slots = layout.facilityServiceSlots.evSlots;
  return buildFacilityExitPathForLayout(layout, slots[clampIndex(slotIndex, slots.length)]);
}

// Overloaded path helpers supporting both (layout, ...) and Tier-1 legacy signatures
export function getBayEntryPath(bayIndex: number): SampledPath;
export function getBayEntryPath(layout: StationLayout, bayIndex: number): SampledPath;
export function getBayEntryPath(first: number | StationLayout, second?: number): SampledPath {
  if (typeof first === 'number') {
    return getBayEntryPathForLayout(DEFAULT_LAYOUT, first);
  }
  return getBayEntryPathForLayout(first, second ?? 0);
}

export function getBayExitPath(bayIndex: number): SampledPath;
export function getBayExitPath(layout: StationLayout, bayIndex: number): SampledPath;
export function getBayExitPath(first: number | StationLayout, second?: number): SampledPath {
  if (typeof first === 'number') {
    return getBayExitPathForLayout(DEFAULT_LAYOUT, first);
  }
  return getBayExitPathForLayout(first, second ?? 0);
}

export function getTankerEntryPath(layout: StationLayout = DEFAULT_LAYOUT): SampledPath {
  return getTankerEntryPathForLayout(layout);
}

export function getTankerExitPath(layout: StationLayout = DEFAULT_LAYOUT): SampledPath {
  return getTankerExitPathForLayout(layout);
}

export function getCarWashEntryPath(): SampledPath;
export function getCarWashEntryPath(layout: StationLayout, slotIndex?: number): SampledPath;
export function getCarWashEntryPath(layout: StationLayout = DEFAULT_LAYOUT, slotIndex = 0): SampledPath {
  return getCarWashEntryPathForLayout(layout, slotIndex);
}

export function getCarWashExitPath(): SampledPath;
export function getCarWashExitPath(layout: StationLayout, slotIndex?: number): SampledPath;
export function getCarWashExitPath(layout: StationLayout = DEFAULT_LAYOUT, slotIndex = 0): SampledPath {
  return getCarWashExitPathForLayout(layout, slotIndex);
}

export function getTireServiceEntryPath(): SampledPath;
export function getTireServiceEntryPath(layout: StationLayout, slotIndex?: number): SampledPath;
export function getTireServiceEntryPath(layout: StationLayout = DEFAULT_LAYOUT, slotIndex = 0): SampledPath {
  return getTireServiceEntryPathForLayout(layout, slotIndex);
}

export function getTireServiceExitPath(): SampledPath;
export function getTireServiceExitPath(layout: StationLayout, slotIndex?: number): SampledPath;
export function getTireServiceExitPath(layout: StationLayout = DEFAULT_LAYOUT, slotIndex = 0): SampledPath {
  return getTireServiceExitPathForLayout(layout, slotIndex);
}

export function getEvEntryPath(slot: number): SampledPath;
export function getEvEntryPath(layout: StationLayout, slotIndex?: number): SampledPath;
export function getEvEntryPath(first: number | StationLayout, second?: number): SampledPath {
  if (typeof first === 'number') {
    return getEvEntryPathForLayout(DEFAULT_LAYOUT, first);
  }
  return getEvEntryPathForLayout(first, second ?? 0);
}

export function getEvExitPath(slot: number): SampledPath;
export function getEvExitPath(layout: StationLayout, slotIndex?: number): SampledPath;
export function getEvExitPath(first: number | StationLayout, second?: number): SampledPath {
  if (typeof first === 'number') {
    return getEvExitPathForLayout(DEFAULT_LAYOUT, first);
  }
  return getEvExitPathForLayout(first, second ?? 0);
}

export function pointInRect(x: number, y: number, rect: RectBox, pad = 0): boolean {
  return (
    x >= rect.x - pad &&
    x <= rect.x + rect.w + pad &&
    y >= rect.y - pad &&
    y <= rect.y + rect.h + pad
  );
}
