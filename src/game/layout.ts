import { DECOR_SLOT_DEFS } from '../core/config';
import type {
  DecorSlotId,
  DecorZone,
  FacilityId,
  FuelType,
  HospitalityFacilityId,
  RearFacilityId,
  StationExpansionTier,
} from '../core/types';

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

export interface OfficePlot {
  x: number;
  y: number;
  w: number;
  h: number;
  bounds: RectBox;
  label: string;
}

export interface RearFacilityPlot {
  id: RearFacilityId;
  x: number;
  y: number;
  w: number;
  h: number;
  bounds: RectBox;
  label: string;
}

export interface HospitalityPlot {
  id: HospitalityFacilityId;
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
  market: Vec2[];
  highwayCafe: Vec2[];
}

export interface DecorSlotLayout {
  id: DecorSlotId;
  label: string;
  zone: DecorZone;
  x: number;
  y: number;
}

export interface WayfindingSignLayout {
  x: number;
  y: number;
  kind: 'entrance' | 'plaza';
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
  parkingApproachX: number;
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
  airWaterPos: Vec2;
  airWaterServiceSlot: Vec2;
  pumpBays: PumpBayLayout[];
  tirBay: TirBayLayout | null;
  queueEntrySlots: Vec2[];
  officePlot: OfficePlot;
  rearLandRect: RectBox;
  rearRoadY: number;
  rearMidStripY: number;
  rearUpperRoadY: number;
  rearEntryX: number;
  rearExitX: number;
  rearEvRect: RectBox;
  rearSolarRect: RectBox;
  loungeRect: RectBox;
  rearFacilityPlots: RearFacilityPlot[];
  rearFacilityServiceSlots: Record<RearFacilityId, Vec2>;
  facilityPlots: FacilityPlot[];
  facilityServiceSlots: FacilityServiceSlotMap;
  landscapingTrees: Vec2[];
  parkingPockets: RectBox[];
  parkingAreaRect: RectBox;
  parkingSlots: Vec2[];
  plazaRect: RectBox;
  plazaRoadY: number;
  hospitalityPlots: HospitalityPlot[];
  motelParkingSlots: Vec2[];
  dinerQueueSlots: Vec2[];
  helipadCenter: Vec2;
  supplyRampPos: Vec2;
  supplyTruckStopPos: Vec2;
  staffLoungePos: Vec2;
  decorSlots: DecorSlotLayout[];
  wayfindingSigns: WayfindingSignLayout[];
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
  parkingApproachX: number;
  exitX: number;
  totemPos: Vec2;
  ledSignPos: Vec2;
  airWaterPos: Vec2;
  airWaterServiceSlot: Vec2;
  carWashOffsets: number[];
  tireOffsets: number[];
  evOffsets: number[];
  parkingPockets: RectBox[];
  parkingAreaRect: RectBox;
  parkingSlots: Vec2[];
  extraTrees: Vec2[];
}

const FRONT_FACILITY_META: ReadonlyArray<{ id: Exclude<FacilityId, 'evCharger'>; label: string }> = [
  { id: 'carWash', label: 'Oto Yıkama' },
  { id: 'tireService', label: 'Lastik & Bakım' },
  { id: 'market', label: '7/24 Market' },
  { id: 'highwayCafe', label: 'Otoyol Kafe' },
];

const REAR_FACILITY_META: ReadonlyArray<{ id: RearFacilityId; label: string }> = [
  { id: 'fuelSilo', label: 'Yakıt Silosu' },
  { id: 'driverRest', label: 'Şoför Dinlenme' },
  { id: 'detailGarage', label: 'VIP Detay Garajı' },
  { id: 'greenPark', label: 'Yeşil Park' },
];

