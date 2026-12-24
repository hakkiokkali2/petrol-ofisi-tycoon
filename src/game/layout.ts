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

export type PumpSide = 'top' | 'bottom';

export interface PumpBayLayout {
  index: number;
  pumpX: number; // center X of horizontal pump island
  pumpY: number; // center Y of horizontal pump island
  laneTopY: number; // Side A (top lane, always open when pump unlocked)
  laneBottomY: number; // Side B (bottom lane, unlocked by dualSideFueling)
  stopX: number; // X where fueling car stops horizontally (equals pumpX)
  // Legacy aliases so existing callers/tests compile smoothly:
  laneX: number; // equals stopX
  stopY: number; // equals laneTopY
  pumpBounds: RectBox; // horizontal island footprint (112w x 28h centered on pumpX, pumpY)
}

export interface TirBayLayout {
  dispenserX: number;
  dispenserY: number;
  laneY: number;
  stopX: number;
  bounds: RectBox;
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
  tirBay: TirBayLayout | null;
  queueEntrySlots: Vec2[];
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
  pumpX: number;
  pumpStartY: number;
  pumpSpacingY: number;
  laneOffsetY: number;
  tirBay: TirBayLayout | null;
  queueX: number;
  queueStartY: number;
  queueSpacingY: number;
  queueCount: number;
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
    worldW: 960,
    worldH: 840,
    plotTopY: 58,
    plotW: 146,
    plotH: 106,
    plotGap: 26,
    walkwayY: 174,
    serviceApronY: 184,
    upperExitY: 232,
    canopyRect: { x: 290, y: 274, w: 380, h: 400 },
    pumpCount: 4,
    pumpX: 480,
    pumpStartY: 326,
    pumpSpacingY: 96,
    laneOffsetY: 27,
    tirBay: null,
    queueX: 160,
    queueStartY: 426,
    queueSpacingY: 62,
    queueCount: 5,
    lowerRoadY: 698,
    highwayTopY: 726,
    highwayEastY: 754,
    highwayMedianY: 784,
    highwayWestY: 814,
    highwayBottomY: 838,
    forecourtBounds: { x: 20, y: 180, w: 920, h: 546 },
    tankHatchX: 40,
    tankerLaneX: 84,
    entryX: 196,
    exitX: 774,
    totemPos: { x: 256, y: 702 },
    ledSignPos: { x: 856, y: 702 },
    carWashOffsets: [0],
    tireOffsets: [0],
    evOffsets: [-26, 26],
    parkingPockets: [],
    extraTrees: [
      { x: 380, y: 706 },
      { x: 480, y: 706 },
      { x: 580, y: 706 },
      { x: 876, y: 420 },
      { x: 876, y: 560 },
    ],
  },
  2: {
    tier: 2,
    worldW: 1120,
    worldH: 960,
    plotTopY: 60,
    plotW: 150,
    plotH: 110,
    plotGap: 52,
    walkwayY: 180,
    serviceApronY: 196,
    upperExitY: 246,
    canopyRect: { x: 320, y: 290, w: 480, h: 496 },
    pumpCount: 5,
    pumpX: 560,
    pumpStartY: 342,
    pumpSpacingY: 96,
    laneOffsetY: 27,
    tirBay: null,
    queueX: 176,
    queueStartY: 516,
    queueSpacingY: 64,
    queueCount: 5,
    lowerRoadY: 812,
    highwayTopY: 842,
    highwayEastY: 872,
    highwayMedianY: 900,
    highwayWestY: 928,
    highwayBottomY: 956,
    forecourtBounds: { x: 22, y: 188, w: 1076, h: 654 },
    tankHatchX: 42,
    tankerLaneX: 88,
    entryX: 214,
    exitX: 916,
    totemPos: { x: 274, y: 816 },
    ledSignPos: { x: 1020, y: 816 },
    carWashOffsets: [0],
    tireOffsets: [0],
    evOffsets: [-50, 0, 50],
    parkingPockets: [],
    extraTrees: [
      { x: 410, y: 820 },
      { x: 560, y: 820 },
      { x: 710, y: 820 },
      { x: 1030, y: 420 },
      { x: 1030, y: 580 },
    ],
  },
  3: {
    tier: 3,
    worldW: 1280,
    worldH: 1140,
    plotTopY: 62,
    plotW: 152,
    plotH: 114,
    plotGap: 78,
    walkwayY: 186,
    serviceApronY: 206,
    upperExitY: 258,
    canopyRect: { x: 346, y: 304, w: 560, h: 592 },
    pumpCount: 6,
    pumpX: 626,
    pumpStartY: 356,
    pumpSpacingY: 96,
    laneOffsetY: 27,
    tirBay: {
      dispenserX: 626,
      dispenserY: 932,
      laneY: 964,
      stopX: 626,
      bounds: { x: 552, y: 918, w: 148, h: 28 },
    },
    queueX: 186,
    queueStartY: 660,
    queueSpacingY: 66,
    queueCount: 5,
    lowerRoadY: 1004,
    highwayTopY: 1024,
    highwayEastY: 1054,
    highwayMedianY: 1084,
    highwayWestY: 1110,
    highwayBottomY: 1136,
    forecourtBounds: { x: 24, y: 198, w: 1232, h: 826 },
    tankHatchX: 44,
    tankerLaneX: 92,
    entryX: 226,
    exitX: 1054,
    totemPos: { x: 290, y: 1000 },
    ledSignPos: { x: 1170, y: 1000 },
    carWashOffsets: [-28, 28],
    tireOffsets: [-28, 28],
    evOffsets: [-52, 0, 52],
    parkingPockets: [
      { x: 1126, y: 350, w: 102, h: 210 },
      { x: 1126, y: 610, w: 102, h: 210 },
    ],
    extraTrees: [
      { x: 1176, y: 310 },
      { x: 1176, y: 585 },
      { x: 1176, y: 860 },
      { x: 390, y: 1004 },
      { x: 860, y: 1004 },
    ],
  },
  4: {
    tier: 4,
    worldW: 1420,
    worldH: 1200,
    plotTopY: 64,
    plotW: 158,
    plotH: 118,
    plotGap: 104,
    walkwayY: 194,
    serviceApronY: 216,
    upperExitY: 270,
    canopyRect: { x: 380, y: 316, w: 620, h: 612 },
    pumpCount: 6,
    pumpX: 690,
    pumpStartY: 370,
    pumpSpacingY: 98,
    laneOffsetY: 27,
    tirBay: {
      dispenserX: 690,
      dispenserY: 964,
      laneY: 998,
      stopX: 690,
      bounds: { x: 612, y: 950, w: 156, h: 28 },
    },
    queueX: 202,
    queueStartY: 700,
    queueSpacingY: 68,
    queueCount: 5,
    lowerRoadY: 1044,
    highwayTopY: 1074,
    highwayEastY: 1104,
    highwayMedianY: 1136,
    highwayWestY: 1168,
    highwayBottomY: 1196,
    forecourtBounds: { x: 26, y: 206, w: 1368, h: 868 },
    tankHatchX: 48,
    tankerLaneX: 98,
    entryX: 244,
    exitX: 1176,
    totemPos: { x: 314, y: 1044 },
    ledSignPos: { x: 1296, y: 1044 },
    carWashOffsets: [-32, 32],
    tireOffsets: [-32, 32],
    evOffsets: [-75, -25, 25, 75],
    parkingPockets: [
      { x: 1244, y: 344, w: 116, h: 220 },
      { x: 1244, y: 616, w: 116, h: 220 },
      { x: 430, y: 1024, w: 210, h: 36 },
      { x: 750, y: 1024, w: 210, h: 36 },
    ],
    extraTrees: [
      { x: 1302, y: 306 },
      { x: 1302, y: 590 },
      { x: 1302, y: 882 },
      { x: 695, y: 1042 },
      { x: 1020, y: 1042 },
    ],
  },
};