const TIER_SPECS: Record<StationExpansionTier, TierGeometrySpec> = {
  1: {
    tier: 1,
    worldW: 860,
    worldH: 670,
    plotTopY: 58,
    plotW: 130,
    plotH: 76,
    plotGap: 22,
    walkwayY: 140,
    serviceApronY: 165,
    upperExitY: 203,
    canopyRect: { x: 246, y: 234, w: 368, h: 342 },
    pumpCount: 4,
    pumpX: 430,
    pumpStartY: 268,
    pumpSpacingY: 92,
    laneOffsetY: 26,
    tirBay: null,
    queueX: 134,
    queueStartY: 248,
    queueSpacingY: 56,
    queueCount: 5,
    lowerRoadY: 596,
    highwayTopY: 604,
    highwayEastY: 622,
    highwayMedianY: 638,
    highwayWestY: 654,
    highwayBottomY: 668,
    forecourtBounds: { x: 18, y: 144, w: 824, h: 460 },
    tankHatchX: 36,
    tankerLaneX: 78,
    entryX: 166,
    parkingApproachX: 678,
    exitX: 716,
    totemPos: { x: 84, y: 552 },
    ledSignPos: { x: 786, y: 576 },
    airWaterPos: { x: 44, y: 268 },
    airWaterServiceSlot: { x: 84, y: 268 },
    carWashOffsets: [0],
    tireOffsets: [0],
    evOffsets: [-26, 26],
    parkingAreaRect: { x: 748, y: 230, w: 88, h: 306 },
    parkingPockets: [
      { x: 748, y: 230, w: 88, h: 144 },
      { x: 748, y: 392, w: 88, h: 144 },
    ],
    parkingSlots: [
      { x: 792, y: 254 },
      { x: 792, y: 302 },
      { x: 792, y: 350 },
      { x: 792, y: 416 },
      { x: 792, y: 464 },
      { x: 792, y: 512 },
    ],
    extraTrees: [
      { x: 340, y: 596 },
      { x: 430, y: 596 },
      { x: 520, y: 596 },
      { x: 792, y: 214 },
      { x: 792, y: 383 },
    ],
  },
  2: {
    tier: 2,
    worldW: 980,
    worldH: 764,
    plotTopY: 58,
    plotW: 136,
    plotH: 78,
    plotGap: 34,
    walkwayY: 142,
    serviceApronY: 167,
    upperExitY: 205,
    canopyRect: { x: 270, y: 236, w: 440, h: 434 },
    pumpCount: 5,
    pumpX: 490,
    pumpStartY: 270,
    pumpSpacingY: 92,
    laneOffsetY: 26,
    tirBay: null,
    queueX: 148,
    queueStartY: 310,
    queueSpacingY: 58,
    queueCount: 5,
    lowerRoadY: 690,
    highwayTopY: 698,
    highwayEastY: 716,
    highwayMedianY: 732,
    highwayWestY: 748,
    highwayBottomY: 762,
    forecourtBounds: { x: 20, y: 146, w: 940, h: 552 },
    tankHatchX: 38,
    tankerLaneX: 82,
    entryX: 184,
    parkingApproachX: 772,
    exitX: 810,
    totemPos: { x: 92, y: 644 },
    ledSignPos: { x: 892, y: 668 },
    airWaterPos: { x: 46, y: 274 },
    airWaterServiceSlot: { x: 88, y: 274 },
    carWashOffsets: [0],
    tireOffsets: [0],
    evOffsets: [-44, 0, 44],
    parkingAreaRect: { x: 846, y: 244, w: 100, h: 368 },
    parkingPockets: [
      { x: 846, y: 244, w: 100, h: 168 },
      { x: 846, y: 444, w: 100, h: 168 },
    ],
    parkingSlots: [
      { x: 896, y: 272 },
      { x: 896, y: 328 },
      { x: 896, y: 384 },
      { x: 896, y: 472 },
      { x: 896, y: 528 },
      { x: 896, y: 584 },
    ],
    extraTrees: [
      { x: 360, y: 690 },
      { x: 490, y: 690 },
      { x: 620, y: 690 },
      { x: 896, y: 222 },
      { x: 896, y: 428 },
    ],
  },
  3: {
    tier: 3,
    worldW: 1100,
    worldH: 910,
    plotTopY: 58,
    plotW: 142,
    plotH: 80,
    plotGap: 44,
    walkwayY: 144,
    serviceApronY: 169,
    upperExitY: 207,
    canopyRect: { x: 290, y: 238, w: 500, h: 526 },
    pumpCount: 6,
    pumpX: 540,
    pumpStartY: 272,
    pumpSpacingY: 92,
    laneOffsetY: 26,
    tirBay: {
      dispenserX: 540,
      dispenserY: 794,
      laneY: 822,
      stopX: 540,
      bounds: { x: 466, y: 780, w: 148, h: 28 },
    },
    queueX: 158,
    queueStartY: 420,
    queueSpacingY: 60,
    queueCount: 5,
    lowerRoadY: 832,
    highwayTopY: 842,
    highwayEastY: 860,
    highwayMedianY: 876,
    highwayWestY: 892,
    highwayBottomY: 906,
    forecourtBounds: { x: 22, y: 148, w: 1056, h: 694 },
    tankHatchX: 40,
    tankerLaneX: 86,
    entryX: 196,
    parkingApproachX: 862,
    exitX: 902,
    totemPos: { x: 98, y: 786 },
    ledSignPos: { x: 996, y: 810 },
    airWaterPos: { x: 48, y: 280 },
    airWaterServiceSlot: { x: 92, y: 280 },
    carWashOffsets: [-28, 28],
    tireOffsets: [-28, 28],
    evOffsets: [-44, 0, 44],
    parkingAreaRect: { x: 948, y: 274, w: 108, h: 460 },
    parkingPockets: [
      { x: 948, y: 274, w: 108, h: 204 },
      { x: 948, y: 530, w: 108, h: 204 },
    ],
    parkingSlots: [
      { x: 1002, y: 308 },
      { x: 1002, y: 376 },
      { x: 1002, y: 444 },
      { x: 1002, y: 564 },
      { x: 1002, y: 632 },
      { x: 1002, y: 700 },
    ],
    extraTrees: [
      { x: 1002, y: 244 },
      { x: 1002, y: 504 },
      { x: 1002, y: 760 },
      { x: 350, y: 838 },
      { x: 750, y: 838 },
    ],
  },
  4: {
    tier: 4,
    worldW: 1200,
    worldH: 940,
    plotTopY: 58,
    plotW: 148,
    plotH: 84,
    plotGap: 52,
    walkwayY: 148,
    serviceApronY: 173,
    upperExitY: 211,
    canopyRect: { x: 310, y: 242, w: 540, h: 536 },
    pumpCount: 6,
    pumpX: 580,
    pumpStartY: 276,
    pumpSpacingY: 94,
    laneOffsetY: 26,
    tirBay: {
      dispenserX: 580,
      dispenserY: 810,
      laneY: 838,
      stopX: 580,
      bounds: { x: 502, y: 796, w: 156, h: 28 },
    },
    queueX: 168,
    queueStartY: 440,
    queueSpacingY: 62,
    queueCount: 5,
    lowerRoadY: 856,
    highwayTopY: 870,
    highwayEastY: 888,
    highwayMedianY: 904,
    highwayWestY: 920,
    highwayBottomY: 936,
    forecourtBounds: { x: 24, y: 152, w: 1152, h: 718 },
    tankHatchX: 44,
    tankerLaneX: 92,
    entryX: 208,
    parkingApproachX: 934,
    exitX: 974,
    totemPos: { x: 104, y: 814 },
    ledSignPos: { x: 1084, y: 838 },
    airWaterPos: { x: 52, y: 286 },
    airWaterServiceSlot: { x: 98, y: 286 },
    carWashOffsets: [-30, 30],
    tireOffsets: [-30, 30],
    evOffsets: [-54, -18, 18, 54],
    parkingAreaRect: { x: 1024, y: 280, w: 116, h: 484 },
    parkingPockets: [
      { x: 1024, y: 280, w: 116, h: 216 },
      { x: 1024, y: 548, w: 116, h: 216 },
    ],
    parkingSlots: [
      { x: 1082, y: 316 },
      { x: 1082, y: 388 },
      { x: 1082, y: 460 },
      { x: 1082, y: 584 },
      { x: 1082, y: 656 },
      { x: 1082, y: 728 },
    ],
    extraTrees: [
      { x: 1082, y: 248 },
      { x: 1082, y: 522 },
      { x: 1082, y: 786 },
      { x: 380, y: 858 },
      { x: 820, y: 858 },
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

  const frontSlotCount = 5;
  const totalPlotsW = frontSlotCount * spec.plotW + (frontSlotCount - 1) * spec.plotGap;
  const sideMargin = Math.round((spec.worldW - totalPlotsW) / 2);

  const makeFrontSlotGeometry = (idx: number) => {
    const left = sideMargin + idx * (spec.plotW + spec.plotGap);
    const centerX = Math.round(left + spec.plotW / 2);
    const centerY = Math.round(spec.plotTopY + spec.plotH / 2);
    return {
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
  };

  // Front row: Slot 1 = Yönetim Ofisi, Slots 2..5 = carWash, tireService, market, highwayCafe
  const officePlot: OfficePlot = {
    label: 'Yönetim Ofisi',
    ...makeFrontSlotGeometry(0),
  };

  const frontFacilityPlots: FacilityPlot[] = FRONT_FACILITY_META.map((meta, idx) => ({
    id: meta.id,
    label: meta.label,
    ...makeFrontSlotGeometry(idx + 1),
  }));

  // Expanded Rear Land geometry above the front row (y < plotTopY - 22, 380px tall)
  const rearLandRect: RectBox = {
    x: spec.forecourtBounds.x,
    y: spec.plotTopY - 402,
    w: spec.forecourtBounds.w,
    h: 380,
  };
  const rearRoadY = spec.plotTopY - 38;
  const rearMidStripY = spec.plotTopY - 170;
  const rearUpperRoadY = spec.plotTopY - 208;
  const rearEntryX = spec.forecourtBounds.x + 18;
  const rearExitX = spec.forecourtBounds.x + spec.forecourtBounds.w - 18;
  const rearEvRect: RectBox = {
    x: spec.forecourtBounds.x + 48,
    y: spec.plotTopY - 146,
    w: Math.round((spec.forecourtBounds.w - 128) * 0.4),
    h: 92,
  };
  const loungeRect = {
    x: rearEvRect.x + rearEvRect.w + 16,
    y: rearEvRect.y,
    w: Math.round((spec.forecourtBounds.w - 128) * 0.32),
    h: rearEvRect.h,
  };
  const rearSolarX = loungeRect.x + loungeRect.w + 16;
  const rearSolarRect: RectBox = {
    x: rearSolarX,
    y: spec.plotTopY - 140,
    w: spec.forecourtBounds.x + spec.forecourtBounds.w - 48 - rearSolarX,
    h: 82,
  };

  const rearTopY = spec.plotTopY - 368;
  const rearPlotH = 112;
  const rearInnerPad = 48;
  const rearInnerW = spec.forecourtBounds.w - rearInnerPad * 2;
  const rearPlotGap = 32 + (spec.tier - 1) * 12;
  const rearPlotW = Math.min(
    220,
    Math.floor((rearInnerW - (REAR_FACILITY_META.length - 1) * rearPlotGap) / REAR_FACILITY_META.length)
  );
  const rearTotalW =
    REAR_FACILITY_META.length * rearPlotW + (REAR_FACILITY_META.length - 1) * rearPlotGap;
  const rearStartX = Math.round(spec.forecourtBounds.x + (spec.forecourtBounds.w - rearTotalW) / 2);

  const rearFacilityPlots: RearFacilityPlot[] = REAR_FACILITY_META.map((meta, idx) => {
    const left = rearStartX + idx * (rearPlotW + rearPlotGap);
    return {
      id: meta.id,
      label: meta.label,
      x: Math.round(left + rearPlotW / 2),
      y: Math.round(rearTopY + rearPlotH / 2),
      w: rearPlotW,
      h: rearPlotH,
      bounds: {
        x: left,
        y: rearTopY,
        w: rearPlotW,
        h: rearPlotH,
      },
    };
  });

  const rearFacilityServiceSlots: Record<RearFacilityId, Vec2> = {
    fuelSilo: { x: rearFacilityPlots[0].x, y: rearTopY + rearPlotH - 12 },
    driverRest: { x: rearFacilityPlots[1].x, y: rearTopY + rearPlotH - 12 },
    detailGarage: { x: rearFacilityPlots[2].x, y: rearTopY + rearPlotH - 12 },
    greenPark: { x: rearFacilityPlots[3].x, y: rearTopY + rearPlotH - 12 },
  };

  // v19.0 Hospitality Plaza directly above Rear Land (motel, drive-thru diner, VIP helipad)
  const plazaRect: RectBox = {
    x: spec.forecourtBounds.x,
    y: rearLandRect.y - 266,
    w: spec.forecourtBounds.w,
    h: 266,
  };
  const plazaRoadY = rearLandRect.y - 44;
  const plazaTopY = rearLandRect.y - 236;
  const plazaPlotH = 152;
  const plazaSidePad = 48;
  const plazaGap = 24 + (spec.tier - 1) * 10;
  const plazaInnerW = spec.forecourtBounds.w - plazaSidePad * 2 - plazaGap * 2;
  const motelW = Math.floor(plazaInnerW * 0.36);
  const dinerW = Math.floor(plazaInnerW * 0.36);
  const helipadW = plazaInnerW - motelW - dinerW;

  const motelLeft = plazaRect.x + plazaSidePad;
  const dinerLeft = motelLeft + motelW + plazaGap;
  const helipadLeft = dinerLeft + dinerW + plazaGap;

  const makeHospitalityPlot = (
    id: HospitalityFacilityId,
    label: string,
    left: number,
    w: number
  ): HospitalityPlot => ({
    id,
    label,
    x: Math.round(left + w / 2),
    y: Math.round(plazaTopY + plazaPlotH / 2),
    w,
    h: plazaPlotH,
    bounds: {
      x: left,
      y: plazaTopY,
      w,
      h: plazaPlotH,
    },
  });

  const motelPlot = makeHospitalityPlot('motel', 'Mini Otel', motelLeft, motelW);
  const dinerPlot = makeHospitalityPlot('diner', 'Drive-Thru Lokanta', dinerLeft, dinerW);
  const helipadPlot = makeHospitalityPlot('helipad', 'VIP Helikopter Pisti', helipadLeft, helipadW);
  const hospitalityPlots: HospitalityPlot[] = [motelPlot, dinerPlot, helipadPlot];

  const motelSlotStepX = Math.round(motelPlot.bounds.w * 0.28);
  const motelSlotY = motelPlot.bounds.y + motelPlot.bounds.h - 14;
  const motelParkingSlots: Vec2[] = [
    { x: motelPlot.x - motelSlotStepX, y: motelSlotY },
    { x: motelPlot.x, y: motelSlotY },
    { x: motelPlot.x + motelSlotStepX, y: motelSlotY },
  ];

  const dinerSlotStepX = Math.round(dinerPlot.bounds.w * 0.28);
  const dinerSlotY = dinerPlot.bounds.y + dinerPlot.bounds.h - 12;
  // [0] = pickup window at right-front, [1] = mid queue center-front, [2] = entry queue left-front
  const dinerQueueSlots: Vec2[] = [
    { x: dinerPlot.x + dinerSlotStepX, y: dinerSlotY },
    { x: dinerPlot.x, y: dinerSlotY },
    { x: dinerPlot.x - dinerSlotStepX, y: dinerSlotY },
  ];

  const helipadCenter: Vec2 = { x: helipadPlot.x, y: helipadPlot.y };

  // Upper-right forecourt shoulder supply loading ramp & truck stop (clear of highwayCafe, rearExitX, upperExitY, parkingAreaRect)
  const parkingCenterX = Math.round(spec.parkingAreaRect.x + spec.parkingAreaRect.w * 0.5);
  const supplyX = Math.min(parkingCenterX, rearExitX - 38);
  const supplyRampPos: Vec2 = { x: supplyX, y: spec.walkwayY + 20 };
  const supplyTruckStopPos: Vec2 = { x: supplyX, y: spec.walkwayY + 38 };

  const staffLoungePos: Vec2 = {
    x: loungeRect.x + loungeRect.w / 2, y: loungeRect.y + loungeRect.h / 2,
  };

  // Relocated EV Hızlı Şarj plot inside Rear Land (lower-left)
  const evPlot: FacilityPlot = {
    id: 'evCharger',
    label: 'EV Hızlı Şarj',
    x: Math.round(rearEvRect.x + rearEvRect.w / 2),
    y: Math.round(rearEvRect.y + rearEvRect.h / 2),
    w: rearEvRect.w,
    h: rearEvRect.h,
    bounds: { ...rearEvRect },
  };

  const facilityPlots: FacilityPlot[] = [...frontFacilityPlots, evPlot];

  const carWashPlot = frontFacilityPlots[0];
  const tirePlot = frontFacilityPlots[1];
  const marketPlot = frontFacilityPlots[2];
  const cafePlot = frontFacilityPlots[3];

  const bayInteriorY = Math.round(spec.plotTopY + spec.plotH * 0.58);
  const evSlotY = Math.round(rearEvRect.y + rearEvRect.h * 0.62);
  const evStepX = Math.floor(rearEvRect.w / 5);
  const evSlots: Vec2[] = [-2, -1, 0, 1, 2].map((offset) => ({
    x: evPlot.x + offset * evStepX,
    y: evSlotY,
  }));

  const facilityServiceSlots: FacilityServiceSlotMap = {
    carWash: spec.carWashOffsets.map((dx) => ({ x: carWashPlot.x + dx, y: bayInteriorY })),
    tireService: spec.tireOffsets.map((dx) => ({ x: tirePlot.x + dx, y: bayInteriorY })),
    evSlots,
    market: [{ x: marketPlot.x, y: spec.serviceApronY }],
    highwayCafe: [{ x: cafePlot.x, y: spec.serviceApronY }],
  };

  // Curated landscaping trees inside front-row gaps, outer verges clear of rear ramps, and frontage boulevard
  const landscapingTrees: Vec2[] = [];
  const plotMidY = Math.round(spec.plotTopY + spec.plotH * 0.5);
  const leftOuterTreeX = Math.max(12, rearEntryX - 24);
  const rightOuterTreeX = Math.min(spec.worldW - 12, rearExitX + 24);
  landscapingTrees.push(
    { x: leftOuterTreeX, y: plotMidY },
    { x: rightOuterTreeX, y: plotMidY }
  );

  const frontRowBoxes: RectBox[] = [officePlot.bounds, ...frontFacilityPlots.map((p) => p.bounds)];
  for (let i = 0; i < frontRowBoxes.length - 1; i++) {
    const leftEdge = frontRowBoxes[i].x + frontRowBoxes[i].w;
    const rightEdge = frontRowBoxes[i + 1].x;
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

  const pr = spec.parkingAreaRect;
  for (const t of spec.extraTrees) {
    const hitsParking =
      t.x >= pr.x - 16 &&
      t.x <= pr.x + pr.w + 16 &&
      t.y >= pr.y - 32 &&
      t.y <= pr.y + pr.h + 16;
    if (!hitsParking) {
      landscapingTrees.push({ x: t.x, y: t.y });
    }
  }

  // v22.0 14-Slot Decoration Layout (6 forecourt, 4 rearLand boulevard, 4 plaza)
  const makeDecorSlot = (id: DecorSlotId, x: number, y: number): DecorSlotLayout => ({
    id,
    label: DECOR_SLOT_DEFS[id].label,
    zone: DECOR_SLOT_DEFS[id].zone,
    x: Math.round(x),
    y: Math.round(y),
  });

  const decorSlots: DecorSlotLayout[] = [
    makeDecorSlot('forecourt_sw_1', Math.max(22, spec.forecourtBounds.x + 22), canopyCenterY - 82),
    makeDecorSlot(
      'forecourt_se_1',
      Math.min(spec.worldW - 20, spec.forecourtBounds.x + spec.forecourtBounds.w - 18),
      Math.round((spec.parkingAreaRect.y + spec.parkingAreaRect.h + spec.ledSignPos.y) / 2)
    ),
    makeDecorSlot(
      'forecourt_mid_w',
      Math.max(22, spec.forecourtBounds.x + 22),
      Math.round((spec.upperExitY + spec.airWaterPos.y) / 2)
    ),
    makeDecorSlot(
      'forecourt_mid_e',
      Math.round(spec.parkingAreaRect.x + spec.parkingAreaRect.w * 0.5),
      Math.round(spec.parkingAreaRect.y - 42)
    ),
    makeDecorSlot(
      'front_terrace_w',
      Math.round((tirePlot.bounds.x + tirePlot.bounds.w + marketPlot.bounds.x) / 2),
      spec.serviceApronY
    ),
    makeDecorSlot(
      'front_terrace_e',
      Math.round((marketPlot.bounds.x + marketPlot.bounds.w + cafePlot.bounds.x) / 2),
      spec.serviceApronY
    ),
    makeDecorSlot('rear_west_1', rearEvRect.x + 52, rearMidStripY),
    makeDecorSlot('rear_center_1', rearEvRect.x + rearEvRect.w - 36, rearMidStripY),
    makeDecorSlot('rear_center_2', rearSolarRect.x + 38, rearMidStripY),
    makeDecorSlot('rear_east_1', rearSolarRect.x + rearSolarRect.w - 42, rearMidStripY),
    makeDecorSlot('plaza_west', Math.round(plazaRect.x + plazaSidePad * 0.5), motelPlot.y + 16),
    makeDecorSlot(
      'plaza_mid_left',
      Math.round((motelPlot.bounds.x + motelPlot.bounds.w + dinerPlot.bounds.x) / 2),
      motelPlot.y + 18
    ),
    makeDecorSlot(
      'plaza_mid_right',
      Math.round((dinerPlot.bounds.x + dinerPlot.bounds.w + helipadPlot.bounds.x) / 2),
      dinerPlot.y + 18
    ),
    makeDecorSlot(
      'plaza_east',
      Math.round(plazaRect.x + plazaRect.w - plazaSidePad * 0.5),
      helipadPlot.y + 16
    ),
  ];

  // v22.0 2.5D Wayfinding Signs (entrance shoulder & Rear/Plaza junction)
  const wayfindingSigns: WayfindingSignLayout[] = [
    { x: Math.round(spec.entryX + 34), y: Math.round(spec.highwayTopY - 12), kind: 'entrance' },
    { x: Math.round(rearEntryX + 24), y: Math.round(rearMidStripY + 2), kind: 'plaza' },
  ];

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
    parkingApproachX: spec.parkingApproachX,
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
    totemPos: { x: Math.max(68, spec.queueX - 90), y: spec.totemPos.y },
    ledSignPos: {
      x: spec.exitX + Math.round((spec.worldW - spec.exitX) / 2),
      y: spec.ledSignPos.y,
    },
    airWaterPos: { ...spec.airWaterPos },
    airWaterServiceSlot: { ...spec.airWaterServiceSlot },
    pumpBays,
    tirBay: spec.tirBay
      ? {
          ...spec.tirBay,
          bounds: { ...spec.tirBay.bounds },
        }
      : null,
    queueEntrySlots,
    officePlot,
    rearLandRect,
    rearRoadY,
    rearMidStripY,
    rearUpperRoadY,
    rearEntryX,
    rearExitX,
    rearEvRect,
    loungeRect,
    rearSolarRect,
    rearFacilityPlots,
    rearFacilityServiceSlots,
    facilityPlots,
    facilityServiceSlots,
    landscapingTrees,
    parkingPockets: spec.parkingPockets.map((r) => ({ ...r })),
    parkingAreaRect: { ...spec.parkingAreaRect },
    parkingSlots: spec.parkingSlots.map((p) => ({ ...p })),
    plazaRect,
    plazaRoadY,
    hospitalityPlots,
    motelParkingSlots,
    dinerQueueSlots,
    helipadCenter,
    supplyRampPos,
    supplyTruckStopPos,
    staffLoungePos,
    decorSlots,
    wayfindingSigns,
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
export const PARKING_APPROACH_X = DEFAULT_LAYOUT.parkingApproachX;
export const EXIT_X = DEFAULT_LAYOUT.exitX;

export const TANKER_LANE_X = DEFAULT_LAYOUT.tankerLaneX;
export const TANKER_STOP_Y = DEFAULT_LAYOUT.tankerStopY;
export const TANK_HATCH_X = DEFAULT_LAYOUT.tankHatchX;
export const TANK_HATCH_Y = DEFAULT_LAYOUT.tankHatchY;
export const TANK_HATCH_YS: Record<FuelType, number> = DEFAULT_LAYOUT.tankHatchYs;

export const CANOPY_RECT: RectBox = DEFAULT_LAYOUT.canopyRect;
export const TOTEM_POS: Vec2 = DEFAULT_LAYOUT.totemPos;
export const LED_SIGN_POS: Vec2 = DEFAULT_LAYOUT.ledSignPos;
export const AIR_WATER_POS: Vec2 = DEFAULT_LAYOUT.airWaterPos;
export const AIR_WATER_SERVICE_SLOT: Vec2 = DEFAULT_LAYOUT.airWaterServiceSlot;
export const PARKING_AREA_RECT: RectBox = DEFAULT_LAYOUT.parkingAreaRect;
export const PARKING_SLOTS: Vec2[] = DEFAULT_LAYOUT.parkingSlots;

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

export interface RoadOccupant {
  uid: string;
  path: SampledPath;
  dist: number;
  x: number;
  y: number;
  angle: number;
  length: number;
  moving: boolean;
  stage: string;
  waitTimer: number;
  stuckSec: number;
}

// The right lane is shared by departing vehicles and cars crossing into parking.
// Decide right of way before the bend. Once a vehicle commits it must clear first.
function exitMovement(L: StationLayout, v: RoadOccupant) {
  if (v.y < L.upperExitY - 22) return;
  const x = v.x - L.exitX;
  if (v.uid.startsWith('p_') && v.stage === 'entering' &&
      v.y > L.highwayEastY - 22 && x < -22) return 'approach';
  if (v.y > L.highwayEastY - 22) return;
  if (v.stage === 'exiting') {
    if (Math.abs(x) <= 22) return 'through';
    if (Math.abs(x) < v.length / 2 + 52 && Math.cos(v.angle) * x < -12) return 'merge';
  }
  if (v.stage === 'entering' && v.uid.startsWith('p_')) {
    const slot = v.path.points[v.path.points.length - 1];
    if (x < L.parkingApproachX - L.exitX - 12) return;
    if (Math.abs(slot.y - v.y) > 22) return 'approach';
    if (x < -22) return 'merge';
    if (x < v.length / 2 + 14) return 'crossing';
  }
}

export function parkingExitBlocker(L: StationLayout, self: RoadOccupant, occupants: RoadOccupant[]) {
  return occupants.find(other => other !== self && other.moving &&
    Math.abs(self.y - other.y) < (self.length + other.length) / 2 + 22 &&
    (exitMovement(L, other) !== undefined ||
      (other.stage === 'exiting' && Math.abs(other.x - L.exitX) < 32)));
}

export function findRoadBlocker(L: StationLayout, self: RoadOccupant, occupants: RoadOccupant[]): RoadOccupant | undefined {
  if (self.stage === 'parked') return parkingExitBlocker(L, self, occupants);
  const selfUid = self.uid;
  const movement = exitMovement(L, self);
  const { x, y, angle, length: selfLen } = self;
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const next = samplePathAtDistance(self.path, Math.min(self.path.totalLength, self.dist + 22));
  const priority = (v: RoadOccupant) => {
    const waiting = Math.floor(v.waitTimer / 2);
    const delivery = v.uid === 'tanker' ? 4 : v.uid === 'supply_truck' ? 2 : 0;
    return waiting + (v.stage === 'exiting' ? 4 : 0) + delivery
      + (Math.abs(v.x - L.exitX) < 16 ? 1 : 0);
  };
  for (const other of occupants) {
    if (other === self) continue;
    const dx = other.x - x;
    const dy = other.y - y;
    const gap = (selfLen + other.length) / 2 + 13;
    if (movement && other.moving && Math.abs(dy) < gap + 10) {
      const opposing = exitMovement(L, other);
      if (opposing) {
        // Parallel approach and exit lanes are separated even for long trucks.
        if ((movement === 'through' && opposing === 'approach') ||
            (movement === 'approach' && opposing === 'through')) continue;
        if (movement === 'approach' && opposing === 'merge' && other.x > L.exitX) continue;
        if (movement === 'merge' && opposing === 'approach' && x > L.exitX) continue;
        if (movement === 'approach' && opposing === 'merge' && !other.uid.startsWith('p_')) {
          if (other.x > L.parkingApproachX - 24 && dy < 0) return other;
          continue;
        }
        if (movement === 'merge' && opposing === 'approach' && !selfUid.startsWith('p_')) {
          if (x <= L.parkingApproachX - 24 && dy >= -22) return other;
          continue;
        }
        if (movement === 'approach' && opposing === 'merge' && other.uid.startsWith('p_') && dy < 0) return other;
        if (movement === 'merge' && opposing === 'approach' && selfUid.startsWith('p_') && dy > 0) continue;
        // Yield to the occupied lane and leave space downstream of the junction.
        if (movement === 'merge' && (opposing === 'through' || opposing === 'crossing')) return other;
        if ((movement === 'through' || movement === 'crossing') && opposing === 'merge') continue;
        if (movement === 'through' && opposing === 'crossing' && dy > 0) return other;
        if (movement === 'crossing' && opposing === 'through') continue;
        // Two distinct feed lanes cannot take the same opening.
        if (movement === 'merge' && opposing === 'merge') {
          // Use one order for all contenders. A delivery behind a car must not
          // reserve the merge ahead of that car and create a three-way cycle.
          const rank = Math.abs(other.x - L.exitX) - Math.abs(x - L.exitX)
            || priority(self) - priority(other);
          if (rank < 0 || (rank === 0 && selfUid > other.uid)) return other;
          continue;
        }
      }
    }
    if (dx * dx + dy * dy > (gap + 32) ** 2) continue;
    const forward = dx * fx + dy * fy;
    const lateral = Math.abs(dx * fy - dy * fx);
    const dot = Math.cos(angle - other.angle);
    // Look along the actual curve. A car beside the bend isn't in the lane ahead.
    const ahead = (next.x - x) * dx + (next.y - y) * dy > 0;
    if (!ahead) continue;
    if (dot > 0.75 && lateral < 23 && forward > 0 && forward < gap) {
      if (other.moving || other.stage === 'queued') return other;
    }
    if (!other.moving) continue;
    if (lateral > other.length / 2 + 14 || forward > gap) continue;
    if (dot > 0.75 && lateral >= 23) continue;
    const approaching = dx * Math.cos(other.angle) + dy * Math.sin(other.angle) < 0;
    if (!approaching && lateral > 20) continue;
    // A vehicle already crossing the lane clears it before the next one enters.
    if (!approaching && lateral < 20 && forward > 0 && other.waitTimer < 0.8) return other;
    // A single ordering for both participants prevents mutual yielding at intersections.
    const rank = priority(self) - priority(other);
    if (rank < 0 || (rank === 0 && selfUid > other.uid)) return other;
  }
  return undefined;
}

function clampIndex(idx: number, length: number): number {
  if (length <= 0) return 0;
  const safe = Number.isFinite(idx) ? Math.floor(idx) : 0;
  return Math.max(0, Math.min(length - 1, safe));
}

export function buildFacilityEntryPathForLayout(layout: StationLayout, slot: Vec2): SampledPath {
  const pts: Vec2[] = [
    { x: -70, y: layout.highwayEastY },
    { x: layout.entryX, y: layout.highwayEastY },
    { x: layout.entryX, y: layout.upperExitY },
    { x: slot.x, y: layout.upperExitY },
  ];
  if (slot.y < layout.walkwayY) {
    pts.push({ x: slot.x, y: layout.walkwayY });
  }
  pts.push({ x: slot.x, y: slot.y });
  return buildSmoothPath(pts, 18);
}

export function buildFacilityExitPathForLayout(layout: StationLayout, slot: Vec2): SampledPath {
  const pts: Vec2[] = [{ x: slot.x, y: slot.y }];
  if (slot.y < layout.walkwayY) {
    pts.push({ x: slot.x, y: layout.walkwayY });
  }
  pts.push(
    { x: slot.x, y: layout.upperExitY },
    { x: layout.exitX, y: layout.upperExitY },
    { x: layout.exitX, y: layout.highwayEastY },
    { x: layout.worldW + 90, y: layout.highwayEastY }
  );
  return buildSmoothPath(pts, 18);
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
  const turnY = Math.min(layout.totemPos.y - 68, layout.tankerStopY + 72);
  return buildSmoothPath(
    [
      { x: -120, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: turnY },
      { x: layout.tankerLaneX, y: turnY },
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
  const slot = slots[clampIndex(slotIndex, slots.length)];
  return buildSmoothPath(
    [
      { x: -70, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.serviceApronY },
      { x: layout.rearEntryX, y: layout.serviceApronY },
      { x: layout.rearEntryX, y: layout.rearRoadY },
      { x: slot.x, y: layout.rearRoadY },
      { x: slot.x, y: slot.y },
    ],
    16
  );
}

export function getEvExitPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slots = layout.facilityServiceSlots.evSlots;
  const slot = slots[clampIndex(slotIndex, slots.length)];
  return buildSmoothPath(
    [
      { x: slot.x, y: slot.y },
      { x: slot.x, y: layout.rearRoadY },
      { x: layout.rearExitX, y: layout.rearRoadY },
      { x: layout.rearExitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 90, y: layout.highwayEastY },
    ],
    16
  );
}

export function getRearFacilityEntryPathForLayout(
  layout: StationLayout,
  id: RearFacilityId
): SampledPath {
  const slot = layout.rearFacilityServiceSlots[id];
  return buildSmoothPath(
    [
      { x: -70, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.serviceApronY },
      { x: layout.rearEntryX, y: layout.serviceApronY },
      { x: layout.rearEntryX, y: layout.rearUpperRoadY },
      { x: slot.x, y: layout.rearUpperRoadY },
      { x: slot.x, y: slot.y },
    ],
    16
  );
}

export function getRearFacilityExitPathForLayout(
  layout: StationLayout,
  id: RearFacilityId
): SampledPath {
  const slot = layout.rearFacilityServiceSlots[id];
  return buildSmoothPath(
    [
      { x: slot.x, y: slot.y },
      { x: slot.x, y: layout.rearUpperRoadY },
      { x: layout.rearExitX, y: layout.rearUpperRoadY },
      { x: layout.rearExitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 90, y: layout.highwayEastY },
    ],
    16
  );
}

export function getMotelEntryPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slot = layout.motelParkingSlots[clampIndex(slotIndex, layout.motelParkingSlots.length)];
  return buildSmoothPath(
    [
      { x: -70, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.serviceApronY },
      { x: layout.rearEntryX, y: layout.serviceApronY },
      { x: layout.rearEntryX, y: layout.plazaRoadY },
      { x: slot.x, y: layout.plazaRoadY },
      { x: slot.x, y: slot.y },
    ],
    16
  );
}

export function getMotelExitPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slot = layout.motelParkingSlots[clampIndex(slotIndex, layout.motelParkingSlots.length)];
  return buildSmoothPath(
    [
      { x: slot.x, y: slot.y },
      { x: slot.x, y: layout.plazaRoadY },
      { x: layout.rearExitX, y: layout.plazaRoadY },
      { x: layout.rearExitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 90, y: layout.highwayEastY },
    ],
    16
  );
}

export function getDinerEntryPathForLayout(layout: StationLayout, queueSlotIndex = 0): SampledPath {
  const slot = layout.dinerQueueSlots[clampIndex(queueSlotIndex, layout.dinerQueueSlots.length)];
  const dinerPlot = layout.hospitalityPlots.find((p) => p.id === 'diner')!;
  const dinerEntryX = Math.round(dinerPlot.bounds.x + 18);
  return buildSmoothPath(
    [
      { x: -70, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.serviceApronY },
      { x: layout.rearEntryX, y: layout.serviceApronY },
      { x: layout.rearEntryX, y: layout.plazaRoadY },
      { x: dinerEntryX, y: layout.plazaRoadY },
      { x: dinerEntryX, y: slot.y },
      { x: slot.x, y: slot.y },
    ],
    14
  );
}

export function getDinerExitPathForLayout(layout: StationLayout): SampledPath {
  const pickupSlot = layout.dinerQueueSlots[0];
  const dinerPlot = layout.hospitalityPlots.find((p) => p.id === 'diner')!;
  const dinerExitX = Math.round(dinerPlot.bounds.x + dinerPlot.bounds.w - 18);
  return buildSmoothPath(
    [
      { x: pickupSlot.x, y: pickupSlot.y },
      { x: dinerExitX, y: pickupSlot.y },
      { x: dinerExitX, y: layout.plazaRoadY },
      { x: layout.rearExitX, y: layout.plazaRoadY },
      { x: layout.rearExitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 90, y: layout.highwayEastY },
    ],
    14
  );
}

export function getSupplyTruckEntryPathForLayout(layout: StationLayout): SampledPath {
  // Split off before the right exit. The last stretch of upperExitY carries
  // westbound traffic from the rear facilities, opposite to incoming stock.
  const turnX = layout.exitX - 100;
  return buildSmoothPath(
    [
      { x: -110, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.highwayEastY },
      { x: layout.entryX, y: layout.upperExitY },
      { x: turnX, y: layout.upperExitY },
      { x: turnX + 38, y: layout.supplyTruckStopPos.y },
      { x: layout.supplyTruckStopPos.x, y: layout.supplyTruckStopPos.y },
    ],
    16
  );
}

export function getSupplyTruckExitPathForLayout(layout: StationLayout): SampledPath {
  return buildSmoothPath(
    [
      { x: layout.supplyTruckStopPos.x, y: layout.supplyTruckStopPos.y },
      { x: layout.supplyTruckStopPos.x, y: layout.upperExitY },
      { x: layout.exitX, y: layout.upperExitY },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 130, y: layout.highwayEastY },
    ],
    16
  );
}

export function getParkingEntryPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slot = layout.parkingSlots[clampIndex(slotIndex, layout.parkingSlots.length)];
  return buildSmoothPath(
    [
      { x: -70, y: layout.highwayEastY },
      { x: layout.parkingApproachX, y: layout.highwayEastY },
      { x: layout.parkingApproachX, y: slot.y },
      { x: slot.x, y: slot.y },
    ],
    18
  );
}

export function getParkingFromPointPathForLayout(
  layout: StationLayout,
  startPos: Vec2,
  slotIndex = 0
): SampledPath {
  const slot = layout.parkingSlots[clampIndex(slotIndex, layout.parkingSlots.length)];
  const pts: Vec2[] = [{ x: startPos.x, y: startPos.y }];
  if (Math.abs(startPos.x - layout.parkingApproachX) > 2) {
    pts.push({ x: layout.parkingApproachX, y: startPos.y });
  }
  if (Math.abs(startPos.y - slot.y) > 2) {
    pts.push({ x: layout.parkingApproachX, y: slot.y });
  }
  pts.push({ x: slot.x, y: slot.y });
  return buildSmoothPath(pts, 18);
}

export function getParkingExitPathForLayout(layout: StationLayout, slotIndex = 0): SampledPath {
  const slot = layout.parkingSlots[clampIndex(slotIndex, layout.parkingSlots.length)];
  return buildSmoothPath(
    [
      { x: slot.x, y: slot.y },
      { x: layout.exitX, y: slot.y },
      { x: layout.exitX, y: layout.highwayEastY },
      { x: layout.worldW + 90, y: layout.highwayEastY },
    ],
    18
  );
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