function buildStationLayout(spec: TierGeometrySpec): StationLayout {
  const canopyCenterY = Math.round(spec.canopyRect.y + spec.canopyRect.h / 2);
  const pumpBays: PumpBayLayout[] = [];
  for (let index = 0; index < spec.pumpCount; index++) {
    const pumpX = spec.pumpX;
    const pumpY = spec.pumpStartY + index * spec.pumpSpacingY;
    const laneTopY = pumpY - spec.laneOffsetY;
    const laneBottomY = pumpY + spec.laneOffsetY;
    pumpBays.push({
      index,
      pumpX,
      pumpY,
      laneTopY,
      laneBottomY,
      stopX: pumpX,
      laneX: pumpX,
      stopY: laneTopY,
      pumpBounds: {
        x: pumpX - 56,
        y: pumpY - 14,
        w: 112,
        h: 28,
      },
    });
  }

  const queueEntrySlots: Vec2[] = [];
  for (let i = 0; i < spec.queueCount; i++) {
    queueEntrySlots.push({
      x: spec.queueX,
      y: spec.queueStartY + i * spec.queueSpacingY,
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
    tankerStopY: canopyCenterY,
    tankHatchX: spec.tankHatchX,
    tankHatchY: canopyCenterY,
    tankHatchYs: {
      benzin: canopyCenterY - 30,
      dizel: canopyCenterY,
      lpg: canopyCenterY + 30,
    },
    canopyRect: { ...spec.canopyRect },
    totemPos: { ...spec.totemPos },
    ledSignPos: { ...spec.ledSignPos },
    pumpBays,
    tirBay: spec.tirBay
      ? {
          ...spec.tirBay,
          bounds: { ...spec.tirBay.bounds },
        }
      : null,
    queueEntrySlots,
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

export function getBayEntryPathForLayout(
  layout: StationLayout,
  bayIndex: number,
  side: PumpSide = 'top'
): SampledPath {
  const bay = layout.pumpBays[clampIndex(bayIndex, layout.pumpBays.length)];
  const laneY = side === 'bottom' ? bay.laneBottomY : bay.laneTopY;
  return buildSmoothPath(
    [
      { x: -70, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: laneY },
      { x: bay.stopX, y: laneY },
    ],
    18
  );
}

export function getBayExitPathForLayout(
  layout: StationLayout,
  bayIndex: number,
  side: PumpSide = 'top'
): SampledPath {
  const bay = layout.pumpBays[clampIndex(bayIndex, layout.pumpBays.length)];
  const laneY = side === 'bottom' ? bay.laneBottomY : bay.laneTopY;
  return buildSmoothPath(
    [
      { x: bay.stopX, y: laneY },
      { x: layout.exitX, y: laneY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 90, y: layout.highwayEastY },
    ],
    18
  );
}

export function getBayEntryFromQueuePathForLayout(
  layout: StationLayout,
  startPos: Vec2,
  bayIndex: number,
  side: PumpSide = 'top'
): SampledPath {
  const bay = layout.pumpBays[clampIndex(bayIndex, layout.pumpBays.length)];
  const laneY = side === 'bottom' ? bay.laneBottomY : bay.laneTopY;
  const pts: Vec2[] = [{ x: startPos.x, y: startPos.y }];
  if (Math.abs(startPos.x - layout.entryX) > 2) {
    pts.push({ x: layout.entryX, y: startPos.y });
  }
  if (Math.abs(startPos.y - laneY) > 2) {
    pts.push({ x: layout.entryX, y: laneY });
  }
  pts.push({ x: bay.stopX, y: laneY });
  return buildSmoothPath(pts, 18);
}

export function getTirBayEntryPathForLayout(layout: StationLayout): SampledPath {
  const tir = layout.tirBay;
  if (!tir) {
    return getBayEntryPathForLayout(layout, layout.pumpBays.length - 1, 'top');
  }
  return buildSmoothPath(
    [
      { x: -120, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: tir.laneY },
      { x: tir.stopX, y: tir.laneY },
    ],
    20
  );
}

export function getTirBayExitPathForLayout(layout: StationLayout): SampledPath {
  const tir = layout.tirBay;
  if (!tir) {
    return getBayExitPathForLayout(layout, layout.pumpBays.length - 1, 'top');
  }
  return buildSmoothPath(
    [
      { x: tir.stopX, y: tir.laneY },
      { x: layout.exitX, y: tir.laneY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 140, y: layout.highwayEastY },
    ],
    20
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
export function getBayEntryPath(bayIndex: number, side?: PumpSide): SampledPath;
export function getBayEntryPath(layout: StationLayout, bayIndex: number, side?: PumpSide): SampledPath;
export function getBayEntryPath(
  first: number | StationLayout,
  second?: number | PumpSide,
  third?: PumpSide
): SampledPath {
  if (typeof first === 'number') {
    return getBayEntryPathForLayout(DEFAULT_LAYOUT, first, typeof second === 'string' ? second : 'top');
  }
  return getBayEntryPathForLayout(first, typeof second === 'number' ? second : 0, third ?? 'top');
}

export function getBayExitPath(bayIndex: number, side?: PumpSide): SampledPath;
export function getBayExitPath(layout: StationLayout, bayIndex: number, side?: PumpSide): SampledPath;
export function getBayExitPath(
  first: number | StationLayout,
  second?: number | PumpSide,
  third?: PumpSide
): SampledPath {
  if (typeof first === 'number') {
    return getBayExitPathForLayout(DEFAULT_LAYOUT, first, typeof second === 'string' ? second : 'top');
  }
  return getBayExitPathForLayout(first, typeof second === 'number' ? second : 0, third ?? 'top');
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
