import { chooseSubject, nightShade, type Subject } from './filmDirector';
import {flow,vehicleLength} from '../core/living';
import { RouteVisitors } from './routeVisitors';
import { cameraPanLimit, crossedDragThreshold, terminalPan, zoomAnchorOffset } from './camera';
import { registerCatalogModel } from '../assets/v19ExpansionTextures';
import { getRosterRoleSpeedMultiplier, loungeSeats } from '../core/economy';
import Phaser from 'phaser';
import { refillTanker, unloadSupply, type TankerOrder, type SupplyOrder } from '../core/delivery';
import { createHiDpiCanvasTexture, getRenderDpr } from '../assets/hiDpiTexture';
import {
  FACILITY_TEX_H,
  FACILITY_TEX_W,
  ensureFacilityLevelTexture,
  generateFacilityTextures,
} from '../assets/facilityTextures';
import {
  OFFICE_TEX_H,
  OFFICE_TEX_W,
  REAR_EV_TEX_H,
  REAR_EV_TEX_W,
  REAR_FAC_TEX_H,
  REAR_FAC_TEX_W,
  REAR_SOLAR_TEX_H,
  REAR_SOLAR_TEX_W,
  ensureOfficeTexture,
  ensureRearEvTexture,
  ensureRearFacilityTexture,
  ensureLounge,
  ensureRearSolarTextures,
  generateRearAndOfficeBaseTextures,
} from '../assets/rearAndOfficeTextures';
import {
  AIR_WATER_TEX_H,
  AIR_WATER_TEX_W,
  COMFORT_SIGN_TEX_H,
  COMFORT_SIGN_TEX_W,
  PUMP_HORIZ_TEX_H,
  PUMP_HORIZ_TEX_W,
  TANK_PAD_TEX_H,
  TANK_PAD_TEX_W,
  TIR_BAY_TEX_H,
  TIR_BAY_TEX_W,
  TOTEM_TEX_H,
  TOTEM_TEX_W,
  generateStationPropsTextures,
} from '../assets/stationPropsTextures';
import { generateStationTextures } from '../assets/textureGenerator';
import {
  DINER_TEX_H,
  DINER_TEX_W,
  HELIPAD_TEX_H,
  HELIPAD_TEX_W,
  MOTEL_TEX_H,
  MOTEL_TEX_W,
  SUPPLY_RAMP_H,
  SUPPLY_RAMP_W,
  ensureHospitalityTexture,
  generateV19BaseTextures,
} from '../assets/v19ExpansionTextures';
import {
  generateDirectionalVehicleTextures,
  hasDirectionalVehicleTextures,
} from '../assets/vehicleDirectionalTextures';
import {
  V23_ALL_VEHICLE_KEYS,
  generateV23VehicleTextures,
  isV23HeavyKey,
  isV23MotoKey,
} from '../assets/v23VehiclesTextures';
import {
  generateV23CharacterTextures,
  getStaffTextureKey,
  pickPedestrianKeyForVehicle,
} from '../assets/v23CharactersTextures';
import {
  DECOR_TEX_H,
  DECOR_TEX_W,
  WAYFINDING_SIGN_H,
  WAYFINDING_SIGN_W,
  generateV22DecorTextures,
  getDecorTextureKey,
} from '../assets/v22DecorTextures';
import { soundEngine } from '../core/audio';
import {
  DECORATION_DEFS,
  DYNAMIC_EVENTS,
  FUEL_THEFT_MAX_INTERVAL_SEC,
  FUEL_THEFT_MIN_INTERVAL_SEC,
  FUEL_TYPES,
  FUEL_TYPE_LIST,
  HAPPY_REACTION_TEXTS,
  TURKISH_CITY_PLATES,
  VEHICLE_CATALOG_IDS,
  VEHICLE_SPECS,
  getBrandColorTheme,
} from '../core/config';
import {
  addCash,
  adjustStarRating,
  awardFuelTheftCaught,
  consumeSupply,
  getActiveFestivalTheme,
  getAirWaterFee,
  getBaseFillRatePerSec,
  getBreakdownIntervalMultiplier,
  getCarWashPayout,
  getCurrentSeason,
  getDinerOrderPayout,
  getEvChargePayout,
  getExpansionTrafficMultiplier,
  getFacilityFlowMultiplier,
  getFacilityServiceSpeedMultiplier,
  getFuelRetailPrice,
  getFuelRevenueForVehicle,
  getHeavyTruckRevenue,
  getHelipadVipPayout,
  getMotelCapacity,
  getParkingCapacity,
  getParkingFee,
  getPedestrianShopPayout,
  getRearFacilityServiceReward,
  getRearParkTrafficMultiplier,
  getRepairBonus,
  getSecurityNightBonus,
  getSpawnIntervalSec,
  getSpillCleanBonus,
  getStaffEfficiencyMultiplier,
  getStationExpansionDef,
  getTapFillBoost,
  getTapTipAmount,
  getTireServicePayout,
  getTotalActiveFuelingLanes,
  getValetTurnoverMultiplier,
  handleSpecialCustomerServed,
  isDecorSlotUnlocked,
  isDualSideFuelingUnlocked,
  isGodMode,
  isHeavyTruckBayUnlocked,
  isPriorityVehicle,
  isSpecialCustomer,
  isSupplyEmpty,
  pickFuelVehicleAndType,
  recordContractProgress,
  recordDailyMetric,
  recordFacilityTransaction,
  recordLoyaltyVisit,
  recordVehicleCatalogVisit,
  registerComboTapWithOverdrive,
  tryResolveCrossSellCombo,
} from '../core/economy';
import type { EventBus } from '../core/eventBus';
import { formatTL } from '../core/format';
import type {
  DecorSlotId,
  DecorationId,
  FacilityId,
  FestivalThemeId,
  FuelType,
  HospitalityFacilityId,
  RearFacilityId,
  RuntimeGameState,
  SeasonId,
  SupplyId,
  VehicleCatalogId,
  VehicleKind,
} from '../core/types';
import { BIOMES, getBiomeByIndex, type BiomePalette } from './biomes';
import {
  buildFacilityEntryPathForLayout,
  buildFacilityExitPathForLayout,
  buildSmoothPath,
  getBayEntryFromQueuePathForLayout,
  getBayEntryPathForLayout,
  getBayExitPathForLayout,
  getDinerEntryPathForLayout,
  getDinerExitPathForLayout,
  getEvEntryPathForLayout,
  getEvExitPathForLayout,
  getMotelEntryPathForLayout,
  getMotelExitPathForLayout,
  getParkingEntryPathForLayout,
  getParkingExitPathForLayout,
  getParkingFromPointPathForLayout,
  getRearFacilityEntryPathForLayout,
  getRearFacilityExitPathForLayout,
  getStationLayout,
  findRoadBlocker,
  parkingExitBlocker,
  type RoadOccupant,
  getSupplyTruckEntryPathForLayout,
  getSupplyTruckExitPathForLayout,
  getTankerEntryPathForLayout,
  getTankerExitPathForLayout,
  getTirBayEntryPathForLayout,
  getTirBayExitPathForLayout,
  samplePathAtDistance,
  type PumpSide,
  type SampledPath,
  type StationLayout,
  type Vec2,
} from './layout';

type ServiceFacilityKind = 'carWash' | 'tireService' | 'evCharger';

const PUMP_HORIZ_SCALE = 0.48;
const TIR_BAY_SCALE = 0.48;
const TANK_PAD_DISPLAY_SCALE = 0.44;
const TOTEM_DISPLAY_SCALE = 0.62;
const COMFORT_SIGN_SCALE = 0.46;
const AIR_WATER_SCALE = 0.58;
const GIFT_BOX_SCALE = 0.82;

const trOneDecimal = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatOneDecimalPrice(value: number): string {
  return `₺${trOneDecimal.format(value)}`;
}

function getVehicleBaseScale(kind: VehicleKind): number {
  if (kind === 'bus') return 0.44;
  if (kind === 'truck') return 0.44;
  if (kind === 'minibus' || kind === 'ambulance') return 0.44;
  if (kind === 'courier') return 0.45;
  if (kind === 'suv') return 0.455;
  return 0.47;
}

function getVehicleHeadlightOffset(kind: VehicleKind): number {
  if (kind === 'truck') return 36;
  if (kind === 'bus') return 33;
  if (kind === 'minibus' || kind === 'ambulance') return 30;
  if (kind === 'courier') return 26;
  return 24;
}

function getVehiclePhysicalLength(kind: VehicleKind): number {
  return VEHICLE_SPECS[kind]?.length ?? 56;
}

interface PumpEntity {
  index: number;
  sprite: Phaser.GameObjects.Image;
  nightOverlay: Phaser.GameObjects.Image;
  brandTrim: Phaser.GameObjects.Rectangle;
  hitZone: Phaser.GameObjects.Zone;
  repairBadge: Phaser.GameObjects.Image;
  repairBarBg: Phaser.GameObjects.Rectangle;
  repairBarFill: Phaser.GameObjects.Rectangle;
  downlight: Phaser.GameObjects.Image;
  cbFuelStrip: Phaser.GameObjects.Container;
  sideBLockBadge: Phaser.GameObjects.Container;
  unlocked: boolean;
  broken: boolean;
  repairProgress: number; // 0..1
  brokenSinceSec: number;
  smokeTimer: number;
  reservedTopVehicleId: number | null;
  reservedBottomVehicleId: number | null;
}

interface CustomerVehicle {
  id: number;
  kind: VehicleKind;
  texKey: string;
  fuelType: FuelType;
  bayIndex: number;
  side: PumpSide;
  isTirBay: boolean;
  bayReleased: boolean;
  stage: 'queued' | 'entering' | 'fueling' | 'exiting';
  queueSlotIndex: number;
  queueWaitSec: number;
  path: SampledPath;
  dist: number;
  speed: number;
  waitTimer: number;
  stuckSec: number;
  fuelNeeded: number;
  fuelProgress: number; // 0..1
  fuelingElapsedSec: number;
  expectedFillDurationSec: number;
  playerBoosted: boolean;
  patience: number; // 1..0
  baseScale: number;
  sprite: Phaser.GameObjects.Image;
  fuelBadge: Phaser.GameObjects.Image;
  priorityBadge: Phaser.GameObjects.Image | null;
  priorityRing: Phaser.GameObjects.Arc | null;
  headlight: Phaser.GameObjects.Image;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  patBarBg: Phaser.GameObjects.Rectangle;
  patBarFill: Phaser.GameObjects.Rectangle;
  hitZone: Phaser.GameObjects.Zone;
  x: number;
  y: number;
  angle: number;
  popScale: number;
  isFuelThief: boolean;
  theftElapsedSec: number;
  theftPill: Phaser.GameObjects.Container | null;
  plateCode: string;
}

interface FacilityVehicle {
  id: number;
  facility: ServiceFacilityKind;
  texKey: string;
  serviceSlot: number;
  stage: 'entering' | 'servicing' | 'exiting';
  path: SampledPath;
  dist: number;
  speed: number;
  waitTimer: number;
  progress: number; // 0..1
  serviceDuration: number;
  serviceTimer: number;
  fxTimer: number;
  baseScale: number;
  bayY: number;
  pedestalY: number;
  bayW: number;
  laneW: number;
  sprite: Phaser.GameObjects.Image;
  liftShadow: Phaser.GameObjects.Ellipse | null;
  mudOverlay: Phaser.GameObjects.Image | null;
  headlight: Phaser.GameObjects.Image;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  pctText: Phaser.GameObjects.Text | null;
  hitZone: Phaser.GameObjects.Zone;
  x: number;
  y: number;
  angle: number;
  popScale: number;
}

interface ParkingVehicle {
  id: number;
  kind: VehicleKind;
  slotIndex: number;
  stage: 'entering' | 'parked' | 'exiting';
  path: SampledPath;
  dist: number;
  speed: number;
  waitTimer: number;
  stuckSec: number;
  parkTimer: number;
  parkDuration: number;
  baseScale: number;
  sprite: Phaser.GameObjects.Image;
  headlight: Phaser.GameObjects.Image;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  angle: number;
  slotReleased: boolean;
  shoppingPedestrianId?: number;
  releasePumpBay?: {
    bayIndex: number;
    side: PumpSide;
    vehicleId: number;
    stopX: number;
  };
}

interface PedestrianEntity {
  id: number;
  destination: 'market' | 'highwayCafe';
  sourceVehicleId: number;
  sourceParkingVehicleId?: number;
  sourceX: number;
  sourceY: number;
  stage: 'to_shop' | 'shopping' | 'returning' | 'fading';
  waypoints: { x: number; y: number }[];
  waypointIdx: number;
  pauseTimer: number;
  bobPhase: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  alpha: number;
}

interface AmbientCar {
  sprite: Phaser.GameObjects.Image;
  headlight: Phaser.GameObjects.Image;
  x: number;
  y: number;
  dir: 1 | -1;
  speed: number;
}

interface AttendantEntity {
  index: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  prop:Phaser.GameObjects.Graphics;
  stop:number;
  taskTime:number;
  cycle:number;
  homeX: number;
  homeY: number;
  assignedBay: number | null;
  bobPhase: number;
}

type ShopSpecialistRole = 'technician' | 'detailer' | 'barista' | 'security' | 'warehouseClerk';

interface ShopSpecialistEntity {
  role: ShopSpecialistRole;
  facilityId?: FacilityId;
  sprite: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  phase: number;
  axis: 'x' | 'y';
  range: number;
  facingAngle: number;
}

interface TankerEntity {
  sprite: Phaser.GameObjects.Image;
  headlight: Phaser.GameObjects.Image;
  stage: 'idle' | 'arriving' | 'refilling' | 'leaving';
  target: FuelType | 'all';
  deliveries: Partial<Record<FuelType, number>>;
  path: SampledPath;
  dist: number;
  waitTimer: number;
  litersToDeliver: number;
  refillElapsed: number;
  refillDuration: number;
  x: number;
  y: number;
  angle: number;
}

interface FloatingParticle {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface FacilityVisual {
  id: FacilityId;
  sprite: Phaser.GameObjects.Image;
  nightOverlay: Phaser.GameObjects.Image;
  levelBadgeBg: Phaser.GameObjects.Rectangle;
  levelText: Phaser.GameObjects.Text;
  shopperBadgeBg?: Phaser.GameObjects.Rectangle;
  shopperBadgeText?: Phaser.GameObjects.Text;
  glow: Phaser.GameObjects.Image;
  shortcutZone: Phaser.GameObjects.Zone;
  baseScale: number;
  unlocked: boolean;
  level: number;
}

interface RearFacilityVisual {
  id: RearFacilityId;
  sprite: Phaser.GameObjects.Image;
  nightOverlay: Phaser.GameObjects.Image;
  levelBadgeBg: Phaser.GameObjects.Rectangle;
  levelText: Phaser.GameObjects.Text;
  glow: Phaser.GameObjects.Image;
  shortcutZone: Phaser.GameObjects.Zone;
  baseScale: number;
  unlocked: boolean;
  level: number;
}

interface OilSpillEntity {
  id: number;
  x: number;
  y: number;
  ageSec: number;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  hitZone: Phaser.GameObjects.Zone;
}

interface GiftRevealPayload {
  kind: 'facility' | 'pump' | 'parkingLot' | 'airWater' | 'rearFacility' | 'office' | 'hospitality';
  id?: string;
  pumpIndex?: number;
}

interface ActiveGiftBox {
  key: string;
  payload: GiftRevealPayload;
  baseScale: number;
  x: number;
  y: number;
  container: Phaser.GameObjects.Container;
  boxSprite: Phaser.GameObjects.Image;
  pillContainer: Phaser.GameObjects.Container;
  bobTween?: Phaser.Tweens.Tween;
  squeezeTween?: Phaser.Tweens.Tween;
  opening: boolean;
}

interface ConfettiPiece {
  rect: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  rotSpeed: number;
  flutterPhase: number;
  flutterSpeed: number;
  life: number;
  maxLife: number;
}

interface RearFacilityVehicle {
  id: number;
  facilityId: 'fuelSilo' | 'driverRest' | 'detailGarage';
  texKey: string;
  stage: 'entering' | 'servicing' | 'exiting';
  path: SampledPath;
  dist: number;
  speed: number;
  waitTimer: number;
  stuckSec: number;
  progress: number;
  serviceDuration: number;
  baseScale: number;
  physicalLen: number;
  sprite: Phaser.GameObjects.Image;
  headlight: Phaser.GameObjects.Image;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  driverPed?: Phaser.GameObjects.Image;
  driverPhase?: number;
  x: number;
  y: number;
  angle: number;
  polishPlayed?: boolean;
}

interface RearFacilityPedestrian {
  id: number;
  stage: 'entering' | 'resting' | 'returning';
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  restTimer: number;
  bobPhase: number;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  alpha: number;
}

interface SecurityCameraProp {
  x: number;
  y: number;
  led: Phaser.GameObjects.Arc;
  phase: number;
}

interface FlagPoleProp {
  x: number;
  y: number;
  topY: number;
  phase: number;
  dir: 1 | -1;
}

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftAmp: number;
  driftPhase: number;
}

interface HospitalityVisual {
  id: HospitalityFacilityId;
  sprite: Phaser.GameObjects.Image;
  nightOverlay: Phaser.GameObjects.Image;
  levelBadgeBg: Phaser.GameObjects.Rectangle;
  levelText: Phaser.GameObjects.Text;
  glow: Phaser.GameObjects.Image;
  shortcutZone: Phaser.GameObjects.Zone;
  baseScale: number;
  unlocked: boolean;
  level: number;
}

interface MotelVehicle {
  id: number;
  slotIndex: number;
  texKey: string;
  catalogId: VehicleCatalogId;
  stage: 'entering' | 'parked' | 'exiting';
  path: SampledPath;
  dist: number;
  speed: number;
  waitTimer: number;
  stuckSec: number;
  exitDelaySec: number;
  baseScale: number;
  physicalLen: number;
  sprite: Phaser.GameObjects.Image;
  headlight: Phaser.GameObjects.Image;
  x: number;
  y: number;
  angle: number;
}

interface DinerVehicle {
  id: number;
  queueSlot: number;
  texKey: string;
  catalogId: VehicleCatalogId;
  stage: 'entering' | 'advancing' | 'ordering' | 'queued' | 'exiting';
  path: SampledPath;
  dist: number;
  speed: number;
  waitTimer: number;
  stuckSec: number;
  orderProgress: number;
  orderDuration: number;
  baseScale: number;
  physicalLen: number;
  sprite: Phaser.GameObjects.Image;
  headlight: Phaser.GameObjects.Image;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  angle: number;
}

interface HelicopterEntity {
  stage: 'approaching' | 'descending' | 'landed' | 'ascending' | 'departing';
  timer: number;
  duration: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  exitX: number;
  exitY: number;
  x: number;
  y: number;
  altitude: number;
  rotorAngle: number;
  rotorSpeed: number;
  shadow: Phaser.GameObjects.Ellipse;
  bodySprite: Phaser.GameObjects.Image;
  nightOverlay: Phaser.GameObjects.Image;
  rotorSprite: Phaser.GameObjects.Image;
  vipPed?: Phaser.GameObjects.Image;
  vipPedProgress: number;
  payoutDone: boolean;
}

interface SupplyTruckEntity {
  stage: 'arriving' | 'unloading' | 'leaving';
  target: SupplyId | 'all';
  path: SampledPath;
  dist: number;
  speed: number;
  waitTimer: number;
  stuckSec: number;
  unloadElapsed: number;
  unloadDuration: number;
  sprite: Phaser.GameObjects.Image;
  headlight: Phaser.GameObjects.Image;
  pillContainer: Phaser.GameObjects.Container;
  barFill: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  angle: number;
}

interface StockWarningPill {
  supplyId: SupplyId;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text;
}

interface DecorSlotVisual {
  id: DecorSlotId;
  x: number;
  y: number;
  emptyMarker: Phaser.GameObjects.Image;
  decorSprite: Phaser.GameObjects.Image;
  nightOverlay: Phaser.GameObjects.Image;
  zone: Phaser.GameObjects.Zone;
  placedId: DecorationId | null;
  unlocked: boolean;
}

export class StationScene extends Phaser.Scene {
  private state!: RuntimeGameState;
  private bus!: EventBus;

  private layout!: StationLayout;
  private renderedExpansionTier = 0;

  private pumps: PumpEntity[] = [];
  private bayEntryPathsTop: SampledPath[] = [];
  private bayEntryPathsBottom: SampledPath[] = [];
  private bayExitPathsTop: SampledPath[] = [];
  private bayExitPathsBottom: SampledPath[] = [];
  private tirEntryPath: SampledPath | null = null;
  private tirExitPath: SampledPath | null = null;

  private tirBaySprite: Phaser.GameObjects.Image | null = null;
  private tirBayNightOverlay: Phaser.GameObjects.Image | null = null;
  private tirBayDownlight: Phaser.GameObjects.Image | null = null;
  private tirBayLockBanner: Phaser.GameObjects.Container | null = null;
  private tirBayShortcutZone: Phaser.GameObjects.Zone | null = null;
  private tirBayReservedVehicleId: number | null = null;

  private vehicles: CustomerVehicle[] = [];
  private facilityVehicles: FacilityVehicle[] = [];
  private rearFacilityVehicles: RearFacilityVehicle[] = [];
  private rearFacilityPedestrians: RearFacilityPedestrian[] = [];
  private parkingVehicles: ParkingVehicle[] = [];
  private occupiedParkingSlots = new Map<number, number>();
  private pedestrians: PedestrianEntity[] = [];
  private ambientCars: AmbientCar[] = [];
  private attendants: AttendantEntity[] = [];
  private shopSpecialists: ShopSpecialistEntity[] = [];
  private facilities = new Map<FacilityId, FacilityVisual>();
  private rearFacilityVisuals = new Map<RearFacilityId, RearFacilityVisual>();
  private spills: OilSpillEntity[] = [];
  private particles: FloatingParticle[] = [];
  private rainDrops: RainDrop[] = [];
  private snowFlakes: SnowFlake[] = [];
  private oilSpillCandidates: { x: number; y: number }[] = [];

  private tanker!: TankerEntity;
  private tankerEntryPath!: SampledPath;
  private tankerExitPath!: SampledPath;

  private outerGrassBackdrop?: Phaser.GameObjects.Rectangle;
  private edgeTiles: Phaser.GameObjects.Image[] = [];
  private edgeTileKey = '';
  private visibleWorld = { left: 0, top: 0, width: 1, height: 1 };
  private groundImage!: Phaser.GameObjects.Image;
  private rearLandGfx?: Phaser.GameObjects.Graphics;
  private rearLandLockedPlaque?: Phaser.GameObjects.Container;
  private rearLandLockedZone?: Phaser.GameObjects.Zone;
  private renderedRearLandUnlocked = false;
  private officeSprite?: Phaser.GameObjects.Image;
  private officeNightOverlay?: Phaser.GameObjects.Image;
  private officeGlow?: Phaser.GameObjects.Image;
  private officeBadgeBg?: Phaser.GameObjects.Rectangle;
  private officeBadgeText?: Phaser.GameObjects.Text;
  private officeShortcutZone?: Phaser.GameObjects.Zone;
  private officeBaseScale = 1;
  private rearSolarSprite?: Phaser.GameObjects.Image;
  private rearSolarNightOverlay?: Phaser.GameObjects.Image;
  private rearSolarBadgeBg?: Phaser.GameObjects.Rectangle;
  private rearSolarBadgeText?: Phaser.GameObjects.Text;
  private rearSolarShortcutZone?: Phaser.GameObjects.Zone;
  private rearSolarUnlocked = false;
  private streetLampGfx?: Phaser.GameObjects.Graphics;
  private streetLampGlows: Phaser.GameObjects.Image[] = [];
  private streetLampBulbs: Phaser.GameObjects.Arc[] = [];
  private perimeterTrees: Phaser.GameObjects.Image[] = [];
  private perimeterTreeMeta: { baseScale: number; extra: boolean }[] = [];
  private perimeterBushes: Phaser.GameObjects.Image[] = [];
  private tankPadSprite!: Phaser.GameObjects.Image;
  private tankPadNightOverlay!: Phaser.GameObjects.Image;
  private tankHatchWorldX = 0;
  private tankHatchWorldYs: Record<FuelType, number> = { benzin: 0, dizel: 0, lpg: 0 };
  private canopyGfx!: Phaser.GameObjects.Graphics;
  private renderedPrestigeCanopy = false;
  private totemSprite!: Phaser.GameObjects.Image;
  private totemNightOverlay!: Phaser.GameObjects.Image;
  private totemBrandHeader?: Phaser.GameObjects.Rectangle;
  private totemBrandDropGfx?: Phaser.GameObjects.Graphics;
  private comfortSignSprite!: Phaser.GameObjects.Image;
  private comfortSignNightOverlay!: Phaser.GameObjects.Image;
  private comfortSignBrandTrim?: Phaser.GameObjects.Rectangle;
  private airWaterSprite?: Phaser.GameObjects.Image;
  private airWaterNightOverlay?: Phaser.GameObjects.Image;
  private airWaterUnlocked = false;
  private airWaterServiceTimer = 12.5;
  private hiddenForReveal = new Set<string>();
  private hiddenRevealPrevLevel = new Map<string, number>();
  private activeGiftBoxes: ActiveGiftBox[] = [];
  private confettiPieces: ConfettiPiece[] = [];
  private parkingOverlayGfx!: Phaser.GameObjects.Graphics;
  private parkingLockedPill!: Phaser.GameObjects.Container;
  private parkingHeaderBg!: Phaser.GameObjects.Rectangle;
  private parkingHeaderText!: Phaser.GameObjects.Text;
  private valetMarkerGroup!: Phaser.GameObjects.Container;
  private staticShortcutZones: Phaser.GameObjects.Zone[] = [];
  private renderedBiomeIndex = -1;
  private renderedSeasonId: SeasonId | '' = '';
  private securityCameraGfxs: Phaser.GameObjects.Graphics[] = [];
  private securityCameras: SecurityCameraProp[] = [];
  private flagPoleBaseGfx?: Phaser.GameObjects.Graphics;
  private flagGfx?: Phaser.GameObjects.Graphics;
  private flagPoles: FlagPoleProp[] = [];

  private reflectionGfx!: Phaser.GameObjects.Graphics;
  private dynamicGfx!: Phaser.GameObjects.Graphics;
  private overdriveGfx!: Phaser.GameObjects.Graphics;
  private rainGfx!: Phaser.GameObjects.Graphics;
  private snowGfx?: Phaser.GameObjects.Graphics;
  private ambientOverlay!: Phaser.GameObjects.Rectangle;
  private solarGroup!: Phaser.GameObjects.Container;
  private totemNameText!: Phaser.GameObjects.Text;
  private totemFuelTexts!: Record<FuelType, Phaser.GameObjects.Text>;
  private ledBillboardText!: Phaser.GameObjects.Text;
  private ledSignLevelText!: Phaser.GameObjects.Text;
  private lowFuelBanner!: Phaser.GameObjects.Container;
  private lowFuelBannerText!: Phaser.GameObjects.Text;
  private staffRestBanner!: Phaser.GameObjects.Container;
  private tankHatchCbGroup!: Phaser.GameObjects.Container;
  private carWashBrushGfx!: Phaser.GameObjects.Graphics;
  private serviceEffectGfx!: Phaser.GameObjects.Graphics;

  private nextVehicleId = 1;
  private nextFacilityVehicleId = 1;
  private nextRearVehicleId = 1;
  private nextRearPedId = 1;
  private nextParkingVehicleId = 1;
  private nextPedestrianId = 1;
  private nextSpillId = 1;
  private spawnTimer = 1.4;
  private tirSpawnTimer = 6.5;
  private parkingSpawnTimer = 3.2;
  private walkInPedSpawnTimer = 2.8;
  private pendingBonusBuses = 0;
  private bonusBusSpawnTimer = 0;
  private carWashSpawnTimer = 2.6;
  private tireSpawnTimer = 3.4;
  private evSpawnTimer = 2.8;
  private rearFacilitySpawnTimers: Record<RearFacilityId, number> = {
    fuelSilo: 3.4,
    driverRest: 2.2,
    detailGarage: 1.2,
    greenPark: 1.4,
  };
  // v19.0 Hospitality Plaza, Supply Chain & Staff Lounge state
  private plazaGfx?: Phaser.GameObjects.Graphics;
  private plazaLockedPlaque?: Phaser.GameObjects.Container;
  private plazaLockedZone?: Phaser.GameObjects.Zone;
  private renderedEastWingUnlocked = false;
  private renderedHospitalityKey = '';
  private hospitalityVisuals = new Map<HospitalityFacilityId, HospitalityVisual>();
  private motelVehicles: MotelVehicle[] = [];
  private dinerVehicles: DinerVehicle[] = [];
  private nextHospitalityVehicleId = 1;
  private motelSpawnTimer = 1.6;
  private dinerSpawnTimer = 1.2;
  private helicopter: HelicopterEntity | null = null;
  private helicopterTimer = 4.5;
  private supplyRampSprite?: Phaser.GameObjects.Image;
  private supplyRampNightOverlay?: Phaser.GameObjects.Image;
  private supplyTruck: SupplyTruckEntity | null = null;
  private stockWarningPills: StockWarningPill[] = [];
  private loungeZone?: Phaser.GameObjects.Zone;
  private drawnLounge = -1;
  private staffLoungeSprite?: Phaser.GameObjects.Image;
  private staffLoungeNightOverlay?: Phaser.GameObjects.Image;
  private staffLoungeBadgeBg?: Phaser.GameObjects.Rectangle;
  private staffLoungeBadgeText?: Phaser.GameObjects.Text;
  private lastObservedShiftPeriod: 'day' | 'night' = 'day';
  // v22.0 Decorations, Wayfinding Signs & Festival Themes
  private decorSlotVisuals = new Map<DecorSlotId, DecorSlotVisual>();
  private renderedDecorKey = '';
  private wayfindingSignSprites: Array<{ kind: 'entrance' | 'plaza'; sprite: Phaser.GameObjects.Image }> = [];
  private festivalGfx?: Phaser.GameObjects.Graphics;
  private festivalGlowGfx?: Phaser.GameObjects.Graphics;
  private renderedFestivalTheme: Exclude<FestivalThemeId, 'auto'> | '' = '';
  private renderedFestivalKey = '';
  private fuelTheftTimer = FUEL_THEFT_MIN_INTERVAL_SEC + Math.random() * (FUEL_THEFT_MAX_INTERVAL_SEC - FUEL_THEFT_MIN_INTERVAL_SEC);
  private ambientSpawnTimer = 0.8;
  private breakdownTimer = 42;
  private spillSpawnTimer = 26;
  private overdriveSparkTimer = 0;
  private overdriveEmitting = false;
  private clockSec = 0;
  private trauma = 0;
  private prefersReducedMotionMedia = false;
  private mediaMotionQuery: MediaQueryList | null = null;
  private mediaMotionListener: ((ev: MediaQueryListEvent) => void) | null = null;
  private perfWarmupSec = 5.0;
  private avgFrameDeltaMs = 16.67;
  private slowFrameStreakSec = 0;
  private unsubscribers: (() => void)[] = [];

  // Camera zoom / pan state (default 1.0 = fits whole world)
  private baseCameraZoom = 1;
  private userZoomFactor = 1;
  private film?:{time:number;shot:number;overlay:HTMLButtonElement;target?:Subject;recent:unknown[];exit:number;seed:number;manual:boolean;visit?:unknown;};
  private filmKey=(ev:KeyboardEvent)=>{
    if(ev.key==='Escape' && this.film){ev.preventDefault(); ev.stopImmediatePropagation(); this.endFilm();}
  };
  private masked=new Map<Phaser.GameObjects.GameObject,number>();
  private maskLabels(){
    const hide=(o?:Phaser.GameObjects.GameObject)=>{
      if(!o||this.masked.has(o))return;
      this.masked.set(o,o.cameraFilter);this.cameras.main.ignore(o);
    };
    for(const v of [...this.facilities.values(),...this.rearFacilityVisuals.values(),...this.hospitalityVisuals.values()]){
      hide(v.levelText);hide(v.levelBadgeBg);
    }
    [this.officeBadgeBg,this.officeBadgeText,this.staffLoungeBadgeText,this.staffLoungeBadgeBg,
      this.rearSolarBadgeBg,this.rearSolarBadgeText,this.parkingHeaderBg,this.parkingHeaderText].forEach(hide);
  }
  private selecting=false;
  private heat?:Phaser.GameObjects.Graphics;
  private cameraTools(){
    const d=document.createElement('dialog');
    d.className='camera-tools';
    const title=document.createElement('strong');title.textContent='Kamera';d.append(title);
    const button=(label:string,run:()=>void)=>{
      const b=document.createElement('button');b.textContent=label;
      b.onclick=()=>{d.close();run();};d.append(b);
    };
    button(this.selecting?'Takibi iptal et':'Araç veya insan seç',()=>{
      this.selecting=!this.selecting;
      if(this.selecting)this.bus.emit('toast',{text:'Takip için araç ya da insana dokun',tone:'info'});
    });
    button(this.heat?'Yoğunluğu gizle':'Canlı beklemeyi göster',()=>{
      if(this.heat){this.heat.destroy();this.heat=undefined;}
      else {this.heat=this.add.graphics().setDepth(29);this.bus.emit('toast',{text:'Yeşil: akış · Sarı: bekleme · Kırmızı: 5 sn üzeri',tone:'info'});}
    });
    for(let n=1;n<=3;n++){
      const key='pot.camera.'+n;
      let saved:number[]=[];
      try{saved=JSON.parse(localStorage.getItem(key)??'[]')}catch{}
      button(n+'. açıyı kaydet',()=>{
        try{localStorage.setItem(key,JSON.stringify([this.camOffsetX,this.camOffsetY,this.userZoomFactor]));}
        catch{this.bus.emit('toast',{text:'Bu cihazda kayıt açılamadı',tone:'info'});}
      });
      if(Array.isArray(saved)&&saved.length===3&&saved.every(Number.isFinite)&&saved[2]>=1&&saved[2]<=2.4)button(n+'. açıya git',()=>{
        this.watchingTerminal=false;
        [this.camOffsetX,this.camOffsetY,this.userZoomFactor]=saved;
        this.applyCameraFit(this.scale.width,this.scale.height);
      });
    }
    button('Kapat',()=>{});
    document.body.append(d);d.onclose=()=>d.remove();d.showModal();
  }
  private startFilm(target?:Subject){
    if(this.film || !this.state.started) return;
    this.selecting=false;
    this.cancelGesture?.();
    const overlay=document.createElement('button');
    overlay.className='film-frame';
    overlay.setAttribute('aria-label','Sinematik izlemeyi bitir');
    overlay.innerHTML='<span>Çıkmak için dokun veya Esc tuşuna bas</span>';
    overlay.onclick=()=>this.endFilm();
    document.body.append(overlay);
    document.body.classList.add('cinema');
    window.addEventListener('keydown',this.filmKey,true);
    this.film={time:0,shot:target?0:-1,overlay,target,recent:[],exit:0,seed:Date.now()>>>0,manual:!!target,visit:target?.kind==="car"?target.id:undefined};
    overlay.focus({preventScroll:true});
  }
  private endFilm(){
    if(!this.film)return;
    for(const [o,filter] of this.masked)o.cameraFilter=filter;
    this.masked.clear();
    this.film.overlay.remove();
    this.film=undefined;
    document.body.classList.remove('cinema');
    window.removeEventListener('keydown',this.filmKey,true);
    this.applyCameraFit(this.scale.width,this.scale.height);
  }
  private subjects():Subject[]{
    const a:Subject[]=[];
    const cars=[...this.vehicles,...this.parkingVehicles,...this.facilityVehicles,...this.rearFacilityVehicles,...this.motelVehicles,...this.dinerVehicles];
    for(const v of cars){
      if(!v.sprite.visible||v.sprite.alpha<.35||v.x<0||v.x>this.layout.worldW)continue;
      a.push({id:v,x:v.x,y:v.y,kind:'car',leaving:String(v.stage)==='exiting',entering:String(v.stage)==='entering'});
    }
    for(const p of [...this.pedestrians,...this.attendants,...this.visitors?.visibleGuests()??[]]){
      if(p.sprite.visible&&p.sprite.alpha>.4)a.push({id:p.sprite,x:p.sprite.x,y:p.sprite.y,kind:'person',owner:'sourceVehicleId' in p?Number(p.sourceVehicleId):undefined});
    }
    for(const v of [...this.facilities.values(),...this.rearFacilityVisuals.values(),...this.hospitalityVisuals.values()]){
      if(v.unlocked&&v.sprite.visible)a.push({id:v.sprite,x:v.sprite.x,y:v.sprite.y+v.sprite.displayHeight*.31,kind:'shop'});
    }
    const h=this.helicopter;
    if(h&&h.x>0&&h.x<this.layout.worldW)a.push({id:h,x:h.x,y:h.y,kind:'event'});
    for(const v of [this.supplyTruck,this.tanker]){
      if(v?.sprite.visible&&v.sprite.x>0&&v.sprite.x<this.layout.worldW && String(v.stage)!=='idle')
        a.push({id:v.sprite,x:v.sprite.x,y:v.sprite.y,kind:'event'});
    }
    return a;
  }
  private directFilm(dt:number){
    const f=this.film;
    if(!f)return;
    if(!this.state.started || document.querySelector('dialog[open],#management-modal:not([hidden]),#z-report-overlay:not([hidden])')){
      this.endFilm();return;
    }
    const L=this.layout,c=this.cameras.main;
    this.maskLabels();
    f.time+=dt;
    const reduced=this.isReduceMotion();
    const pool=this.subjects(), prev=f.target;
    const roll=()=>((f.seed=(Math.imul(f.seed,1664525)+1013904223)>>>0)/4294967296);
    let target=pool.find(a=>a.id===prev?.id);
    if(f.manual && f.visit){
      const car=pool.find(a=>a.id===f.visit);
      const pedestrian=this.pedestrians.find(p=>p.stage!=='fading'&&(
        this.vehicles.find(v=>v.id===p.sourceVehicleId)===f.visit ||
        this.parkingVehicles.find(v=>v.id===p.sourceParkingVehicleId)===f.visit));
      const walker=pedestrian&&pool.find(a=>a.id===pedestrian.sprite);
      const door=pedestrian&&pool.find(a=>a.id===this.facilities.get(pedestrian.destination)?.sprite);
      const focus=(pedestrian?.stage==='shopping'?door:walker)??car;
      if(focus&&focus.id!==target?.id){target=focus;f.time=0;f.shot++;}
      if(!focus)f.visit=undefined;
    }
    if(target?.leaving)f.exit+=dt;
    const limit=f.manual?90:prev?.kind==='car'?25:prev?.kind==='person'?9:prev?.kind==='shop'?6:7;
    let cut=false;
    if(!target || f.time>limit || f.exit>1.2){
      const pick=(kind:Subject['kind'])=>chooseSubject(pool.filter(a=>a.kind===kind),f.recent,roll());
      const car=()=>chooseSubject(pool.filter(a=>a.kind==='car'&&!a.leaving&&a.entering),f.recent,roll())??chooseSubject(pool.filter(a=>a.kind==='car'&&!a.leaving),f.recent,roll())??pick('car');
      const linked=prev?.kind==='car'?pool.find(a=>a.kind==='person'&&a.owner!=null&&a.owner>=0&&a.owner===(prev.id as CustomerVehicle).id):undefined;
      const event=prev?.kind==='shop'&&roll()<.4?pick('event'):undefined;
      target=prev?.kind==='car'?linked??pick('person')??pick('shop')??car():
        prev?.kind==='person'?pick('shop')??car()??pick('person'):event??car()??pick('person')??pick('shop');
      if(!target)target={id:'overview',kind:'shop',x:L.canopyRect.x+L.canopyRect.w/2,y:L.canopyRect.y+45};
      if(target.id!==prev?.id){
        cut=!prev||Math.hypot(target.x-prev.x,target.y-prev.y)>270;
        f.shot++;f.recent=[target.id,...f.recent].slice(0,2);
      }
      f.manual=false;f.visit=undefined;f.time=f.exit=0;
    }
    f.target=target;
    const phase=Math.min(1,f.time/6);
    const span=target.kind==='person'?185:target.kind==='car'?255:target.kind==='event'?340:365;
    const lead=prev&&prev.id===target.id&&!reduced?Phaser.Math.Clamp((target.x-prev.x)/Math.max(.01,dt)*.18,-35,35):0;
    let x=target.x+(target.kind==='shop'&&!reduced?-40*Math.cos(phase*Math.PI):lead);
    let y=target.y-(target.kind==='person'?10:0);
    const zoom=Math.max(c.width/(L.worldW+this.terminalWidth),Math.min(c.width/(c.width<c.height?span*.54:span),c.height/(span*.54)));
    const {minY,maxY}=this.getCameraVerticalBounds();
    const hw=Math.min((L.worldW+this.terminalWidth)/2,c.width/zoom/2);
    const hh=Math.min((maxY-minY)/2,c.height/zoom*.4);
    x=Phaser.Math.Clamp(x,hw,L.worldW+this.terminalWidth-hw);
    y=Phaser.Math.Clamp(y,minY+hh,maxY-hh);
    const k=cut?1:1-Math.exp(-dt*(reduced?3:6));
    c.setZoom(c.zoom+(zoom-c.zoom)*k);
    c.centerOn(Phaser.Math.Linear(c.scrollX+c.width/2,x,k),Phaser.Math.Linear(c.scrollY+c.height/2,y,k));
    this.fitVisibleWorld();
    f.overlay.style.setProperty('--fade','0');
    if(cut&&!reduced)f.overlay.animate([{backgroundColor:'#050610a0'},{backgroundColor:'transparent'}],{duration:280});
  }
  private watchingTerminal = false;
  private camOffsetX = 0;
  private camOffsetY = 0;
  private cancelGesture?: () => void;

  // Overlap telemetry for QA verification
  private lastOverlapCount = 0;
  private maxOverlapEver = 0;
  private lastMinVehicleGap = 999;

  constructor() {
    super('station');
  }

  public bindRuntime(state: RuntimeGameState, bus: EventBus): void {
    this.state = state;
    this.bus = bus;
  }

  create(): void {
    this.heat=undefined;this.selecting=false;
    this.gardenLights=[];
    this.pumps = [];
    this.vehicles = [];
    this.facilityVehicles = [];
    this.rearFacilityVehicles = [];
    this.rearFacilityPedestrians = [];
    this.parkingVehicles = [];
    this.occupiedParkingSlots.clear();
    this.pedestrians = [];
    this.ambientCars = [];
    this.attendants = [];
    this.shopSpecialists = [];
    this.facilities.clear();
    this.rearFacilityVisuals.clear();
    this.hospitalityVisuals.clear();
    this.motelVehicles = [];
    this.dinerVehicles = [];
    this.helicopter = null;
    this.supplyTruck = null;
    this.stockWarningPills = [];
    this.decorSlotVisuals.clear();
    this.renderedDecorKey = '';
    this.wayfindingSignSprites = [];
    this.renderedFestivalTheme = '';
    this.renderedFestivalKey = '';
    this.spills = [];
    this.particles = [];
    this.rainDrops = [];
    this.snowFlakes = [];
    this.perimeterTrees = [];
    this.perimeterTreeMeta = [];
    this.perimeterBushes = [];
    this.streetLampGlows = [];
    this.streetLampBulbs = [];
    this.securityCameraGfxs = [];
    this.securityCameras = [];
    this.flagPoles = [];
    this.staticShortcutZones = [];
    this.hiddenRevealPrevLevel.clear();
    this.renderedSeasonId = '';
    this.renderedBiomeIndex = -1;
    this.renderedExpansionTier = 0;
    this.renderedRearLandUnlocked = Boolean(this.state?.rearLandUnlocked);
    this.renderedEastWingUnlocked = Boolean(this.state?.eastWingUnlocked);
    this.renderedHospitalityKey = this.getHospitalityStateKey();
    this.lastObservedShiftPeriod = this.state?.lastShiftPeriod ?? 'day';
    this.motelSpawnTimer = 3.2;
    this.dinerSpawnTimer = 2.4;
    this.helicopterTimer = 8.5;
    this.overdriveEmitting = false;
    this.pendingBonusBuses = 0;
    this.bonusBusSpawnTimer = 0;
    this.tirBayReservedVehicleId = null;
    this.tirSpawnTimer = 6.5;
    this.parkingSpawnTimer = 3.2;
    this.walkInPedSpawnTimer = 2.8;
    this.spillSpawnTimer = 26;
    this.userZoomFactor = 1;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.lastOverlapCount = 0;
    this.maxOverlapEver = 0;
    this.lastMinVehicleGap = 999;
    this.hiddenForReveal.clear();
    this.hiddenRevealPrevLevel.clear();
    this.unsubscribers = [];

    generateStationTextures(this);
    generateFacilityTextures(this);
    generateRearAndOfficeBaseTextures(this);
    generateV19BaseTextures(this);
    generateDirectionalVehicleTextures(this);
    generateV23VehicleTextures(this);
    for (const key of V23_ALL_VEHICLE_KEYS) {
      registerCatalogModel(key, this.textures.get(key).getSourceImage() as HTMLCanvasElement);
    }
    generateV22DecorTextures(this);
    generateStationPropsTextures(this);
    this.ensureSpecialistTextures();
    generateV23CharacterTextures(this);

    this.createDynamicLayers();
    this.createTanker();
    this.buildLayoutWorld(false);
    this.seedAmbientTraffic();
    this.applyActiveBiome();
    this.syncAllVisualsFromState(false);

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.mediaMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.prefersReducedMotionMedia = this.mediaMotionQuery.matches;
      this.mediaMotionListener = (ev: MediaQueryListEvent) => {
        this.prefersReducedMotionMedia = ev.matches;
        this.syncSettingsVisuals();
      };
      this.mediaMotionQuery.addEventListener?.('change', this.mediaMotionListener);
    }
    this.resetAdaptiveQualityWarmup();
    this.syncSettingsVisuals();

    this.applyCameraFit(this.scale.width, this.scale.height);
    this.setupCameraControls();
    this.emitZoomChanged();
    this.scale.on('resize', this.handleResize, this);

    this.unsubscribers.push(
      this.bus.on('station:nameChanged', () => {
        this.updateTotemSign();
      }),
      this.bus.on('station:brandColorChanged', () => {
        this.applyBrandColorTheme();
        this.updateFlagPoles();
      }),
      this.bus.on('season:changed', () => {
        this.applySeasonVisuals();
      }),
      this.bus.on('flag:changed', () => {
        this.updateFlagPoles();
      }),
      this.bus.on('station:expanded', () => {
        this.handleStationExpanded();
      }),
      this.bus.on('camera:tools',()=>this.cameraTools()),
      this.bus.on('camera:film',()=>this.startFilm()),
      this.bus.on('camera:terminal', () => {
        if (!this.layout || !this.routeWidth()) return;
        this.cancelGesture?.();
        this.terminalWidth = this.routeWidth();
        this.watchingTerminal = true;
        this.userZoomFactor = 2.4;
        this.applyCameraFit(this.scale.width, this.scale.height);
        this.emitZoomChanged();
      }),
      this.bus.on('camera:resetView', () => {
        this.resetCameraView();
      }),
      this.bus.on('policy:changed', () => {
        this.updateTotemSign();
      }),
      this.bus.on('upgrade:bought', (ev) => {
        this.syncAllVisualsFromState(true, ev.category === 'facility' ? (ev.id as FacilityId) : undefined);
        if (ev.id === 'solarRoof' || ev.id === 'solarFarm') {
          this.updateRearSolarVisuals(true);
        }
        if (ev.category === 'investment') {
          const { x, y, w } = this.layout.canopyRect;
          for (let i = 0; i < 5; i++) {
            const bx = x + 36 + ((w - 72) * i) / 4;
            this.burstParticles(bx, y + 4, 'p_spark', 6);
          }
          if (ev.id === 'prestigeCanopy') {
            this.addTrauma(0.24);
          }
        }
      }),
      this.bus.on('office:upgraded', ({ level }) => {
        this.updateOfficeVisuals(true);
        const op = this.layout?.officePlot;
        if (op && !this.hiddenForReveal.has('office')) {
          this.burstParticles(op.x, op.y - 6, 'p_spark', 14);
          this.spawnFloatingText(op.x, op.y - 26, `OFİS Sv.${level}!`, '#fde047', {
            pill: true,
            pillColor: 0xf59e0b,
            fontSize: '14px',
          });
        }
      }),
      this.bus.on('rearLand:unlocked', () => {
        this.handleRearLandUnlocked();
      }),
      this.bus.on('rearFacility:bought', ({ id }) => {
        this.updateRearFacilityVisuals(true, id);
      }),
      this.bus.on('eastWing:unlocked', () => {
        this.handleEastWingUnlocked();
      }),
      this.bus.on('hospitality:bought', ({ id }) => {
        this.updateHospitalityVisuals(true, id);
      }),
      this.bus.on('motel:dawnCheckout', ({ guests, revenue }) => {
        this.handleMotelDawnCheckout(guests, revenue);
      }),
      this.bus.on('decision:spawnBuses', (count) => {
        this.spawnBonusBuses(count);
      }),
      this.bus.on('overdrive:started', () => {
        if (!this.overdriveEmitting) {
          this.triggerOverdrivePresentation();
        }
      }),
      this.bus.on('settings:changed', () => {
        this.syncSettingsVisuals();
      }),
      this.bus.on('game:started', () => {
        this.resetAdaptiveQualityWarmup();
        if (this.vehicles.length === 0) {
          this.spawnCustomerVehicle(110);
          this.spawnTimer = 2.4;
        }
      }),
      this.bus.on('game:branchExpanded', () => {
        this.resetEntitiesForBranchChange();
      }),
      this.bus.on('game:reset', () => {
        this.resetEntitiesForBranchChange();
      }),
      this.bus.on('scene:giftReveal', (payload) => {
        this.spawnGiftBoxReveal(payload);
      }),
      this.bus.on('facility:subUpgradeBought', ({ facilityId }) => {
        const vis = this.facilities.get(facilityId);
        const plot = this.layout?.facilityPlots.find((p) => p.id === facilityId);
        if (vis && vis.unlocked && plot) {
          if (facilityId === 'evCharger') {
            const evScaleX = this.layout.rearEvRect.w / REAR_EV_TEX_W;
            const evScaleY = this.layout.rearEvRect.h / REAR_EV_TEX_H;
            this.popObject(vis.sprite, evScaleX, evScaleY);
            this.popObject(vis.nightOverlay, evScaleX, evScaleY);
          } else {
            const targetScale = this.getFacilityLevelScale(vis.baseScale, vis.level);
            this.popObject(vis.sprite, targetScale, targetScale);
            this.popObject(vis.nightOverlay, targetScale, targetScale);
          }
          this.burstParticles(plot.x, plot.y - 6, 'p_spark', 6);
        }
      }),
      this.bus.on('facility:priceChanged', ({ facilityId, tier }) => {
        const vis = this.facilities.get(facilityId);
        const plot = this.layout?.facilityPlots.find((p) => p.id === facilityId);
        if (vis && vis.unlocked && plot) {
          const label = tier === 'budget' ? 'Uygun Fiyat' : tier === 'premium' ? 'Lüks Fiyat' : 'Normal Fiyat';
          const color = tier === 'budget' ? '#86efac' : tier === 'premium' ? '#fde68a' : '#e2e8f0';
          this.spawnFloatingText(plot.x, plot.y - 24, label, color);
        }
      }),
      this.bus.on('decor:changed', ({ slotId }) => {
        this.updateDecorSlotsVisuals(true, slotId);
      }),
      this.bus.on('festival:changed', () => {
        this.renderedFestivalKey = '';
        this.updateFestivalDecor(this.getNightFactor());
      })
    );

    this.events.once('shutdown', () => {
      this.endFilm();
      this.visitors?.destroy();
      this.visitors=undefined;
      this.scale.off('resize', this.handleResize, this);
      this.hiddenForReveal.clear();
      this.hiddenRevealPrevLevel.clear();
      this.clearGiftBoxesAndConfetti();
      if (this.mediaMotionQuery && this.mediaMotionListener) {
        this.mediaMotionQuery.removeEventListener?.('change', this.mediaMotionListener);
      }
      this.mediaMotionQuery = null;
      this.mediaMotionListener = null;
      for (const unsub of this.unsubscribers) unsub();
      this.unsubscribers = [];
    });
  }

  private getTextResolution(): number {
    const dpr = getRenderDpr();
    return Math.min(4, Math.max(3, Math.ceil(dpr * 2)));
  }

  private emitZoomChanged(): void {
    this.bus.emit('camera:zoomChanged', {
      zoomed: this.userZoomFactor > 1.03,
      zoomFactor: Number(this.userZoomFactor.toFixed(2)),
    });
  }

  private lastModalOpenMs = 0;

  private isAnyModalOpen(): boolean {
    const ids = [
      'management-modal',
      'menu-modal',
      'confirm-dialog',
      'import-dialog',
      'start-overlay',
      'z-report-overlay',
    ];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el || el.hidden) continue;
      const cs = window.getComputedStyle(el);
      if (cs.display !== 'none' && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none') {
        this.lastModalOpenMs = performance.now();
        return true;
      }
    }
    return false;
  }

  private canInteractWithWorld(): boolean {
    if (!this.state.started) return false;
    if (this.isAnyModalOpen()) return false;
    // Prevent touch/click ghost-tap leak-through immediately after closing a modal
    if (performance.now() - this.lastModalOpenMs < 240) return false;
    return true;
  }

  private setupCameraControls(): void {
    const canvas = this.game.canvas;
    const points = new Map<number, PointerEvent>();
    const probe = new Phaser.Input.Pointer(this.input.manager, -1);
    let candidate: Phaser.GameObjects.GameObject | undefined;
    let dragging = false;
    const cancel = () => {
      const ids = [...points.keys()];
      points.clear();
      candidate = undefined;
      dragging = false;
      for (const id of ids) {
        if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      }
    };
    this.cancelGesture = cancel;
    const hit = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      probe.position.set((e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height);
      return this.input.sortGameObjects(this.input.hitTestPointer(probe), probe)[0];
    };
    const transform = (x: number, y: number, dx: number, dy: number, factor: number) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const sx = canvas.width / r.width;
      const sy = canvas.height / r.height;
      const oldZoom = this.baseCameraZoom * this.userZoomFactor;
      const next = Phaser.Math.Clamp(factor, 1, 2.4);
      const newZoom = this.baseCameraZoom * next;
      this.watchingTerminal = false;
      this.camOffsetX += zoomAnchorOffset((x - r.left - r.width / 2) * sx, oldZoom, newZoom) - dx * sx / oldZoom;
      this.camOffsetY += zoomAnchorOffset((y - r.top - r.height / 2) * sy, oldZoom, newZoom) - dy * sy / oldZoom;
      this.userZoomFactor = next;
      this.applyCameraFit(this.scale.width, this.scale.height);
      if (newZoom !== oldZoom) this.emitZoomChanged();
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || !this.canInteractWithWorld()) return;
      if (points.size >= 2) return cancel();
      canvas.setPointerCapture(e.pointerId);
      points.set(e.pointerId, e);
      dragging = points.size > 1;
      candidate = dragging ? undefined : hit(e);
    };
    const move = (e: PointerEvent) => {
      const prev = points.get(e.pointerId);
      if (!prev) return;
      if (!this.canInteractWithWorld() || !(e.buttons & 1)) return cancel();
      const dx = e.clientX - prev.clientX;
      const dy = e.clientY - prev.clientY;
      if (!dragging && !crossedDragThreshold(dx, dy)) return;
      dragging = true;
      candidate = undefined;
      points.set(e.pointerId, e);
      const other = [...points.values()].find(p => p.pointerId !== e.pointerId);
      if (other) {
        const distance = (p: PointerEvent) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
        const ratio = distance(e) / Math.max(1, distance(prev));
        transform((e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2, dx / 2, dy / 2, this.userZoomFactor * ratio);
      } else {
        transform(e.clientX, e.clientY, dx, dy, this.userZoomFactor);
      }
    };
    const up = (e: PointerEvent) => {
      const prev = points.get(e.pointerId);
      if (!prev) return;
      points.delete(e.pointerId);
      const target = candidate;
      candidate = undefined;
      if (points.size) return;
      const tap = !dragging && !crossedDragThreshold(e.clientX - prev.clientX, e.clientY - prev.clientY);
      dragging = false;
      if(tap && this.selecting && this.canInteractWithWorld()){
        const r=canvas.getBoundingClientRect();
        const c=this.cameras.main;
        const pos=c.getWorldPoint((e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height);
        const distance=(t:Subject)=>Math.hypot(t.x-pos.x,t.y-pos.y);
        const person=this.subjects().filter(t=>t.kind==='person'||t.kind==='car').sort((a,b)=>distance(a)-distance(b))[0];
        if(person&&distance(person)<Math.max(22,25/c.zoom))this.startFilm(person);
        else this.bus.emit('toast',{text:'Daha yakından bir kişi veya araç seç',tone:'info'});
        return;
      }
      if (tap && target && this.canInteractWithWorld() && document.elementFromPoint(e.clientX, e.clientY) === canvas && hit(e) === target) {
        target.emit('station:tap', probe);
      }
    };
    const lost = (e: PointerEvent) => {
      if (points.has(e.pointerId)) cancel();
    };
    const wheel = (e: WheelEvent) => {
      if (!e.deltaY || !this.canInteractWithWorld()) return;
      e.preventDefault();
      cancel();
      const next = this.userZoomFactor * (e.deltaY > 0 ? 0.92 : 1.09);
      transform(e.clientX, e.clientY, 0, 0, e.deltaY > 0 && next < 1.02 ? 1 : next);
    };
    const controller = new AbortController();
    const { signal } = controller;
    canvas.addEventListener('pointerdown', down, { signal });
    canvas.addEventListener('pointermove', move, { signal });
    canvas.addEventListener('pointerup', up, { signal });
    canvas.addEventListener('pointercancel', lost, { signal });
    canvas.addEventListener('lostpointercapture', lost, { signal });
    canvas.addEventListener('wheel', wheel, { signal, passive: false });
    window.addEventListener('blur', cancel, { signal });
    document.addEventListener('visibilitychange', cancel, { signal });
    const onUpdate = () => {
      if (points.size && !this.canInteractWithWorld()) cancel();
    };
    this.events.on('preupdate', onUpdate);
    this.unsubscribers.push(() => {
      cancel();
      this.cancelGesture = undefined;
      controller.abort();
      this.events.off('preupdate', onUpdate);
      probe.destroy();
    });
  }

  public resetCameraView(): void {
    this.watchingTerminal = false;
    this.userZoomFactor = 1.0;
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.cancelGesture?.();
    this.applyCameraFit(this.scale.width, this.scale.height);
    this.emitZoomChanged();
  }

  private getCameraVerticalBounds(): { minY: number; maxY: number; totalH: number; centerY: number } {
    if (!this.layout) {
      return { minY: 0, maxY: 680, totalH: 680, centerY: 340 };
    }
    const minY = this.state?.eastWingUnlocked
      ? this.layout.plazaRect.y - 175
      : this.state?.rearLandUnlocked
        ? this.layout.rearLandRect.y - 120
        : 0;
    const maxY = this.layout.worldH;
    const totalH = maxY - minY;
    return { minY, maxY, totalH, centerY: (minY + maxY) / 2 };
  }

  private recomputePathsForLayout(): void {
    const L = this.layout;
    this.bayEntryPathsTop = L.pumpBays.map((b) => getBayEntryPathForLayout(L, b.index, 'top'));
    this.bayEntryPathsBottom = L.pumpBays.map((b) => getBayEntryPathForLayout(L, b.index, 'bottom'));
    this.bayExitPathsTop = L.pumpBays.map((b) => getBayExitPathForLayout(L, b.index, 'top'));
    this.bayExitPathsBottom = L.pumpBays.map((b) => getBayExitPathForLayout(L, b.index, 'bottom'));
    this.tirEntryPath = L.tirBay ? getTirBayEntryPathForLayout(L) : null;
    this.tirExitPath = L.tirBay ? getTirBayExitPathForLayout(L) : null;
    this.tankerEntryPath = getTankerEntryPathForLayout(L);
    this.tankerExitPath = getTankerExitPathForLayout(L);

    const midYUpper = Math.round((L.upperExitY + L.canopyRect.y) / 2);
    const leftX = Math.round(L.entryX + 26);
    const rightX = Math.round(L.exitX - 58);
    const centerLeftX = Math.round(L.canopyRect.x + L.canopyRect.w * 0.25);
    const centerRightX = Math.round(L.canopyRect.x + L.canopyRect.w * 0.75);
    const lowerSafeY = L.tirBay
      ? Math.round((L.canopyRect.y + L.canopyRect.h + L.tirBay.dispenserY - 14) / 2)
      : Math.round((L.canopyRect.y + L.canopyRect.h + L.lowerRoadY) / 2);
    this.oilSpillCandidates = [
      { x: leftX, y: lowerSafeY },
      { x: rightX, y: lowerSafeY },
      { x: rightX, y: midYUpper },
      { x: centerLeftX, y: midYUpper },
      { x: centerRightX, y: midYUpper },
      { x: leftX, y: midYUpper },
    ];
  }

  private visitors?: RouteVisitors;
  private terminalWidth = 0;
  private routeWidth(): number {
    const r=this.state.routes;
    return r.terminal || r.active || r.wins.some(Boolean) ? 250 : 0;
  }

  private destroyLayoutWorldObjects(): void {
    this.visitors?.destroy();
    this.visitors=undefined;
    this.edgeTiles.forEach(tile => tile.destroy());
    this.edgeTiles = [];
    this.edgeTileKey = '';
    this.outerGrassBackdrop?.destroy();
    this.outerGrassBackdrop = undefined;
    this.groundImage?.destroy();
    this.rearLandGfx?.destroy();
    this.rearLandGfx = undefined;
    this.rearLandLockedPlaque?.destroy();
    this.rearLandLockedPlaque = undefined;
    this.rearLandLockedZone?.destroy();
    this.rearLandLockedZone = undefined;
    this.officeSprite?.destroy();
    this.officeSprite = undefined;
    this.officeNightOverlay?.destroy();
    this.officeNightOverlay = undefined;
    this.officeGlow?.destroy();
    this.officeGlow = undefined;
    this.officeBadgeBg?.destroy();
    this.officeBadgeBg = undefined;
    this.officeBadgeText?.destroy();
    this.officeBadgeText = undefined;
    this.officeShortcutZone?.destroy();
    this.officeShortcutZone = undefined;
    this.rearSolarSprite?.destroy();
    this.rearSolarSprite = undefined;
    this.rearSolarNightOverlay?.destroy();
    this.rearSolarNightOverlay = undefined;
    this.rearSolarBadgeBg?.destroy();
    this.rearSolarBadgeBg = undefined;
    this.rearSolarBadgeText?.destroy();
    this.rearSolarBadgeText = undefined;
    this.rearSolarShortcutZone?.destroy();
    this.rearSolarShortcutZone = undefined;
    this.streetLampGfx?.destroy();
    this.streetLampGfx = undefined;
    for (const g of this.streetLampGlows) g.destroy();
    this.streetLampGlows = [];
    for (const b of this.streetLampBulbs) b.destroy();
    this.streetLampBulbs = [];
    for (const t of this.perimeterTrees) t.destroy();
    this.perimeterTrees = [];
    this.perimeterTreeMeta = [];
    for (const b of this.perimeterBushes) b.destroy();
    this.perimeterBushes = [];

    for (const vis of this.facilities.values()) {
      vis.sprite.destroy();
      vis.nightOverlay.destroy();
      vis.levelBadgeBg.destroy();
      vis.levelText.destroy();
      vis.shopperBadgeBg?.destroy();
      vis.shopperBadgeText?.destroy();
      vis.glow.destroy();
      vis.shortcutZone.destroy();
    }
    this.facilities.clear();
    for (const rvis of this.rearFacilityVisuals.values()) {
      rvis.sprite.destroy();
      rvis.nightOverlay.destroy();
      rvis.levelBadgeBg.destroy();
      rvis.levelText.destroy();
      rvis.glow.destroy();
      rvis.shortcutZone.destroy();
    }
    this.rearFacilityVisuals.clear();

    this.plazaGfx?.destroy();
    this.plazaGfx = undefined;
    this.plazaLockedPlaque?.destroy();
    this.plazaLockedPlaque = undefined;
    this.plazaLockedZone?.destroy();
    this.plazaLockedZone = undefined;
    for (const hvis of this.hospitalityVisuals.values()) {
      hvis.sprite.destroy();
      hvis.nightOverlay.destroy();
      hvis.levelBadgeBg.destroy();
      hvis.levelText.destroy();
      hvis.glow.destroy();
      hvis.shortcutZone.destroy();
    }
    this.hospitalityVisuals.clear();
    this.supplyRampSprite?.destroy();
    this.supplyRampSprite = undefined;
    this.supplyRampNightOverlay?.destroy();
    this.supplyRampNightOverlay = undefined;
    this.loungeZone?.destroy();
    this.drawnLounge = -1;
    this.staffLoungeSprite?.destroy();
    this.staffLoungeSprite = undefined;
    this.staffLoungeNightOverlay?.destroy();
    this.staffLoungeNightOverlay = undefined;
    this.staffLoungeBadgeBg?.destroy();
    this.staffLoungeBadgeBg = undefined;
    this.staffLoungeBadgeText?.destroy();
    this.staffLoungeBadgeText = undefined;
    for (const pill of this.stockWarningPills) {
      pill.container.destroy();
    }
    this.stockWarningPills = [];

    for (const mv of this.motelVehicles) this.destroyMotelVehicle(mv);
    this.motelVehicles = [];
    for (const dv of this.dinerVehicles) this.destroyDinerVehicle(dv);
    this.dinerVehicles = [];
    this.destroyHelicopter();
    this.destroySupplyTruck();

    this.carWashBrushGfx?.destroy();
    this.serviceEffectGfx?.destroy();

    for (const p of this.pumps) {
      p.sprite.destroy();
      p.nightOverlay.destroy();
      p.brandTrim.destroy();
      p.hitZone.destroy();
      p.repairBadge.destroy();
      p.repairBarBg.destroy();
      p.repairBarFill.destroy();
      p.downlight.destroy();
      p.cbFuelStrip.destroy();
      p.sideBLockBadge.destroy();
    }
    this.pumps = [];

    this.tirBaySprite?.destroy();
    this.tirBaySprite = null;
    this.tirBayNightOverlay?.destroy();
    this.tirBayNightOverlay = null;
    this.tirBayDownlight?.destroy();
    this.tirBayDownlight = null;
    this.tirBayLockBanner?.destroy();
    this.tirBayLockBanner = null;
    this.tirBayShortcutZone?.destroy();
    this.tirBayShortcutZone = null;

    this.tankPadSprite?.destroy();
    this.tankPadNightOverlay?.destroy();
    this.tankHatchCbGroup?.destroy();
    this.canopyGfx?.destroy();
    this.solarGroup?.destroy();
    this.staffRestBanner?.destroy();
    this.lowFuelBanner?.destroy();

    this.totemSprite?.destroy();
    this.totemNightOverlay?.destroy();
    this.totemBrandHeader?.destroy();
    this.totemBrandHeader = undefined;
    this.totemBrandDropGfx?.destroy();
    this.totemBrandDropGfx = undefined;
    this.totemNameText?.destroy();
    if (this.totemFuelTexts) {
      for (const ft of FUEL_TYPE_LIST) {
        this.totemFuelTexts[ft]?.destroy();
      }
    }
    this.comfortSignSprite?.destroy();
    this.comfortSignNightOverlay?.destroy();
    this.comfortSignBrandTrim?.destroy();
    this.comfortSignBrandTrim = undefined;
    this.airWaterSprite?.destroy();
    this.airWaterSprite = undefined;
    this.airWaterNightOverlay?.destroy();
    this.airWaterNightOverlay = undefined;
    this.ledBillboardText?.destroy();
    this.ledSignLevelText?.destroy();

    this.parkingOverlayGfx?.destroy();
    this.parkingLockedPill?.destroy();
    this.parkingHeaderBg?.destroy();
    this.parkingHeaderText?.destroy();
    this.valetMarkerGroup?.destroy();

    this.hiddenForReveal.clear();
    this.hiddenRevealPrevLevel.clear();
    this.clearGiftBoxesAndConfetti();

    for (const rv of this.rearFacilityVehicles) this.destroyRearFacilityVehicle(rv);
    this.rearFacilityVehicles = [];

    for (const rp of this.rearFacilityPedestrians) rp.sprite.destroy();
    this.rearFacilityPedestrians = [];

    for (const cg of this.securityCameraGfxs) cg.destroy();
    this.securityCameraGfxs = [];
    for (const cam of this.securityCameras) cam.led.destroy();
    this.securityCameras = [];

    this.flagPoleBaseGfx?.destroy();
    this.flagPoleBaseGfx = undefined;
    this.flagGfx?.destroy();
    this.flagGfx = undefined;
    this.flagPoles = [];

    this.snowGfx?.destroy();
    this.snowGfx = undefined;

    for (const z of this.staticShortcutZones) z.destroy();
    this.staticShortcutZones = [];

    for (const att of this.attendants) {att.prop.destroy();att.sprite.destroy();}
    this.attendants = [];

    for (const sp of this.shopSpecialists) sp.sprite.destroy();
    this.shopSpecialists = [];

    for (const dv of this.decorSlotVisuals.values()) {
      dv.emptyMarker.destroy();
      dv.decorSprite.destroy();
      dv.nightOverlay.destroy();
      dv.zone.destroy();
    }
    this.decorSlotVisuals.clear();
    this.renderedDecorKey = '';

    for (const ws of this.wayfindingSignSprites) {
      ws.sprite.destroy();
    }
    this.wayfindingSignSprites = [];

    this.festivalGfx?.destroy();
    this.festivalGfx = undefined;
    this.festivalGlowGfx?.destroy();
    this.festivalGlowGfx = undefined;
    this.renderedFestivalTheme = '';
    this.renderedFestivalKey = '';
  }

  private buildLayoutWorld(destroyPrevious: boolean): void {
    if (destroyPrevious) {
      this.destroyLayoutWorldObjects();
    }
    this.layout = getStationLayout(this.state.stationExpansion);
    this.renderedExpansionTier = this.layout.tier;
    this.recomputePathsForLayout();

    this.drawWorldBase();
    this.terminalWidth=this.routeWidth();
    this.visitors=new RouteVisitors(this,this.layout,()=>{
      if (this.canInteractWithWorld()) this.bus.emit('scene:focusUpgrade',{tab:'station',selector:'#route-desk'});
    });
    this.createOfficeAndRearLand();
    this.createPlazaAndV19Props();
    this.createFacilities();
    this.createPumpsAndCanopy();
    this.createRoadsideSigns();
    this.createDecorAndWayfinding();
    this.createSecurityCameras();
    this.createFlagPoles();
    this.festivalGfx = this.add.graphics().setDepth(20.9);
    this.festivalGlowGfx = this.add.graphics().setDepth(28.55).setBlendMode(Phaser.BlendModes.ADD);
    this.renderedFestivalTheme = '';
    this.renderedFestivalKey = '';
    this.snowGfx = this.add.graphics().setDepth(29.5);
    this.initRainPool();

  }

  private handleStationExpanded(): void {
    const def = getStationExpansionDef(this.state.stationExpansion);
    this.clearTransientEntities();
    this.buildLayoutWorld(true);
    this.applyActiveBiome();
    this.syncAllVisualsFromState(false);
    this.syncSettingsVisuals();
    this.resetCameraView();

    // Reposition ambient cars onto the new highway lanes cleanly
    for (const ac of this.ambientCars) {
      ac.y = ac.dir === -1 ? this.layout.highwayWestY : this.layout.highwayEastY;
      ac.sprite.setPosition(ac.x, ac.y);
      ac.headlight.setPosition(ac.x + ac.dir * 24, ac.y);
    }

    // Celebratory visual feedback
    soundEngine.playEventStart();
    soundEngine.triggerHaptic([18, 30, 22]);
    this.addTrauma(0.3);
    const cx = this.layout.worldW / 2;
    const cy = this.layout.canopyRect.y + this.layout.canopyRect.h / 2;
    this.burstParticles(cx, cy, 'p_spark', 20);
    for (const plot of this.layout.facilityPlots) {
      this.burstParticles(plot.x, plot.y, 'p_spark', 6);
    }
    this.spawnFloatingText(
      cx,
      this.layout.canopyRect.y - 18,
      `${def.name.toLocaleUpperCase('tr-TR')} • ${def.shortLabel.toLocaleUpperCase('tr-TR')}`,
      '#fde047',
      { pill: true, pillColor: 0xf59e0b, fontSize: '15px' }
    );
  }

  public resetAdaptiveQualityWarmup(): void {
    this.perfWarmupSec = 5.0;
    this.avgFrameDeltaMs = 16.67;
    this.slowFrameStreakSec = 0;
  }

  private isReduceMotion(): boolean {
    return this.state.settings.reduceMotion || this.prefersReducedMotionMedia;
  }

  private applyFpsModeFromSettings(): void {
    const loop = this.game?.loop;
    if (!loop) return;
    const mode = this.state.settings.fpsMode;
    loop.targetFps = mode === '60' ? 60 : 120;
    const limit = mode === '60' ? 60 : mode === '120' ? 120 : 0;
    if (typeof loop.setFPSLimit === 'function') {
      loop.setFPSLimit(limit);
    }
  }

  private syncSettingsVisuals(): void {
    this.applyFpsModeFromSettings();
    const cb = this.state.settings.colorBlindSafe;

    if (this.tankHatchCbGroup) {
      this.tankHatchCbGroup.setVisible(cb);
    }
    for (const p of this.pumps) {
      p.cbFuelStrip.setVisible(cb && p.unlocked);
    }
    for (const car of this.vehicles) {
      const badgeKey = cb ? `fuel_badge_cb_${car.fuelType}` : `fuel_badge_${car.fuelType}`;
      car.fuelBadge.setTexture(badgeKey).setScale(cb ? 0.56 : 0.46);
    }

    this.applyNightLightTone();
    this.renderedFestivalKey = '';
    this.updateFestivalDecor(this.getNightFactor());

    if (this.isReduceMotion()) {
      this.trauma = 0;
      const cam = this.cameras?.main;
      if (cam && cam.width > 0 && cam.height > 0 && this.layout) {
        const { centerY } = this.getCameraVerticalBounds();
        cam.centerOn((this.layout.worldW + this.terminalWidth) / 2 + this.camOffsetX, centerY + this.camOffsetY);
      }
    }
  }

  private applyNightLightTone(): void {
    const isCool = this.state?.settings?.nightLightTone === 'cool';
    const streetTone = isCool ? 0xdbeafe : 0xffe09a;
    const forecourtTone = isCool ? 0xe0f2fe : 0xffe8b6;
    const facilityTone = isCool ? 0xe0f2fe : 0xfff0c8;

    for (const glow of this.streetLampGlows) {
      glow.setTint(streetTone);
    }
    for (const bulb of this.streetLampBulbs) {
      bulb.setFillStyle(streetTone, bulb.fillAlpha);
    }
    for (const p of this.pumps) {
      p.downlight.setTint(forecourtTone);
    }
    this.tirBayDownlight?.setTint(forecourtTone);
    this.officeGlow?.setTint(facilityTone);
    for (const vis of this.facilities.values()) {
      vis.glow.setTint(facilityTone);
    }
    for (const rvis of this.rearFacilityVisuals.values()) {
      rvis.glow.setTint(facilityTone);
    }
    for (const hvis of this.hospitalityVisuals.values()) {
      hvis.glow.setTint(facilityTone);
    }
  }

  private handleResize(gameSize?: Phaser.Structs.Size): void {
    if (!gameSize) return;
    this.cancelGesture?.();
    this.applyCameraFit(gameSize.width, gameSize.height);
  }

  private gardenLights:Phaser.GameObjects.Image[]=[];
  private updateGardenLights(strength:number){
    let n=0;
    const light=(plots:{bounds:{x:number,y:number,h:number,w:number}}[])=>{
      for(let i=1;i<plots.length;i++){
        const a=plots[i-1].bounds,b=plots[i].bounds;
        const lamp=this.gardenLights[n++]??=this.add.image(0,0,'p_glow').setTint(0xffbf63)
          .setDisplaySize(78,88).setBlendMode(Phaser.BlendModes.ADD).setDepth(28.4);
        lamp.setPosition((a.x+a.w+b.x)/2,a.y+a.h-47).setAlpha(strength*.76);
      }
    };
    if(this.state.rearLandUnlocked)light(this.layout.rearFacilityPlots);
    if(this.state.eastWingUnlocked)light(this.layout.hospitalityPlots);
    for(;n<this.gardenLights.length;n++)this.gardenLights[n].setAlpha(0);
  }

  private garden(g: Phaser.GameObjects.Graphics, plots: {bounds:{x:number,y:number,w:number,h:number}}[], road:number) {
    const first=plots[0].bounds;
    const last=plots[plots.length-1].bounds;
    const top=first.y-9;
    const bottom=road-19;
    g.fillStyle(0x598354).fillRoundedRect(first.x-9,top,last.x+last.w-first.x+18,bottom-top,10);
    const pathY=first.y+first.h-5;
    for(let i=0;i<plots.length-1;i++){
      const a=plots[i].bounds,b=plots[i+1].bounds;
      const x=(a.x+a.w+b.x)/2;
      const left=a.x+a.w-16;
      const width=b.x+16-left;
      g.fillStyle(0x395c43,.55).fillRoundedRect(left,pathY-5,width,14,4);
      g.fillStyle(0xe0d3ba).fillRoundedRect(left,pathY-6,width,12,4);
      g.fillRect(x-5,pathY,10,bottom-pathY);
      g.lineStyle(1,0x9d927e,.65);
      for(let k=left+6;k<left+width;k+=9) g.lineBetween(k,pathY-6,k,pathY+6);
      for(let y=pathY+7;y<bottom;y+=8) g.lineBetween(x-5,y,x+5,y);
      for(let j=0;j<5;j++){
        const bx=x+(j%2?1:-1)*Math.min(9,(b.x-a.x-a.w)/5);
        const by=top+15+j*(pathY-top-58)/5;
        g.fillStyle(0x213d31,.56).fillEllipse(bx+2,by+4,19,11);
        g.fillStyle(0x28563b).fillCircle(bx,by,8);
        g.fillStyle(0x49814b).fillCircle(bx-1,by-2,6);
        g.fillStyle(0x95bc63).fillCircle(bx-3,by-4,3);
        g.fillStyle(j%2?0xffcf67:0xffdfdf).fillCircle(bx+3,by,1.4);
      }
      g.fillStyle(0x253b40).fillRoundedRect(x-4,pathY-14,8,5,2).fillRect(x-1.5,pathY-43,3,30);
      g.fillRoundedRect(x-5,pathY-48,10,11,2);
      g.fillStyle(0xffdf96).fillRect(x-3,pathY-46,6,7);
      g.fillStyle(0x263c46).fillTriangle(x-7,pathY-48,x+7,pathY-48,x,pathY-54);
    }
  }

  private applyCameraFit(viewW: number, viewH: number): void {
    const cam = this.cameras?.main;
    if (!cam || !this.layout || !Number.isFinite(viewW) || !Number.isFinite(viewH) || viewW <= 0 || viewH <= 0) {
      return;
    }
    const { totalH, centerY } = this.getCameraVerticalBounds();
    const baseZoom = Math.min((viewW * 0.99) / (this.layout.worldW + this.terminalWidth), (viewH * 0.98) / totalH);
    if (!Number.isFinite(baseZoom) || baseZoom <= 0) return;
    this.baseCameraZoom = baseZoom;

    cam.setViewport(0, 0, viewW, viewH);
    cam.setZoom(this.baseCameraZoom * this.userZoomFactor);
    // Keep room for the HUD without allowing a wide viewport to drift into empty land.
    const limitX = cameraPanLimit(this.layout.worldW + this.terminalWidth, viewW / cam.zoom) + Math.min(112, this.layout.worldW * 0.1);
    const limitY = cameraPanLimit(totalH, viewH / cam.zoom) + Math.min(120, viewH * 0.14 / cam.zoom);
    if (this.watchingTerminal && this.terminalWidth) {
      const target = terminalPan(this.layout.worldW, this.terminalWidth, centerY, limitX, limitY);
      this.camOffsetX = target.x;
      this.camOffsetY = target.y;
    } else {
      this.camOffsetX = Phaser.Math.Clamp(this.camOffsetX, -limitX, limitX);
      this.camOffsetY = Phaser.Math.Clamp(this.camOffsetY, -limitY, limitY);
    }
    cam.centerOn((this.layout.worldW + this.terminalWidth) / 2 + this.camOffsetX, centerY + this.camOffsetY);
    this.fitVisibleWorld();
    this.updateBadgeScalesForZoom();
  }

  private fitVisibleWorld(): void {
    const cam = this.cameras.main;
    if (!this.layout || !this.groundImage || !this.ambientOverlay || !cam?.zoom) return;
    const cx = cam.scrollX + cam.width / 2;
    const cy = cam.scrollY + cam.height / 2;
    // Overscan also covers the small shake applied between camera updates.
    const width = cam.width / cam.zoom + 32;
    const height = cam.height / cam.zoom + 32;
    const left = cx - width / 2;
    const top = cy - height / 2;
    this.visibleWorld = { left, top, width, height };
    this.ambientOverlay.setPosition(cx, cy).setSize(width, height);
    this.outerGrassBackdrop?.setPosition(cx, cy).setSize(width, height);
    this.extendLandscape(left, top, left + width, top + height);
  }

  private extendLandscape(left: number, top: number, right: number, bottom: number): void {
    const L = this.layout;
    const key = this.groundImage.texture.key;
    // Anchor each strip at the baked ground boundary so no tree is cut in half.
    const size = 384;
    const west = -400, east = L.worldW + 400, north = -280, south = L.worldH + 280;
    const colsLeft = Math.ceil(Math.max(0, west - left) / size);
    const colsRight = Math.ceil(Math.max(0, right - east) / size);
    const rowsAbove = Math.ceil(Math.max(0, north - top) / size);
    const rowsBelow = Math.ceil(Math.max(0, bottom - south) / size);
    const y0 = Math.floor((top - L.highwayTopY) / size);
    const y1 = Math.ceil((bottom - L.highwayTopY) / size);
    const signature = [key, colsLeft, colsRight, rowsAbove, rowsBelow, y0, y1].join(':');
    if (signature === this.edgeTileKey) return;
    this.edgeTileKey = signature;
    let count = 0;
    const place = (x: number, y: number, road = false, width = size) => {
      const tile = this.edgeTiles[count] ??= this.add.image(0, 0, key).setOrigin(0);
      const variation = Math.abs(Math.round(x / size) * 17 + Math.round(y / size) * 7);
      tile.setTexture(key + (road ? '_road' : '_meadow' + variation % 3))
        .setDepth(road ? -2 : -3).setPosition(x, y).setVisible(true)
        .setScale(width / size, 1).setFlipX(!road && variation % 2 === 1);
      count++;
    };
    for (let col = -colsLeft; col < colsRight; col++) {
      const x = (col < 0 ? west : east) + col * size;
      place(x, L.highwayTopY, true);
      for (let j = y0; j < y1; j++) place(x, L.highwayTopY + j * size);
    }
    const columns = Math.ceil((east - west) / size);
    const step = (east - west) / columns;
    for (let col = 0; col < columns; col++) {
      for (let row = -rowsAbove; row < rowsBelow; row++) {
        place(west + col * step, (row < 0 ? north : south) + row * size, false, step);
      }
    }
    for (let i = count; i < this.edgeTiles.length; i++) this.edgeTiles[i].setVisible(false);
  }

  private getBadgeZoomBoost(): number {
    const displayScale = Math.max(1, this.scale?.displayScale?.x || 1);
    const z = (this.cameras?.main?.zoom ?? 1) / displayScale;
    if (z >= 0.92) return 1.0;
    if (z <= 0.62) return 1.18;
    return 1.0 + ((0.92 - z) / 0.30) * 0.18;
  }

  private badgeTitles = new WeakMap<Phaser.GameObjects.Text, string>();

  private setBadgeTitle(text: Phaser.GameObjects.Text, title: string): void {
    this.badgeTitles.set(text, title);
    this.fitBadgeTitle(text);
  }

  private fitBadgeTitle(text: Phaser.GameObjects.Text): void {
    const full = this.badgeTitles.get(text);
    if (!full) return;
    const label = this.getBadgeZoomBoost() > 1.06 ? full.split(' • ')[0] : full;
    if (text.text !== label) text.setText(label);
  }

  private applyPillBadgeLayout(
    bg: Phaser.GameObjects.Rectangle,
    text: Phaser.GameObjects.Text,
    badgeW: number,
    pad = 12
  ): void {
    const boost = this.getBadgeZoomBoost();
    this.fitBadgeTitle(text);
    const availW = Math.max(24, badgeW - pad);
    const horizontal = Math.min(boost, text === this.officeBadgeText ? 1 : 1.06);
    bg.setScale(horizontal, boost);
    text.setScale(1, 1);
    const textFit = text.width > availW ? availW / text.width : 1;
    text.setScale(textFit * horizontal, boost);
  }

  private applyFacilityBadgeLayout(vis: FacilityVisual, plot: { id: FacilityId; x: number; w: number; bounds: { x: number; y: number; w: number } }): void {
    const boost = this.getBadgeZoomBoost();
    const badgeW = plot.id === 'evCharger' ? 186 : Math.min(plot.w + 14, 162);
    const hasShopperPill = plot.id === 'market' || plot.id === 'highwayCafe';
    const availW = badgeW - (hasShopperPill ? 16 : 12);

    this.fitBadgeTitle(vis.levelText);
    const horizontal = plot.id === 'evCharger' ? boost : 1;
    vis.levelBadgeBg.setScale(horizontal, boost);
    vis.levelText.setScale(1, 1);
    const textFit = vis.levelText.width > availW ? availW / vis.levelText.width : 1;
    vis.levelText.setScale(textFit * horizontal, boost);

    if (vis.shopperBadgeBg && vis.shopperBadgeText) {
      const badgeY = plot.bounds.y - 12;
      const pillEdgeX = plot.x + (badgeW * 0.5 - 7) * horizontal;
      const pillEdgeY = badgeY - 10 * boost;
      vis.shopperBadgeBg.setPosition(pillEdgeX, pillEdgeY).setScale(boost);
      vis.shopperBadgeText.setPosition(pillEdgeX, pillEdgeY).setScale(boost);
    }
  }

  private updateBadgeScalesForZoom(): void {
    if (!this.layout) return;
    const boost = this.getBadgeZoomBoost();

    if (this.officeBadgeBg && this.officeBadgeText) {
      const opBadgeW = Math.min(this.layout.officePlot.w + 18, 174);
      this.applyPillBadgeLayout(this.officeBadgeBg, this.officeBadgeText, opBadgeW, 12);
    }

    this.rearLandLockedPlaque?.setScale(boost);
    this.plazaLockedPlaque?.setScale(boost);

    if (this.rearSolarBadgeBg && this.rearSolarBadgeText) {
      const solarBadgeW = Math.min(this.layout.rearSolarRect.w, 186);
      this.applyPillBadgeLayout(this.rearSolarBadgeBg, this.rearSolarBadgeText, solarBadgeW, 12);
    }

    for (const rfPlot of this.layout.rearFacilityPlots) {
      const rvis = this.rearFacilityVisuals.get(rfPlot.id);
      if (rvis) {
        const badgeW = Math.min(rfPlot.w + 14, 182);
        this.applyPillBadgeLayout(rvis.levelBadgeBg, rvis.levelText, badgeW, 12);
      }
    }

    for (const hPlot of this.layout.hospitalityPlots) {
      const hvis = this.hospitalityVisuals.get(hPlot.id);
      if (hvis) {
        const badgeW = Math.min(hPlot.w + 10, 194);
        this.applyPillBadgeLayout(hvis.levelBadgeBg, hvis.levelText, badgeW, 12);
      }
    }

    if (this.staffLoungeBadgeBg && this.staffLoungeBadgeText) {
      this.applyPillBadgeLayout(this.staffLoungeBadgeBg, this.staffLoungeBadgeText, this.staffLoungeBadgeBg.width, 12);
    }

    for (const pill of this.stockWarningPills) {
      pill.container.setScale(boost);
    }

    for (const plot of this.layout.facilityPlots) {
      const vis = this.facilities.get(plot.id);
      if (vis) {
        this.applyFacilityBadgeLayout(vis, plot);
      }
    }

    this.parkingHeaderBg?.setScale(boost);
    this.parkingHeaderText?.setScale(boost);

    for (const p of this.pumps) {
      p.sideBLockBadge?.setScale(boost);
    }
  }

  private addFocusShortcutZone(
    x: number,
    y: number,
    w: number,
    h: number,
    depth: number,
    tab: 'station' | 'staff' | 'facilities',
    selector: string,
    facilityId?: FacilityId,
    extra?: { openOffice?: boolean; openRearLand?: boolean; openEastWing?: boolean }
  ): Phaser.GameObjects.Zone {
    const zone = this.add
      .zone(x, y, w, h)
      .setInteractive({ useHandCursor: true })
      .setDepth(depth);
    zone.on('station:tap', () => {
      soundEngine.unlock();
      if (!this.canInteractWithWorld()) return;
      soundEngine.playUiClick();
      if (facilityId && (this.state.facilities[facilityId] ?? 0) > 0) {
        this.bus.emit('scene:focusUpgrade', { tab, selector, openShopId: facilityId, ...extra });
      } else {
        this.bus.emit('scene:focusUpgrade', { tab, selector, ...extra });
      }
    });
    return zone;
  }

  private getYSortDepth(y: number): number {
    return 11.0 + Phaser.Math.Clamp((y + 750) / 1950, 0, 1) * 8.5;
  }

  private applyVehicle25DPose(
    sprite: Phaser.GameObjects.Image,
    angle: number,
    shadow?: Phaser.GameObjects.Ellipse,
    mud?: Phaser.GameObjects.Image,
    headlight?: Phaser.GameObjects.Image,
    frontOffset = 34
  ): void {
    let baseKey = sprite.getData('baseTexKey') as string | undefined;
    if (!baseKey) {
      const rawKey = sprite.texture.key;
      baseKey = rawKey.endsWith('_front')
        ? rawKey.slice(0, -6)
        : rawKey.endsWith('_back')
          ? rawKey.slice(0, -5)
          : rawKey;
      sprite.setData('baseTexKey', baseKey);
    }

    let baseScaleX = sprite.getData('baseScaleX') as number | undefined;
    let baseScaleY = sprite.getData('baseScaleY') as number | undefined;
    if (baseScaleX === undefined || baseScaleY === undefined) {
      baseScaleX = sprite.scaleX;
      baseScaleY = sprite.scaleY;
      sprite.setData('baseScaleX', baseScaleX);
      sprite.setData('baseScaleY', baseScaleY);
    }

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const absCos = Math.abs(cos);
    const absSin = Math.abs(sin);

    const length=vehicleLength(baseKey);
    const prevMode = sprite.getData('dirMode') as 'side' | 'front' | 'back' | undefined;
    const hasDir = hasDirectionalVehicleTextures(this, baseKey);

    let mode: 'side' | 'front' | 'back' = 'side';
    if (hasDir) {
      if (!prevMode) {
        mode = absSin > absCos ? (sin < 0 ? 'back' : 'front') : 'side';
      } else if (prevMode === 'side') {
        if (absSin > absCos * 1.15) {
          mode = sin < 0 ? 'back' : 'front';
        } else {
          mode = 'side';
        }
      } else {
        if (absCos > absSin * 1.15) {
          mode = 'side';
        } else {
          mode = sin < 0 ? 'back' : 'front';
        }
      }
    }

    sprite.setData('dirMode', mode);

    if (mode === 'back' || mode === 'front') {
      const targetTex = mode === 'back' ? `${baseKey}_back` : `${baseKey}_front`;
      if (sprite.texture.key !== targetTex) {
        sprite.setTexture(targetTex);
      }
      sprite.setFlipX(false);
      const tilt =
        mode === 'back'
          ? Phaser.Math.Clamp(cos * 0.10, -0.10, 0.10)
          : Phaser.Math.Clamp(-cos * 0.10, -0.10, 0.10);
      sprite.setRotation(tilt);
      if(length) sprite.setScale((length<30?15:length>=75?33:length>=60?29:25)/sprite.width);
      else sprite.setScale(baseScaleX * 0.90, baseScaleY * 0.90);

      if (mud) {
        mud.setPosition(sprite.x, sprite.y);
        mud.setVisible(false);
      }
      if (shadow) {
        shadow.setPosition(sprite.x, sprite.y + 7);
        shadow.setRotation(0);
        shadow.setScale(0.76, 1.0);
        shadow.setDepth(Math.max(10.5, sprite.depth - 0.18));
      }
      if (headlight) {
        const dirY = mode === 'back' ? -1 : 1;
        const hx = sprite.x;
        const hy = sprite.y + dirY * (length?sprite.displayHeight*.39:frontOffset * 0.65 * Math.abs(sprite.scaleY));
        headlight.setPosition(hx, hy);
        headlight.setRotation(mode === 'back' ? -Math.PI / 2 : Math.PI / 2);
        headlight.setDepth(Math.max(10.6, sprite.depth - 0.12));
      }
      return;
    }

    if (sprite.texture.key !== baseKey) {
      sprite.setTexture(baseKey);
    }
    if(length) sprite.setScale(length/sprite.width);
    else sprite.setScale(baseScaleX, baseScaleY);

    // Hysteresis prevents flipX jitter when traveling almost straight vertical
    const facingLeft = cos < -0.14 ? true : cos > 0.14 ? false : sprite.flipX;
    sprite.setFlipX(facingLeft);
    const gentleTilt = Phaser.Math.Clamp(sin * 0.14, -0.15, 0.15);
    const rot = facingLeft ? -gentleTilt : gentleTilt;
    sprite.setRotation(rot);

    if (mud) {
      mud.setPosition(sprite.x, sprite.y);
      mud.setFlipX(facingLeft);
      mud.setRotation(rot);
      mud.setVisible(mud.alpha > 0.01);
      mud.setDepth(sprite.depth + 0.02);
    }
    if (shadow) {
      shadow.setPosition(sprite.x, sprite.y + 7);
      shadow.setRotation(0);
      shadow.setScale(length?length*.94/shadow.width:1, 1.0);
      shadow.setDepth(Math.max(10.5, sprite.depth - 0.18));
    }
    if (headlight) {
      const dirX = facingLeft ? -1 : 1;
      const hx = sprite.x + dirX * (length?length*.45:frontOffset * Math.abs(sprite.scaleX));
      const hy = sprite.y + 2;
      headlight.setPosition(hx, hy);
      headlight.setRotation(facingLeft ? Math.PI : 0);
      headlight.setDepth(Math.max(10.6, sprite.depth - 0.12));
    }
  }

  private countVerticalVehicles(): number {
    let count = 0;
    const check = (spr?: Phaser.GameObjects.Image | null) => {
      if (!spr || !spr.visible) return;
      const mode = spr.getData('dirMode');
      if (mode === 'front' || mode === 'back') count += 1;
    };
    for (const v of this.vehicles) check(v.sprite);
    for (const fv of this.facilityVehicles) check(fv.sprite);
    for (const pv of this.parkingVehicles) check(pv.sprite);
    for (const rv of this.rearFacilityVehicles) check(rv.sprite);
    for (const mv of this.motelVehicles) check(mv.sprite);
    for (const dv of this.dinerVehicles) check(dv.sprite);
    if (this.tanker && this.tanker.stage !== 'idle') check(this.tanker.sprite);
    if (this.supplyTruck) check(this.supplyTruck.sprite);
    return count;
  }

  private getSeasonMeadowBaseHex(biome: BiomePalette, seasonId: SeasonId): string {
    const isSteppe = biome.id === 'ankara';
    if (seasonId === 'winter') {
      return isSteppe ? '#b5b8b4' : '#9ab4a6';
    }
    if (seasonId === 'autumn') {
      return isSteppe ? '#bda16a' : '#8ea04b';
    }
    if (isSteppe) {
      return biome.grassBase;
    }
    if (seasonId === 'summer') {
      return '#73b342';
    }
    return '#65a337';
  }

  private bakeBiomeGroundTexture(biome: BiomePalette, seasonId?: SeasonId): string {
    const L = this.layout;
    const activeSeason: SeasonId = seasonId ?? getCurrentSeason(this.state).id;
    // Bake extended static ground + asphalt + highway into ONE cached GPU texture per (biome, tier, season)
    const key = `world_ground_b${biome.index}_t${L.tier}_s${activeSeason}`;
    if (this.textures.exists(key)) return key;

    const PAD_X = 400;
    const PAD_Y = 280;
    const texW = L.worldW + PAD_X * 2;
    const texH = L.worldH + PAD_Y * 2;

    createHiDpiCanvasTexture(this, key, texW, texH, (ctx) => {
    const ox = PAD_X;
    const oy = PAD_Y;

    const rrect = (x: number, y: number, w: number, h: number, r: number) => {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    };

    const hash01 = (seed: number): number => {
      const s = Math.sin(seed * 12.9898 + biome.index * 78.233) * 43758.5453;
      return s - Math.floor(s);
    };

    const isSteppe = biome.id === 'ankara';
    const isAutumn = activeSeason === 'autumn';
    const isWinter = activeSeason === 'winter';
    const meadowBase = this.getSeasonMeadowBaseHex(biome, activeSeason);

    // Warm sunlit Hay Day meadow turf ground (rich natural grass tone variation, zero vertical stripes)
    ctx.fillStyle = meadowBase;
    ctx.fillRect(0, 0, texW, texH);

    // Soft organic Hay Day meadow patches (#73b342 / #65a337 / #81c04f + seasonal ochre/frosted blends)
    const patchCount = Math.round((texW * texH) / 13500);
    for (let i = 0; i < patchCount; i++) {
      const px = 48 + hash01(i * 3.17 + 1.1) * (texW - 96);
      const py = 48 + hash01(i * 5.23 + 2.7) * (texH - 96);
      const rx = 30 + hash01(i * 7.41 + 4.3) * 62;
      const ry = 18 + hash01(i * 9.13 + 6.9) * 34;
      const rot = (hash01(i * 11.7 + 0.5) - 0.5) * 0.9;
      const roll = hash01(i * 13.3 + 8.1);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      if (isWinter) {
        ctx.fillStyle =
          roll > 0.52 ? 'rgba(226, 238, 244, 0.22)' : 'rgba(110, 140, 134, 0.14)';
      } else if (isAutumn) {
        ctx.fillStyle =
          roll > 0.58
            ? 'rgba(217, 173, 76, 0.16)'
            : roll > 0.28
              ? 'rgba(142, 168, 72, 0.14)'
              : 'rgba(116, 86, 44, 0.10)';
      } else if (isSteppe) {
        ctx.fillStyle =
          roll > 0.5 ? 'rgba(245, 224, 152, 0.12)' : 'rgba(120, 96, 56, 0.09)';
      } else {
        ctx.fillStyle =
          roll > 0.62
            ? 'rgba(129, 192, 79, 0.34)'
            : roll > 0.32
              ? 'rgba(115, 179, 66, 0.28)'
              : 'rgba(84, 142, 46, 0.22)';
      }
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Soft Hay Day grass tuft V-strokes & tiny cream/buttercup meadow flowers in spring/summer
    const tuftCount = Math.round((texW * texH) / 4800);
    ctx.lineCap = 'round';
    for (let i = 0; i < tuftCount; i++) {
      const tx = 28 + hash01(i * 2.91 + 41.3) * (texW - 56);
      const ty = 28 + hash01(i * 4.67 + 19.7) * (texH - 56);
      const h = 3.2 + hash01(i * 6.13 + 7.1) * 2.4;
      ctx.strokeStyle = isWinter
        ? 'rgba(241, 245, 249, 0.28)'
        : isAutumn
          ? 'rgba(161, 128, 52, 0.28)'
          : isSteppe
            ? 'rgba(138, 114, 66, 0.24)'
            : 'rgba(67, 120, 34, 0.30)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(tx - 2.2, ty - h * 0.8);
      ctx.lineTo(tx, ty);
      ctx.lineTo(tx + 2.2, ty - h * 0.9);
      ctx.stroke();

      // Tiny cream & buttercup meadow flower dots in spring/summer on lush grass
      if (!isWinter && !isAutumn && !isSteppe && hash01(i * 9.37 + 5.2) > 0.78) {
        const fRoll = hash01(i * 11.1 + 3.4);
        ctx.fillStyle = fRoll > 0.5 ? '#fef9c3' : fRoll > 0.2 ? '#fde047' : '#ffffff';
        ctx.beginPath();
        ctx.arc(tx + 3.2, ty - 1.5, 1.35, 0, Math.PI * 2);
        ctx.fill();
        if (fRoll > 0.65) {
          ctx.beginPath();
          ctx.arc(tx - 2.6, ty + 1.2, 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Fine natural turf speckles (subtle organic grain)
    const speckCount = Math.round((texW * texH) / 2200);
    for (let i = 0; i < speckCount; i++) {
      const sx = 32 + hash01(i * 2.71 + 91.3) * (texW - 64);
      const sy = 32 + hash01(i * 4.19 + 47.7) * (texH - 64);
      const r = 1.1 + hash01(i * 6.31 + 13.5) * 1.4;
      const lighter = hash01(i * 8.11 + 29.1) > 0.52;
      ctx.fillStyle = lighter
        ? isWinter
          ? 'rgba(248, 250, 252, 0.18)'
          : isSteppe || isAutumn
            ? 'rgba(254, 243, 199, 0.10)'
            : 'rgba(220, 252, 231, 0.11)'
        : isSteppe || isAutumn
          ? 'rgba(71, 56, 34, 0.08)'
          : 'rgba(20, 56, 22, 0.09)';
      ctx.fillRect(sx, sy, r, r);
    }

    const fb = L.forecourtBounds;
    const plotTop = L.officePlot.bounds.y - 10;
    const plazaBottom = L.walkwayY + 7;
    const curbBottom = L.highwayTopY - 4;

    // Station concrete perimeter curb
    ctx.fillStyle = biome.curbOuter;
    rrect(ox + fb.x - 4, oy + plotTop, fb.w + 8, curbBottom - plotTop, 16);
    ctx.fill();

    // Forecourt asphalt (connects seamlessly from walkway curb down to highway apron)
    const apronTop = plazaBottom - 2;
    ctx.fillStyle = biome.asphaltMain;
    rrect(ox + fb.x, oy + apronTop, fb.w, curbBottom - apronTop - 2, 12);
    ctx.fill();

    // Service apron strip directly beneath Car Wash & Tire Service
    const apronH = Math.max(36, Math.round((L.upperExitY - apronTop) * 0.72));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.fillRect(ox + fb.x + 2, oy + apronTop, fb.w - 4, apronH);

    // Upper facility plaza paving (spacious sunlit promenade behind sidewalk)
    ctx.fillStyle = biome.plazaBg;
    rrect(ox + fb.x, oy + plotTop + 2, fb.w, plazaBottom - plotTop - 2, 12);
    ctx.fill();

    // Rear perimeter concrete curb + dark-gray metal fence separating station from outer meadow & trees
    const fenceX = fb.x;
    const fenceW = fb.w;
    const fenceY = plotTop;
    // Concrete curb foundation
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(ox + fenceX, oy + fenceY + 2, fenceW, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox + fenceX, oy + fenceY - 2, fenceW, 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(ox + fenceX, oy + fenceY - 2, fenceW, 1.2);
    // Vertical steel mesh pickets between posts
    ctx.fillStyle = 'rgba(71, 85, 105, 0.72)';
    for (let fx = fenceX + 4; fx < fenceX + fenceW - 2; fx += 7) {
      ctx.fillRect(ox + fx, oy + fenceY - 5, 1, 4);
    }
    // Continuous dark-gray metal top rail
    ctx.fillStyle = '#334155';
    ctx.fillRect(ox + fenceX, oy + fenceY - 5.2, fenceW, 2.2);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(ox + fenceX, oy + fenceY - 5.4, fenceW, 0.9);
    // Evenly spaced dark-gray fence posts
    for (let fx = fenceX; fx <= fenceX + fenceW; fx += 28) {
      const px = Math.min(fx, fenceX + fenceW - 3);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(ox + px + 1, oy + fenceY - 1, 3.5, 3);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ox + px - 0.5, oy + fenceY - 6.5, 4, 5.5);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(ox + px, oy + fenceY - 6.5, 3, 1.4);
    }

    // Green landscaped planter beds between adjacent front-row buildings (Office + 4 Front Facilities)
    const frontRowBoxes = [
      L.officePlot.bounds,
      ...L.facilityPlots.filter((p) => p.id !== 'evCharger').map((p) => p.bounds),
    ];
    for (let i = 0; i < frontRowBoxes.length - 1; i++) {
      const leftBox = frontRowBoxes[i];
      const rightBox = frontRowBoxes[i + 1];
      const gapLeft = leftBox.x + leftBox.w + 4;
      const gapW = rightBox.x - gapLeft - 4;
      if (gapW >= 14) {
        const bedY = leftBox.y + 8;
        const bedH = leftBox.h - 14;
        ctx.fillStyle = biome.curbOuter;
        rrect(ox + gapLeft - 1, oy + bedY - 1, gapW + 2, bedH + 2, 7);
        ctx.fill();
        ctx.fillStyle = biome.grassBase;
        rrect(ox + gapLeft, oy + bedY, gapW, bedH, 6);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        rrect(ox + gapLeft + 2, oy + bedY + 2, Math.max(4, gapW - 4), Math.max(4, bedH - 4), 5);
        ctx.fill();
      }
    }

    // Subtle stone/concrete paving joints along plaza
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.18)';
    ctx.lineWidth = 1;
    for (let gx = fb.x + 48; gx < fb.x + fb.w - 20; gx += 52) {
      ctx.beginPath();
      ctx.moveTo(ox + gx, oy + plotTop + 4);
      ctx.lineTo(ox + gx, oy + plazaBottom - 7);
      ctx.stroke();
    }

    // Pedestrian sidewalk strip centered on L.walkwayY
    ctx.fillStyle = biome.sidewalkBg;
    ctx.fillRect(ox + fb.x + 2, oy + L.walkwayY - 7, fb.w - 4, 14);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
    ctx.lineWidth = 1;
    for (let sx = fb.x + 26; sx < fb.x + fb.w - 10; sx += 36) {
      ctx.beginPath();
      ctx.moveTo(ox + sx, oy + L.walkwayY - 7);
      ctx.lineTo(ox + sx, oy + L.walkwayY + 7);
      ctx.stroke();
    }
    // 3D Stone-and-Concrete Terraced Retaining Edge along bottom of Front Row terrace (L.walkwayY + 7)
    const terraceLipY = oy + L.walkwayY + 6;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ox + fb.x + 2, terraceLipY - 1.2, fb.w - 4, 1.5);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox + fb.x + 2, terraceLipY + 0.3, fb.w - 4, 2.6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(ox + fb.x + 2, terraceLipY + 2.8, fb.w - 4, 2.4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.20)';
    ctx.fillRect(ox + fb.x + 2, terraceLipY + 5.2, fb.w - 4, 2.2);
    // Subtle vertical stone masonry joints along retaining wall
    ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
    for (let jx = fb.x + 22; jx < fb.x + fb.w - 10; jx += 24) {
      ctx.fillRect(ox + jx, terraceLipY + 0.5, 1, 4.5);
    }

    // Open asphalt driveway cutouts ONLY for front-row drive-in facilities (Car Wash & Tire Service)
    for (const plot of L.facilityPlots) {
      if (plot.id !== 'carWash' && plot.id !== 'tireService') continue;
      const driveX = plot.bounds.x + 10;
      const driveW = plot.bounds.w - 20;
      const driveY = plot.bounds.y + plot.bounds.h - 2;
      const driveBottom = L.walkwayY + 15;
      const driveH = Math.max(4, driveBottom - driveY);

      ctx.fillStyle = biome.asphaltMain;
      ctx.fillRect(ox + driveX, oy + driveY, driveW, driveH);

      // Blend matching forecourt apron tint seamlessly across the lower edge of the driveway
      const blendTop = Math.max(driveY, apronTop);
      if (driveBottom > blendTop) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
        ctx.fillRect(ox + driveX, oy + blendTop, driveW, driveBottom - blendTop);
      }

      // Clean recessed concrete curb edges flanking the sidewalk cutout
      ctx.strokeStyle = biome.sidewalkBorder;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ox + driveX, oy + L.walkwayY - 7);
      ctx.lineTo(ox + driveX, oy + L.walkwayY + 11);
      ctx.moveTo(ox + driveX + driveW, oy + L.walkwayY - 7);
      ctx.lineTo(ox + driveX + driveW, oy + L.walkwayY + 11);
      ctx.stroke();
    }

    // Sidewalk street-furniture flanks in front of Market & Highway Cafe (keeps door center path 100% open)
    const detailY = oy + L.walkwayY + 6;
    for (const plot of L.facilityPlots) {
      if (plot.id !== 'market' && plot.id !== 'highwayCafe') continue;

      // Left flank: top-down wooden-slat bench (22x7px, warm cedar #92400e slats + dark steel frame)
      const benchCx = ox + plot.x - 36;
      const benchW = 22;
      const benchH = 7;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      rrect(benchCx - benchW / 2 + 1, detailY - benchH / 2 + 1.6, benchW, benchH, 1.8);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      rrect(benchCx - benchW / 2, detailY - benchH / 2, benchW, benchH, 1.5);
      ctx.fill();
      // 3 warm cedar wooden slats
      const slatX = benchCx - benchW / 2 + 1.6;
      const slatW = benchW - 3.2;
      ctx.fillStyle = '#92400e';
      ctx.fillRect(slatX, detailY - 2.6, slatW, 1.45);
      ctx.fillRect(slatX, detailY - 0.72, slatW, 1.45);
      ctx.fillRect(slatX, detailY + 1.15, slatW, 1.45);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(slatX, detailY - 2.6, slatW, 0.65);
      // Dark steel armrest end-caps
      ctx.fillStyle = '#475569';
      ctx.fillRect(benchCx - benchW / 2, detailY - benchH / 2, 1.8, benchH);
      ctx.fillRect(benchCx + benchW / 2 - 1.8, detailY - benchH / 2, 1.8, benchH);
      ctx.restore();

      // Right flank: cylindrical steel trash bin (r = 3.6px, charcoal #334155 + rim highlight) + tiny potted shrub
      const binCx = ox + plot.x + 36;
      const binR = 3.6;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      ctx.beginPath();
      ctx.arc(binCx + 1.1, detailY + 1.4, binR + 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(binCx, detailY, binR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(binCx, detailY, binR - 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(binCx, detailY, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.beginPath();
      ctx.arc(binCx - 1.2, detailY - 1.2, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tiny potted shrub beside trash bin
      const potCx = ox + plot.x + 48;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.arc(potCx + 1.0, detailY + 1.3, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(potCx, detailY, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(potCx, detailY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#254b27';
      ctx.beginPath();
      ctx.arc(potCx, detailY, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#356934';
      ctx.beginPath();
      ctx.arc(potCx - 0.9, detailY - 0.5, 2.0, 0, Math.PI * 2);
      ctx.arc(potCx + 1.0, detailY + 0.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e8b48';
      ctx.beginPath();
      ctx.arc(potCx - 0.9, detailY - 0.9, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Open asphalt forecourt — no tram-like internal guide lines so vehicles flow naturally

    // Horizontal pump bay parking boxes: Side A (Top) & Side B (Bottom)
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const bay of L.pumpBays) {
      // Side A (Top) — always open when pump is unlocked
      ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
      rrect(ox + bay.stopX - 46, oy + bay.laneTopY - 15, 92, 30, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillText(`${bay.index + 1}A`, ox + bay.stopX + 34, oy + bay.laneTopY);

      // Side B (Bottom) — subtle dashed/muted paint (unlocked via dualSideFueling)
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
      rrect(ox + bay.stopX - 46, oy + bay.laneBottomY - 15, 92, 30, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
      ctx.fillText(`${bay.index + 1}B`, ox + bay.stopX + 34, oy + bay.laneBottomY);
    }

    // Dedicated commercial heavy-vehicle TIR Fast Diesel lane box (Tier 3–4)
    if (L.tirBay) {
      const tir = L.tirBay;
      ctx.fillStyle = 'rgba(217, 119, 6, 0.10)';
      rrect(ox + tir.stopX - 69, oy + tir.laneY - 18, 138, 36, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = 'rgba(254, 240, 138, 0.88)';
      ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('TIR', ox + tir.stopX + 52, oy + tir.laneY);
    }

    // Tier 3 & 4 rest-area parking pockets with painted stall stripes
    for (const pocket of L.parkingPockets) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      rrect(ox + pocket.x, oy + pocket.y, pocket.w, pocket.h, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const horizontal = pocket.w >= pocket.h;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.4;
      if (horizontal) {
        const stalls = Math.max(3, Math.floor(pocket.w / 46));
        const step = pocket.w / stalls;
        for (let s = 1; s < stalls; s++) {
          const sx = pocket.x + s * step;
          ctx.beginPath();
          ctx.moveTo(ox + sx, oy + pocket.y + 4);
          ctx.lineTo(ox + sx, oy + pocket.y + pocket.h - 4);
          ctx.stroke();
        }
      } else {
        const stalls = Math.max(3, Math.floor(pocket.h / 38));
        const step = pocket.h / stalls;
        for (let s = 1; s < stalls; s++) {
          const sy = pocket.y + s * step;
          ctx.beginPath();
          ctx.moveTo(ox + pocket.x + 4, oy + sy);
          ctx.lineTo(ox + pocket.x + pocket.w - 4, oy + sy);
          ctx.stroke();
        }
      }
    }

    // Entry & exit landscaped curb divider strip along highway frontage
    const divLeft = L.entryX + 26;
    const divRight = L.exitX - 26;
    const divY = L.highwayTopY - 30;
    if (divRight - divLeft > 120 && L.parkingPockets.length === 0) {
      ctx.fillStyle = biome.dividerBg;
      rrect(ox + divLeft, oy + divY, divRight - divLeft, 22, 8);
      ctx.fill();
      ctx.strokeStyle = biome.curbOuter;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (divRight - divLeft > 120) {
      // Narrower manicured curb border along frontage when parking pockets sit above it
      ctx.fillStyle = biome.dividerBg;
      rrect(ox + divLeft, oy + L.highwayTopY - 18, divRight - divLeft, 12, 5);
      ctx.fill();
      ctx.strokeStyle = biome.curbOuter;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }


    // Dual-lane highway harmonized with realistic daytime asphalt
    ctx.fillStyle = biome.asphaltMain;
    ctx.fillRect(0, oy + L.highwayTopY, texW, L.highwayBottomY - L.highwayTopY);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(0, oy + L.highwayTopY, texW, L.highwayBottomY - L.highwayTopY);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fillRect(0, oy + L.highwayTopY, texW, 3);
    ctx.fillRect(0, oy + L.highwayBottomY - 3, texW, 3);

    // Center highway yellow median dashes
    ctx.fillStyle = 'rgba(250, 204, 21, 0.88)';
    for (let x = 16; x < texW; x += 48) {
      ctx.fillRect(x, oy + L.highwayMedianY - 2, 26, 4);
    }

    // Subtle white lane dashes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    for (let x = 20; x < texW; x += 64) {
      ctx.fillRect(x, oy + L.highwayEastY - 1, 20, 2);
      ctx.fillRect(x, oy + L.highwayWestY - 1, 20, 2);
    }

    // Opposite-side highway shoulder + continuous galvanized steel guardrail (otokorkuluk) at y = L.highwayBottomY + 5
    const guardY = L.highwayBottomY + 5;
    ctx.fillStyle = 'rgba(71, 85, 105, 0.36)';
    ctx.fillRect(0, oy + L.highwayBottomY, texW, 11);
    // Guardrail ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fillRect(0, oy + guardY + 2, texW, 3);
    // Evenly spaced steel guardrail posts
    for (let gx = 12; gx < texW; gx += 32) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(gx - 1.5, oy + guardY - 2, 3.2, 5.5);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(gx - 1, oy + guardY - 2, 2.2, 1.5);
    }
    // Continuous corrugated steel W-beam rail
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, oy + guardY + 1.2, texW, 1.4);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, oy + guardY - 1.2, texW, 2.5);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, oy + guardY - 1.4, texW, 0.9);
    // Subtle red/white highway reflector studs along rail
    for (let gx = 28; gx < texW; gx += 64) {
      ctx.fillStyle = (Math.floor(gx / 64) % 2 === 0) ? '#ef4444' : '#f8fafc';
      ctx.fillRect(gx, oy + guardY - 0.7, 3, 1.4);
    }

    // 384 is a common multiple of the lane, median and guardrail periods.
    const scale = ctx.getTransform().a;
    const roadHeight = L.highwayBottomY - L.highwayTopY + 11;
    createHiDpiCanvasTexture(this, key + '_road', 384, roadHeight, edge => {
      edge.drawImage(ctx.canvas, 0, (oy + L.highwayTopY) * scale, 384 * scale, roadHeight * scale, 0, 0, 384, roadHeight);
    }, { maxScale: 1 });

    // Curated static outer landscaping (trees & bush clusters, 100% static — zero wind sway)
    const foliage = isSteppe
      ? {
          shadow: 'rgba(15, 23, 42, 0.20)',
          dark: '#354f2b',
          mid: '#4a6b39',
          light: '#64874b',
          bushDark: '#3f5932',
          bushMid: '#567542',
          bushLight: '#749458',
        }
      : {
          shadow: 'rgba(15, 23, 42, 0.22)',
          dark: '#254b27',
          mid: '#356934',
          light: '#4e8b48',
          bushDark: '#2a542b',
          bushMid: '#3d753b',
          bushLight: '#569450',
        };

    const drawStaticOuterTree = (tx: number, ty: number, radius: number, seed: number) => {
      const cx = ox + tx;
      const cy = oy + ty;
      const trunkW = Math.max(3.4, radius * 0.28);
      const trunkH = Math.max(7, radius * 0.62);
      const crownY = cy - trunkH * 0.72;

      // Soft ground shadow anchored at trunk base (2.5D oblique diorama)
      ctx.fillStyle = foliage.shadow;
      ctx.beginPath();
      ctx.ellipse(cx + 3.5, cy + 2.5, radius * 0.96, radius * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Standing warm bark trunk planted into meadow
      ctx.fillStyle = '#78350f';
      rrect(cx - trunkW * 0.5, cy - trunkH, trunkW, trunkH + 1.5, 1.5);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.fillRect(cx - trunkW * 0.36, cy - trunkH + 1, trunkW * 0.42, trunkH - 1);

      // Deep lower canopy shading
      ctx.fillStyle = foliage.dark;
      ctx.beginPath();
      ctx.ellipse(cx, crownY + 2, radius * 0.98, radius * 0.84, 0, 0, Math.PI * 2);
      ctx.fill();

      // Multi-layered plump Hay Day foliage clusters
      ctx.fillStyle = foliage.mid;
      const lobeCount = 4;
      for (let l = 0; l < lobeCount; l++) {
        const ang = (l / lobeCount) * Math.PI * 2 + hash01(seed + l * 1.7) * 0.8;
        const dist = radius * (0.24 + hash01(seed + l * 3.1) * 0.14);
        const lr = radius * (0.54 + hash01(seed + l * 4.3) * 0.12);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * dist, crownY + Math.sin(ang) * dist * 0.72 - 1, lr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sunlit top-left canopy highlight clusters
      ctx.fillStyle = foliage.light;
      ctx.beginPath();
      ctx.arc(cx - radius * 0.24, crownY - radius * 0.26, radius * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + radius * 0.14, crownY - radius * 0.30, radius * 0.30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.beginPath();
      ctx.arc(cx - radius * 0.28, crownY - radius * 0.30, radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawStaticBushCluster = (bx: number, by: number, scale: number, seed: number) => {
      const cx = ox + bx;
      const cy = oy + by;
      const puffs: [number, number, number][] = [
        [-6 * scale, 1.5 * scale, 6.5 * scale],
        [6 * scale, 2 * scale, 6 * scale],
        [0, -2.5 * scale, 7.5 * scale],
      ];
      ctx.fillStyle = foliage.shadow;
      ctx.beginPath();
      ctx.ellipse(cx + 2.5, cy + 3.5, 13 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let p = 0; p < puffs.length; p++) {
        const [dx, dy, r] = puffs[p];
        const jx = (hash01(seed + p * 2.1) - 0.5) * 2.4;
        const jy = (hash01(seed + p * 3.7) - 0.5) * 2.0;
        ctx.fillStyle = foliage.bushDark;
        ctx.beginPath();
        ctx.arc(cx + dx + jx, cy + dy + jy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = foliage.bushMid;
        ctx.beginPath();
        ctx.arc(cx + dx + jx - 0.8, cy + dy + jy - 0.8, r * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = foliage.bushLight;
        ctx.beginPath();
        ctx.arc(cx + dx + jx - r * 0.24, cy + dy + jy - r * 0.24, r * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // Reuse the same foliage and grass for the edges without a viewport-sized texture.
    for (let variant = 0; variant < 3; variant++) {
      createHiDpiCanvasTexture(this, key + '_meadow' + variant, 384, 384, edge => {
        edge.fillStyle = meadowBase;
        edge.fillRect(0, 0, 384, 384);
        for (let i = 0; i < 45; i++) {
          edge.fillStyle = i % 2 ? 'rgba(255,255,180,0.055)' : 'rgba(12,57,18,0.05)';
          edge.beginPath();
          edge.ellipse(28 + 328 * hash01(i + 9), 20 + 344 * hash01(i + 50), 27, 14, 0, 0, Math.PI * 2);
          edge.fill();
        }
        // Leave space for the road and shoulder at the top of each tile.
        for (let i = 0; i < 12; i++) {
          const seed = i + 101 * variant;
          if (hash01(seed + 31) < 0.28) continue;
          const x = (i % 4) * 92 + 32 + hash01(seed + 19) * 38;
          const y = Math.floor(i / 4) * 86 + 130 + hash01(seed + 91) * 45;
          const radius = 12 + hash01(seed + 17) * 10;
          edge.fillStyle = foliage.shadow;
          edge.beginPath();
          edge.ellipse(x + 4, y + 8, radius, radius * 0.52, 0, 0, Math.PI * 2);
          edge.fill();
          for (const [offset, size, color] of [[0, 1, foliage.dark], [-3, 0.93, foliage.mid], [-8, 0.64, foliage.light]] as const) {
            edge.fillStyle = color;
            edge.beginPath();
            edge.arc(x + offset * .45, y + offset, radius * size, 0, Math.PI * 2);
            edge.fill();
          }
        }
      }, { maxScale: 1 });
    }

    // Upper outer landscaping (above rear perimeter fence: y < plotTop - 26, up to y = -240)
    const upperStartX = -260;
    const upperEndX = L.worldW + 260;
    let seedIdx = 1;
    // Near-fence band (shrubs + well-spaced medium trees clear of facility badges)
    for (let x = upperStartX; x <= upperEndX; x += 78) {
      const jitterX = (hash01(seedIdx * 4.7) - 0.5) * 26;
      const px = x + jitterX;
      if (hash01(seedIdx * 2.3) > 0.36) {
        const ty = plotTop - 44 - hash01(seedIdx * 6.1) * 24;
        const tr = 13.5 + hash01(seedIdx * 8.9) * 5;
        drawStaticOuterTree(px, ty, tr, seedIdx * 11);
      } else {
        const by = plotTop - 28 - hash01(seedIdx * 5.3) * 14;
        drawStaticBushCluster(px, by, 0.85 + hash01(seedIdx * 7.7) * 0.35, seedIdx * 13);
      }
      seedIdx++;
    }
    // Mid upper meadow band (y = -88..-152)
    for (let x = upperStartX + 24; x <= upperEndX; x += 92) {
      const jitterX = (hash01(seedIdx * 3.9) - 0.5) * 34;
      const px = x + jitterX;
      const roll = hash01(seedIdx * 5.7);
      if (roll > 0.22) {
        const ty = -88 - hash01(seedIdx * 7.1) * 60;
        const tr = 16.5 + hash01(seedIdx * 9.3) * 6.5;
        drawStaticOuterTree(px, ty, tr, seedIdx * 17);
        if (roll > 0.68) {
          drawStaticBushCluster(px + 20, ty + 14, 0.9, seedIdx * 19);
        }
      } else {
        const by = -96 - hash01(seedIdx * 6.7) * 44;
        drawStaticBushCluster(px, by, 1.05 + hash01(seedIdx * 8.3) * 0.3, seedIdx * 23);
      }
      seedIdx++;
    }
    // Far upper woodland band (y = -178..-238)
    for (let x = upperStartX + 10; x <= upperEndX; x += 86) {
      const jitterX = (hash01(seedIdx * 5.1) - 0.5) * 30;
      const px = x + jitterX;
      const ty = -178 - hash01(seedIdx * 8.1) * 58;
      if (hash01(seedIdx * 3.3) > 0.25) {
        const tr = 16 + hash01(seedIdx * 10.1) * 7;
        drawStaticOuterTree(px, ty, tr, seedIdx * 29);
      } else {
        drawStaticBushCluster(px, ty + 6, 1.0, seedIdx * 31);
      }
      seedIdx++;
    }

    // Lower outer landscaping (below highway street lamps: y > L.highwayBottomY + 38, down to y = L.worldH + 240)
    const lowerMinY = L.highwayBottomY + 46;
    const lowerMaxY = L.worldH + 236;
    // Near-highway green verge (shrubs & medium trees clear of street lamps)
    for (let x = upperStartX; x <= upperEndX; x += 80) {
      const jitterX = (hash01(seedIdx * 4.3) - 0.5) * 26;
      const px = x + jitterX;
      if (hash01(seedIdx * 2.9) > 0.4) {
        const ty = lowerMinY + 6 + hash01(seedIdx * 6.5) * 24;
        const tr = 13.5 + hash01(seedIdx * 8.7) * 5;
        drawStaticOuterTree(px, ty, tr, seedIdx * 37);
      } else {
        const by = L.highwayBottomY + 42 + hash01(seedIdx * 5.9) * 14;
        drawStaticBushCluster(px, by, 0.85 + hash01(seedIdx * 7.3) * 0.35, seedIdx * 41);
      }
      seedIdx++;
    }
    // Mid lower meadow band
    for (let x = upperStartX + 28; x <= upperEndX; x += 94) {
      const jitterX = (hash01(seedIdx * 3.7) - 0.5) * 34;
      const px = x + jitterX;
      const roll = hash01(seedIdx * 5.5);
      const ty = lowerMinY + 68 + hash01(seedIdx * 7.5) * 58;
      if (ty <= lowerMaxY) {
        if (roll > 0.24) {
          const tr = 16.5 + hash01(seedIdx * 9.7) * 6.5;
          drawStaticOuterTree(px, ty, tr, seedIdx * 43);
          if (roll > 0.66) {
            drawStaticBushCluster(px - 20, ty - 12, 0.9, seedIdx * 47);
          }
        } else {
          drawStaticBushCluster(px, ty, 1.05 + hash01(seedIdx * 8.5) * 0.3, seedIdx * 53);
        }
      }
      seedIdx++;
    }
    // Far lower meadow band (down to L.worldH + 236)
    for (let x = upperStartX + 12; x <= upperEndX; x += 88) {
      const jitterX = (hash01(seedIdx * 4.9) - 0.5) * 30;
      const px = x + jitterX;
      const ty = Math.min(lowerMaxY, lowerMinY + 148 + hash01(seedIdx * 8.3) * 52);
      if (hash01(seedIdx * 3.1) > 0.25) {
        const tr = 16 + hash01(seedIdx * 10.3) * 7;
        drawStaticOuterTree(px, ty, tr, seedIdx * 59);
      } else {
        drawStaticBushCluster(px, ty - 6, 1.0, seedIdx * 61);
      }
      seedIdx++;
    }

    // Left & right outer margins beside the station (above highway) for wide viewports
    for (let y = plotTop + 34; y < L.highwayTopY - 46; y += 84) {
      const lx = fb.x - 56 - hash01(seedIdx * 4.1) * 140;
      const rx = fb.x + fb.w + 56 + hash01(seedIdx * 6.3) * 140;
      drawStaticOuterTree(lx, y + (hash01(seedIdx * 2.5) - 0.5) * 20, 15 + hash01(seedIdx * 7.9) * 5.5, seedIdx * 67);
      drawStaticOuterTree(rx, y + (hash01(seedIdx * 3.5) - 0.5) * 20, 15 + hash01(seedIdx * 9.1) * 5.5, seedIdx * 71);
      seedIdx++;
    }

    });
    return key;
  }

  private createHighwayStreetLamps(): void {
    const L = this.layout;
    const lampY = L.highwayBottomY + 14;
    const armTipY = L.highwayBottomY + 1;
    const spacing = 180;
    const halfSpan = Math.ceil((L.worldW / 2 + 240) / spacing) * spacing;
    const startX = Math.round(L.worldW / 2 - halfSpan);
    const endX = Math.round(L.worldW / 2 + halfSpan);

    const g = this.add.graphics().setDepth(this.getYSortDepth(lampY));
    this.streetLampGfx = g;

    for (let lx = startX; lx <= endX; lx += spacing) {
      // Subtle daytime shadow cast onto verge
      g.fillStyle(0x0f172a, 0.2);
      g.fillEllipse(lx + 5, lampY + 3, 12, 6);
      g.lineStyle(2.4, 0x0f172a, 0.16);
      g.beginPath();
      g.moveTo(lx + 3, lampY + 2);
      g.lineTo(lx + 7, armTipY + 4);
      g.strokePath();

      // Concrete base plinth
      g.fillStyle(0x64748b, 1);
      g.fillRoundedRect(lx - 4, lampY - 4, 8, 8, 2);
      g.fillStyle(0x94a3b8, 1);
      g.fillRoundedRect(lx - 3, lampY - 3, 6, 6, 1.5);

      // Curved/cantilever metallic arm reaching slightly over lower highway shoulder
      g.lineStyle(3.4, 0x334155, 0.95);
      g.beginPath();
      g.moveTo(lx, lampY);
      g.lineTo(lx, armTipY + 2);
      g.strokePath();
      g.lineStyle(1.8, 0xcbd5e1, 0.95);
      g.beginPath();
      g.moveTo(lx - 0.3, lampY - 1);
      g.lineTo(lx - 0.3, armTipY + 2);
      g.strokePath();

      // Metallic pole top cap
      g.fillStyle(0x475569, 1);
      g.fillCircle(lx, lampY, 3.1);
      g.fillStyle(0xe2e8f0, 0.95);
      g.fillCircle(lx - 0.6, lampY - 0.6, 1.3);

      // Luminaire head housing & lens
      g.fillStyle(0x334155, 1);
      g.fillRoundedRect(lx - 5.5, armTipY - 2.5, 11, 5, 2);
      g.fillStyle(0xe2e8f0, 0.9);
      g.fillRoundedRect(lx - 3.5, armTipY - 1.3, 7, 2.6, 1);

      // Nighttime calm warm amber/yellow downward light pool illuminating highway (zero neon)
      const glow = this.add
        .image(lx, L.highwayWestY + 2, 'p_glow')
        .setScale(1.55, 0.88)
        .setTint(0xffe09a)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(28.35);
      this.streetLampGlows.push(glow);

      // Subtle warm amber luminaire head lens glow at night
      const bulb = this.add
        .circle(lx, armTipY, 3.2, 0xffe09a, 0)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(28.45);
      this.streetLampBulbs.push(bulb);
    }
  }

  private drawWorldBase(): void {
    const L = this.layout;
    const initialBiome = getBiomeByIndex(this.state.branchIndex);
    const initialSeason = getCurrentSeason(this.state).id;
    const meadowHexStr = this.getSeasonMeadowBaseHex(initialBiome, initialSeason);
    const grassHex = Phaser.Display.Color.HexStringToColor(meadowHexStr).color;
    this.outerGrassBackdrop = this.add
      .rectangle(0, 0, 1, 1, grassHex, 1)
      .setDepth(-5);

    const groundKey = this.bakeBiomeGroundTexture(initialBiome, initialSeason);
    this.groundImage = this.add.image(L.worldW / 2, L.worldH / 2, groundKey).setDepth(0);

    // Opposite-side highway street lamps (poles, arms, luminaires & warm night pools)
    this.createHighwayStreetLamps();

    // Curated standing 2.5D landscaping trees from layout (trunks planted cleanly at origin (0.5, 0.82))
    for (let i = 0; i < L.landscapingTrees.length; i++) {
      const pos = L.landscapingTrees[i];
      const inPlotZone = pos.y < L.walkwayY;
      const scale = inPlotZone ? (L.tier === 1 ? 0.36 : 0.44) : 0.55;
      const sprite = this.add
        .image(pos.x, pos.y, initialBiome.treeKey)
        .setOrigin(0.5, 0.82)
        .setScale(scale)
        .setDepth(this.getYSortDepth(pos.y));
      this.perimeterTrees.push(sprite);
      this.perimeterTreeMeta.push({ baseScale: scale, extra: false });
    }

    // Subtle 2.5D Hay Day bush & flower-bush accents in planter gaps and frontage verges
    const addBush = (bx: number, by: number, flower: boolean, scale: number) => {
      const bush = this.add
        .image(bx, by, flower ? 'bush_flower' : 'bush_round')
        .setOrigin(0.5, 0.82)
        .setScale(scale)
        .setDepth(this.getYSortDepth(by));
      this.perimeterBushes.push(bush);
    };

    const frontRowBoxes = [
      L.officePlot.bounds,
      ...L.facilityPlots.filter((p) => p.id !== 'evCharger').map((p) => p.bounds),
    ];
    for (let i = 0; i < frontRowBoxes.length - 1; i++) {
      const leftBox = frontRowBoxes[i];
      const rightBox = frontRowBoxes[i + 1];
      const gapLeft = leftBox.x + leftBox.w + 4;
      const gapW = rightBox.x - gapLeft - 4;
      if (gapW >= 16) {
        addBush(gapLeft + gapW * 0.5, leftBox.y + leftBox.h - 6, i % 2 === 0, 0.44);
      }
    }

    // Frontage verge flower bushes flanking highway entry/exit divider (strictly clear of signs & lanes)
    const divLeft = L.entryX + 26;
    const divRight = L.exitX - 26;
    if (divRight - divLeft > 140) {
      const vergeY = L.parkingPockets.length === 0 ? L.highwayTopY - 12 : L.highwayTopY - 8;
      addBush(divLeft + 18, vergeY, true, 0.50);
      addBush(divRight - 18, vergeY, true, 0.50);
      if (divRight - divLeft > 300) {
        addBush((divLeft + divRight) * 0.5, vergeY, false, 0.48);
      }
    }
    // Outer station corner flower accents clear of driveways
    addBush(L.forecourtBounds.x - 16, L.highwayTopY - 14, true, 0.54);
    addBush(L.forecourtBounds.x + L.forecourtBounds.w + 16, L.highwayTopY - 14, true, 0.54);
  }

  private drawCanopyFascia(_biome: BiomePalette): void {
    const g = this.canopyGfx;
    g.clear();
    const { x, y, w, h } = this.layout.canopyRect;
    const prestige = (this.state.investments?.prestigeCanopy ?? 0) > 0;

    // Clean, open, realistic forecourt concrete/asphalt pad with soft ground shading (no heavy red frame)
    g.fillStyle(0x0f172a, 0.06);
    g.fillRoundedRect(x, y, w, h, 10);

    // Subtle matte concrete apron border & delicate prestige warm accent corner ticks
    g.lineStyle(1.2, prestige ? 0xd97706 : 0x94a3b8, prestige ? 0.36 : 0.22);
    g.strokeRoundedRect(x, y, w, h, 10);

    // Subtle horizontal lane divider markings between stacked pump islands
    const bays = this.layout.pumpBays;
    g.lineStyle(1, 0xe2e8f0, 0.22);
    for (let i = 0; i < bays.length - 1; i++) {
      const midY = Math.round((bays[i].pumpY + bays[i + 1].pumpY) * 0.5);
      g.beginPath();
      g.moveTo(x + 16, midY);
      g.lineTo(x + w - 16, midY);
      g.strokePath();
    }

    if (prestige) {
      // Subtle warm golden corner accent marks (clean architectural detail, zero harsh box)
      g.lineStyle(2, 0xf59e0b, 0.55);
      const tick = 14;
      const corners: [number, number, number, number][] = [
        [x + 4, y + 4, 1, 1],
        [x + w - 4, y + 4, -1, 1],
        [x + 4, y + h - 4, 1, -1],
        [x + w - 4, y + h - 4, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        g.beginPath();
        g.moveTo(cx + dx * tick, cy);
        g.lineTo(cx, cy);
        g.lineTo(cx, cy + dy * tick);
        g.strokePath();
      }
    }
  }

  private applyActiveBiome(): void {
    const biome = getBiomeByIndex(this.state.branchIndex);
    const seasonId = getCurrentSeason(this.state).id;
    const groundKey = this.bakeBiomeGroundTexture(biome, seasonId);
    if (this.groundImage) {
      this.groundImage.setTexture(groundKey);
    }
    const meadowHexStr = this.getSeasonMeadowBaseHex(biome, seasonId);
    const grassHex = Phaser.Display.Color.HexStringToColor(meadowHexStr).color;
    this.outerGrassBackdrop?.setFillStyle(grassHex, 1);
    this.fitVisibleWorld();
    this.cameras.main?.setBackgroundColor(meadowHexStr);

    const treeScaleFactor = biome.treeCountScale > 1.0 ? Math.min(1.06, biome.treeCountScale) : 1.0;
    for (let i = 0; i < this.perimeterTrees.length; i++) {
      const tree = this.perimeterTrees[i];
      const meta = this.perimeterTreeMeta[i];
      tree.setTexture(biome.treeKey);
      tree.setOrigin(0.5, 0.82);
      tree.setScale(meta.baseScale * treeScaleFactor);
      tree.setVisible(!meta.extra || biome.treeCountScale > 1.0);
    }

    if (this.canopyGfx) {
      this.drawCanopyFascia(biome);
    }
    this.renderedBiomeIndex = biome.index;
    this.updateRearLandVisuals();
    this.updatePlazaVisuals();
    this.applySeasonVisuals();
  }

  private applySeasonVisuals(): void {
    const season = getCurrentSeason(this.state);
    this.renderedSeasonId = season.id;
    const biome = getBiomeByIndex(this.renderedBiomeIndex >= 0 ? this.renderedBiomeIndex : this.state.branchIndex);
    const groundKey = this.bakeBiomeGroundTexture(biome, season.id);
    if (this.groundImage) {
      this.groundImage.setTexture(groundKey);
    }
    const meadowHexStr = this.getSeasonMeadowBaseHex(biome, season.id);
    const grassHex = Phaser.Display.Color.HexStringToColor(meadowHexStr).color;
    this.outerGrassBackdrop?.setFillStyle(grassHex, 1);
    this.fitVisibleWorld();
    this.cameras.main?.setBackgroundColor(meadowHexStr);

    const tint = season.foliageTint;
    for (const tree of this.perimeterTrees) {
      tree.setTint(tint);
    }
    for (const bush of this.perimeterBushes) {
      bush.setTint(tint);
    }
    if (this.state?.rearLandUnlocked && this.rearLandGfx) {
      this.drawRearLandBase();
    }
    if (this.state?.eastWingUnlocked && this.plazaGfx) {
      this.drawPlazaBase();
    }
    this.renderedFestivalKey = '';
    this.updateFestivalDecor(this.getNightFactor());
  }

  private getOfficeLevelScale(level: number): number {
    const factors = [0.90, 0.95, 1.00, 1.04, 1.08];
    const idx = Math.max(0, Math.min(factors.length - 1, Math.round(level || 1) - 1));
    return this.officeBaseScale * factors[idx];
  }

  private getRearFacilityLevelScale(baseScale: number, level: number): number {
    if (level <= 0) return baseScale;
    const factors = [0.88, 0.92, 0.96, 1.00, 1.05];
    const idx = Math.max(0, Math.min(factors.length - 1, Math.round(level) - 1));
    return baseScale * factors[idx];
  }

  private createOfficeAndRearLand(): void {
    const L = this.layout;

    // 1. Dynamic Rear Land Pad / Ramps / Rear Road / Perimeter Fence layer (depth 2.2)
    this.rearLandGfx = this.add.graphics().setDepth(2.2);

    // 2. Locked Rear Land Tappable Plaque (visible when !state.rearLandUnlocked)
    const plaqueX = L.worldW / 2;
    const plaqueY = L.officePlot.bounds.y - 46;
    const plaqueText = this.add
      .text(0, 0, 'ARKA ARAZİ • KİLİTLİ (Ofis Sv.3)', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '13.5px',
        fontStyle: '800',
        color: '#f8fafc',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    const plaqueW = Math.max(256, Math.round(plaqueText.width + 28));
    const plaqueH = 28;
    const plaqueBg = this.add
      .rectangle(0, 0, plaqueW, plaqueH, 0x0b1220, 0.94)
      .setStrokeStyle(1.5, 0xf59e0b, 0.9);
    this.rearLandLockedPlaque = this.add
      .container(plaqueX, plaqueY, [plaqueBg, plaqueText])
      .setDepth(15);
    this.rearLandLockedZone = this.addFocusShortcutZone(
      plaqueX,
      plaqueY,
      plaqueW + 10,
      plaqueH + 8,
      15.5,
      'facilities',
      '[data-card-id="rear-land-unlock"]',
      undefined,
      { openRearLand: true }
    );

    // 3. Front Row Slot 1: Management Office (Yönetim Ofisi — Always Open from Sv.1)
    const op = L.officePlot;
    this.officeBaseScale = Math.min((op.w + 4) / OFFICE_TEX_W, (op.h + 10) / OFFICE_TEX_H);
    const initialOfficeLvl = Math.max(1, Math.min(5, Math.round(this.state.officeLevel || 1)));
    const officeTex = ensureOfficeTexture(this, initialOfficeLvl);
    const officeScale = this.getOfficeLevelScale(initialOfficeLvl);

    this.officeSprite = this.add
      .image(op.x, op.y, officeTex.dayKey)
      .setScale(officeScale)
      .setDepth(6);
    this.officeNightOverlay = this.add
      .image(op.x, op.y, officeTex.nightKey)
      .setScale(officeScale)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setVisible(true)
      .setDepth(28.45);
    this.officeGlow = this.add
      .image(op.x, op.y + op.h * 0.34, 'p_glow')
      .setScale(1.3, 0.58)
      .setTint(0xfff0c8)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.4);

    const opBadgeY = op.bounds.y - 12;
    const opBadgeW = Math.min(op.w + 18, 174);
    this.officeBadgeBg = this.add
      .rectangle(op.x, opBadgeY, opBadgeW, 26, 0x0b1220, 0.94)
      .setStrokeStyle(1.5, 0x22c55e, 1)
      .setDepth(8);
    this.officeBadgeText = this.add
      .text(op.x, opBadgeY, `Yönetim Ofisi • Sv.${initialOfficeLvl}`, {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: '800',
        color: '#ffffff',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(9);
    this.officeShortcutZone = this.addFocusShortcutZone(
      op.x,
      op.y,
      op.w,
      op.h,
      10,
      'station',
      '[data-card-id="office-hq"]',
      undefined,
      { openOffice: true }
    );

    // 4. Relocated Rear Solar Farm (L.rearSolarRect — visible when rearLandUnlocked)
    const sr = L.rearSolarRect;
    const solarCx = Math.round(sr.x + sr.w / 2);
    const solarCy = Math.round(sr.y + sr.h / 2);
    this.rearSolarSprite = this.add
      .image(solarCx, solarCy, 'rear_locked_pad')
      .setScale(sr.h / REAR_FAC_TEX_H)
      .setDepth(6)
      .setVisible(false);
    this.rearSolarNightOverlay = this.add
      .image(solarCx, solarCy, 'rear_solar_farm_night')
      .setScale(sr.w / REAR_SOLAR_TEX_W, sr.h / REAR_SOLAR_TEX_H)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.45)
      .setVisible(false);
    const solarBadgeY = L.rearEvRect.y - 12;
    const solarBadgeW = Math.min(sr.w, 186);
    this.rearSolarBadgeBg = this.add
      .rectangle(solarCx, solarBadgeY, solarBadgeW, 26, 0x0b1220, 0.94)
      .setStrokeStyle(1.5, 0x64748b, 1)
      .setDepth(8)
      .setVisible(false);
    this.rearSolarBadgeText = this.add
      .text(solarCx, solarBadgeY, 'Güneş Çiftliği', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: '800',
        color: '#cbd5e1',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(9)
      .setVisible(false);
    this.rearSolarShortcutZone = this.addFocusShortcutZone(
      solarCx,
      solarCy,
      sr.w,
      sr.h,
      10,
      'facilities',
      '[data-card-id="investment-solarFarm"]'
    );

    // 5. 4 New Leveled Rear Facilities (L.rearFacilityPlots)
    for (const rfPlot of L.rearFacilityPlots) {
      const baseScale = Math.min((rfPlot.w + 8) / REAR_FAC_TEX_W, (rfPlot.h + 10) / REAR_FAC_TEX_H);

      const sprite = this.add
        .image(rfPlot.x, rfPlot.y, 'rear_locked_pad')
        .setScale(baseScale)
        .setDepth(6)
        .setVisible(false);
      const nightOverlay = this.add
        .image(rfPlot.x, rfPlot.y, 'rear_locked_pad')
        .setScale(baseScale)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setVisible(false)
        .setDepth(28.45);
      const glow = this.add
        .image(rfPlot.x, rfPlot.y + rfPlot.h * 0.3, 'p_glow')
        .setScale(1.25, 0.54)
        .setTint(0xfff0c8)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setVisible(false)
        .setDepth(28.4);

      const badgeY = rfPlot.bounds.y - 12;
      const badgeW = Math.min(rfPlot.w + 14, 182);
      const levelBadgeBg = this.add
        .rectangle(rfPlot.x, badgeY, badgeW, 26, 0x0b1220, 0.94)
        .setStrokeStyle(1.5, 0x64748b, 1)
        .setDepth(8)
        .setVisible(false);
      const levelText = this.add
        .text(rfPlot.x, badgeY, rfPlot.label, {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: '800',
          color: '#cbd5e1',
          strokeThickness: 0,
          resolution: this.getTextResolution(),
        })
        .setOrigin(0.5)
        .setDepth(9)
        .setVisible(false);

      const shortcutZone = this.addFocusShortcutZone(
        rfPlot.x,
        rfPlot.y,
        rfPlot.w,
        rfPlot.h,
        10,
        'facilities',
        `[data-card-id="rear-${rfPlot.id}"]`,
        undefined,
        { openRearLand: true }
      );

      this.rearFacilityVisuals.set(rfPlot.id, {
        id: rfPlot.id,
        sprite,
        nightOverlay,
        levelBadgeBg,
        levelText,
        glow,
        shortcutZone,
        baseScale,
        unlocked: false,
        level: 0,
      });
    }
  }

  private drawRearLandBase(): void {
    if (!this.rearLandGfx || !this.layout) return;
    const g = this.rearLandGfx;
    g.clear();
    if (!this.state.rearLandUnlocked) return;

    const L = this.layout;
    const biome = getBiomeByIndex(this.renderedBiomeIndex >= 0 ? this.renderedBiomeIndex : this.state.branchIndex);
    const season = getCurrentSeason(this.state);
    const toHex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;
    const curbColor = toHex(biome.curbOuter);
    const plazaColor = toHex(biome.plazaBg);
    const asphaltColor = toHex(biome.asphaltMain);
    const sidewalkBorderColor = toHex(biome.sidewalkBorder);

    const rl = L.rearLandRect;
    const plotTop = L.officePlot.bounds.y - 10;
    const rampW = 26;
    const rampHalfW = rampW * 0.5;
    const roadH = 24;
    const lowerRoadTop = L.rearRoadY - roadH * 0.5;
    const lowerRoadBottom = L.rearRoadY + roadH * 0.5;
    const upperRoadTop = L.rearUpperRoadY - roadH * 0.5;
    const upperRoadBottom = L.rearUpperRoadY + roadH * 0.5;

    // 1. Rear Land outer concrete perimeter curb joining seamlessly down to front-row plaza top
    const totalPadH = plotTop + 4 - (rl.y - 4);
    g.fillStyle(curbColor, 1);
    g.fillRoundedRect(rl.x - 4, rl.y - 4, rl.w + 8, totalPadH, 14);

    // 2. Matte industrial concrete/gravel complex pad (cleanly covers outer trees inside Rear Land)
    g.fillStyle(plazaColor, 1);
    g.fillRoundedRect(rl.x, rl.y, rl.w, plotTop + 2 - rl.y, 12);

    // Subtle concrete yard expansion joints
    g.lineStyle(1, 0x64748b, 0.14);
    for (let gx = rl.x + 56; gx < rl.x + rl.w - 20; gx += 64) {
      g.beginPath();
      g.moveTo(gx, rl.y + 4);
      g.lineTo(gx, lowerRoadTop - 2);
      g.strokePath();
    }
    const upperYardLineY = Math.round((rl.y + upperRoadTop) * 0.5);
    g.beginPath();
    g.moveTo(rl.x + 8, upperYardLineY);
    g.lineTo(rl.x + rl.w - 8, upperYardLineY);
    g.strokePath();

    this.garden(g,L.rearFacilityPlots,L.rearUpperRoadY);
    g.fillStyle(0x598354).fillRoundedRect(rl.x+40,L.rearMidStripY+12,rl.w-80,lowerRoadTop-L.rearMidStripY-12,10);
    // 3. Left & Right Vertical Asphalt Access Ramps connecting upperExitY ALL THE WAY to upperRoadTop
    for (const rampCx of [L.rearEntryX, L.rearExitX]) {
      const rx = rampCx - rampHalfW;
      const ry = upperRoadTop;
      const rh = L.upperExitY + 12 - ry;

      g.fillStyle(asphaltColor, 1);
      g.fillRect(rx, ry, rampW, rh);

      // Outer concrete shoulder curb along the far side of each vertical ramp
      const isLeftRamp = rampCx === L.rearEntryX;
      const outerX = isLeftRamp ? rx : rx + rampW;
      const innerX = isLeftRamp ? rx + rampW : rx;
      const curbEndY = L.walkwayY + 7;
      g.lineStyle(2, sidewalkBorderColor, 0.95);
      g.beginPath();
      g.moveTo(outerX, upperRoadTop);
      g.lineTo(outerX, curbEndY);
      // Inner curb between upper road bottom and lower road top
      g.moveTo(innerX, upperRoadBottom);
      g.lineTo(innerX, lowerRoadTop);
      // Inner curb below lower road through front plaza/walkway zone
      g.moveTo(innerX, lowerRoadBottom);
      g.lineTo(innerX, curbEndY);
      g.strokePath();

      // Subtle dashed lane centerline along vertical ramps
      g.lineStyle(1.4, 0xf8fafc, 0.36);
      for (let dy = upperRoadBottom + 8; dy < lowerRoadTop - 8; dy += 20) {
        g.beginPath();
        g.moveTo(rampCx, dy);
        g.lineTo(rampCx, Math.min(lowerRoadTop - 6, dy + 10));
        g.strokePath();
      }
      for (let dy = lowerRoadBottom + 8; dy < L.upperExitY - 8; dy += 20) {
        g.beginPath();
        g.moveTo(rampCx, dy);
        g.lineTo(rampCx, Math.min(L.upperExitY - 6, dy + 10));
        g.strokePath();
      }
    }

    // 4. Lower Horizontal Rear Asphalt Road along L.rearRoadY
    const roadLeft = L.rearEntryX - rampHalfW;
    const roadRight = L.rearExitX + rampHalfW;
    g.fillStyle(asphaltColor, 1);
    g.fillRect(roadLeft, lowerRoadTop, roadRight - roadLeft, roadH);

    // Subtle matte white dashed centerline along rearRoadY
    g.lineStyle(1.4, 0xf8fafc, 0.42);
    for (let dx = L.rearEntryX + 16; dx < L.rearExitX - 18; dx += 28) {
      g.beginPath();
      g.moveTo(dx, L.rearRoadY);
      g.lineTo(Math.min(L.rearExitX - 14, dx + 14), L.rearRoadY);
      g.strokePath();
    }

    // Asphalt apron connector between rearRoadY and EV Fast Charger stalls
    const ev = L.rearEvRect;
    const evApronY = ev.y + ev.h - 4;
    if (lowerRoadTop > evApronY) {
      g.fillStyle(asphaltColor, 1);
      g.fillRect(ev.x + 6, evApronY, ev.w - 12, lowerRoadTop - evApronY + 2);
    }

    // Clean curb edges bordering lower horizontal rear road (open at EV stalls and left/right ramps)
    g.lineStyle(1.6, sidewalkBorderColor, 0.9);
    g.beginPath();
    g.moveTo(L.rearEntryX + rampHalfW, lowerRoadTop);
    g.lineTo(ev.x + 6, lowerRoadTop);
    g.moveTo(ev.x + ev.w - 6, lowerRoadTop);
    g.lineTo(L.rearExitX - rampHalfW, lowerRoadTop);
    g.moveTo(L.rearEntryX + rampHalfW, lowerRoadBottom);
    g.lineTo(L.rearExitX - rampHalfW, lowerRoadBottom);
    g.strokePath();

    // 5. Landscaped Green Median Strip along L.rearMidStripY separating lower row from upper road
    const stripLeft = L.rearEntryX + rampHalfW + 10;
    const stripRight = L.rearExitX - rampHalfW - 10;
    const stripW = Math.max(80, stripRight - stripLeft);
    const stripH = 22;
    const stripTop = Math.round(L.rearMidStripY - stripH * 0.5);
    const medianGrassBase =
      season.id === 'autumn'
        ? 0x6b7c3f
        : season.id === 'winter'
          ? 0x64787d
          : season.id === 'summer'
            ? 0x3f7036
            : 0x487a3d;
    const medianBushDark =
      season.id === 'autumn'
        ? 0x8f5f2b
        : season.id === 'winter'
          ? 0x526b6e
          : 0x2f5e2c;
    const medianBushLight =
      season.id === 'autumn'
        ? 0xc48b47
        : season.id === 'winter'
          ? 0x94a3b8
          : 0x5b944f;

    // Concrete planter curb + 3D south-facing stone lip + muted matte turf fill
    g.fillStyle(0x0f172a, 0.16);
    g.fillRoundedRect(stripLeft - 2, stripTop + stripH + 2, stripW + 4, 3.5, 4);
    g.fillStyle(0x64748b, 1);
    g.fillRoundedRect(stripLeft - 2, stripTop + 1, stripW + 4, stripH + 4, 8);
    g.fillStyle(0xe2e8f0, 0.95);
    g.fillRoundedRect(stripLeft - 2, stripTop - 2, stripW + 4, stripH + 3, 8);
    g.fillStyle(medianGrassBase, 1);
    g.fillRoundedRect(stripLeft, stripTop, stripW, stripH, 6);
    g.fillStyle(0xffffff, 0.08);
    g.fillRoundedRect(stripLeft + 2, stripTop + 2, stripW - 4, 4, 3);

    // Subtle low rounded planter bushes along the median strip
    for (let bx = stripLeft + 24; bx <= stripRight - 24; bx += 54) {
      g.fillStyle(0x0f172a, 0.16);
      g.fillEllipse(bx + 1.5, L.rearMidStripY + 3, 18, 10);
      g.fillStyle(medianBushDark, 1);
      g.fillEllipse(bx, L.rearMidStripY, 16, 10);
      g.fillStyle(medianBushLight, 0.9);
      g.fillEllipse(bx - 2, L.rearMidStripY - 1.5, 9, 5.5);
    }

    // 6. Upper Horizontal Rear Asphalt Road along L.rearUpperRoadY
    g.fillStyle(asphaltColor, 1);
    g.fillRect(roadLeft, upperRoadTop, roadRight - roadLeft, roadH);

    // Subtle matte white dashed centerline along rearUpperRoadY
    g.lineStyle(1.4, 0xf8fafc, 0.42);
    for (let dx = L.rearEntryX + 16; dx < L.rearExitX - 18; dx += 28) {
      g.beginPath();
      g.moveTo(dx, L.rearUpperRoadY);
      g.lineTo(Math.min(L.rearExitX - 14, dx + 14), L.rearUpperRoadY);
      g.strokePath();
    }

    // Bottom curb of upper road (open at west & east vertical ramps)
    g.lineStyle(1.6, sidewalkBorderColor, 0.9);
    g.beginPath();
    g.moveTo(L.rearEntryX + rampHalfW, upperRoadBottom);
    g.lineTo(L.rearExitX - rampHalfW, upperRoadBottom);
    g.strokePath();

    // 7. Cut-through Asphalt Driveways / Service Aprons & Green Park Walkway into ALL 4 Upper Rear Facilities
    const curbOpenings: Array<{ left: number; right: number }> = [];
    for (const rfPlot of L.rearFacilityPlots) {
      const slot = L.rearFacilityServiceSlots[rfPlot.id];
      const apronBottom = upperRoadTop + 2;
      const apronTop = Math.min(rfPlot.bounds.y + rfPlot.bounds.h - 4, slot.y - 10);
      const apronH = Math.max(20, apronBottom - apronTop);

      if (rfPlot.id === 'greenPark') {
        // Paved stone pedestrian walkway + tiny crosswalk dashes
        const walkW = 34;
        const walkLeft = Math.round(slot.x - walkW * 0.5);
        const walkRight = walkLeft + walkW;
        curbOpenings.push({ left: walkLeft, right: walkRight });

        g.fillStyle(0xcbd5e1, 0.96);
        g.fillRect(walkLeft, apronTop, walkW, apronH);
        g.lineStyle(1, 0x64748b, 0.45);
        for (let py = apronTop + 8; py < apronBottom - 2; py += 10) {
          g.beginPath();
          g.moveTo(walkLeft + 2, py);
          g.lineTo(walkRight - 2, py);
          g.strokePath();
        }
        // Subtle flanking curb edging
        g.lineStyle(1.6, sidewalkBorderColor, 0.92);
        g.beginPath();
        g.moveTo(walkLeft, apronTop);
        g.lineTo(walkLeft, upperRoadTop);
        g.moveTo(walkRight, apronTop);
        g.lineTo(walkRight, upperRoadTop);
        g.strokePath();
        // Tiny crosswalk dashes on the road entrance
        g.fillStyle(0xf8fafc, 0.72);
        for (let cx = walkLeft + 4; cx <= walkRight - 6; cx += 8) {
          g.fillRect(cx, upperRoadTop + 2, 4, 8);
        }
      } else {
        // Cut-through dark asphalt driveway apron (no white curb trapping vehicles!)
        const drvW = rfPlot.id === 'driverRest' ? 60 : 54;
        const clampedW = Math.min(drvW, rfPlot.w - 22);
        const drvLeft = Math.round(slot.x - clampedW * 0.5);
        const drvRight = drvLeft + clampedW;
        curbOpenings.push({ left: drvLeft, right: drvRight });

        g.fillStyle(asphaltColor, 1);
        g.fillRect(drvLeft, apronTop, clampedW, apronH);
        // Subtle asphalt curb flare triangles at road junction
        g.fillTriangle(drvLeft - 6, upperRoadTop, drvLeft, upperRoadTop, drvLeft, upperRoadTop - 6);
        g.fillTriangle(drvRight + 6, upperRoadTop, drvRight, upperRoadTop, drvRight, upperRoadTop - 6);

        // Side concrete curb edges stopping cleanly at plot front
        g.lineStyle(1.6, sidewalkBorderColor, 0.92);
        g.beginPath();
        g.moveTo(drvLeft, apronTop);
        g.lineTo(drvLeft, upperRoadTop - 6);
        g.lineTo(drvLeft - 6, upperRoadTop);
        g.moveTo(drvRight, apronTop);
        g.lineTo(drvRight, upperRoadTop - 6);
        g.lineTo(drvRight + 6, upperRoadTop);
        g.strokePath();

        // Subtle stop bar line at driveway threshold
        g.lineStyle(1.4, 0xf8fafc, 0.35);
        g.beginPath();
        g.moveTo(drvLeft + 6, upperRoadTop - 3);
        g.lineTo(drvRight - 6, upperRoadTop - 3);
        g.strokePath();
      }
    }

    // Top curb of upper horizontal road, broken cleanly at ALL 4 cut-through driveways/walkway
    curbOpenings.sort((a, b) => a.left - b.left);
    g.lineStyle(1.6, sidewalkBorderColor, 0.9);
    g.beginPath();
    let curX = L.rearEntryX + rampHalfW;
    const endX = L.rearExitX - rampHalfW;
    for (const op of curbOpenings) {
      if (op.left > curX + 2) {
        g.moveTo(curX, upperRoadTop);
        g.lineTo(op.left - 4, upperRoadTop);
      }
      curX = Math.max(curX, op.right + 4);
    }
    if (endX > curX + 2) {
      g.moveTo(curX, upperRoadTop);
      g.lineTo(endX, upperRoadTop);
    }
    g.strokePath();

    // 3D Stone-and-Concrete Terraced Retaining Edge along bottom of Rear Land terrace (plotTop)
    const divLeft = L.rearEntryX + rampHalfW + 2;
    const divRight = L.rearExitX - rampHalfW - 2;
    const divW = Math.max(0, divRight - divLeft);
    g.fillStyle(0xe2e8f0, 0.96);
    g.fillRect(divLeft, plotTop - 2.6, divW, 1.5);
    g.fillStyle(0x94a3b8, 1);
    g.fillRect(divLeft, plotTop - 1.1, divW, 2.8);
    g.fillStyle(0x64748b, 1);
    g.fillRect(divLeft, plotTop + 1.7, divW, 2.5);
    g.fillStyle(0x0f172a, 0.18);
    g.fillRect(divLeft, plotTop + 4.2, divW, 2.0);
    g.fillStyle(0x334155, 0.42);
    for (let jx = divLeft + 18; jx < divRight - 10; jx += 26) {
      g.fillRect(jx, plotTop - 1.0, 1, 5.0);
    }

    // 8. Dark-Gray Steel Perimeter Fence along TOP edge of Rear Land (y = rl.y) — replaced by divider when East Wing is open
    const fenceX = rl.x;
    const fenceW = rl.w;
    const fenceY = rl.y;
    if (this.state.eastWingUnlocked) {
      g.fillStyle(curbColor, 1);
      g.fillRect(divLeft, fenceY - 2, divRight - divLeft, 4);
      g.fillStyle(0xcbd5e1, 0.7);
      g.fillRect(divLeft, fenceY - 2, divRight - divLeft, 1.2);
    } else {
      g.fillStyle(0x0f172a, 0.22);
      g.fillRect(fenceX, fenceY + 2, fenceW, 3);
      g.fillStyle(0x94a3b8, 1);
      g.fillRect(fenceX, fenceY - 2, fenceW, 4);
      g.fillStyle(0xcbd5e1, 1);
      g.fillRect(fenceX, fenceY - 2, fenceW, 1.2);
      g.fillStyle(0x475569, 0.72);
      for (let fx = fenceX + 4; fx < fenceX + fenceW - 2; fx += 7) {
        g.fillRect(fx, fenceY - 5, 1, 4);
      }
      g.fillStyle(0x334155, 1);
      g.fillRect(fenceX, fenceY - 5.2, fenceW, 2.2);
      g.fillStyle(0x64748b, 1);
      g.fillRect(fenceX, fenceY - 5.4, fenceW, 0.9);
      for (let fx = fenceX; fx <= fenceX + fenceW; fx += 28) {
        const px = Math.min(fx, fenceX + fenceW - 3);
        g.fillStyle(0x0f172a, 0.28);
        g.fillRect(px + 1, fenceY - 1, 3.5, 3);
        g.fillStyle(0x1e293b, 1);
        g.fillRect(px - 0.5, fenceY - 6.5, 4, 5.5);
        g.fillStyle(0x64748b, 1);
        g.fillRect(px, fenceY - 6.5, 3, 1.4);
      }
    }
  }

  private updateOfficeVisuals(animateNew = false): void {
    if (!this.layout || !this.officeSprite || !this.officeNightOverlay) return;
    const isHidden = this.hiddenForReveal.has('office');
    const rawLvl = Math.max(1, Math.min(5, Math.round(this.state.officeLevel || 1)));
    const displayLvl = isHidden ? Math.max(1, rawLvl - 1) : rawLvl;
    const { dayKey, nightKey } = ensureOfficeTexture(this, displayLvl);
    const scale = this.getOfficeLevelScale(displayLvl);

    if (isHidden) {
      this.tweens.killTweensOf(this.officeSprite);
      this.tweens.killTweensOf(this.officeNightOverlay);
    }

    this.officeSprite.setTexture(dayKey).setScale(scale);
    this.officeNightOverlay.setTexture(nightKey).setScale(scale).setVisible(true);

    if (animateNew && !isHidden) {
      this.popObject(this.officeSprite, scale, scale);
      this.popObject(this.officeNightOverlay, scale, scale);
    }

    if (this.officeBadgeText && this.officeBadgeBg) {
      this.setBadgeTitle(this.officeBadgeText, isHidden ? 'Sürpriz!' : `Yönetim Ofisi • Sv.${rawLvl}`);
      this.officeBadgeText.setColor('#ffffff');
      this.officeBadgeBg.setStrokeStyle(1.5, 0x22c55e, 1);
      const opBadgeW = Math.min(this.layout.officePlot.w + 18, 174);
      this.applyPillBadgeLayout(this.officeBadgeBg, this.officeBadgeText, opBadgeW, 12);
    }
  }

  private updateRearLandVisuals(): void {
    if (!this.layout) return;
    const unlocked = Boolean(this.state.rearLandUnlocked);
    this.renderedRearLandUnlocked = unlocked;

    this.drawRearLandBase();

    this.rearLandLockedPlaque?.setVisible(!unlocked);
    if (this.rearLandLockedZone) {
      if (unlocked) {
        this.rearLandLockedZone.disableInteractive();
      } else {
        this.rearLandLockedZone.setInteractive({ useHandCursor: true });
      }
    }

    // Hide any perimeter trees overlapping Rear Land, Hospitality Plaza, or rear access ramps when unlocked
    const L = this.layout;
    const rl = L.rearLandRect;
    const pr = L.plazaRect;
    const eastOpen = Boolean(this.state.eastWingUnlocked);
    const biome = getBiomeByIndex(this.renderedBiomeIndex >= 0 ? this.renderedBiomeIndex : this.state.branchIndex);
    for (let i = 0; i < this.perimeterTrees.length; i++) {
      const tree = this.perimeterTrees[i];
      const meta = this.perimeterTreeMeta[i];
      const baseVisible = !meta.extra || biome.treeCountScale > 1.0;
      const inRearLand =
        tree.x >= rl.x - 10 &&
        tree.x <= rl.x + rl.w + 10 &&
        tree.y >= rl.y - 10 &&
        tree.y <= rl.y + rl.h + 10;
      const inPlaza =
        tree.x >= pr.x - 10 &&
        tree.x <= pr.x + pr.w + 10 &&
        tree.y >= pr.y - 10 &&
        tree.y <= pr.y + pr.h + 10;
      const onRamp =
        tree.y < L.upperExitY &&
        (Math.abs(tree.x - L.rearEntryX) < 18 || Math.abs(tree.x - L.rearExitX) < 18);
      tree.setVisible(baseVisible && !(unlocked && (inRearLand || onRamp)) && !(eastOpen && inPlaza));
    }
    for (const bush of this.perimeterBushes) {
      const inRearLand =
        bush.x >= rl.x - 10 &&
        bush.x <= rl.x + rl.w + 10 &&
        bush.y >= rl.y - 10 &&
        bush.y <= rl.y + rl.h + 10;
      const inPlaza =
        bush.x >= pr.x - 10 &&
        bush.x <= pr.x + pr.w + 10 &&
        bush.y >= pr.y - 10 &&
        bush.y <= pr.y + pr.h + 10;
      const onRamp =
        bush.y < L.upperExitY &&
        (Math.abs(bush.x - L.rearEntryX) < 18 || Math.abs(bush.x - L.rearExitX) < 18);
      bush.setVisible(!(unlocked && (inRearLand || onRamp)) && !(eastOpen && inPlaza));
    }
  }

  private updateRearSolarVisuals(animateNew = false): void {
    if (!this.layout || !this.rearSolarSprite || !this.rearSolarNightOverlay) return;
    const L = this.layout;
    const sr = L.rearSolarRect;
    const landOpen = Boolean(this.state.rearLandUnlocked);
    const solarTotalLvl = (this.state.upgrades.solarRoof ?? 0) + (this.state.investments.solarFarm ?? 0);
    const unlocked = landOpen && solarTotalLvl >= 1;
    const wasUnlocked = this.rearSolarUnlocked;
    this.rearSolarUnlocked = unlocked;

    this.rearSolarSprite.setVisible(landOpen);
    this.rearSolarBadgeBg?.setVisible(landOpen);
    this.rearSolarBadgeText?.setVisible(landOpen);
    if (this.rearSolarShortcutZone) {
      if (landOpen) {
        this.rearSolarShortcutZone.setInteractive({ useHandCursor: true });
      } else {
        this.rearSolarShortcutZone.disableInteractive();
      }
    }

    if (!landOpen) {
      this.rearSolarNightOverlay.setVisible(false).setAlpha(0);
      return;
    }

    if (unlocked) {
      const { dayKey, nightKey } = ensureRearSolarTextures(this);
      const sx = sr.w / REAR_SOLAR_TEX_W;
      const sy = sr.h / REAR_SOLAR_TEX_H;
      this.rearSolarSprite.setTexture(dayKey).setScale(sx, sy);
      this.rearSolarNightOverlay.setTexture(nightKey).setScale(sx, sy).setVisible(true);
      if (animateNew) {
        this.popObject(this.rearSolarSprite, sx, sy);
        this.popObject(this.rearSolarNightOverlay, sx, sy);
        this.burstParticles(sr.x + sr.w / 2, sr.y + sr.h / 2, 'p_spark', wasUnlocked ? 8 : 14);
      }
    } else {
      this.rearSolarSprite
        .setTexture('rear_locked_pad')
        .setScale(sr.h / REAR_FAC_TEX_H);
      this.rearSolarNightOverlay.setVisible(false).setAlpha(0);
    }

    if (this.rearSolarBadgeBg && this.rearSolarBadgeText) {
      this.setBadgeTitle(this.rearSolarBadgeText, unlocked ? `Güneş Çiftliği • Sv.${solarTotalLvl}` : 'Güneş Çiftliği');
      this.rearSolarBadgeText.setColor(unlocked ? '#ffffff' : '#cbd5e1');
      this.rearSolarBadgeBg.setStrokeStyle(1.5, unlocked ? 0x22c55e : 0x64748b, 1);
      const solarBadgeW = Math.min(sr.w, 186);
      this.applyPillBadgeLayout(this.rearSolarBadgeBg, this.rearSolarBadgeText, solarBadgeW, 12);
    }
  }

  private updateRearFacilityVisuals(animateNew = false, justBoughtId?: RearFacilityId): void {
    if (!this.layout) return;
    const landOpen = Boolean(this.state.rearLandUnlocked);
    for (const rfPlot of this.layout.rearFacilityPlots) {
      const vis = this.rearFacilityVisuals.get(rfPlot.id);
      if (!vis) continue;

      const revealKey = `rearFacility:${rfPlot.id}`;
      const isHidden = this.hiddenForReveal.has(revealKey);
      const rawLvl = this.state.rearFacilities?.[rfPlot.id] ?? 0;
      const lvl = isHidden
        ? (this.hiddenRevealPrevLevel.get(revealKey) ?? Math.max(0, rawLvl - 1))
        : rawLvl;
      const wasUnlocked = vis.unlocked;

      if (isHidden) {
        this.tweens.killTweensOf(vis.sprite);
        this.tweens.killTweensOf(vis.nightOverlay);
      }

      vis.level = lvl;
      vis.unlocked = lvl > 0;

      vis.sprite.setVisible(landOpen);
      vis.glow.setVisible(landOpen);
      vis.levelBadgeBg.setVisible(landOpen);
      vis.levelText.setVisible(landOpen);
      if (landOpen) {
        vis.shortcutZone.setInteractive({ useHandCursor: true });
      } else {
        vis.shortcutZone.disableInteractive();
        vis.nightOverlay.setVisible(false).setAlpha(0);
        vis.glow.setAlpha(0);
        continue;
      }

      if (lvl > 0) {
        const { dayKey, nightKey } = ensureRearFacilityTexture(this, rfPlot.id, lvl);
        const targetScale = this.getRearFacilityLevelScale(vis.baseScale, lvl);
        vis.sprite.setTexture(dayKey).setScale(targetScale);
        vis.nightOverlay.setTexture(nightKey).setScale(targetScale).setVisible(true);

        if (animateNew && !isHidden && justBoughtId === rfPlot.id) {
          this.popObject(vis.sprite, targetScale, targetScale);
          this.popObject(vis.nightOverlay, targetScale, targetScale);
          this.burstParticles(rfPlot.x, rfPlot.y, 'p_spark', wasUnlocked ? 10 : 18);
          if (!wasUnlocked) this.addTrauma(0.24);
        }
      } else {
        vis.sprite.setTexture('rear_locked_pad').setScale(vis.baseScale);
        vis.nightOverlay.setVisible(false).setAlpha(0);
        vis.glow.setAlpha(0);
      }

      this.setBadgeTitle(vis.levelText, isHidden ? 'Sürpriz!' : lvl > 0 ? `${rfPlot.label} • Sv.${lvl}` : rfPlot.label);
      vis.levelText.setColor(lvl > 0 ? '#ffffff' : '#cbd5e1');
      vis.levelBadgeBg.setStrokeStyle(1.5, lvl > 0 ? 0x22c55e : 0x64748b, 1);
      const badgeW = Math.min(rfPlot.w + 14, 182);
      this.applyPillBadgeLayout(vis.levelBadgeBg, vis.levelText, badgeW, 12);
    }
  }

  private handleRearLandUnlocked(): void {
    if (!this.layout) return;
    this.updateRearLandVisuals();
    this.updatePlazaVisuals();
    this.updateFacilityVisuals(false);
    this.updateRearSolarVisuals(false);
    this.updateRearFacilityVisuals(false);
    this.updateDecorSlotsVisuals(false);
    this.updateWayfindingSigns();
    this.renderedFestivalKey = '';
    this.updateFestivalDecor(this.getNightFactor());
    this.applyCameraFit(this.scale.width, this.scale.height);

    soundEngine.playEventStart();
    soundEngine.triggerHaptic([16, 28, 20]);
    this.addTrauma(0.26);

    const rl = this.layout.rearLandRect;
    for (let i = 0; i < 6; i++) {
      const sx = rl.x + 60 + ((rl.w - 120) * i) / 5;
      const sy = rl.y + rl.h * (i % 2 === 0 ? 0.35 : 0.68);
      this.burstParticles(sx, sy, 'p_spark', 10);
    }
    this.spawnFloatingText(
      rl.x + rl.w / 2,
      rl.y + rl.h * 0.5,
      'ARKA ARAZİ AÇILDI!',
      '#fde047',
      { pill: true, pillColor: 0x22c55e, fontSize: '16px' }
    );
  }

  private getHospitalityStateKey(): string {
    const h = this.state?.hospitality;
    return `${h?.motel ?? 0}:${h?.diner ?? 0}:${h?.helipad ?? 0}`;
  }

  private getHospitalityLevelScale(baseScale: number, level: number): number {
    if (level <= 0) return baseScale;
    const factors = [0.90, 0.94, 0.98, 1.02, 1.06];
    const idx = Math.max(0, Math.min(factors.length - 1, Math.round(level) - 1));
    return baseScale * factors[idx];
  }

  private getHospitalityBadgeShortLabel(id: HospitalityFacilityId): string {
    if (id === 'motel') return 'Mini Otel';
    if (id === 'diner') return 'Drive-Thru';
    return 'Helikopter Pisti';
  }

  private createPlazaAndV19Props(): void {
    const L = this.layout;

    // 1. Dynamic Hospitality Plaza Pad / Boulevard / Drive-Thru Aprons / Perimeter Fence (depth 2.2)
    this.plazaGfx = this.add.graphics().setDepth(2.2);

    // 2. Locked Hospitality Plaza Tappable Plaque (visible when rearLandUnlocked && !eastWingUnlocked)
    const plaqueX = L.worldW / 2;
    const plaqueY = L.rearLandRect.y - 26;
    const plaqueText = this.add
      .text(0, 0, 'KONAKLAMA PLAZASI • KİLİTLİ (Ofis Sv.4)', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '13.5px',
        fontStyle: '800',
        color: '#f8fafc',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    const plaqueW = Math.max(296, Math.round(plaqueText.width + 28));
    const plaqueH = 28;
    const plaqueBg = this.add
      .rectangle(0, 0, plaqueW, plaqueH, 0x0b1220, 0.94)
      .setStrokeStyle(1.5, 0xf59e0b, 0.9);
    this.plazaLockedPlaque = this.add
      .container(plaqueX, plaqueY, [plaqueBg, plaqueText])
      .setDepth(15)
      .setVisible(false);
    this.plazaLockedZone = this.addFocusShortcutZone(
      plaqueX,
      plaqueY,
      plaqueW + 10,
      plaqueH + 8,
      15.5,
      'facilities',
      '[data-card-id="east-wing-unlock"]',
      undefined,
      { openEastWing: true }
    );
    this.plazaLockedZone.disableInteractive();

    // 3. Three Leveled Hospitality Facilities (motel, diner, helipad)
    for (const hPlot of L.hospitalityPlots) {
      const texW =
        hPlot.id === 'motel' ? MOTEL_TEX_W : hPlot.id === 'diner' ? DINER_TEX_W : HELIPAD_TEX_W;
      const texH =
        hPlot.id === 'motel' ? MOTEL_TEX_H : hPlot.id === 'diner' ? DINER_TEX_H : HELIPAD_TEX_H;
      const baseScale = Math.min((hPlot.w + 6) / texW, (hPlot.h + 8) / texH);

      const sprite = this.add
        .image(hPlot.x, hPlot.y, 'v19_locked_pad')
        .setScale(baseScale)
        .setDepth(6)
        .setVisible(false);
      const nightOverlay = this.add
        .image(hPlot.x, hPlot.y, 'v19_locked_pad')
        .setScale(baseScale)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setVisible(false)
        .setDepth(28.45);
      const glow = this.add
        .image(hPlot.x, hPlot.y + hPlot.h * 0.28, 'p_glow')
        .setScale(1.45, 0.62)
        .setTint(0xfff0c8)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setVisible(false)
        .setDepth(28.4);

      const badgeY = hPlot.bounds.y - 12;
      const badgeW = Math.min(hPlot.w + 10, 194);
      const levelBadgeBg = this.add
        .rectangle(hPlot.x, badgeY, badgeW, 26, 0x0b1220, 0.94)
        .setStrokeStyle(1.5, 0x64748b, 1)
        .setDepth(8)
        .setVisible(false);
      const levelText = this.add
        .text(hPlot.x, badgeY, this.getHospitalityBadgeShortLabel(hPlot.id), {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: '800',
          color: '#cbd5e1',
          strokeThickness: 0,
          resolution: this.getTextResolution(),
        })
        .setOrigin(0.5)
        .setDepth(9)
        .setVisible(false);

      const shortcutZone = this.addFocusShortcutZone(
        hPlot.x,
        hPlot.y,
        hPlot.w,
        hPlot.h,
        10,
        'facilities',
        `[data-card-id="hospitality-${hPlot.id}"]`,
        undefined,
        { openEastWing: true }
      );
      shortcutZone.disableInteractive();

      this.hospitalityVisuals.set(hPlot.id, {
        id: hPlot.id,
        sprite,
        nightOverlay,
        levelBadgeBg,
        levelText,
        glow,
        shortcutZone,
        baseScale,
        unlocked: false,
        level: 0,
      });
    }

    // 4. Supply Loading Ramp anchor (hidden visually so it never blocks Otoyol Kafe doorway; truck still unloads here)
    const supplyScale = Math.min(0.52, 92 / SUPPLY_RAMP_W, 56 / SUPPLY_RAMP_H);
    this.supplyRampSprite = this.add
      .image(L.supplyRampPos.x, L.supplyRampPos.y, 'supply_ramp_day')
      .setScale(supplyScale)
      .setDepth(5.8)
      .setVisible(false);
    this.supplyRampNightOverlay = this.add
      .image(L.supplyRampPos.x, L.supplyRampPos.y, 'supply_ramp_night')
      .setScale(supplyScale)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.45)
      .setVisible(false);

    const room = L.loungeRect;
    this.loungeZone = this.addFocusShortcutZone(L.staffLoungePos.x, L.staffLoungePos.y,
      room.w, room.h, 10, 'facilities', '#staff-lounge');
    this.staffLoungeSprite = this.add.image(L.staffLoungePos.x, L.staffLoungePos.y, 'rear_locked_pad')
      .setDepth(5.8).setVisible(false);
    this.staffLoungeNightOverlay = this.add.image(L.staffLoungePos.x, L.staffLoungePos.y, 'p_glow')
      .setDisplaySize(room.w * .65, room.h * .75).setTint(0xffb04a)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(28.45).setVisible(false);
    const loungeBadgeY = room.y - 12;
    this.staffLoungeBadgeBg = this.add
      .rectangle(L.staffLoungePos.x, loungeBadgeY, Math.min(room.w, 186), 26, 0x0b1220, 0.94)
      .setStrokeStyle(1, 0x64748b, 0.85)
      .setDepth(8)
      .setVisible(false);
    this.staffLoungeBadgeText = this.add
      .text(L.staffLoungePos.x, loungeBadgeY, 'Dinlenme Ofisi', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: '700',
        color: '#e2e8f0',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(9)
      .setVisible(false);

    // 6. Live Stock Warning Badges above market, highwayCafe, and diner
    this.stockWarningPills = [];
    const makeStockPill = (supplyId: SupplyId, x: number, y: number): StockWarningPill => {
      const bg = this.add
        .rectangle(0, 0, 74, 18, 0x78350f, 0.94)
        .setStrokeStyle(1.3, 0xf59e0b, 0.95);
      const text = this.add
        .text(0, 0, 'STOK AZ', {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '10px',
          fontStyle: '800',
          color: '#fef3c7',
          strokeThickness: 0,
          resolution: this.getTextResolution(),
        })
        .setOrigin(0.5);
      const container = this.add.container(x, y, [bg, text]).setDepth(24.5).setVisible(false);
      return { supplyId, container, bg, text };
    };

    const marketPlot = L.facilityPlots.find((p) => p.id === 'market');
    if (marketPlot) {
      this.stockWarningPills.push(
        makeStockPill('marketStock', marketPlot.x, marketPlot.bounds.y + marketPlot.h - 8)
      );
    }
    const cafePlot = L.facilityPlots.find((p) => p.id === 'highwayCafe');
    if (cafePlot) {
      this.stockWarningPills.push(
        makeStockPill('cafeStock', cafePlot.x, cafePlot.bounds.y + cafePlot.h - 8)
      );
    }
    const dinerPlot = L.hospitalityPlots.find((p) => p.id === 'diner');
    if (dinerPlot) {
      this.stockWarningPills.push(
        makeStockPill('dinerStock', dinerPlot.x, dinerPlot.bounds.y + 12)
      );
    }
  }

  private drawPlazaBase(): void {
    if (!this.plazaGfx || !this.layout) return;
    const g = this.plazaGfx;
    g.clear();
    if (!this.state.eastWingUnlocked) return;

    const L = this.layout;
    const biome = getBiomeByIndex(this.renderedBiomeIndex >= 0 ? this.renderedBiomeIndex : this.state.branchIndex);
    const toHex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;
    const curbColor = toHex(biome.curbOuter);
    const plazaColor = toHex(biome.plazaBg);
    const asphaltColor = toHex(biome.asphaltMain);
    const sidewalkBorderColor = toHex(biome.sidewalkBorder);

    const pr = L.plazaRect;
    const rl = L.rearLandRect;
    const rampW = 26;
    const rampHalfW = rampW * 0.5;
    const roadH = 24;
    const plazaRoadTop = L.plazaRoadY - roadH * 0.5;
    const plazaRoadBottom = L.plazaRoadY + roadH * 0.5;
    const rearUpperRoadTop = L.rearUpperRoadY - roadH * 0.5;

    // 1. Concrete outer curb & matte hospitality plaza yard joining seamlessly into Rear Land
    g.fillStyle(curbColor, 1);
    g.fillRoundedRect(pr.x - 4, pr.y - 4, pr.w + 8, pr.h + 10, 14);
    g.fillStyle(plazaColor, 1);
    g.fillRoundedRect(pr.x, pr.y, pr.w, pr.h + 4, 12);

    // Subtle concrete slab joints across plaza yard
    g.lineStyle(1, 0x64748b, 0.14);
    for (let gx = pr.x + 60; gx < pr.x + pr.w - 20; gx += 68) {
      g.beginPath();
      g.moveTo(gx, pr.y + 4);
      g.lineTo(gx, plazaRoadTop - 2);
      g.strokePath();
    }

    // 2. Extend west (rearEntryX) & east (rearExitX) vertical asphalt ramps seamlessly up to plazaRoadTop
    for (const rampCx of [L.rearEntryX, L.rearExitX]) {
      const rx = rampCx - rampHalfW;
      const rh = rearUpperRoadTop + 4 - plazaRoadTop;
      g.fillStyle(asphaltColor, 1);
      g.fillRect(rx, plazaRoadTop, rampW, rh);

      const isLeftRamp = rampCx === L.rearEntryX;
      const outerX = isLeftRamp ? rx : rx + rampW;
      const innerX = isLeftRamp ? rx + rampW : rx;
      g.lineStyle(2, sidewalkBorderColor, 0.95);
      g.beginPath();
      g.moveTo(outerX, plazaRoadTop);
      g.lineTo(outerX, rearUpperRoadTop);
      g.moveTo(innerX, plazaRoadBottom);
      g.lineTo(innerX, rearUpperRoadTop);
      g.strokePath();

      // Subtle dashed lane centerline along vertical plaza ramp extension
      g.lineStyle(1.4, 0xf8fafc, 0.36);
      for (let dy = plazaRoadBottom + 8; dy < rearUpperRoadTop - 8; dy += 20) {
        g.beginPath();
        g.moveTo(rampCx, dy);
        g.lineTo(rampCx, Math.min(rearUpperRoadTop - 6, dy + 10));
        g.strokePath();
      }
    }

    this.garden(g,L.hospitalityPlots,L.plazaRoadY);
    // 3. Horizontal Asphalt Boulevard along L.plazaRoadY
    const roadLeft = L.rearEntryX - rampHalfW;
    const roadRight = L.rearExitX + rampHalfW;
    g.fillStyle(asphaltColor, 1);
    g.fillRect(roadLeft, plazaRoadTop, roadRight - roadLeft, roadH);

    // Matte white dashed lane centerline along plazaRoadY
    g.lineStyle(1.4, 0xf8fafc, 0.42);
    for (let dx = L.rearEntryX + 16; dx < L.rearExitX - 18; dx += 28) {
      g.beginPath();
      g.moveTo(dx, L.plazaRoadY);
      g.lineTo(Math.min(L.rearExitX - 14, dx + 14), L.plazaRoadY);
      g.strokePath();
    }

    // Bottom curb of plaza boulevard (open at west & east vertical ramps)
    g.lineStyle(1.6, sidewalkBorderColor, 0.9);
    g.beginPath();
    g.moveTo(L.rearEntryX + rampHalfW, plazaRoadBottom);
    g.lineTo(L.rearExitX - rampHalfW, plazaRoadBottom);
    g.strokePath();

    // 4. Cut-through aprons for Motel (3 parking stalls), Diner (curved Drive-Thru lane), & Helipad VIP stone walkway
    const curbOpenings: Array<{ left: number; right: number }> = [];

    const motelPlot = L.hospitalityPlots.find((p) => p.id === 'motel');
    if (motelPlot && L.motelParkingSlots.length > 0) {
      const mLeft = Math.round(motelPlot.bounds.x + 12);
      const mRight = Math.round(motelPlot.bounds.x + motelPlot.bounds.w - 12);
      const mTop = Math.round(L.motelParkingSlots[0].y - 16);
      const mH = plazaRoadTop + 2 - mTop;
      curbOpenings.push({ left: mLeft, right: mRight });

      g.fillStyle(asphaltColor, 1);
      g.fillRect(mLeft, mTop, mRight - mLeft, mH);
      g.fillTriangle(mLeft - 6, plazaRoadTop, mLeft, plazaRoadTop, mLeft, plazaRoadTop - 6);
      g.fillTriangle(mRight + 6, plazaRoadTop, mRight, plazaRoadTop, mRight, plazaRoadTop - 6);

      // Subtle painted stall divider lines between the 3 motel guest bays
      g.lineStyle(1.2, 0xf8fafc, 0.45);
      for (let i = 0; i < L.motelParkingSlots.length - 1; i++) {
        const divX = Math.round((L.motelParkingSlots[i].x + L.motelParkingSlots[i + 1].x) * 0.5);
        g.beginPath();
        g.moveTo(divX, mTop + 4);
        g.lineTo(divX, plazaRoadTop - 6);
        g.strokePath();
      }
      g.lineStyle(1.6, sidewalkBorderColor, 0.92);
      g.beginPath();
      g.moveTo(mLeft, mTop);
      g.lineTo(mLeft, plazaRoadTop - 6);
      g.lineTo(mLeft - 6, plazaRoadTop);
      g.moveTo(mRight, mTop);
      g.lineTo(mRight, plazaRoadTop - 6);
      g.lineTo(mRight + 6, plazaRoadTop);
      g.strokePath();
    }

    const dinerPlot = L.hospitalityPlots.find((p) => p.id === 'diner');
    if (dinerPlot && L.dinerQueueSlots.length > 0) {
      const entryX = Math.round(dinerPlot.bounds.x + 18);
      const exitX = Math.round(dinerPlot.bounds.x + dinerPlot.bounds.w - 18);
      const laneY = L.dinerQueueSlots[0].y;
      const laneW = 22;
      const halfL = laneW * 0.5;
      curbOpenings.push({ left: entryX - halfL, right: entryX + halfL });
      curbOpenings.push({ left: exitX - halfL, right: exitX + halfL });

      // Curved U-shaped Drive-Thru asphalt lane apron
      g.fillStyle(asphaltColor, 1);
      g.fillRoundedRect(entryX - halfL, laneY - halfL, exitX - entryX + laneW, laneW, 10);
      g.fillRect(entryX - halfL, laneY, laneW, plazaRoadTop + 2 - laneY);
      g.fillRect(exitX - halfL, laneY, laneW, plazaRoadTop + 2 - laneY);

      // Subtle dashed guide centerline along Drive-Thru lane
      g.lineStyle(1.2, 0xf8fafc, 0.36);
      for (let dx = entryX + 12; dx < exitX - 12; dx += 20) {
        g.beginPath();
        g.moveTo(dx, laneY);
        g.lineTo(Math.min(exitX - 8, dx + 10), laneY);
        g.strokePath();
      }
      // Subtle amber pickup zone strip at slot [0]
      const pickupSlot = L.dinerQueueSlots[0];
      g.lineStyle(1.6, 0xf59e0b, 0.65);
      g.beginPath();
      g.moveTo(pickupSlot.x - 16, laneY - halfL + 2);
      g.lineTo(pickupSlot.x + 16, laneY - halfL + 2);
      g.strokePath();
    }

    const heliPlot = L.hospitalityPlots.find((p) => p.id === 'helipad');
    if (heliPlot) {
      const walkW = 34;
      const walkLeft = Math.round(heliPlot.x - walkW * 0.5);
      const walkRight = walkLeft + walkW;
      const walkTop = Math.round(heliPlot.bounds.y + heliPlot.bounds.h - 6);
      const walkH = Math.max(18, plazaRoadTop + 2 - walkTop);
      curbOpenings.push({ left: walkLeft, right: walkRight });

      // Paved stone VIP walkway
      g.fillStyle(0xcbd5e1, 0.96);
      g.fillRect(walkLeft, walkTop, walkW, walkH);
      g.lineStyle(1, 0x64748b, 0.42);
      for (let py = walkTop + 7; py < plazaRoadTop - 1; py += 9) {
        g.beginPath();
        g.moveTo(walkLeft + 2, py);
        g.lineTo(walkRight - 2, py);
        g.strokePath();
      }
      // Executive crimson carpet runner strip down the stone walkway
      g.fillStyle(0x991b1b, 0.9);
      g.fillRect(heliPlot.x - 6, walkTop, 12, walkH - 2);
      g.lineStyle(1, 0xd4a359, 0.85);
      g.beginPath();
      g.moveTo(heliPlot.x - 6, walkTop);
      g.lineTo(heliPlot.x - 6, plazaRoadTop - 2);
      g.moveTo(heliPlot.x + 6, walkTop);
      g.lineTo(heliPlot.x + 6, plazaRoadTop - 2);
      g.strokePath();
      // Flanking curbs & road crosswalk dashes
      g.lineStyle(1.6, sidewalkBorderColor, 0.92);
      g.beginPath();
      g.moveTo(walkLeft, walkTop);
      g.lineTo(walkLeft, plazaRoadTop);
      g.moveTo(walkRight, walkTop);
      g.lineTo(walkRight, plazaRoadTop);
      g.strokePath();
      g.fillStyle(0xf8fafc, 0.72);
      for (let cx = walkLeft + 4; cx <= walkRight - 6; cx += 8) {
        g.fillRect(cx, plazaRoadTop + 2, 4, 8);
      }
    }

    // Top curb of plaza boulevard broken cleanly at all openings
    curbOpenings.sort((a, b) => a.left - b.left);
    g.lineStyle(1.6, sidewalkBorderColor, 0.9);
    g.beginPath();
    let curX = L.rearEntryX + rampHalfW;
    const endX = L.rearExitX - rampHalfW;
    for (const op of curbOpenings) {
      if (op.left > curX + 2) {
        g.moveTo(curX, plazaRoadTop);
        g.lineTo(op.left - 3, plazaRoadTop);
      }
      curX = Math.max(curX, op.right + 3);
    }
    if (endX > curX + 2) {
      g.moveTo(curX, plazaRoadTop);
      g.lineTo(endX, plazaRoadTop);
    }
    g.strokePath();

    // 3D Stone-and-Concrete Terraced Retaining Edge along bottom of Hospitality Plaza terrace (rl.y)
    const seamLeft = L.rearEntryX + rampHalfW + 2;
    const seamRight = L.rearExitX - rampHalfW - 2;
    const seamW = Math.max(0, seamRight - seamLeft);
    g.fillStyle(0xe2e8f0, 0.96);
    g.fillRect(seamLeft, rl.y - 2.8, seamW, 1.6);
    g.fillStyle(0x94a3b8, 1);
    g.fillRect(seamLeft, rl.y - 1.2, seamW, 3.0);
    g.fillStyle(0x64748b, 1);
    g.fillRect(seamLeft, rl.y + 1.8, seamW, 2.6);
    g.fillStyle(0x0f172a, 0.18);
    g.fillRect(seamLeft, rl.y + 4.4, seamW, 2.2);
    g.fillStyle(0x334155, 0.42);
    for (let jx = seamLeft + 18; jx < seamRight - 10; jx += 26) {
      g.fillRect(jx, rl.y - 1.0, 1, 5.2);
    }

    // 5. Clean Dark-Gray Steel Top Perimeter Fence along L.plazaRect.y
    const fenceX = pr.x;
    const fenceW = pr.w;
    const fenceY = pr.y;
    g.fillStyle(0x0f172a, 0.22);
    g.fillRect(fenceX, fenceY + 2, fenceW, 3);
    g.fillStyle(0x94a3b8, 1);
    g.fillRect(fenceX, fenceY - 2, fenceW, 4);
    g.fillStyle(0xcbd5e1, 1);
    g.fillRect(fenceX, fenceY - 2, fenceW, 1.2);
    g.fillStyle(0x475569, 0.72);
    for (let fx = fenceX + 4; fx < fenceX + fenceW - 2; fx += 7) {
      g.fillRect(fx, fenceY - 5, 1, 4);
    }
    g.fillStyle(0x334155, 1);
    g.fillRect(fenceX, fenceY - 5.2, fenceW, 2.2);
    g.fillStyle(0x64748b, 1);
    g.fillRect(fenceX, fenceY - 5.4, fenceW, 0.9);
    for (let fx = fenceX; fx <= fenceX + fenceW; fx += 28) {
      const px = Math.min(fx, fenceX + fenceW - 3);
      g.fillStyle(0x0f172a, 0.28);
      g.fillRect(px + 1, fenceY - 1, 3.5, 3);
      g.fillStyle(0x1e293b, 1);
      g.fillRect(px - 0.5, fenceY - 6.5, 4, 5.5);
      g.fillStyle(0x64748b, 1);
      g.fillRect(px, fenceY - 6.5, 3, 1.4);
    }
  }

  private updatePlazaVisuals(): void {
    if (!this.layout) return;
    const rearOpen = Boolean(this.state.rearLandUnlocked);
    const eastOpen = Boolean(this.state.eastWingUnlocked);
    this.renderedEastWingUnlocked = eastOpen;

    this.drawPlazaBase();

    const showLockedPlaque = rearOpen && !eastOpen;
    this.plazaLockedPlaque?.setVisible(showLockedPlaque);
    if (this.plazaLockedZone) {
      if (showLockedPlaque) {
        this.plazaLockedZone.setInteractive({ useHandCursor: true });
      } else {
        this.plazaLockedZone.disableInteractive();
      }
    }
  }

  private updateHospitalityVisuals(animateNew = false, justBoughtId?: HospitalityFacilityId): void {
    if (!this.layout) return;
    const eastOpen = Boolean(this.state.eastWingUnlocked);
    this.renderedHospitalityKey = this.getHospitalityStateKey();

    for (const hPlot of this.layout.hospitalityPlots) {
      const vis = this.hospitalityVisuals.get(hPlot.id);
      if (!vis) continue;

      const revealKey = `hospitality:${hPlot.id}`;
      const isHidden = this.hiddenForReveal.has(revealKey);
      const rawLvl = this.state.hospitality?.[hPlot.id] ?? 0;
      const lvl = isHidden
        ? (this.hiddenRevealPrevLevel.get(revealKey) ?? Math.max(0, rawLvl - 1))
        : rawLvl;
      const wasUnlocked = vis.unlocked;

      if (isHidden) {
        this.tweens.killTweensOf(vis.sprite);
        this.tweens.killTweensOf(vis.nightOverlay);
      }

      vis.level = lvl;
      vis.unlocked = lvl > 0;

      vis.sprite.setVisible(eastOpen);
      vis.glow.setVisible(eastOpen);
      vis.levelBadgeBg.setVisible(eastOpen);
      vis.levelText.setVisible(eastOpen);
      if (eastOpen) {
        vis.shortcutZone.setInteractive({ useHandCursor: true });
      } else {
        vis.shortcutZone.disableInteractive();
        vis.nightOverlay.setVisible(false).setAlpha(0);
        vis.glow.setAlpha(0);
        continue;
      }

      if (lvl > 0) {
        const { dayKey, nightKey } = ensureHospitalityTexture(this, hPlot.id, lvl);
        const targetScale = this.getHospitalityLevelScale(vis.baseScale, lvl);
        vis.sprite.setTexture(dayKey).setScale(targetScale);
        vis.nightOverlay.setTexture(nightKey).setScale(targetScale).setVisible(true);

        if (animateNew && !isHidden && justBoughtId === hPlot.id) {
          this.popObject(vis.sprite, targetScale, targetScale);
          this.popObject(vis.nightOverlay, targetScale, targetScale);
          this.burstParticles(hPlot.x, hPlot.y, 'p_spark', wasUnlocked ? 10 : 18);
          if (!wasUnlocked) this.addTrauma(0.24);
        }
      } else {
        const lockScale = Math.min((hPlot.w + 4) / 260, (hPlot.h + 4) / 180);
        vis.sprite.setTexture('v19_locked_pad').setScale(lockScale);
        vis.nightOverlay.setVisible(false).setAlpha(0);
        vis.glow.setAlpha(0);
      }

      const shortLabel = this.getHospitalityBadgeShortLabel(hPlot.id);
      this.setBadgeTitle(vis.levelText, isHidden ? 'Sürpriz!' : lvl > 0 ? `${shortLabel} • Sv.${lvl}` : shortLabel);
      vis.levelText.setColor(lvl > 0 ? '#ffffff' : '#cbd5e1');
      vis.levelBadgeBg.setStrokeStyle(1.5, lvl > 0 ? 0x22c55e : 0x64748b, 1);
      const badgeW = Math.min(hPlot.w + 10, 194);
      this.applyPillBadgeLayout(vis.levelBadgeBg, vis.levelText, badgeW, 12);
    }
  }

  private handleEastWingUnlocked(): void {
    if (!this.layout) return;
    this.updateRearLandVisuals();
    this.updatePlazaVisuals();
    this.updateHospitalityVisuals(false);
    this.updateDecorSlotsVisuals(false);
    this.updateWayfindingSigns();
    this.renderedFestivalKey = '';
    this.updateFestivalDecor(this.getNightFactor());
    this.applyCameraFit(this.scale.width, this.scale.height);

    soundEngine.playEventStart();
    soundEngine.triggerHaptic([18, 28, 22]);
    this.addTrauma(0.28);

    const pr = this.layout.plazaRect;
    for (let i = 0; i < 6; i++) {
      const sx = pr.x + 60 + ((pr.w - 120) * i) / 5;
      const sy = pr.y + pr.h * (i % 2 === 0 ? 0.35 : 0.68);
      this.burstParticles(sx, sy, 'p_spark', 10);
    }
    this.spawnFloatingText(
      pr.x + pr.w / 2,
      pr.y + pr.h * 0.5,
      'KONAKLAMA PLAZASI AÇILDI!',
      '#fde047',
      { pill: true, pillColor: 0x22c55e, fontSize: '16px' }
    );
  }

  private updateStockWarningBadges(): void {
    if (!this.layout || this.stockWarningPills.length === 0) return;
    const god = isGodMode(this.state);
    const supplies = this.state.supplies;
    for (const pill of this.stockWarningPills) {
      if (god || !supplies) {
        pill.container.setVisible(false);
        continue;
      }
      const unlocked =
        pill.supplyId === 'marketStock'
          ? (this.state.facilities.market ?? 0) >= 1
          : pill.supplyId === 'cafeStock'
            ? (this.state.facilities.highwayCafe ?? 0) >= 1
            : Boolean(this.state.eastWingUnlocked) && (this.state.hospitality?.diner ?? 0) >= 1;
      const level = supplies[pill.supplyId] ?? 100;
      if (!unlocked || level >= 15) {
        pill.container.setVisible(false);
        continue;
      }
      const empty = level <= 0.01;
      pill.container.setVisible(true);
      pill.text.setText(empty ? 'STOK BİTTİ' : 'STOK AZ');
      pill.bg.setFillStyle(empty ? 0x7f1d1d : 0x78350f, 0.94);
      pill.bg.setStrokeStyle(1.3, empty ? 0xef4444 : 0xf59e0b, 0.95);
    }
  }

  private createFacilities(): void {
    const L = this.layout;
    for (const plot of L.facilityPlots) {
      const isEv = plot.id === 'evCharger';
      // Uniform aspect-preserving scale for front facilities; wide fit for relocated Rear EV pad
      const baseScale = isEv
        ? Math.min(L.rearEvRect.w / REAR_EV_TEX_W, L.rearEvRect.h / REAR_EV_TEX_H)
        : Math.min((plot.w + 4) / FACILITY_TEX_W, (plot.h + 10) / FACILITY_TEX_H);

      const sprite = this.add
        .image(plot.x, plot.y, isEv ? 'rear_locked_pad' : 'fac_locked')
        .setScale(isEv ? L.rearEvRect.h / REAR_FAC_TEX_H : baseScale)
        .setDepth(6)
        .setVisible(!isEv || Boolean(this.state.rearLandUnlocked));

      // Practical nighttime interior/window/signage glow overlay (drawn above ambient night tint at depth 28.45)
      const nightOverlay = this.add
        .image(plot.x, plot.y, isEv ? 'rear_ev_l1_night' : 'fac_market_night')
        .setScale(isEv ? L.rearEvRect.w / REAR_EV_TEX_W : baseScale, isEv ? L.rearEvRect.h / REAR_EV_TEX_H : baseScale)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setVisible(false)
        .setDepth(28.45);

      const glow = this.add
        .image(plot.x, plot.y + plot.h * 0.34, 'p_glow')
        .setScale(isEv ? 2.4 : 1.3, 0.58)
        .setTint(0xfff0c8)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setVisible(!isEv || Boolean(this.state.rearLandUnlocked))
        .setDepth(28.4);

      const badgeY = plot.bounds.y - 12;
      const badgeW = isEv ? 186 : Math.min(plot.w + 14, 162);
      const levelBadgeBg = this.add
        .rectangle(plot.x, badgeY, badgeW, 26, 0x0b1220, 0.94)
        .setStrokeStyle(1.5, 0x64748b, 1)
        .setVisible(!isEv || Boolean(this.state.rearLandUnlocked))
        .setDepth(8);

      const levelText = this.add
        .text(plot.x, badgeY, plot.label, {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '15px',
          fontStyle: '800',
          color: '#f8fafc',
          strokeThickness: 0,
          resolution: this.getTextResolution(),
        })
        .setOrigin(0.5)
        .setVisible(!isEv || Boolean(this.state.rearLandUnlocked))
        .setDepth(9);

      let shopperBadgeBg: Phaser.GameObjects.Rectangle | undefined;
      let shopperBadgeText: Phaser.GameObjects.Text | undefined;
      if (plot.id === 'market' || plot.id === 'highwayCafe') {
        const pillEdgeX = plot.x + badgeW * 0.5 - 6;
        shopperBadgeBg = this.add
          .rectangle(pillEdgeX, badgeY, 20, 18, 0x10b981, 0.98)
          .setStrokeStyle(1.4, 0x0b1220, 1)
          .setVisible(false)
          .setDepth(9.5);
        shopperBadgeText = this.add
          .text(pillEdgeX, badgeY, '0', {
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSize: '12px',
            fontStyle: '800',
            color: '#ffffff',
            strokeThickness: 0,
            resolution: this.getTextResolution(),
          })
          .setOrigin(0.5)
          .setVisible(false)
          .setDepth(9.6);
      }

      const shortcutZone = this.addFocusShortcutZone(
        plot.x,
        plot.y,
        plot.w,
        plot.h,
        10,
        'facilities',
        `[data-card-id="facility-${plot.id}"]`,
        plot.id,
        isEv ? { openRearLand: true } : undefined
      );
      if (isEv && !this.state.rearLandUnlocked) {
        shortcutZone.disableInteractive();
      }

      this.facilities.set(plot.id, {
        id: plot.id,
        sprite,
        nightOverlay,
        levelBadgeBg,
        levelText,
        shopperBadgeBg,
        shopperBadgeText,
        glow,
        shortcutZone,
        baseScale,
        unlocked: false,
        level: 0,
      });
    }

    // Service overlay graphics rendered strictly ABOVE cars & pumps (11..19.5), below badges (21.5..26.5)
    this.carWashBrushGfx = this.add.graphics().setDepth(20.2);
    this.serviceEffectGfx = this.add.graphics().setDepth(20.4);
  }

  private createPumpsAndCanopy(): void {
    const L = this.layout;
    const pumpDispW = PUMP_HORIZ_TEX_W * PUMP_HORIZ_SCALE;
    const pumpDispH = PUMP_HORIZ_TEX_H * PUMP_HORIZ_SCALE;

    // Realistic Underground Fuel Tank Pad (with pixel-accurate hatch coordinates for hoses & badges)
    const tankPadScale = TANK_PAD_DISPLAY_SCALE;
    const tankPadX = Math.max(L.forecourtBounds.x + 45, L.tankHatchX + 12);
    const tankPadY = L.tankHatchY;
    this.tankHatchWorldX = tankPadX;
    this.tankHatchWorldYs = {
      benzin: tankPadY - 60 * tankPadScale,
      dizel: tankPadY,
      lpg: tankPadY + 60 * tankPadScale,
    };
    this.tankPadSprite = this.add
      .image(tankPadX, tankPadY, 'prop_tank_pad')
      .setScale(tankPadScale)
      .setDepth(5);
    this.tankPadNightOverlay = this.add
      .image(tankPadX, tankPadY, 'prop_tank_pad_night')
      .setScale(tankPadScale)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.45);

    // Dynamic 4–6 Vertically Stacked Horizontal Dual-Side Fuel Dispenser Islands
    const dualUnlocked = isDualSideFuelingUnlocked(this.state);
    for (const bay of L.pumpBays) {
      const pumpDepth = this.getYSortDepth(bay.pumpY + 4);
      const sprite = this.add
        .image(bay.pumpX, bay.pumpY, 'prop_pump_horiz_locked')
        .setScale(PUMP_HORIZ_SCALE)
        .setDepth(pumpDepth);
      const nightOverlay = this.add
        .image(bay.pumpX, bay.pumpY, 'prop_pump_horiz_active_night')
        .setScale(PUMP_HORIZ_SCALE)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(28.45);
      const downlight = this.add
        .image(bay.pumpX, bay.pumpY, 'p_glow')
        .setScale(1.45, 0.72)
        .setTint(0xffe8b6)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(3.2);

      const repairBadge = this.add
        .image(bay.pumpX, bay.pumpY - 14, 'repair_badge')
        .setScale(0.52)
        .setVisible(false)
        .setDepth(32);

      const repairBarBg = this.add
        .rectangle(bay.pumpX, bay.pumpY - 34, 42, 6, 0x0f172a, 0.92)
        .setVisible(false)
        .setDepth(32);
      const repairBarFill = this.add
        .rectangle(bay.pumpX - 20, bay.pumpY - 34, 0, 4, 0x22c55e, 1)
        .setOrigin(0, 0.5)
        .setVisible(false)
        .setDepth(33);

      // Color-blind safe geometric fuel markers (B circle, D square, L diamond) on horizontal pump island
      const cbB = this.add.image(-13, 0, 'fuel_badge_cb_benzin').setScale(0.32);
      const cbD = this.add.image(0, 0, 'fuel_badge_cb_dizel').setScale(0.32);
      const cbL = this.add.image(13, 0, 'fuel_badge_cb_lpg').setScale(0.32);
      const cbFuelStrip = this.add
        .container(bay.pumpX, bay.pumpY, [cbB, cbD, cbL])
        .setDepth(23)
        .setVisible(false);

      // Subtle matte lock indicator on Side B (Bottom) until dualSideFueling investment is unlocked
      const lockPillBg = this.add
        .rectangle(0, 0, 122, 22, 0x0b1220, 0.92)
        .setStrokeStyle(1.2, 0x94a3b8, 0.9);
      const lockPillText = this.add
        .text(0, 0, '2. TARAF KİLİTLİ', {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '12px',
          fontStyle: '800',
          color: '#f8fafc',
          strokeThickness: 0,
          letterSpacing: 0.4,
          resolution: this.getTextResolution(),
        })
        .setOrigin(0.5);
      const sideBLockBadge = this.add
        .container(bay.stopX, bay.laneBottomY, [lockPillBg, lockPillText])
        .setDepth(10.8)
        .setVisible(bay.index === 0 && !dualUnlocked);

      // Generous interactive hitZone covering full horizontal island + both A & B lanes
      const hitZone = this.add
        .zone(
          bay.pumpX,
          bay.pumpY,
          Math.max(124, Math.round(pumpDispW + 10)),
          Math.max(80, Math.round(pumpDispH + 48))
        )
        .setInteractive({ useHandCursor: true })
        .setDepth(34);

      const brandTrim = this.add
        .rectangle(bay.pumpX, bay.pumpY - 10.5, 64, 2.8, 0xdc2626, 0.92)
        .setDepth(pumpDepth + 0.03)
        .setVisible(false);

      const entity: PumpEntity = {
        index: bay.index,
        sprite,
        nightOverlay,
        brandTrim,
        hitZone,
        repairBadge,
        repairBarBg,
        repairBarFill,
        downlight,
        cbFuelStrip,
        sideBLockBadge,
        unlocked: bay.index === 0,
        broken: false,
        repairProgress: 0,
        brokenSinceSec: 0,
        smokeTimer: 0,
        reservedTopVehicleId: null,
        reservedBottomVehicleId: null,
      };

      hitZone.on('station:tap', (pointer: Phaser.Input.Pointer) => this.handleBayTap(entity, pointer));
      this.pumps.push(entity);
    }

    // Dedicated TIR Fast Diesel Bay (Tier 3–4)
    if (L.tirBay) {
      const tir = L.tirBay;
      const tirUnlocked = isHeavyTruckBayUnlocked(this.state);
      const tirDispW = TIR_BAY_TEX_W * TIR_BAY_SCALE;
      const tirDispH = TIR_BAY_TEX_H * TIR_BAY_SCALE;

      this.tirBaySprite = this.add
        .image(tir.dispenserX, tir.dispenserY, 'prop_tir_bay')
        .setScale(TIR_BAY_SCALE)
        .setAlpha(tirUnlocked ? 1.0 : 0.45)
        .setDepth(this.getYSortDepth(tir.dispenserY + 4));
      this.tirBayNightOverlay = this.add
        .image(tir.dispenserX, tir.dispenserY, 'prop_tir_bay_night')
        .setScale(TIR_BAY_SCALE)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(28.45);
      this.tirBayDownlight = this.add
        .image(tir.dispenserX, tir.laneY - 8, 'p_glow')
        .setScale(1.65, 0.8)
        .setTint(0xffe8b6)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(3.2);

      const lockBg = this.add
        .rectangle(0, 0, 210, 26, 0x0b1220, 0.92)
        .setStrokeStyle(1.5, 0xf59e0b, 0.95);
      const lockTxt = this.add
        .text(0, 0, 'TIR HIZLI DİZEL • KİLİTLİ', {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '13px',
          fontStyle: '800',
          color: '#fde68a',
          strokeThickness: 0,
          letterSpacing: 0.5,
          resolution: this.getTextResolution(),
        })
        .setOrigin(0.5);
      this.tirBayLockBanner = this.add
        .container(tir.stopX, tir.laneY, [lockBg, lockTxt])
        .setDepth(10.8)
        .setVisible(!tirUnlocked);

      const tirZoneY = Math.round((tir.dispenserY + tir.laneY) / 2);
      this.tirBayShortcutZone = this.add
        .zone(tir.stopX, tirZoneY, Math.max(152, Math.round(tirDispW + 18)), Math.max(66, Math.round(tirDispH + 34)))
        .setInteractive({ useHandCursor: true })
        .setDepth(34);
      this.tirBayShortcutZone.on('station:tap', () => {
        soundEngine.unlock();
        if (!this.state.started) return;
        const tirCar = this.vehicles.find((v) => v.isTirBay && v.stage === 'fueling');
        if (tirCar) {
          this.tapFuelingVehicle(tirCar);
          return;
        }
        if (!isHeavyTruckBayUnlocked(this.state)) {
          soundEngine.playUiClick();
          this.bus.emit('scene:focusUpgrade', {
            tab: 'station',
            selector: '[data-card-id="investment-heavyTruckBay"]',
          });
        }
      });
    }

    // Color-blind safe geometric tank hatch overlays (B circle, D square, L diamond)
    this.tankHatchCbGroup = this.add.container(0, 0).setDepth(14).setVisible(false);
    for (const ft of FUEL_TYPE_LIST) {
      const badge = this.add
        .image(this.tankHatchWorldX, this.tankHatchWorldYs[ft], `fuel_badge_cb_${ft}`)
        .setScale(0.58);
      this.tankHatchCbGroup.add(badge);
    }

    // Clean open forecourt pad & lane dividers (drawn on ground below pumps & vehicles)
    this.canopyGfx = this.add.graphics().setDepth(2.5);
    const { x, y, w, h } = L.canopyRect;
    const hasPrestige = (this.state.investments?.prestigeCanopy ?? 0) > 0;
    this.renderedPrestigeCanopy = hasPrestige;
    this.drawCanopyFascia(getBiomeByIndex(this.state.branchIndex));

    this.solarGroup = this.add.container(0, 0).setDepth(26);

    // Subtle Staff Break ("Mola") indicator near station building sidewalk (no emoji)
    this.staffRestBanner = this.add.container(L.tankerLaneX + 24, L.walkwayY - 14).setDepth(26).setVisible(false);
    const restBg = this.add
      .rectangle(0, 0, 72, 22, 0x0b1220, 0.94)
      .setStrokeStyle(1.4, 0xf59e0b, 0.95);
    const restTxt = this.add
      .text(0, 0, 'MOLA', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: '800',
        color: '#fde68a',
        strokeThickness: 0,
        letterSpacing: 0.8,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    this.staffRestBanner.add([restBg, restTxt]);

    // Low / Empty Fuel Alert Banner
    this.lowFuelBanner = this.add.container(x + w / 2, y + h / 2).setDepth(35).setVisible(false);
    const lfBg = this.add
      .rectangle(0, 0, 304, 40, 0xdc2626, 0.96)
      .setStrokeStyle(2, 0xffffff, 0.9);
    this.lowFuelBannerText = this.add
      .text(0, 0, 'DÜŞÜK YAKIT • TANKER ÇAĞIR', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: '800',
        color: '#ffffff',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    this.lowFuelBanner.add([lfBg, this.lowFuelBannerText]);
  }

  private createRoadsideSigns(): void {
    const L = this.layout;
    // 1. Bottom-Left Standing 3D Dual-Panel Totem (Station Name + Live Fuel Prices)
    const totemDepth = this.getYSortDepth(L.totemPos.y);
    this.totemSprite = this.add
      .image(L.totemPos.x, L.totemPos.y, 'prop_totem_day')
      .setScale(TOTEM_DISPLAY_SCALE)
      .setDepth(totemDepth);
    this.totemNightOverlay = this.add
      .image(L.totemPos.x, L.totemPos.y, 'prop_totem_night')
      .setScale(TOTEM_DISPLAY_SCALE)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.45);

    this.totemBrandHeader = this.add
      .rectangle(L.totemPos.x, L.totemPos.y - 28.8, 110, 27, 0xb91c1c, 0)
      .setDepth(totemDepth + 0.04);

    this.totemBrandDropGfx = this.add.graphics().setDepth(totemDepth + 0.06).setVisible(false);
    const dropCx = L.totemPos.x - 44;
    const dropCy = L.totemPos.y - 28.8;
    this.totemBrandDropGfx.lineStyle(1, 0xffffff, 0.36);
    this.totemBrandDropGfx.strokeCircle(dropCx, dropCy, 6.6);
    this.totemBrandDropGfx.fillStyle(0xffffff, 0.96);
    this.totemBrandDropGfx.fillTriangle(
      dropCx,
      dropCy - 4.7,
      dropCx - 3.3,
      dropCy + 1.3,
      dropCx + 3.3,
      dropCy + 1.3
    );
    this.totemBrandDropGfx.fillCircle(dropCx, dropCy + 1.7, 3.3);

    this.totemNameText = this.add
      .text(L.totemPos.x + 10, L.totemPos.y - 28.8, this.state.stationName.toLocaleUpperCase('tr-TR'), {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: '800',
        color: '#ffffff',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(totemDepth + 0.08);

    const makeFuelLine = (yOff: number, color: string) =>
      this.add
        .text(L.totemPos.x + 6, L.totemPos.y + yOff, '', {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '12.5px',
          fontStyle: '800',
          color,
          strokeThickness: 0,
          resolution: this.getTextResolution(),
        })
        .setOrigin(0.5)
        .setDepth(totemDepth + 0.08);

    this.totemFuelTexts = {
      benzin: makeFuelLine(-2.6, '#86efac'),
      dizel: makeFuelLine(13.0, '#fcd34d'),
      lpg: makeFuelLine(28.6, '#7dd3fc'),
    };

    // 2. Bottom-Right Standing 3D Welcome Sign ("KONFORLU PETROL OFİSİ", natural matte day / subtle night)
    const comfortDepth = this.getYSortDepth(L.ledSignPos.y);
    this.comfortSignSprite = this.add
      .image(L.ledSignPos.x, L.ledSignPos.y, 'prop_comfort_sign_day')
      .setScale(COMFORT_SIGN_SCALE)
      .setDepth(comfortDepth);
    this.comfortSignNightOverlay = this.add
      .image(L.ledSignPos.x, L.ledSignPos.y, 'prop_comfort_sign_night')
      .setScale(COMFORT_SIGN_SCALE)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.45);
    this.comfortSignBrandTrim = this.add
      .rectangle(L.ledSignPos.x, L.ledSignPos.y - 14.5, 86, 3, 0xdc2626, 0.94)
      .setDepth(comfortDepth + 0.04);

    this.ledBillboardText = this.add
      .text(L.ledSignPos.x, L.ledSignPos.y - 2, 'KONFORLU\nPETROL OFİSİ', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '9.5px',
        fontStyle: '800',
        color: '#f8fafc',
        strokeThickness: 0,
        align: 'center',
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(comfortDepth + 0.08);

    this.ledSignLevelText = this.add
      .text(L.ledSignPos.x, L.ledSignPos.y + 17, '', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '10.5px',
        fontStyle: '800',
        color: '#fde68a',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(comfortDepth + 0.08)
      .setVisible(false);

    // 3. Right-Side Otopark Visuals (L.parkingAreaRect & L.parkingSlots)
    const pRect = L.parkingAreaRect;
    this.parkingOverlayGfx = this.add.graphics().setDepth(4.5);

    const pLockBg = this.add
      .rectangle(0, 0, Math.min(pRect.w + 14, 108), 40, 0x0b1220, 0.92)
      .setStrokeStyle(1.4, 0x94a3b8, 0.9);
    const pLockTxt = this.add
      .text(0, 0, 'OTOPARK\nKİLİTLİ', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '11.5px',
        fontStyle: '800',
        color: '#f8fafc',
        strokeThickness: 0,
        align: 'center',
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    this.parkingLockedPill = this.add
      .container(pRect.x + pRect.w * 0.5, pRect.y + pRect.h * 0.5, [pLockBg, pLockTxt])
      .setDepth(10.8);

    this.parkingHeaderBg = this.add
      .rectangle(pRect.x + pRect.w * 0.5, pRect.y - 11, Math.min(pRect.w + 14, 108), 22, 0x0b1220, 0.94)
      .setStrokeStyle(1.2, 0x94a3b8, 0.85)
      .setDepth(21.8)
      .setVisible(false);
    this.parkingHeaderText = this.add
      .text(pRect.x + pRect.w * 0.5, pRect.y - 11, 'OTOPARK 0/2', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '11.5px',
        fontStyle: '800',
        color: '#f8fafc',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5)
      .setDepth(21.9)
      .setVisible(false);

    // Realistic dark-navy & crimson/gold valet podium badge near lot entrance (shown when state.staff.valet > 0)
    const valetStand = this.add
      .rectangle(0, 0, 16, 16, 0x1e293b, 0.96)
      .setStrokeStyle(1.6, 0xdc2626, 0.95);
    const valetAccent = this.add.rectangle(0, -6.5, 12, 1.5, 0xeab308, 0.92);
    const valetLetter = this.add
      .text(0, 0.5, 'V', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '9.5px',
        fontStyle: '800',
        color: '#f8fafc',
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    this.valetMarkerGroup = this.add
      .container(pRect.x - 4, pRect.y + 12, [valetStand, valetAccent, valetLetter])
      .setDepth(this.getYSortDepth(pRect.y + 12))
      .setVisible(false);

    // 4. Standing 2.5D Hava & Su İstasyonu (L.airWaterPos)
    const airWaterUnlocked = (this.state.upgrades.airWater ?? 0) >= 1;
    this.airWaterUnlocked = airWaterUnlocked;
    this.airWaterSprite = this.add
      .image(
        L.airWaterPos.x,
        L.airWaterPos.y,
        airWaterUnlocked ? 'prop_air_water_day' : 'prop_air_water_locked'
      )
      .setScale(AIR_WATER_SCALE)
      .setDepth(this.getYSortDepth(L.airWaterPos.y));
    this.airWaterNightOverlay = this.add
      .image(L.airWaterPos.x, L.airWaterPos.y, 'prop_air_water_night')
      .setScale(AIR_WATER_SCALE)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.45);

    // Direct stage shortcut zones (kept strictly below oil spills=33, bays=34, vehicles=35)
    this.staticShortcutZones.push(
      this.addFocusShortcutZone(
        this.tankHatchWorldX,
        L.tankHatchY,
        Math.round(TANK_PAD_TEX_W * TANK_PAD_DISPLAY_SCALE),
        Math.round(TANK_PAD_TEX_H * TANK_PAD_DISPLAY_SCALE),
        10,
        'station',
        '#fuel-market-section'
      ),
      this.addFocusShortcutZone(
        L.totemPos.x,
        L.totemPos.y,
        Math.round(TOTEM_TEX_W * TOTEM_DISPLAY_SCALE),
        Math.round(TOTEM_TEX_H * TOTEM_DISPLAY_SCALE),
        19.5,
        'station',
        '#policy-section'
      ),
      this.addFocusShortcutZone(
        L.ledSignPos.x,
        L.ledSignPos.y,
        Math.round(COMFORT_SIGN_TEX_W * COMFORT_SIGN_SCALE),
        Math.round(COMFORT_SIGN_TEX_H * COMFORT_SIGN_SCALE),
        19.5,
        'staff',
        '[data-card-id="staff-ledSign"]'
      ),
      this.addFocusShortcutZone(
        pRect.x + pRect.w * 0.5,
        pRect.y + pRect.h * 0.5,
        pRect.w,
        pRect.h,
        10,
        'station',
        '[data-card-id="upgrade-parkingLot"]'
      ),
      this.addFocusShortcutZone(
        L.airWaterPos.x,
        L.airWaterPos.y,
        Math.max(64, Math.round(AIR_WATER_TEX_W * AIR_WATER_SCALE)),
        Math.max(54, Math.round(AIR_WATER_TEX_H * AIR_WATER_SCALE)),
        19.5,
        'facilities',
        '[data-card-id="upgrade-airWater"]'
      )
    );

    this.updateTotemSign();
    this.updateLedBillboard();
    this.updateAirWaterVisuals(false);
    this.updateParkingVisuals();
    this.applyBrandColorTheme();
  }

  private createTanker(): void {
    const startY = this.layout?.highwayEastY ?? 568;
    const headlight = this.add
      .image(-200, startY, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.75, 0.65)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setVisible(false)
      .setDepth(29);

    const sprite = this.add
      .image(-200, startY, 'tanker_truck')
      .setScale(0.46)
      .setVisible(false)
      .setDepth(this.getYSortDepth(startY));

    this.tanker = {
      sprite,
      headlight,
      stage: 'idle',
      target: 'all',
      deliveries: {},
      path: { points: [], cumDist: [], totalLength: 0 },
      dist: 0,
      waitTimer: 0,
      litersToDeliver: 0,
      refillElapsed: 0,
      refillDuration: 2.6,
      x: -200,
      y: startY,
      angle: 0,
    };
  }

  private createDynamicLayers(): void {
    // Wet asphalt sheen strictly above asphalt (0) & below downlights (4) / Y-sorted diorama (11..19.5)
    this.reflectionGfx = this.add.graphics().setDepth(3).setVisible(false);

    // Dynamic fuel hoses, tanker transfer hoses, tire pulse, EV charge arcs (above cars/pumps, below badges)
    this.dynamicGfx = this.add.graphics().setDepth(20.6);

    // Subtle warm golden Overdrive forecourt accent lines on ground (depth 3.5)
    this.overdriveGfx = this.add.graphics().setDepth(3.5).setVisible(false);

    // Day/Night ambient tint overlay (hidden in daylight to avoid GPU overdraw)
    this.ambientOverlay = this.add
      .rectangle(0, 0, 1, 1, 0x050b1d, 0)
      .setVisible(false)
      .setDepth(28);

    // Rain overlay strictly above ambient tint (28) and night glow overlays (28.45)
    this.rainGfx = this.add.graphics().setDepth(29.2);
  }

  private initRainPool(): void {
    this.rainDrops = [];
    for (let i = 0; i < 95; i++) {
      this.rainDrops.push({
        x: Math.random(),
        y: Math.random(),
        len: 12 + Math.random() * 14,
        speed: 440 + Math.random() * 210,
      });
    }
    this.snowFlakes = [];
    for (let i = 0; i < 68; i++) {
      this.snowFlakes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.4 + Math.random() * 1.4,
        speedY: 28 + Math.random() * 24,
        driftAmp: 10 + Math.random() * 14,
        driftPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private seedAmbientTraffic(): void {
    for (let i = 0; i < 3; i++) {
      this.spawnAmbientCar(-1, 140 + i * 260);
    }
  }

  private spawnAmbientCar(dir: 1 | -1, startX?: number): void {
    const L = this.layout;
    const textures = [
      'car_sedan_0',
      'car_sedan_1',
      'car_sedan_2',
      'car_sedan_3',
      'car_hatch_0',
      'car_hatch_1',
      'veh_retro_sedan',
      'veh_pickup',
      'veh_shuttle',
      'veh_reefer',
      'veh_armored',
      'car_suv_0',
      'car_suv_1',
      'car_minibus_0',
      'car_ev_0',
      'car_ev_1',
      'car_taxi',
      'car_van',
      'veh_motorcycle',
      'moto_scooter',
      'moto_cruiser',
      'moto_adventure',
      'moto_ev',
      'heavy_dump_truck',
      'heavy_concrete_mixer',
      'heavy_lowbed',
      'heavy_fire_truck',
      'car_truck',
      'car_bus',
    ];
    const f=flow(this.state.dayTimeHours);
    const weights=textures.map(k=>vehicleLength(k)>=75?f.heavy:/shuttle|van/.test(k)?f.shuttle:/suv/.test(k)?f.family:1);
    let roll=Math.random()*weights.reduce((a,b)=>a+b,0);
    const key = textures[Math.max(0,weights.findIndex(w=>(roll-=w)<0))];
    const y = dir === -1 ? L.highwayWestY : L.highwayEastY;
    const { left, width } = this.visibleWorld;
    const x = startX ?? (dir === -1 ? Math.max(left + width, L.worldW) + 130 : Math.min(left, 0) - 130);
    const isHeavy = isV23HeavyKey(key) || key === 'car_truck' || key === 'car_bus';
    const isMoto = isV23MotoKey(key) || key === 'veh_motorcycle';
    const speed = isHeavy ? 96 + Math.random() * 44 : isMoto ? 148 + Math.random() * 64 : 125 + Math.random() * 70;

    for (const c of this.ambientCars) {
      if (c.dir === dir && Math.abs(c.x - x) < (isHeavy ? 160 : 120)) return;
    }

    const headlight = this.add
      .image(x, y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(isHeavy ? 0.72 : 0.62, 0.52)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(10.6);

    const scale = isHeavy ? 0.42 : isMoto ? 0.41 : key === 'car_van' ? 0.44 : 0.45;
    const sprite = this.add
      .image(x, y, key)
      .setScale(scale)
      .setDepth(this.getYSortDepth(y));

    this.applyVehicle25DPose(sprite, dir === 1 ? 0 : Math.PI, undefined, undefined, headlight, isHeavy ? 64 : 50);

    this.ambientCars.push({ sprite, headlight, x, y, dir, speed });
  }

  private updatePumpVisuals(animateNew = false): void {
    const dualUnlocked = isDualSideFuelingUnlocked(this.state);
    for (const p of this.pumps) {
      const isHidden = this.hiddenForReveal.has(`pump:${p.index}`);
      const shouldBeUnlocked = p.index < this.state.upgrades.pumps && !isHidden;
      if (isHidden) {
        this.tweens.killTweensOf(p.sprite);
      }
      if (shouldBeUnlocked && !p.unlocked) {
        p.unlocked = true;
        p.sprite.setTexture('prop_pump_horiz_active').setScale(PUMP_HORIZ_SCALE);
        if (animateNew) {
          this.burstParticles(p.sprite.x, p.sprite.y, 'p_spark', 12);
          this.popObject(p.sprite, PUMP_HORIZ_SCALE, PUMP_HORIZ_SCALE);
        }
      } else {
        p.unlocked = shouldBeUnlocked;
        p.sprite
          .setTexture(shouldBeUnlocked ? 'prop_pump_horiz_active' : 'prop_pump_horiz_locked')
          .setScale(PUMP_HORIZ_SCALE);
      }
      if (!p.unlocked) {
        p.nightOverlay.setAlpha(0);
      }
      p.brandTrim.setVisible(p.unlocked);
      p.cbFuelStrip.setVisible(this.state.settings.colorBlindSafe && p.unlocked);
      p.sideBLockBadge.setVisible(p.unlocked && !dualUnlocked);
    }
  }

  private getFacilityLevelScale(baseScale: number, level: number): number {
    if (level <= 0) return baseScale;
    const factors = [0.82, 0.86, 0.90, 0.94, 0.97, 1.00, 1.03, 1.06];
    const idx = Math.max(0, Math.min(factors.length - 1, Math.floor(level) - 1));
    return baseScale * factors[idx];
  }

  private getFittedFacilityBaySlot(
    facility: ServiceFacilityKind,
    serviceSlot: number
  ): { x: number; y: number; carScale: number; texScale: number; pedestalY: number; bayW: number; laneW: number; bayH: number } {
    const L = this.layout;

    // Relocated Rear Land side-by-side EV Fast Charger stalls (5 stalls inside L.rearEvRect)
    if (facility === 'evCharger') {
      const evSlots = L.facilityServiceSlots.evSlots;
      const idx = Math.max(0, Math.min(evSlots.length - 1, serviceSlot));
      const slot = evSlots[idx] ?? {
        x: L.rearEvRect.x + L.rearEvRect.w * 0.5,
        y: L.rearEvRect.y + L.rearEvRect.h * 0.62,
      };
      const laneW = L.rearEvRect.w / Math.max(1, evSlots.length);
      const bayH = L.rearEvRect.h * 0.72;
      const carScale = Phaser.Math.Clamp(Math.min(0.36, (laneW - 8) / 116, (bayH - 4) / 68), 0.26, 0.36);
      return {
        x: slot.x,
        y: slot.y,
        carScale,
        texScale: L.rearEvRect.w / REAR_EV_TEX_W,
        pedestalY: L.rearEvRect.y + 24,
        bayW: L.rearEvRect.w,
        laneW,
        bayH,
      };
    }

    const vis = this.facilities.get(facility);
    const plot = L.facilityPlots.find((p) => p.id === facility);
    const expDef = getStationExpansionDef(this.state.stationExpansion);
    const baseSlots =
      facility === 'carWash'
        ? L.facilityServiceSlots.carWash
        : L.facilityServiceSlots.tireService;
    const rawSlotCount =
      facility === 'carWash'
        ? expDef.carWashSlotCount
        : expDef.tireSlotCount;
    const slotCount = Math.max(1, Math.min(baseSlots.length, rawSlotCount));
    const idx = Math.max(0, Math.min(slotCount - 1, serviceSlot));

    if (!vis || !plot) {
      const fallback = baseSlots[idx] ?? { x: 0, y: 0 };
      return {
        x: fallback.x,
        y: fallback.y,
        carScale: 0.36,
        texScale: 0.3,
        pedestalY: fallback.y - 24,
        bayW: 60,
        laneW: 30,
        bayH: 38,
      };
    }

    const level = Math.max(1, vis.level || this.state.facilities[facility] || 1);
    const texScale = this.getFacilityLevelScale(vis.baseScale, level);

    let bayHalfTexW = 104;
    let bayTexY = 196;
    let bayTexH = 140;
    let pedestalTexY = 110;
    if (facility === 'tireService') {
      bayHalfTexW = 106;
      bayTexY = 198;
      bayTexH = 128;
      pedestalTexY = 112;
    }

    const bayW = bayHalfTexW * 2 * texScale;
    const bayH = bayTexH * texScale;
    const bayCenterY = plot.y + (bayTexY - FACILITY_TEX_H * 0.5) * texScale;
    const pedestalY = plot.y + (pedestalTexY - FACILITY_TEX_H * 0.5) * texScale;

    const laneW = bayW / slotCount;
    const x = slotCount === 1 ? plot.x : plot.x - bayW * 0.5 + laneW * (idx + 0.5);

    const maxByWidth = (laneW - 4) / 116;
    const maxByHeight = (bayH - 4) / 68;
    const carScale = Phaser.Math.Clamp(Math.min(0.42, maxByWidth, maxByHeight), 0.24, 0.42);

    return { x, y: bayCenterY, carScale, texScale, pedestalY, bayW, laneW, bayH };
  }

  private updateFacilityVisuals(animateNew = false, justBoughtFacility?: FacilityId): void {
    if (!this.layout) return;
    const L = this.layout;
    const rearOpen = Boolean(this.state.rearLandUnlocked);

    for (const plot of L.facilityPlots) {
      const vis = this.facilities.get(plot.id);
      if (!vis) continue;
      const isEv = plot.id === 'evCharger';
      const revealKey = `facility:${plot.id}`;
      const isHidden = this.hiddenForReveal.has(revealKey);
      const rawLvl = this.state.facilities[plot.id];
      const lvl = isHidden
        ? (this.hiddenRevealPrevLevel.get(revealKey) ?? Math.max(0, rawLvl - 1))
        : rawLvl;
      const wasUnlocked = vis.unlocked;

      if (isHidden) {
        this.tweens.killTweensOf(vis.sprite);
        this.tweens.killTweensOf(vis.nightOverlay);
      }

      if (isEv) {
        vis.level = lvl;
        vis.unlocked = rearOpen && lvl > 0;
        vis.sprite.setVisible(rearOpen);
        vis.glow.setVisible(rearOpen);
        vis.levelBadgeBg.setVisible(rearOpen);
        vis.levelText.setVisible(rearOpen);
        if (rearOpen) {
          vis.shortcutZone.setInteractive({ useHandCursor: true });
        } else {
          vis.shortcutZone.disableInteractive();
          vis.nightOverlay.setVisible(false).setAlpha(0);
          vis.glow.setAlpha(0);
          continue;
        }

        if (lvl > 0) {
          const evTier = Math.max(1, Math.min(5, Math.ceil((lvl * 5) / 8)));
          const { dayKey, nightKey } = ensureRearEvTexture(this, evTier);
          const evScaleX = L.rearEvRect.w / REAR_EV_TEX_W;
          const evScaleY = L.rearEvRect.h / REAR_EV_TEX_H;
          vis.sprite.setTexture(dayKey).setScale(evScaleX, evScaleY);
          vis.nightOverlay.setTexture(nightKey).setScale(evScaleX, evScaleY).setVisible(true);

          if (animateNew && !isHidden && justBoughtFacility === 'evCharger') {
            this.popObject(vis.sprite, evScaleX, evScaleY);
            this.popObject(vis.nightOverlay, evScaleX, evScaleY);
            this.burstParticles(plot.x, plot.y, 'p_spark', wasUnlocked ? 10 : 18);
            if (!wasUnlocked) this.addTrauma(0.28);
          }
        } else {
          vis.sprite
            .setTexture('rear_locked_pad')
            .setScale(L.rearEvRect.h / REAR_FAC_TEX_H);
          vis.nightOverlay.setVisible(false).setAlpha(0);
          vis.glow.setAlpha(0);
        }

        this.setBadgeTitle(vis.levelText, isHidden ? 'Sürpriz!' : lvl > 0 ? `${plot.label} • Sv.${lvl}` : plot.label);
        vis.levelText.setColor(lvl > 0 ? '#ffffff' : '#cbd5e1');
        vis.levelBadgeBg.setStrokeStyle(1.5, lvl > 0 ? 0x22c55e : 0x64748b, 1);
        this.applyFacilityBadgeLayout(vis, plot);
        continue;
      }

      vis.level = lvl;
      vis.unlocked = lvl > 0;

      if (lvl > 0) {
        const { dayKey, nightKey } = ensureFacilityLevelTexture(this, plot.id, lvl);
        const targetScale = this.getFacilityLevelScale(vis.baseScale, lvl);
        vis.sprite.setTexture(dayKey).setScale(targetScale);
        vis.nightOverlay.setTexture(nightKey).setScale(targetScale).setVisible(true);

        // Keep any active drive-in vehicle synced cleanly to the upgraded building's bay geometry
        if (plot.id === 'carWash' || plot.id === 'tireService') {
          for (const fv of this.facilityVehicles) {
            if (fv.facility !== plot.id || fv.stage === 'exiting') continue;
            const fit = this.getFittedFacilityBaySlot(plot.id, fv.serviceSlot);
            const isVan = fv.texKey === 'car_van';
            fv.baseScale = isVan
              ? Phaser.Math.Clamp(Math.min(0.45, (fit.laneW - 4) / 72, (fit.bayH - 4) / 128), 0.22, 0.45)
              : fit.carScale;
            fv.sprite.setData('baseScaleX', fv.baseScale);
            fv.sprite.setData('baseScaleY', fv.baseScale);
            fv.bayY = fit.y;
            fv.pedestalY = fit.pedestalY;
            fv.bayW = fit.bayW;
            fv.laneW = fit.laneW;
            if (fv.stage === 'servicing') {
              fv.x = fit.x;
              fv.y = fit.y;
            } else if (fv.stage === 'entering') {
              fv.path = buildFacilityEntryPathForLayout(L, { x: fit.x, y: fit.y });
            }
          }
        }

        if (animateNew && !isHidden && justBoughtFacility === plot.id) {
          this.popObject(vis.sprite, targetScale, targetScale);
          this.popObject(vis.nightOverlay, targetScale, targetScale);
          this.burstParticles(plot.x, plot.y, 'p_spark', wasUnlocked ? 10 : 18);
          if (!wasUnlocked) this.addTrauma(0.28);
        }
      } else {
        vis.sprite.setTexture('fac_locked').setScale(vis.baseScale);
        vis.nightOverlay.setVisible(false).setAlpha(0);
        vis.shopperBadgeBg?.setVisible(false);
        vis.shopperBadgeText?.setVisible(false);
      }

      this.setBadgeTitle(vis.levelText, isHidden ? 'Sürpriz!' : lvl > 0 ? `${plot.label} • Sv.${lvl}` : plot.label);
      vis.levelText.setColor(lvl > 0 ? '#ffffff' : '#cbd5e1');
      vis.levelBadgeBg.setStrokeStyle(1.5, lvl > 0 ? 0x22c55e : 0x64748b, 1);
      this.applyFacilityBadgeLayout(vis, plot);
    }
  }

  private applyBrandColorTheme(): void {
    const theme = getBrandColorTheme(this.state.brandColor);
    const isCustomBrand = this.state.brandColor !== 'crimson';

    this.totemBrandHeader?.setFillStyle(theme.primaryNum, isCustomBrand ? 0.94 : 0);
    this.totemBrandDropGfx?.setVisible(isCustomBrand);
    this.comfortSignBrandTrim?.setFillStyle(theme.accentNum, 0.94);

    for (const p of this.pumps) {
      p.brandTrim.setFillStyle(theme.accentNum, 0.92);
      p.brandTrim.setVisible(p.unlocked);
    }
  }

  private syncAllVisualsFromState(animateNew: boolean, justBoughtFacility?: FacilityId): void {
    const L = this.layout;

    // 1. Sync Pumps (Horizontal Stacked Dual-Side)
    this.updatePumpVisuals(animateNew);

    // 1b. Sync Dedicated TIR Fast Diesel Bay (Tier 3–4)
    const tirUnlocked = isHeavyTruckBayUnlocked(this.state);
    if (this.tirBaySprite) {
      this.tirBaySprite.setAlpha(tirUnlocked ? 1.0 : 0.45);
    }
    if (this.tirBayLockBanner) {
      this.tirBayLockBanner.setVisible(!tirUnlocked);
    }
    if (!tirUnlocked) {
      this.tirBayNightOverlay?.setAlpha(0);
      this.tirBayDownlight?.setAlpha(0);
    }

    // 2. Sync Management Office, Rear Land, Hospitality Plaza, Facilities, Rear Solar & Rear Facilities
    this.updateOfficeVisuals(false);
    this.updateRearLandVisuals();
    this.updatePlazaVisuals();
    this.updateHospitalityVisuals(false);
    this.updateFacilityVisuals(animateNew, justBoughtFacility);
    this.updateRearSolarVisuals(false);
    this.updateRearFacilityVisuals(false);
    this.updateDecorSlotsVisuals(false);
    this.updateWayfindingSigns();
    this.renderedFestivalKey = '';
    this.updateFestivalDecor(this.getNightFactor());
    this.updateStockWarningBadges();

    // 3. Forecourt canopy solar panels removed (relocated to Rear Land Solar Farm)
    this.solarGroup.removeAll(true);
    this.solarGroup.setVisible(false);

    // Assign each hire a distinct stop along the canopy service strip.
    const targetCount = this.state.staff.attendant;
    const rosterAttendants = (this.state.staffRoster ?? []).filter((m) => m.role === 'attendant');
    const attHomeY = Math.round((L.upperExitY + L.canopyRect.y) / 2) + 2;
    const usableW = Math.max(180, L.canopyRect.w - 48);
    const stepX = Math.min(48, usableW / Math.max(1, Math.min(8, Math.max(4, targetCount))));
    while (this.attendants.length < targetCount) {
      const idx = this.attendants.length;
      const homeX = Math.round(L.canopyRect.x + 28 + (idx % 8) * stepX);
      const homeY = attHomeY + (idx%2?10:-7);
      const rosterLvl = rosterAttendants[idx]?.level ?? 1;
      const texKey = getStaffTextureKey('attendant', idx, rosterLvl);
      const sprite = this.add
        .image(homeX, homeY, texKey)
        .setOrigin(0.5, 0.84)
        .setScale(0.74)
        .setDepth(this.getYSortDepth(homeY));
      this.attendants.push({
        prop:this.add.graphics(),stop:idx,taskTime:0,cycle:idx,
        index: idx,
        sprite,
        x: homeX,
        y: homeY,
        homeX,
        homeY,
        assignedBay: null,
        bobPhase: idx * 1.4,
      });
    }
    while (this.attendants.length > targetCount) {
      const removed = this.attendants.pop();
      removed?.prop.destroy(); removed?.sprite.destroy();
    }
    for (let i = 0; i < this.attendants.length; i++) {
      const att = this.attendants[i];
      const rosterLvl = rosterAttendants[i]?.level ?? 1;
      const desiredKey = getStaffTextureKey('attendant', i, rosterLvl);
      if (att.sprite.texture.key !== desiredKey && this.textures.exists(desiredKey)) {
        att.sprite.setTexture(desiredKey);
      }
    }

    // 4b. Sync Visible In-Shop Uniformed Specialists (technician, detailer, barista)
    this.syncShopSpecialists();

    // 5. Sync Signs, Prestige Forecourt, Parking & Name
    const hasPrestige = (this.state.investments?.prestigeCanopy ?? 0) > 0;
    if (hasPrestige !== this.renderedPrestigeCanopy) {
      this.renderedPrestigeCanopy = hasPrestige;
      if (this.canopyGfx) {
        this.drawCanopyFascia(getBiomeByIndex(this.state.branchIndex));
      }
    }
    this.updateTotemSign();
    this.updateLedBillboard();
    this.updateParkingVisuals();
    this.updateAirWaterVisuals(animateNew);
    this.applyBrandColorTheme();
    this.updateBadgeScalesForZoom();
  }

  private updateTotemSign(): void {
    if (this.totemNameText) {
      const displayName = this.state.stationName.toLocaleUpperCase('tr-TR');
      this.totemNameText.setText(displayName).setScale(1, 1);
      if (this.totemNameText.width > 94) {
        this.totemNameText.setScale(94 / this.totemNameText.width, 1);
      }
    }

    if (this.totemFuelTexts) {
      for (const ft of FUEL_TYPE_LIST) {
        const price = getFuelRetailPrice(this.state, ft);
        this.totemFuelTexts[ft].setText(`${FUEL_TYPES[ft].short} ${formatOneDecimalPrice(price)}`);
      }
    }
  }

  private updateLedBillboard(): void {
    const lvl = this.state.staff.ledSign;
    if (this.ledBillboardText) {
      this.ledBillboardText.setText('KONFORLU\nPETROL OFİSİ');
    }
    if (this.ledSignLevelText) {
      if (lvl > 0) {
        this.ledSignLevelText.setText(`Sv.${lvl}`).setVisible(true);
      } else {
        this.ledSignLevelText.setVisible(false);
      }
    }
  }

  private getOccupiedParkingCount(): number {
    return this.occupiedParkingSlots.size;
  }

  private updateParkingVisuals(): void {
    if (!this.layout || !this.parkingOverlayGfx) return;
    const L = this.layout;
    const g = this.parkingOverlayGfx;
    g.clear();

    const isHidden = this.hiddenForReveal.has('parkingLot');
    const rawLvl = this.state.upgrades.parkingLot ?? 0;
    const lvl = isHidden
      ? (this.hiddenRevealPrevLevel.get('parkingLot') ?? Math.max(0, rawLvl - 1))
      : rawLvl;
    const capacity = getParkingCapacity(lvl);
    const maxSlots = Math.min(capacity, L.parkingSlots.length);
    const rect = L.parkingAreaRect;
    const bayW = Math.max(54, rect.w - 16);
    const bayH = 34;

    if (lvl <= 0) {
      // Muted locked asphalt pad with subtle faded bay lines
      g.fillStyle(0x2a333d, 0.52);
      g.fillRoundedRect(rect.x, rect.y, rect.w, rect.h, 6);
      g.lineStyle(1.2, 0x64748b, 0.42);
      g.strokeRoundedRect(rect.x, rect.y, rect.w, rect.h, 6);
      g.lineStyle(1.2, 0xe2e8f0, 0.22);
      for (const slot of L.parkingSlots) {
        const bayLeft = slot.x - bayW * 0.5;
        const bayRight = slot.x + bayW * 0.5;
        const bayTop = slot.y - bayH * 0.5;
        const bayBot = slot.y + bayH * 0.5;
        g.beginPath();
        g.moveTo(bayLeft, bayTop);
        g.lineTo(bayRight, bayTop);
        g.lineTo(bayRight, bayBot);
        g.lineTo(bayLeft, bayBot);
        g.strokePath();
      }
      this.parkingLockedPill?.setVisible(true);
      this.parkingHeaderBg?.setVisible(false);
      this.parkingHeaderText?.setVisible(false);
      this.valetMarkerGroup?.setVisible(false);
      return;
    }

    // Active Otopark: realistic matte dark asphalt pad with clean concrete curb border
    g.fillStyle(0x2a333d, 0.92);
    g.fillRoundedRect(rect.x, rect.y, rect.w, rect.h, 6);
    g.lineStyle(1.5, 0x64748b, 0.7);
    g.strokeRoundedRect(rect.x, rect.y, rect.w, rect.h, 6);

    for (let i = 0; i < L.parkingSlots.length; i++) {
      const slot = L.parkingSlots[i];
      const active = i < maxSlots;
      const bayLeft = slot.x - bayW * 0.5;
      const bayRight = slot.x + bayW * 0.5;
      const bayTop = slot.y - bayH * 0.5;
      const bayBot = slot.y + bayH * 0.5;

      if (active) {
        // Crisp matte white bay divider lines (open on the left entry side)
        g.lineStyle(1.5, 0xe2e8f0, 0.78);
        g.beginPath();
        g.moveTo(bayLeft, bayTop);
        g.lineTo(bayRight, bayTop);
        g.lineTo(bayRight, bayBot);
        g.lineTo(bayLeft, bayBot);
        g.strokePath();

        // Realistic yellow-and-black wheel stopper (bump stop, 4x14px) at right/back end of active bay
        const stopX = bayRight - 7;
        const stopY = slot.y - 7;
        g.fillStyle(0x1e293b, 0.96);
        g.fillRoundedRect(stopX, stopY, 4, 14, 1);
        g.fillStyle(0xeab308, 0.96);
        g.fillRect(stopX, stopY + 1, 4, 3);
        g.fillRect(stopX, stopY + 6, 4, 3);
        g.fillRect(stopX, stopY + 11, 4, 2);
      } else {
        g.lineStyle(1, 0x94a3b8, 0.2);
        g.beginPath();
        g.moveTo(bayLeft, bayTop);
        g.lineTo(bayRight, bayTop);
        g.lineTo(bayRight, bayBot);
        g.lineTo(bayLeft, bayBot);
        g.strokePath();
      }
    }

    this.parkingLockedPill?.setVisible(false);
    this.parkingHeaderBg?.setVisible(true);
    this.parkingHeaderText
      ?.setText(`OTOPARK  ${this.getOccupiedParkingCount()}/${maxSlots}`)
      .setVisible(true);
    this.valetMarkerGroup?.setVisible((this.state.staff.valet ?? 0) > 0);
  }

  private findFreePumpLane(priority: boolean): { pump: PumpEntity; side: PumpSide } | null {
    const dualUnlocked = isDualSideFuelingUnlocked(this.state);
    const candidates: { pump: PumpEntity; side: PumpSide }[] = [];
    for (const pump of this.pumps) {
      if (!pump.unlocked || pump.broken) continue;
      if (pump.reservedTopVehicleId === null) {
        candidates.push({ pump, side: 'top' });
      }
      if (dualUnlocked && pump.reservedBottomVehicleId === null) {
        candidates.push({ pump, side: 'bottom' });
      }
    }
    if (candidates.length === 0) return null;
    if (priority) {
      candidates.sort((a, b) => a.pump.index - b.pump.index || (a.side === 'top' ? -1 : 1));
      return candidates[0];
    }
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private reservePumpSide(pump: PumpEntity, side: PumpSide, vehicleId: number): void {
    if (side === 'bottom') {
      pump.reservedBottomVehicleId = vehicleId;
    } else {
      pump.reservedTopVehicleId = vehicleId;
    }
  }

  private releaseVehicleReservation(car: CustomerVehicle): void {
    if (car.bayReleased) return;
    if (car.isTirBay) {
      if (this.tirBayReservedVehicleId === car.id) {
        this.tirBayReservedVehicleId = null;
      }
    } else {
      const pump = this.pumps[car.bayIndex];
      if (pump) {
        if (pump.reservedTopVehicleId === car.id) pump.reservedTopVehicleId = null;
        if (pump.reservedBottomVehicleId === car.id) pump.reservedBottomVehicleId = null;
      }
    }
    car.bayReleased = true;
  }

  private getQueueSlotPath(start: Vec2, slotIndex: number): SampledPath {
    const slots = this.layout.queueEntrySlots;
    const clampedIdx = Math.max(0, Math.min(slots.length - 1, slotIndex));
    const slot = slots[clampedIdx];
    if (Math.abs(start.x - slot.x) <= 2) {
      return buildSmoothPath([start, slot], 12);
    }
    // Stay in the entrance lane until the entire car has cleared the name board.
    const entryX = this.layout.entryX;
    const mergeY = Math.max(slot.y, this.layout.totemPos.y - 84);
    const points = [start, { x: entryX, y: start.y }, { x: entryX, y: mergeY }];
    if (mergeY > slot.y) points.push({ x: slot.x, y: mergeY });
    return buildSmoothPath([...points, slot], 16);
  }

  private isEntryMergeClear(y: number): boolean {
    const L = this.layout;
    for (const v of this.vehicles) {
      if (v.stage === 'queued' || v.stage === 'fueling') continue;
      if (v.x >= L.entryX - 38 && v.x <= L.entryX + 44 && Math.abs(v.y - y) < 68) {
        return false;
      }
    }
    for (const fv of this.facilityVehicles) {
      if (fv.stage === 'servicing') continue;
      if (fv.x >= L.entryX - 38 && fv.x <= L.entryX + 44 && Math.abs(fv.y - y) < 68) {
        return false;
      }
    }
    for (const pv of this.parkingVehicles) {
      if (pv.stage === 'parked') continue;
      if (pv.x >= L.entryX - 38 && pv.x <= L.entryX + 44 && Math.abs(pv.y - y) < 68) {
        return false;
      }
    }
    if (this.tanker.stage !== 'idle') {
      if (this.tanker.x >= L.entryX - 46 && this.tanker.x <= L.entryX + 52 && Math.abs(this.tanker.y - y) < 84) {
        return false;
      }
    }
    for (const rv of this.rearFacilityVehicles) {
      if (rv.stage === 'servicing') continue;
      if (rv.x >= L.entryX - 38 && rv.x <= L.entryX + 44 && Math.abs(rv.y - y) < 68) {
        return false;
      }
    }
    for (const mv of this.motelVehicles) {
      if (mv.stage === 'parked') continue;
      if (mv.x >= L.entryX - 38 && mv.x <= L.entryX + 44 && Math.abs(mv.y - y) < 68) {
        return false;
      }
    }
    for (const dv of this.dinerVehicles) {
      if (dv.stage === 'ordering' || dv.stage === 'queued') continue;
      if (dv.x >= L.entryX - 38 && dv.x <= L.entryX + 44 && Math.abs(dv.y - y) < 68) {
        return false;
      }
    }
    if (this.supplyTruck && this.supplyTruck.stage !== 'unloading') {
      if (this.supplyTruck.x >= L.entryX - 42 && this.supplyTruck.x <= L.entryX + 48 && Math.abs(this.supplyTruck.y - y) < 76) {
        return false;
      }
    }
    return true;
  }

  private releaseRoadVisual(car: CustomerVehicle | ParkingVehicle | FacilityVehicle | RearFacilityVehicle | MotelVehicle | DinerVehicle): void {
    const { left, width } = this.visibleWorld;
    // The simulation still ends at the original route endpoint. Only the art
    // continues across the visible highway, without any reservations or input.
    if (car.stage === 'exiting' && car.dist >= car.path.totalLength &&
        car.x > this.layout.worldW && car.x < left + width + 100) {
      this.ambientCars.push({
        x: car.x, y: car.y, dir: 1, speed: 160,
        sprite: car.sprite, headlight: car.headlight,
      });
    } else {
      car.sprite.destroy();
      car.headlight.destroy();
    }
  }

  private destroyCustomerVehicle(car: CustomerVehicle): void {
    this.releaseVehicleReservation(car);
    this.releaseRoadVisual(car);
    car.fuelBadge.destroy();
    car.priorityBadge?.destroy();
    car.priorityRing?.destroy();
    car.theftPill?.destroy();
    car.theftPill = null;
    car.barBg.destroy();
    car.barFill.destroy();
    car.patBarBg.destroy();
    car.patBarFill.destroy();
    car.hitZone.destroy();
  }

  private destroyRearFacilityVehicle(rv: RearFacilityVehicle): void {
    this.releaseRoadVisual(rv);
    rv.barBg.destroy();
    rv.barFill.destroy();
    rv.driverPed?.destroy();
  }

  private destroyFacilityVehicle(fv: FacilityVehicle): void {
    this.releaseRoadVisual(fv);
    fv.liftShadow?.destroy();
    fv.mudOverlay?.destroy();
    fv.barBg.destroy();
    fv.barFill.destroy();
    fv.pctText?.destroy();
    fv.hitZone.destroy();
  }

  private clearTransientEntities(): void {
    for (const v of this.vehicles) {
      this.destroyCustomerVehicle(v);
    }
    this.vehicles = [];

    for (const fv of this.facilityVehicles) {
      this.destroyFacilityVehicle(fv);
    }
    this.facilityVehicles = [];

    for (const pv of this.parkingVehicles) {
      this.destroyParkingVehicle(pv);
    }
    this.parkingVehicles = [];
    this.occupiedParkingSlots.clear();

    for (const ped of this.pedestrians) {
      ped.sprite.destroy();
    }
    this.pedestrians = [];

    for (const sp of this.spills) {
      sp.sprite.destroy();
      sp.ring.destroy();
      sp.hitZone.destroy();
    }
    this.spills = [];

    for (const p of this.pumps) {
      p.broken = false;
      p.repairProgress = 0;
      p.reservedTopVehicleId = null;
      p.reservedBottomVehicleId = null;
      p.repairBadge.setVisible(false);
      p.repairBarBg.setVisible(false);
      p.repairBarFill.setVisible(false);
    }
    this.tirBayReservedVehicleId = null;

    if (this.tanker) {
      this.tanker.stage = 'idle';
      this.tanker.target = 'all';
      this.tanker.deliveries = {};
      this.tanker.waitTimer = 0;
      this.tanker.sprite.setVisible(false);
      this.tanker.headlight.setVisible(false);
    }
    this.spawnTimer = 1.1;
    this.tirSpawnTimer = 6.5;
    this.parkingSpawnTimer = 3.2;
    this.walkInPedSpawnTimer = 2.8;
    this.pendingBonusBuses = 0;
    this.bonusBusSpawnTimer = 0;
    this.carWashSpawnTimer = 2.6;
    this.tireSpawnTimer = 3.4;
    this.evSpawnTimer = 2.8;
    this.spillSpawnTimer = 26;
    this.lastOverlapCount = 0;
    this.maxOverlapEver = 0;
    this.lastMinVehicleGap = 999;
    this.overdriveGfx?.clear();
    this.overdriveGfx?.setVisible(false);
    this.reflectionGfx?.clear();
    this.reflectionGfx?.setVisible(false);
    this.carWashBrushGfx?.clear();
    this.serviceEffectGfx?.clear();
    for (const rv of this.rearFacilityVehicles) {
      this.destroyRearFacilityVehicle(rv);
    }
    this.rearFacilityVehicles = [];
    for (const rp of this.rearFacilityPedestrians) {
      rp.sprite.destroy();
    }
    this.rearFacilityPedestrians = [];
    this.rearFacilitySpawnTimers = {
      fuelSilo: 3.4,
      driverRest: 2.2,
      detailGarage: 1.2,
      greenPark: 1.4,
    };
    for (const mv of this.motelVehicles) {
      this.destroyMotelVehicle(mv);
    }
    this.motelVehicles = [];
    for (const dv of this.dinerVehicles) {
      this.destroyDinerVehicle(dv);
    }
    this.dinerVehicles = [];
    this.destroyHelicopter();
    this.destroySupplyTruck();
    this.motelSpawnTimer = 3.2;
    this.dinerSpawnTimer = 2.4;
    this.helicopterTimer = 8.5;
    this.fuelTheftTimer =
      FUEL_THEFT_MIN_INTERVAL_SEC +
      Math.random() * (FUEL_THEFT_MAX_INTERVAL_SEC - FUEL_THEFT_MIN_INTERVAL_SEC);
    this.airWaterServiceTimer = 11 + Math.random() * 4;
    this.hiddenForReveal.clear();
    this.hiddenRevealPrevLevel.clear();
    this.clearGiftBoxesAndConfetti();
    this.updateParkingVisuals();
    this.updateShopperDoorCounters();
    this.updateStockWarningBadges();
  }

  private resetEntitiesForBranchChange(): void {
    this.clearTransientEntities();

    if (this.renderedExpansionTier !== this.state.stationExpansion) {
      this.buildLayoutWorld(true);
      for (const ac of this.ambientCars) {
        ac.y = ac.dir === -1 ? this.layout.highwayWestY : this.layout.highwayEastY;
        ac.sprite.setPosition(ac.x, ac.y);
        ac.headlight.setPosition(ac.x + ac.dir * 24, ac.y);
      }
      this.resetCameraView();
    }

    this.resetAdaptiveQualityWarmup();
    this.applyActiveBiome();
    this.syncAllVisualsFromState(false);
    this.syncSettingsVisuals();
    this.applyCameraFit(this.scale.width, this.scale.height);
  }

  private startTankerDelivery(order: TankerOrder): void {
    this.tanker.stage = order.stage;
    this.tanker.target = order.target;
    this.tanker.deliveries = order.cargo;
    this.tanker.path = order.stage === 'leaving' ? this.tankerExitPath : this.tankerEntryPath;
    this.tanker.dist = this.tanker.path.totalLength * order.pathProgress;
    this.tanker.waitTimer = 0;
    this.tanker.litersToDeliver = FUEL_TYPE_LIST.reduce((n, ft) => n + (order.cargo[ft] ?? 0), 0);
    this.tanker.refillDuration = Math.max(1.6, 2.7 - this.state.upgrades.autoTanker * 0.25);
    this.tanker.refillElapsed = order.unloadProgress * this.tanker.refillDuration;
    const startPose = samplePathAtDistance(this.tanker.path, this.tanker.dist);
    this.tanker.x = startPose.x;
    this.tanker.y = startPose.y;
    this.tanker.angle = startPose.angle;
    this.tanker.sprite
      .setPosition(startPose.x, startPose.y)
      .setDepth(this.getYSortDepth(startPose.y))
      .setVisible(true);
    this.tanker.headlight.setVisible(true);
    this.applyVehicle25DPose(this.tanker.sprite, startPose.angle, undefined, undefined, this.tanker.headlight, 86);
    this.state.tankerActive = true;
    this.state.tankerStage = order.stage;
    if (order.stage === 'arriving' && order.pathProgress === 0) soundEngine.playTankerHorn();
  }

  private handleBayTap(pump: PumpEntity, pointer?: Phaser.Input.Pointer): void {
    soundEngine.unlock();
    if (!this.state.started) return;

    if (pump.broken) {
      pump.repairProgress = Math.min(1, pump.repairProgress + 0.36);
      soundEngine.playRepairTap();
      this.popObject(pump.repairBadge, 0.52, 0.52);
      this.burstParticles(pump.sprite.x, pump.sprite.y - 12, 'p_spark', 6);
      if (pump.repairProgress >= 1) {
        this.finishPumpRepair(pump, true);
      }
      return;
    }

    const fuelingCars = this.vehicles.filter(
      (v) => !v.isTirBay && v.bayIndex === pump.index && v.stage === 'fueling'
    );
    if (fuelingCars.length > 0) {
      let chosen = fuelingCars[0];
      if (fuelingCars.length > 1 && pointer) {
        const tapY = pointer.worldY;
        chosen = fuelingCars.reduce((best, curr) =>
          Math.abs(curr.y - tapY) < Math.abs(best.y - tapY) ? curr : best
        );
      }
      this.tapFuelingVehicle(chosen);
      return;
    }

    if (!pump.unlocked) {
      if (!this.canInteractWithWorld()) return;
      soundEngine.playUiClick();
      this.bus.emit('scene:focusUpgrade', {
        tab: 'station',
        selector: '[data-card-id="station-pumps"]',
      });
      return;
    }

    const bay = this.layout.pumpBays[pump.index];
    if (!isDualSideFuelingUnlocked(this.state) && pointer && bay && pointer.worldY > bay.pumpY + 10) {
      if (!this.canInteractWithWorld()) return;
      soundEngine.playUiClick();
      this.bus.emit('scene:focusUpgrade', {
        tab: 'station',
        selector: '[data-card-id="investment-dualSideFueling"]',
      });
    }
  }

  private triggerOverdrivePresentation(): void {
    const { x, y, w } = this.layout.canopyRect;
    soundEngine.playOverdriveStart();
    soundEngine.triggerHaptic([20, 40, 20]);
    this.addTrauma(0.3);
    for (let i = 0; i < 4; i++) {
      const bx = x + 56 + (w - 112) * (i / 3);
      this.burstParticles(bx, y + 18, 'p_spark', 5);
    }
    this.spawnFloatingText(x + w / 2, y + 42, 'ALTIN AKIŞ! 2x HIZ', '#fde047', {
      pill: true,
      pillColor: 0xfbbf24,
      fontSize: '15px',
    });
  }

  private tapFuelingVehicle(car: CustomerVehicle): void {
    if (!this.state.started || car.stage !== 'fueling') return;
    car.playerBoosted = true;

    if (this.state.settings.ftueStep === 0 && !this.state.settings.ftueCompleted) {
      this.state.settings.ftueStep = 1;
      this.bus.emit('ftue:advance', { step: 1, completed: false });
    }

    const tapResult = registerComboTapWithOverdrive(this.state);
    const combo = tapResult.combo;
    const tip = getTapTipAmount(this.state, car.kind, combo);
    addCash(this.state, tip);
    recordDailyMetric(this.state, { tip });

    const boost = getTapFillBoost(this.state);
    car.fuelProgress = Math.min(1, car.fuelProgress + boost);
    car.popScale = 0.14;

    soundEngine.playFuelTap(combo);
    soundEngine.triggerHaptic(8);
    this.burstParticles(car.x, car.y, 'p_spark', combo >= 4 ? 10 : 5);
    this.spawnFloatingText(
      car.x + (Math.random() - 0.5) * 20,
      car.y - 26,
      combo >= 2 ? `+${formatTL(tip)} x${combo}` : `+${formatTL(tip)}`,
      combo >= 4 ? '#fde047' : '#38bdf8'
    );

    if (tapResult.triggeredOverdrive) {
      this.triggerOverdrivePresentation();
      this.overdriveEmitting = true;
      this.bus.emit('overdrive:started');
      this.overdriveEmitting = false;
    }

    this.bus.emit('hud:tick');
  }

  private tapFacilityVehicle(fv: FacilityVehicle): void {
    if (!this.state.started || fv.stage !== 'servicing') return;
    fv.progress = Math.min(1, fv.progress + 0.3);
    fv.serviceTimer = Math.max(0, fv.serviceDuration * (1 - fv.progress));
    fv.popScale = 0.12;
    soundEngine.playFuelTap(2);
    const pKey = fv.facility === 'carWash' ? 'p_foam' : 'p_spark';
    this.burstParticles(fv.x, fv.y, pKey, fv.facility === 'carWash' ? 6 : 5);
    this.bus.emit('hud:tick');
  }

  private handleContractResult(
    res: { completed: boolean; reward: number; title: string },
    x: number,
    y: number
  ): void {
    if (!res.completed) return;
    const isBattery = this.state.settings.quality === 'battery';
    soundEngine.playEventStart();
    this.burstParticles(x, y, 'p_spark', isBattery ? 6 : 14);
    this.spawnFloatingText(x, y - 22, `KONTRAT +${formatTL(res.reward)}`, '#fde047', {
      pill: true,
      pillColor: 0xf5b841,
    });
    this.bus.emit('toast', {
      text: `Kontrat tamamlandı: ${res.title} (+${formatTL(res.reward)})`,
      tone: 'gold',
    });
  }

  private finishPumpRepair(
    pump: PumpEntity,
    playerBonus: boolean,
    autoActor: 'manager' | 'technician' = 'manager'
  ): void {
    pump.broken = false;
    pump.repairProgress = 0;
    pump.brokenSinceSec = 0;
    pump.repairBadge.setVisible(false);
    pump.repairBarBg.setVisible(false);
    pump.repairBarFill.setVisible(false);

    this.state.stats.pumpsRepaired += 1;
    const bonus = getRepairBonus(this.state);
    addCash(this.state, bonus);
    if (playerBonus) {
      adjustStarRating(this.state, 0.06);
    }
    soundEngine.playRepairDone();
    if (playerBonus) {
      soundEngine.triggerHaptic([12, 24, 12]);
    }
    this.addTrauma(0.22);
    this.burstParticles(pump.sprite.x, pump.sprite.y, 'p_spark', 14);
    const label = playerBonus
      ? `TAMİR +${formatTL(bonus)}`
      : autoActor === 'technician'
        ? `TEKNİSYEN TAMİR +${formatTL(bonus)}`
        : `MÜDÜR TAMİR +${formatTL(bonus)}`;
    this.spawnFloatingText(pump.sprite.x, pump.sprite.y - 34, label, '#4ade80');
    if (this.state.started) {
      this.handleContractResult(
        recordContractProgress(this.state, 'special', 1),
        pump.sprite.x,
        pump.sprite.y - 34
      );
    }
    this.bus.emit('state:changed');
  }

  private isEntranceClear(incomingLength = 62, delivery = false): boolean {
    if (!delivery && (
      (this.state.deliveries?.supply && !this.supplyTruck) ||
      (this.state.deliveries?.tanker && this.tanker.stage === 'idle') ||
      (this.state.waitingCars ?? 0) >= 5
    )) return false;
    const L = this.layout;
    const spawnX = incomingLength >= 86 ? -120 : -70;
    const spawnY = L.highwayEastY;
    const minDist = Math.max(125, incomingLength + 66);

    for (const v of this.vehicles) {
      if ((v.stage === 'entering' || v.stage === 'queued') && v.dist < minDist) return false;
      if (Math.hypot(v.x - spawnX, v.y - spawnY) < minDist) return false;
      if (v.y > L.lowerRoadY - 12 && v.x < L.entryX + 46) return false;
    }
    for (const fv of this.facilityVehicles) {
      if (fv.stage === 'entering' && fv.dist < minDist) return false;
      if (Math.hypot(fv.x - spawnX, fv.y - spawnY) < minDist) return false;
      if (fv.y > L.lowerRoadY - 12 && fv.x < L.entryX + 46) return false;
    }
    for (const pv of this.parkingVehicles) {
      if (pv.stage === 'entering' && pv.dist < minDist) return false;
      if (Math.hypot(pv.x - spawnX, pv.y - spawnY) < minDist) return false;
      if (pv.y > L.lowerRoadY - 12 && pv.x < L.entryX + 46) return false;
    }
    if (this.tanker.stage !== 'idle') {
      if (this.tanker.stage === 'arriving' && this.tanker.dist < 175) return false;
      if (Math.hypot(this.tanker.x - spawnX, this.tanker.y - spawnY) < 165) return false;
      if (this.tanker.y > L.lowerRoadY - 12 && this.tanker.x < L.entryX + 54) return false;
    }
    for (const rv of this.rearFacilityVehicles) {
      if (rv.stage === 'entering' && rv.dist < minDist) return false;
      if (Math.hypot(rv.x - spawnX, rv.y - spawnY) < minDist) return false;
      if (rv.y > L.lowerRoadY - 12 && rv.x < L.entryX + 46) return false;
    }
    for (const mv of this.motelVehicles) {
      if (mv.stage === 'entering' && mv.dist < minDist) return false;
      if (Math.hypot(mv.x - spawnX, mv.y - spawnY) < minDist) return false;
      if (mv.y > L.lowerRoadY - 12 && mv.x < L.entryX + 46) return false;
    }
    for (const dv of this.dinerVehicles) {
      if (dv.stage === 'entering' && dv.dist < minDist) return false;
      if (Math.hypot(dv.x - spawnX, dv.y - spawnY) < minDist) return false;
      if (dv.y > L.lowerRoadY - 12 && dv.x < L.entryX + 46) return false;
    }
    if (this.supplyTruck) {
      if (this.supplyTruck.stage === 'arriving' && this.supplyTruck.dist < 160) return false;
      if (Math.hypot(this.supplyTruck.x - spawnX, this.supplyTruck.y - spawnY) < 150) return false;
      if (this.supplyTruck.y > L.lowerRoadY - 12 && this.supplyTruck.x < L.entryX + 54) return false;
    }
    for (const ac of this.ambientCars) {
      if (ac.dir === 1 && Math.abs(ac.x - spawnX) < 115) return false;
    }
    return true;
  }

  private spawnBonusBuses(count: number): void {
    const qty = Math.max(1, Math.min(4, Math.floor(count)));
    this.pendingBonusBuses = Math.min(6, this.pendingBonusBuses + qty);
    if (this.spawnCustomerVehicle(0, 'bus', 'dizel', false)) {
      this.pendingBonusBuses -= 1;
      this.bonusBusSpawnTimer = 2.6;
    } else {
      this.bonusBusSpawnTimer = 0.35;
    }
  }

  private createCustomerVehicleEntity(params: {
    id: number;
    kind: VehicleKind;
    fuelType: FuelType;
    bayIndex: number;
    side: PumpSide;
    isTirBay: boolean;
    bayReleased: boolean;
    stage: 'queued' | 'entering';
    queueSlotIndex: number;
    path: SampledPath;
    startDist: number;
    fuelNeeded: number;
  }): CustomerVehicle {
    const {
      id,
      kind,
      fuelType,
      bayIndex,
      side,
      isTirBay,
      bayReleased,
      stage,
      queueSlotIndex,
      path,
      startDist,
      fuelNeeded,
    } = params;
    const spec = VEHICLE_SPECS[kind];
    const texKey = this.pickTextureForKind(kind);
    const baseScale = this.getVehicleDisplayScale(kind, texKey);
    const startPose = samplePathAtDistance(path, startDist);
    const priority = isPriorityVehicle(kind);

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(kind === 'bus' || kind === 'truck' ? 0.7 : 0.62, 0.52)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(10.6);

    const sprite = this.add
      .image(startPose.x, startPose.y, texKey)
      .setScale(baseScale)
      .setDepth(this.getYSortDepth(startPose.y));

    this.applyVehicle25DPose(
      sprite,
      startPose.angle,
      undefined,
      undefined,
      headlight,
      Math.round(getVehicleHeadlightOffset(kind) / Math.max(0.25, baseScale))
    );

    const cb = this.state.settings.colorBlindSafe;
    const fuelBadge = this.add
      .image(startPose.x - 24, startPose.y - 24, cb ? `fuel_badge_cb_${fuelType}` : `fuel_badge_${fuelType}`)
      .setScale(cb ? 0.56 : 0.46)
      .setVisible(false)
      .setDepth(26.2);

    let priorityRing: Phaser.GameObjects.Arc | null = null;
    let priorityBadge: Phaser.GameObjects.Image | null = null;
    if (priority) {
      const ringColor = kind === 'ambulance' ? 0xef4444 : 0x2563eb;
      priorityRing = this.add
        .circle(startPose.x, startPose.y - 24, 11, ringColor, 0.14)
        .setStrokeStyle(2, ringColor, 0.82)
        .setDepth(26.3);
      priorityBadge = this.add
        .image(
          startPose.x,
          startPose.y - 24,
          kind === 'ambulance' ? 'badge_priority_ambulance' : 'badge_priority_police'
        )
        .setScale(0.46)
        .setDepth(26.5);
      if (this.state.started) {
        soundEngine.playEmergencyChime();
      }
    }

    const barBg = this.add
      .rectangle(startPose.x + 8, startPose.y - 24, 42, 7, 0x0b1426, 0.9)
      .setStrokeStyle(1, 0x475569, 0.9)
      .setVisible(false)
      .setDepth(25.5);

    const barColor = isTirBay
      ? 0xf59e0b
      : kind === 'vip'
        ? 0xf5b841
        : kind === 'influencer'
          ? 0xec4899
          : priority
            ? 0xef4444
            : FUEL_TYPES[fuelType].hex;
    const barFill = this.add
      .rectangle(startPose.x - 12, startPose.y - 24, 0, 5, barColor, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(25.6);

    const patBarBg = this.add
      .rectangle(startPose.x, startPose.y + 22, 38, 5, 0x0b1426, 0.92)
      .setStrokeStyle(1, 0x7f1d1d, 0.95)
      .setVisible(false)
      .setDepth(25.5);

    const patBarFill = this.add
      .rectangle(startPose.x - 18, startPose.y + 22, 36, 3, 0xef4444, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(25.6);

    const hitW = isTirBay || kind === 'truck' || kind === 'bus' ? 88 : 64;
    const hitH = isTirBay || kind === 'truck' || kind === 'bus' ? 46 : 42;
    const hitZone = this.add
      .zone(startPose.x, startPose.y, hitW, hitH)
      .setInteractive({ useHandCursor: true })
      .setDepth(35);

    const car: CustomerVehicle = {
      id,
      kind,
      texKey,
      fuelType,
      bayIndex,
      side,
      isTirBay,
      bayReleased,
      stage,
      queueSlotIndex,
      queueWaitSec: 0,
      path,
      dist: startDist,
      speed: spec.speed,
      waitTimer: 0,
      stuckSec: 0,
      fuelNeeded,
      fuelProgress: 0,
      fuelingElapsedSec: 0,
      expectedFillDurationSec: 5.2,
      playerBoosted: false,
      patience: 1,
      baseScale,
      sprite,
      fuelBadge,
      priorityBadge,
      priorityRing,
      headlight,
      barBg,
      barFill,
      patBarBg,
      patBarFill,
      hitZone,
      x: startPose.x,
      y: startPose.y,
      angle: startPose.angle,
      popScale: 0,
      isFuelThief: false,
      theftElapsedSec: 0,
      theftPill: null,
      plateCode:
        TURKISH_CITY_PLATES[Math.floor(Math.random() * TURKISH_CITY_PLATES.length)] ?? '34 İST',
    };

    hitZone.on('station:tap', () => {
      soundEngine.unlock();
      if (car.isFuelThief) {
        if (!this.isAnyModalOpen()) {
          this.catchFuelThief(car);
        }
        return;
      }
      if (car.stage === 'fueling') {
        this.tapFuelingVehicle(car);
      }
    });

    this.vehicles.push(car);
    return car;
  }

  private spawnCustomerVehicle(
    initialDist = 0,
    forcedKind?: VehicleKind,
    forcedFuelType?: FuelType,
    ignoreEntranceCheck = false
  ): boolean {
    const stockedFuels = FUEL_TYPE_LIST.filter((ft) => this.state.fuels[ft] >= 15);
    if (this.state.started && !forcedFuelType && stockedFuels.length === 0) return false;

    let kind: VehicleKind;
    let fuelType: FuelType;
    if (forcedKind && forcedFuelType) {
      kind = forcedKind;
      fuelType = forcedFuelType;
    } else {
      const picked = pickFuelVehicleAndType(this.state);
      kind = picked.kind;
      fuelType = picked.fuelType;
      if (this.state.started && this.state.fuels[fuelType] < 15 && stockedFuels.length > 0) {
        kind = 'sedan';
        fuelType = stockedFuels[Math.floor(Math.random() * stockedFuels.length)];
      }
    }

    const priority = isPriorityVehicle(kind);
    const freeLane = this.findFreePumpLane(priority);
    const queuedCars = this.vehicles.filter((v) => v.stage === 'queued');
    const maxQueue = Math.min(4, this.layout.queueEntrySlots.length);

    // Option A: Live Entry Queue when all lanes are busy (or when cars are already queued so FIFO order holds)
    const shouldEnqueue =
      freeLane === null || (queuedCars.length > 0 && initialDist === 0 && !forcedKind && !priority);

    if (shouldEnqueue) {
      if (!this.state.started || initialDist > 0 || queuedCars.length >= maxQueue) return false;
      // Keep queued vehicles standard-length so queue slots stay cleanly separated with zero overlap
      if (kind === 'truck' || kind === 'bus') {
        kind = 'suv';
      }
      if (!ignoreEntranceCheck && !this.isEntranceClear(getVehiclePhysicalLength(kind))) return false;

      const takenSlots = new Set(queuedCars.map((v) => v.queueSlotIndex));
      let nextSlot = -1;
      for (let s = 0; s < maxQueue; s++) {
        if (!takenSlots.has(s)) {
          nextSlot = s;
          break;
        }
      }
      if (nextSlot === -1) return false;

      const spec = VEHICLE_SPECS[kind];
      const fuelNeeded = Math.max(10, Math.round(spec.fuelMin + Math.random() * (spec.fuelMax - spec.fuelMin)));
      const queuePath = this.getQueueSlotPath({ x: -70, y: this.layout.highwayEastY }, nextSlot);
      const id = this.nextVehicleId++;

      this.createCustomerVehicleEntity({
        id,
        kind,
        fuelType,
        bayIndex: -1,
        side: 'top',
        isTirBay: false,
        bayReleased: true,
        stage: 'queued',
        queueSlotIndex: nextSlot,
        path: queuePath,
        startDist: 0,
        fuelNeeded,
      });
      return true;
    }

    if (!freeLane) return false;
    if (!ignoreEntranceCheck && !this.isEntranceClear(getVehiclePhysicalLength(kind))) return false;

    const spec = VEHICLE_SPECS[kind];
    const fuelNeeded = Math.max(10, Math.round(spec.fuelMin + Math.random() * (spec.fuelMax - spec.fuelMin)));
    const path =
      freeLane.side === 'bottom'
        ? this.bayEntryPathsBottom[freeLane.pump.index]
        : this.bayEntryPathsTop[freeLane.pump.index];
    const startDist = Math.max(0, Math.min(path.totalLength * 0.55, initialDist));
    const id = this.nextVehicleId++;
    this.reservePumpSide(freeLane.pump, freeLane.side, id);

    this.createCustomerVehicleEntity({
      id,
      kind,
      fuelType,
      bayIndex: freeLane.pump.index,
      side: freeLane.side,
      isTirBay: false,
      bayReleased: false,
      stage: 'entering',
      queueSlotIndex: -1,
      path,
      startDist,
      fuelNeeded,
    });
    return true;
  }

  private spawnTirVehicle(): boolean {
    if (!this.state.started) return false;
    if (!isHeavyTruckBayUnlocked(this.state)) return false;
    if (!this.layout.tirBay || !this.tirEntryPath) return false;
    if (this.tirBayReservedVehicleId !== null) return false;
    if (this.state.fuels.dizel < 80) return false;
    if (!this.isEntranceClear(92)) return false;

    const id = this.nextVehicleId++;
    this.tirBayReservedVehicleId = id;
    const fuelNeeded = 180 + Math.round(Math.random() * 80); // 180–260 L heavy commercial load

    this.createCustomerVehicleEntity({
      id,
      kind: 'truck',
      fuelType: 'dizel',
      bayIndex: -1,
      side: 'top',
      isTirBay: true,
      bayReleased: false,
      stage: 'entering',
      queueSlotIndex: -1,
      path: this.tirEntryPath,
      startDist: 0,
      fuelNeeded,
    });
    return true;
  }

  private spawnFacilityVehicle(facility: ServiceFacilityKind, serviceSlot = 0): void {
    const L = this.layout;
    if (facility === 'evCharger') {
      if (!this.state.rearLandUnlocked || this.state.facilities.evCharger < 1) return;
      if (this.tanker.stage === 'leaving') return;
      const rampBusy =
        (this.tanker.stage !== 'idle' && this.tanker.stage !== 'refilling' && this.tanker.y < L.upperExitY + 55) ||
        this.facilityVehicles.some(
          (other) =>
            other.facility === 'evCharger' &&
            other.stage === 'entering' &&
            other.y > L.rearRoadY + 12 &&
            other.dist < 240
        );
      if (rampBusy) return;
    }
    if (!this.isEntranceClear(58)) return;

    const fit = this.getFittedFacilityBaySlot(facility, serviceSlot);
    const path =
      facility === 'evCharger'
        ? getEvEntryPathForLayout(L, serviceSlot)
        : buildFacilityEntryPathForLayout(L, { x: fit.x, y: fit.y });
    let texKey: string;
    let speed = 116;
    let duration = 10.5;
    let barColor = 0x38bdf8;
    let mudOverlay: Phaser.GameObjects.Image | null = null;
    let liftShadow: Phaser.GameObjects.Ellipse | null = null;
    let pctText: Phaser.GameObjects.Text | null = null;

    if (facility === 'carWash') {
      texKey = this.pickServicePassengerTexture();
      speed = 114;
      duration = Math.max(7.5, 11.5 - this.state.facilities.carWash * 0.4);
      barColor = 0x38bdf8;
    } else if (facility === 'tireService') {
      texKey = this.pickServicePassengerTexture();
      speed = 112;
      duration = Math.max(8.5, 13.0 - this.state.facilities.tireService * 0.45);
      barColor = 0xf59e0b;
    } else {
      texKey = `car_ev_${Math.floor(Math.random() * 2)}`;
      speed = 122;
      duration = Math.max(11.5, 17.5 - this.state.facilities.evCharger * 0.55);
      barColor = 0x22c55e;
    }

    const baseScale =
      texKey === 'car_van'
        ? Phaser.Math.Clamp(Math.min(0.42, (fit.laneW - 4) / 128, (fit.bayH - 4) / 72), 0.22, 0.42)
        : fit.carScale;
    const startPose = samplePathAtDistance(path, 0);
    const startDepth = this.getYSortDepth(startPose.y);

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(Math.max(0.32, 1.2 * baseScale), Math.max(0.26, baseScale))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(Math.max(10.6, startDepth - 0.12));

    if (facility === 'tireService') {
      liftShadow = this.add
        .ellipse(startPose.x, startPose.y + 7, Math.round(112 * baseScale), Math.round(44 * baseScale), 0x0f172a, 0.32)
        .setVisible(false)
        .setDepth(Math.max(10.5, startDepth - 0.18));
    }

    const sprite = this.add
      .image(startPose.x, startPose.y, texKey)
      .setScale(baseScale)
      .setDepth(startDepth);

    if (facility === 'carWash') {
      mudOverlay = this.add
        .image(startPose.x, startPose.y, 'mud_overlay')
        .setScale(baseScale)
        .setAlpha(0.92)
        .setDepth(startDepth + 0.02);
    }

    this.applyVehicle25DPose(
      sprite,
      startPose.angle,
      liftShadow ?? undefined,
      mudOverlay ?? undefined,
      headlight,
      48
    );

    const barW = Math.max(18, Math.min(38, Math.round(fit.laneW - 3)));
    const barBg = this.add
      .rectangle(startPose.x, startPose.y - 24, barW, 5.5, 0x0b1426, 0.9)
      .setStrokeStyle(1, 0x475569, 0.9)
      .setVisible(false)
      .setDepth(25.5);

    const barFill = this.add
      .rectangle(startPose.x - (barW - 2) * 0.5, startPose.y - 24, 0, 3.5, barColor, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(25.6);

    if (facility === 'evCharger') {
      pctText = this.add
        .text(startPose.x, startPose.y - 34, '%0', {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '11.5px',
          fontStyle: '800',
          color: '#86efac',
          stroke: '#0f172a',
          strokeThickness: 2.5,
          resolution: this.getTextResolution(),
        })
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(25.8);
    }

    const hitZone = this.add
      .zone(startPose.x, startPose.y, Math.max(18, Math.min(44, Math.round(fit.laneW))), Math.max(34, Math.round(116 * baseScale)))
      .setInteractive({ useHandCursor: true })
      .setDepth(35);

    const fv: FacilityVehicle = {
      id: this.nextFacilityVehicleId++,
      facility,
      texKey,
      serviceSlot,
      stage: 'entering',
      path,
      dist: 0,
      speed,
      waitTimer: 0,
      progress: 0,
      serviceDuration: duration,
      serviceTimer: duration,
      fxTimer: 0,
      baseScale,
      bayY: fit.y,
      pedestalY: fit.pedestalY,
      bayW: fit.bayW,
      laneW: fit.laneW,
      sprite,
      liftShadow,
      mudOverlay,
      headlight,
      barBg,
      barFill,
      pctText,
      hitZone,
      x: startPose.x,
      y: startPose.y,
      angle: startPose.angle,
      popScale: 0,
    };

    hitZone.on('station:tap', () => {
      soundEngine.unlock();
      if (fv.stage === 'servicing') {
        this.tapFacilityVehicle(fv);
      }
    });

    this.facilityVehicles.push(fv);
  }

  private pickOpenShopDestination(): 'market' | 'highwayCafe' | null {
    const marketOpen = this.state.facilities.market >= 1;
    const cafeOpen = this.state.facilities.highwayCafe >= 1;
    if (!marketOpen && !cafeOpen) return null;
    if (marketOpen && cafeOpen) {
      const marketFlow = Math.max(0.5, getFacilityFlowMultiplier(this.state, 'market'));
      const cafeFlow = Math.max(0.5, getFacilityFlowMultiplier(this.state, 'highwayCafe'));
      return Math.random() * (marketFlow + cafeFlow) < marketFlow ? 'market' : 'highwayCafe';
    }
    return marketOpen ? 'market' : 'highwayCafe';
  }

  private maybeSpawnPedestrianFromCar(car: CustomerVehicle): void {
    const L = this.layout;
    const baristaLvl = this.state.staff.barista;
    const maxPedestrians = 16 + Math.min(6, baristaLvl);
    if (this.pedestrians.length >= maxPedestrians) return;
    const marketOpen = this.state.facilities.market >= 1;
    const cafeOpen = this.state.facilities.highwayCafe >= 1;
    if (!marketOpen && !cafeOpen) return;

    const marketFlow = marketOpen ? Math.max(0.5, getFacilityFlowMultiplier(this.state, 'market')) : 0;
    const cafeFlow = cafeOpen ? Math.max(0.5, getFacilityFlowMultiplier(this.state, 'highwayCafe')) : 0;
    const openCount = (marketOpen ? 1 : 0) + (cafeOpen ? 1 : 0);
    const avgFlow = (marketFlow + cafeFlow) / Math.max(1, openCount);
    const spawnProb = Math.min(0.98, (0.78 + baristaLvl * 0.06) * avgFlow);
    if (Math.random() > spawnProb) return;

    const destination = this.pickOpenShopDestination();
    if (!destination) return;
    const destPlot = L.facilityPlots.find((p) => p.id === destination);
    const destX = destPlot ? destPlot.x : destination === 'market' ? L.facilityPlots[0].x : L.facilityPlots[4].x;

    const startX = car.x + 12;
    const startY = car.y;
    const carBaseKey = (car.sprite.getData('baseTexKey') as string | undefined) || car.sprite.texture.key;
    const texKey = pickPedestrianKeyForVehicle(carBaseKey, car.kind);

    const sprite = this.add
      .image(startX, startY, texKey)
      .setOrigin(0.5, 0.84)
      .setScale(0.74)
      .setDepth(this.getYSortDepth(startY));

    this.pedestrians.push({
      id: this.nextPedestrianId++,
      destination,
      sourceVehicleId: car.id,
      sourceX: startX,
      sourceY: startY,
      stage: 'to_shop',
      waypoints: [
        { x: startX, y: L.walkwayY },
        { x: destX, y: L.walkwayY },
      ],
      waypointIdx: 0,
      pauseTimer: 2.2 + Math.random() * 1.4,
      bobPhase: Math.random() * Math.PI * 2,
      sprite,
      x: startX,
      y: startY,
      alpha: 1,
    });
  }

  private spawnParkingShopperPedestrian(pv: ParkingVehicle): void {
    const L = this.layout;
    const maxPedestrians = 16 + Math.min(6, this.state.staff.barista);
    if (this.pedestrians.length >= maxPedestrians + 4) return;
    const destination = this.pickOpenShopDestination();
    if (!destination) return;

    const destPlot = L.facilityPlots.find((p) => p.id === destination);
    const destX = destPlot ? destPlot.x : destination === 'market' ? L.facilityPlots[0].x : L.facilityPlots[4].x;
    const startX = pv.x - 14;
    const startY = pv.y;
    const laneX = Math.min(pv.x - 16, L.parkingAreaRect.x - 12);
    const pvBaseKey = (pv.sprite.getData('baseTexKey') as string | undefined) || pv.sprite.texture.key;
    const texKey = pickPedestrianKeyForVehicle(pvBaseKey);

    const sprite = this.add
      .image(startX, startY, texKey)
      .setOrigin(0.5, 0.84)
      .setScale(0.74)
      .setDepth(this.getYSortDepth(startY));

    const pedId = this.nextPedestrianId++;
    pv.shoppingPedestrianId = pedId;

    this.pedestrians.push({
      id: pedId,
      destination,
      sourceVehicleId: -1,
      sourceParkingVehicleId: pv.id,
      sourceX: startX,
      sourceY: startY,
      stage: 'to_shop',
      waypoints: [
        { x: laneX, y: startY },
        { x: laneX, y: L.walkwayY },
        { x: destX, y: L.walkwayY },
      ],
      waypointIdx: 0,
      pauseTimer: 3.4 + Math.random() * 1.8,
      bobPhase: Math.random() * Math.PI * 2,
      sprite,
      x: startX,
      y: startY,
      alpha: 1,
    });
  }

  private updateWalkInPedestrians(simDt: number): void {
    if (!this.state.started || !this.layout) return;
    const parkMult = Math.max(1, getRearParkTrafficMultiplier(this.state));
    const maxPedestrians = Math.round((16 + Math.min(6, this.state.staff.barista)) * Math.min(1.5, parkMult));
    const destination = this.pickOpenShopDestination();
    if (!destination) return;

    this.walkInPedSpawnTimer -= simDt;
    if (this.walkInPedSpawnTimer > 0) return;
    this.walkInPedSpawnTimer = (2.6 + Math.random() * 1.8) / parkMult;

    if (this.pedestrians.length >= maxPedestrians) return;

    const L = this.layout;
    const destPlot = L.facilityPlots.find((p) => p.id === destination);
    const destX = destPlot ? destPlot.x : destination === 'market' ? L.facilityPlots[0].x : L.facilityPlots[4].x;
    const fromLeft = Math.random() < 0.5;
    const startX = fromLeft ? L.forecourtBounds.x + 8 : L.forecourtBounds.x + L.forecourtBounds.w - 8;
    const startY = L.walkwayY;
    const texKey = pickPedestrianKeyForVehicle();

    const sprite = this.add
      .image(startX, startY, texKey)
      .setOrigin(0.5, 0.84)
      .setScale(0.74)
      .setDepth(this.getYSortDepth(startY));

    this.pedestrians.push({
      id: this.nextPedestrianId++,
      destination,
      sourceVehicleId: -1,
      sourceX: startX,
      sourceY: startY,
      stage: 'to_shop',
      waypoints: [{ x: destX, y: L.walkwayY }],
      waypointIdx: 0,
      pauseTimer: 3.0 + Math.random() * 1.8,
      bobPhase: Math.random() * Math.PI * 2,
      sprite,
      x: startX,
      y: startY,
      alpha: 1,
    });
  }

  private pickAnyMotorcycleTexture(): string {
    const motos = ['veh_motorcycle', 'moto_scooter', 'moto_cruiser', 'moto_adventure', 'moto_ev'];
    return motos[Math.floor(Math.random() * motos.length)];
  }

  private getVehicleDisplayScale(kind: VehicleKind, texKey: string): number {
    if (texKey === 'car_van' || texKey === 'veh_pickup' || texKey === 'veh_shuttle' || texKey === 'veh_armored' || texKey === 'veh_reefer') {
      return 0.45;
    }
    if (texKey === 'car_hatch_0' || texKey === 'car_hatch_1' || texKey === 'veh_retro_sedan') {
      return 0.46;
    }
    if (texKey === 'veh_motorcycle' || isV23MotoKey(texKey)) return 0.42;
    if (isV23HeavyKey(texKey)) return 0.42;
    if (texKey === 'veh_limousine') return 0.46;
    if (texKey === 'veh_camper') return 0.45;
    return getVehicleBaseScale(kind);
  }

  private pickServicePassengerTexture(): string {
    const activeEventId = this.state?.activeEvent?.id;
    const r = Math.random();
    if (activeEventId === 'classic_meetup') {
      if (r < 0.25) return 'veh_classic_club';
      if (r < 0.48) return 'veh_beetle';
      if (r < 0.65) return 'veh_retro_sedan';
    } else if (activeEventId === 'biker_convoy') {
      if (r < 0.36) return this.pickAnyMotorcycleTexture();
    }
    if (r < 0.05) return 'veh_beetle';
    if (r < 0.09) return 'veh_classic_club';
    if (r < 0.13) return 'veh_rally';
    if (r < 0.20) return 'veh_retro_sedan';
    if (r < 0.28) return 'veh_pickup';
    if (r < 0.34) return 'veh_shuttle';
    if (r < 0.39) return 'veh_reefer';
    if (r < 0.47) return 'car_taxi';
    if (r < 0.54) return 'car_van';
    if (r < 0.68) return `car_hatch_${Math.floor(Math.random() * 2)}`;
    if (r < 0.85) return `car_sedan_${Math.floor(Math.random() * 4)}`;
    return `car_suv_${Math.floor(Math.random() * 3)}`;
  }

  private pickTextureForKind(kind: VehicleKind): string {
    const activeEventId = this.state?.activeEvent?.id;
    switch (kind) {
      case 'taxi':
        return 'veh_taxi';
      case 'courier': {
        const r = Math.random();
        if (r < 0.36) return 'moto_scooter';
        if (r < 0.58) return 'veh_reefer';
        return 'veh_courier';
      }
      case 'influencer':
        return Math.random() < 0.35 ? 'veh_supercar' : 'veh_influencer';
      case 'ambulance':
        return 'veh_ambulance';
      case 'police':
        return 'veh_police';
      case 'bus':
        return Math.random() < 0.24 ? 'veh_shuttle' : 'car_bus';
      case 'truck': {
        const r = Math.random();
        if (r < 0.26) return 'heavy_dump_truck';
        if (r < 0.46) return 'heavy_concrete_mixer';
        if (r < 0.60) return 'heavy_lowbed';
        if (r < 0.70) return 'heavy_fire_truck';
        return 'car_truck';
      }
      case 'vip': {
        const r = Math.random();
        if (r < 0.30) return 'veh_supercar';
        if (r < 0.54) return 'veh_limousine';
        if (r < 0.68) return 'veh_armored';
        if (r < 0.82) return 'veh_rally';
        return 'car_vip';
      }
      case 'ev': {
        const r = Math.random();
        if (r < 0.25) return 'moto_ev';
        return `car_ev_${Math.floor(Math.random() * 2)}`;
      }
      case 'minibus': {
        const r = Math.random();
        if (r < 0.28) return 'veh_shuttle';
        if (r < 0.48) return 'veh_camper';
        if (r < 0.60) return 'veh_reefer';
        return `car_minibus_${Math.floor(Math.random() * 2)}`;
      }
      case 'suv': {
        const r = Math.random();
        if (activeEventId === 'classic_meetup') {
          if (r < 0.28) return 'veh_classic_club';
          if (r < 0.50) return 'veh_beetle';
          if (r < 0.66) return 'veh_retro_sedan';
        } else if (activeEventId === 'biker_convoy') {
          if (r < 0.48) return this.pickAnyMotorcycleTexture();
        }
        if (r < 0.16) return 'veh_pickup';
        if (r < 0.22) return 'veh_armored';
        if (r < 0.28) return 'veh_reefer';
        if (r < 0.35) return 'moto_adventure';
        if (r < 0.43) return 'veh_camper';
        if (r < 0.48) return 'veh_rally';
        if (r < 0.52) return 'veh_limousine';
        if (r < 0.60) return 'car_taxi';
        if (r < 0.68) return 'car_van';
        return `car_suv_${Math.floor(Math.random() * 3)}`;
      }
      case 'sedan':
      default: {
        const r = Math.random();
        if (activeEventId === 'classic_meetup') {
          if (r < 0.30) return 'veh_classic_club';
          if (r < 0.58) return 'veh_beetle';
          if (r < 0.78) return 'veh_retro_sedan';
        } else if (activeEventId === 'biker_convoy') {
          if (r < 0.58) return this.pickAnyMotorcycleTexture();
        }
        if (r < 0.04) return 'veh_beetle';
        if (r < 0.07) return 'veh_classic_club';
        if (r < 0.14) return 'veh_retro_sedan';
        if (r < 0.28) return `car_hatch_${Math.floor(Math.random() * 2)}`;
        if (r < 0.34) return 'veh_pickup';
        if (r < 0.38) return 'moto_scooter';
        if (r < 0.42) return 'moto_cruiser';
        if (r < 0.46) return 'moto_adventure';
        if (r < 0.49) return 'moto_ev';
        if (r < 0.53) return 'veh_motorcycle';
        if (r < 0.57) return 'veh_rally';
        if (r < 0.60) return 'veh_supercar';
        if (r < 0.68) return 'car_taxi';
        if (r < 0.75) return 'car_van';
        return `car_sedan_${Math.floor(Math.random() * 4)}`;
      }
    }
  }

  private resolveVehicleCatalogId(texKey: string, kind?: VehicleKind): VehicleCatalogId {
    if (V23_ALL_VEHICLE_KEYS.includes(texKey)) return texKey as VehicleCatalogId;
    if (texKey === 'veh_camper') return 'camper';
    if (texKey === 'veh_beetle') return 'beetle';
    if (texKey === 'veh_supercar') return 'supercar';
    if (texKey === 'veh_rally') return 'rally';
    if (texKey === 'veh_limousine') return 'limousine';
    if (texKey === 'veh_motorcycle' || isV23MotoKey(texKey)) return 'motorcycle';
    if (texKey === 'veh_classic_club') return 'classic_club';
    if (texKey === 'veh_supply_truck') return 'supply_truck';
    if (texKey === 'car_ev_0') return 'ev_sedan';
    if (texKey === 'car_ev_1') return 'ev_suv';
    if (texKey === 'car_taxi' || texKey === 'veh_taxi' || kind === 'taxi') return 'taxi';
    if (texKey === 'car_truck' || isV23HeavyKey(texKey) || kind === 'truck') return 'tir';
    if (
      texKey === 'car_van' ||
      texKey === 'veh_courier' ||
      texKey === 'veh_shuttle' ||
      texKey === 'veh_reefer' ||
      texKey.startsWith('car_minibus_') ||
      kind === 'courier' ||
      kind === 'minibus'
    ) {
      return 'van';
    }
    if (texKey === 'veh_pickup' || texKey === 'veh_armored' || texKey.startsWith('car_suv_') || kind === 'suv') {
      return 'suv';
    }
    if (texKey === 'car_vip' || kind === 'vip') return 'supercar';
    if (kind === 'ev') return 'ev_sedan';
    return 'sedan';
  }

  private handleCatalogVisit(catalogId: VehicleCatalogId, x: number, y: number): void {
    if (!this.state.started) return;
    const res = recordVehicleCatalogVisit(this.state, catalogId);
    if (res.newlyUnlocked) {
      soundEngine.playCatalogUnlock();
      this.bus.emit('catalog:unlocked', {
        id: catalogId,
        name: res.def.name,
        reward: res.reward,
      });
      this.burstParticles(x, y, 'p_spark', 12);
      this.spawnFloatingText(x, y - 22, `Yeni Araç: ${res.def.name}`, '#fde047', {
        pill: true,
        pillColor: 0xf59e0b,
        fontSize: '12.5px',
      });
    }
  }

  private getNightFactor(): number {
    const h = this.state.dayTimeHours;
    if (h >= 20.5 || h < 5.2) return 1.0;
    if (h >= 17.5 && h < 20.5) return (h - 17.5) / 3.0;
    if (h >= 5.2 && h < 7.8) return 1.0 - (h - 5.2) / 2.6;
    return 0;
  }

  private updateAdaptiveQuality(rawDeltaMs: number, dt: number): void {
    if (!this.state.started || !this.state.settings.autoQuality || this.state.settings.quality === 'battery') {
      this.slowFrameStreakSec = 0;
      return;
    }
    if (this.perfWarmupSec > 0) {
      this.perfWarmupSec = Math.max(0, this.perfWarmupSec - dt);
      this.slowFrameStreakSec = 0;
      return;
    }
    const sampleMs = Math.min(120, Math.max(4, rawDeltaMs));
    this.avgFrameDeltaMs += (sampleMs - this.avgFrameDeltaMs) * 0.08;
    if (this.avgFrameDeltaMs > 36) {
      this.slowFrameStreakSec += dt;
      if (this.slowFrameStreakSec >= 6.0) {
        this.state.settings.quality = this.state.settings.quality === 'high' ? 'balanced' : 'battery';
        this.slowFrameStreakSec = 0;
        this.avgFrameDeltaMs = 16.67;
        this.perfWarmupSec = 5.0;
        this.bus.emit('settings:changed');
        this.bus.emit('toast', {
          text: 'Performans koruması: görsel kalite pil dostu seviyeye ayarlandı.',
          tone: 'info',
        });
      }
    } else {
      this.slowFrameStreakSec = 0;
    }
  }

  update(_time: number, rawDeltaMs: number): void {
    const dt = Math.min(0.1, rawDeltaMs / 1000);
    const simDt = dt * this.state.settings.gameSpeed;
    this.clockSec += dt;
    this.directFilm(dt);

    this.updateAdaptiveQuality(rawDeltaMs, dt);

    if (this.renderedExpansionTier !== this.state.stationExpansion) {
      this.handleStationExpanded();
    }

    const targetBiome = Math.max(0, Math.min(BIOMES.length - 1, this.state.branchIndex));
    if (targetBiome !== this.renderedBiomeIndex) {
      this.applyActiveBiome();
    }

    const activeSeason = getCurrentSeason(this.state);
    if (activeSeason.id !== this.renderedSeasonId) {
      this.applySeasonVisuals();
    }

    if (Boolean(this.state.rearLandUnlocked) !== this.renderedRearLandUnlocked) {
      this.updateRearLandVisuals();
      this.updatePlazaVisuals();
      this.updateFacilityVisuals(false);
      this.updateRearSolarVisuals(false);
      this.updateRearFacilityVisuals(false);
      this.updateDecorSlotsVisuals(false);
      this.updateWayfindingSigns();
      this.renderedFestivalKey = '';
      this.applyCameraFit(this.scale.width, this.scale.height);
    }

    if (Boolean(this.state.eastWingUnlocked) !== this.renderedEastWingUnlocked) {
      this.updateRearLandVisuals();
      this.updatePlazaVisuals();
      this.updateHospitalityVisuals(false);
      this.updateDecorSlotsVisuals(false);
      this.updateWayfindingSigns();
      this.renderedFestivalKey = '';
      this.applyCameraFit(this.scale.width, this.scale.height);
    } else if (this.getHospitalityStateKey() !== this.renderedHospitalityKey) {
      this.updateHospitalityVisuals(false);
    }

    if (this.getDecorStateKey() !== this.renderedDecorKey) {
      this.updateDecorSlotsVisuals(false);
    }

    if (this.state.started && this.state.lastShiftPeriod && this.state.lastShiftPeriod !== this.lastObservedShiftPeriod) {
      this.lastObservedShiftPeriod = this.state.lastShiftPeriod;
      if (this.layout) {
        this.spawnFloatingText(
          this.layout.staffLoungePos.x,
          this.layout.staffLoungePos.y + 33,
          'Vardiya Değişimi',
          '#bae6fd'
        );
      }
    }

    const nightFactor = this.getNightFactor();
    if (this.terminalWidth!==this.routeWidth()) {
      this.terminalWidth=this.routeWidth();
      if (!this.terminalWidth && this.watchingTerminal) this.resetCameraView();
      else this.applyCameraFit(this.scale.width,this.scale.height);
    }
    this.visitors?.update(this.state,simDt,nightFactor);
    const isRain = this.state.activeWeather === 'rain';
    const lightsOn = nightFactor > 0.25 || isRain;

    if (this.state.started && !isGodMode(this.state)) {
      this.fuelTheftTimer = Math.max(0, this.fuelTheftTimer - simDt);
    }

    this.updateAmbientTraffic(simDt, lightsOn);
    this.updateCustomerSpawning(simDt);
    this.updateCustomerVehicles(simDt, lightsOn, nightFactor);
    this.updateFacilityVehicleSpawning(simDt);
    this.updateFacilityVehicles(simDt, lightsOn);
    this.updateRearFacilityTraffic(simDt, lightsOn);
    this.updateHospitalityTraffic(simDt, lightsOn, nightFactor);
    this.updateParkingSpawning(simDt);
    this.updateParkingVehicles(simDt, lightsOn);
    this.updateWalkInPedestrians(simDt);
    this.updatePedestrians(simDt);
    this.updateTanker(simDt, lightsOn);
    this.updateSupplyTruck(simDt, lightsOn);
    this.updateStockWarningBadges();
    this.measureVehicleSeparation();
    this.updateAttendants(simDt);
    this.updateShopSpecialists(simDt);
    this.updateBreakdowns(simDt);
    this.updateOilSpills(simDt);
    this.updateAirWaterService(simDt);
    this.updateSecurityCameras();
    this.updateFlagPoles();
    this.updateDynamicOverlayArt(simDt, nightFactor, isRain);
    this.updateFestivalDecor(nightFactor);
    this.updateParticles(dt);
    this.updateConfetti(dt);
    this.updateAtmosphereAndRain(dt, nightFactor, isRain);
    if(this.heat){
      this.heat.clear();
      if(!this.film)for(const v of this.collectRoadOccupants()){
        if(!v.moving&&v.stage!=='queued')continue;
        const color=v.waitTimer>5?0xe53234:v.waitTimer>1?0xffb229:0x29c585;
        this.heat.fillStyle(color,.26).fillCircle(v.x,v.y,30).lineStyle(2,color,.96).strokeCircle(v.x,v.y,26);
      }
    }
    if(!this.film)this.updateCameraShake(dt);
  }

  private collectRoadOccupants(): RoadOccupant[] {
    const list: RoadOccupant[] = [];
    for (const v of this.vehicles) {
      const moving =
        v.stage === 'entering' ||
        v.stage === 'exiting' ||
        (v.stage === 'queued' && v.dist < v.path.totalLength);
      list.push({
        uid: `c_${v.id}`,
        path: v.path, dist: v.dist,
        x: v.x,
        y: v.y,
        angle: v.angle,
        length: getVehiclePhysicalLength(v.kind),
        moving,
        stage: v.stage,
        waitTimer: v.waitTimer,
        stuckSec: v.stuckSec,
      });
    }
    for (const fv of this.facilityVehicles) {
      list.push({
        uid: `f_${fv.id}`,
        path: fv.path, dist: fv.dist,
        x: fv.x,
        y: fv.y,
        angle: fv.angle,
        length: fv.stage === 'servicing' ? Math.max(30, Math.round(116 * fv.baseScale)) : 56,
        moving: fv.stage !== 'servicing',
        stage: fv.stage,
        waitTimer: fv.waitTimer,
        stuckSec: fv.waitTimer,
      });
    }
    for (const pv of this.parkingVehicles) {
      list.push({
        uid: `p_${pv.id}`,
        path: pv.path, dist: pv.dist,
        x: pv.x,
        y: pv.y,
        angle: pv.angle,
        length: getVehiclePhysicalLength(pv.kind),
        moving: pv.stage !== 'parked',
        stage: pv.stage,
        waitTimer: pv.waitTimer,
        stuckSec: pv.stuckSec,
      });
    }
    for (const rv of this.rearFacilityVehicles) {
      list.push({
        uid: `rf_${rv.id}`,
        path: rv.path, dist: rv.dist,
        x: rv.x,
        y: rv.y,
        angle: rv.angle,
        length: rv.physicalLen,
        moving: rv.stage !== 'servicing',
        stage: rv.stage,
        waitTimer: rv.waitTimer,
        stuckSec: rv.stuckSec,
      });
    }
    for (const mv of this.motelVehicles) {
      list.push({
        uid: `mt_${mv.id}`,
        path: mv.path, dist: mv.dist,
        x: mv.x,
        y: mv.y,
        angle: mv.angle,
        length: mv.physicalLen,
        moving: mv.stage !== 'parked',
        stage: mv.stage === 'parked' ? 'servicing' : mv.stage,
        waitTimer: mv.waitTimer,
        stuckSec: mv.stuckSec,
      });
    }
    for (const dv of this.dinerVehicles) {
      list.push({
        uid: `dn_${dv.id}`,
        path: dv.path, dist: dv.dist,
        x: dv.x,
        y: dv.y,
        angle: dv.angle,
        length: dv.physicalLen,
        moving: dv.stage === 'entering' || dv.stage === 'advancing' || dv.stage === 'exiting',
        stage: dv.stage === 'ordering' || dv.stage === 'queued' ? 'servicing' : dv.stage,
        waitTimer: dv.waitTimer,
        stuckSec: dv.stuckSec,
      });
    }
    if (this.supplyTruck) {
      list.push({
        uid: 'supply_truck',
        path: this.supplyTruck.path, dist: this.supplyTruck.dist,
        x: this.supplyTruck.x,
        y: this.supplyTruck.y,
        angle: this.supplyTruck.angle,
        length: 62,
        moving: this.supplyTruck.stage !== 'unloading',
        stage: this.supplyTruck.stage === 'leaving' ? 'exiting' : this.supplyTruck.stage,
        waitTimer: this.supplyTruck.waitTimer,
        stuckSec: this.supplyTruck.stuckSec,
      });
    }
    if (this.tanker && this.tanker.stage !== 'idle') {
      list.push({
        uid: 'tanker',
        path: this.tanker.path, dist: this.tanker.dist,
        x: this.tanker.x,
        y: this.tanker.y,
        angle: this.tanker.angle,
        length: 102,
        moving: this.tanker.stage !== 'refilling',
        stage: this.tanker.stage === 'leaving' ? 'exiting' : this.tanker.stage,
        waitTimer: this.tanker.waitTimer,
        stuckSec: this.tanker.waitTimer,
      });
    }
    return list;
  }

  private isPathBlockedAhead(selfUid: string, occupants: RoadOccupant[]): boolean {
    const self = occupants.find(v => v.uid === selfUid);
    return Boolean(self && findRoadBlocker(this.layout, self, occupants));
  }

  private measureVehicleSeparation(): void {
    const occ = this.collectRoadOccupants();
    let waiting = 0;
    for (const car of occ) {
      if (car.stage === 'queued' || car.waitTimer > 0.5) waiting++;
      if (car.moving || car.stage === 'parked') {
        const daily = this.state.dailyTracker;
        daily.longestWait = Math.max(daily.longestWait ?? 0, car.waitTimer);
      }
    }
    this.state.waitingCars = waiting;
    let overlaps = 0;
    let minGap = 999;

    for (let i = 0; i < occ.length; i++) {
      const a = occ[i];
      for (let j = i + 1; j < occ.length; j++) {
        const b = occ[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        // Parallel vertical drive-in facility stalls (e.g. Tier 4 4-slot EV) sit intentionally side-by-side
        if (
          a.uid.startsWith('f_') &&
          b.uid.startsWith('f_') &&
          Math.abs(Math.sin(a.angle)) > 0.8 &&
          Math.abs(Math.sin(b.angle)) > 0.8 &&
          Math.abs(dx) >= 14
        ) {
          continue;
        }
        const d = Math.hypot(dx, dy);
        // Project onto both vehicle axes to check physical box overlap accurately
        const ax = Math.cos(a.angle);
        const ay = Math.sin(a.angle);
        const alongA = Math.abs(dx * ax + dy * ay);
        const acrossA = Math.abs(-dx * ay + dy * ax);
        const bx = Math.cos(b.angle);
        const by = Math.sin(b.angle);
        const alongB = Math.abs(dx * bx + dy * by);
        const acrossB = Math.abs(-dx * by + dy * bx);

        const bodyHalfSum = (a.length + b.length) * 0.34;
        const gap = d - bodyHalfSum;
        if (gap < minGap) minGap = gap;

        const sameCorridorOverlap =
          (alongA < (a.length + b.length) * 0.36 && acrossA < 20) ||
          (alongB < (a.length + b.length) * 0.36 && acrossB < 20);
        if (d < 26 || (d < bodyHalfSum && sameCorridorOverlap)) {
          overlaps += 1;
        }
      }
    }

    this.lastOverlapCount = overlaps;
    if (overlaps > this.maxOverlapEver) {
      this.maxOverlapEver = overlaps;
    }
    this.lastMinVehicleGap = Math.round(minGap);
  }

  private updateAmbientTraffic(simDt: number, lightsOn: boolean): void {
    const L = this.layout;
    this.ambientSpawnTimer -= simDt;
    if (this.ambientSpawnTimer <= 0) {
      const maxAmbient = this.state.settings.quality === 'battery' ? 4 : 7;
      if (this.ambientCars.length < maxAmbient) {
        const dir: 1 | -1 = Math.random() < 0.85 ? -1 : 1;
        const highwayGuardY = L.highwayTopY - 36;
        const eastSafe =
          dir === -1 ||
          (!this.vehicles.some((v) => v.y > highwayGuardY) &&
            !this.facilityVehicles.some((fv) => fv.y > highwayGuardY) &&
            !this.parkingVehicles.some((pv) => pv.y > highwayGuardY) &&
            !(this.tanker.stage !== 'idle' && this.tanker.y > highwayGuardY));
        if (eastSafe) {
          this.spawnAmbientCar(dir);
        }
      }
      this.ambientSpawnTimer = 1.6 + Math.random() * 2.2;
    }

    for (let i = this.ambientCars.length - 1; i >= 0; i--) {
      const c = this.ambientCars[i];
      let step=c.speed*simDt;
      for(const other of this.ambientCars){
        const gap=(other.x-c.x)*c.dir;
        if(other.dir===c.dir && gap>0) step=Math.min(step,Math.max(0,gap-(other.sprite.displayWidth+c.sprite.displayWidth)/2-12));
      }
      c.x += c.dir * step;
      c.sprite.setPosition(c.x, c.y).setDepth(this.getYSortDepth(c.y));
      this.applyVehicle25DPose(c.sprite, c.dir === 1 ? 0 : Math.PI, undefined, undefined, c.headlight, 50);
      c.headlight.setAlpha(lightsOn ? 0.58 : 0);

      const { left, width } = this.visibleWorld;
      if ((c.dir === -1 && c.x < Math.min(left, 0) - 180) || (c.dir === 1 && c.x > Math.max(left + width, L.worldW) + 180)) {
        c.sprite.destroy();
        c.headlight.destroy();
        this.ambientCars.splice(i, 1);
      }
    }
  }

  private updateCustomerSpawning(simDt: number): void {
    const anyLow = FUEL_TYPE_LIST.some((ft) => this.state.fuels[ft] < 15);
    const allEmpty = FUEL_TYPE_LIST.every((ft) => this.state.fuels[ft] < 15);
    const showBanner = this.state.started && anyLow && !this.state.tankerActive;
    this.lowFuelBanner.setVisible(showBanner);
    if (showBanner) {
      this.lowFuelBannerText.setText(allEmpty ? 'YAKIT TÜKENDİ • TANKER ÇAĞIR' : 'DÜŞÜK YAKIT • TANKER ÇAĞIR');
    }

    if (this.pendingBonusBuses > 0) {
      this.bonusBusSpawnTimer -= simDt;
      if (this.bonusBusSpawnTimer <= 0) {
        if (this.spawnCustomerVehicle(0, 'bus', 'dizel', false)) {
          this.pendingBonusBuses -= 1;
          this.bonusBusSpawnTimer = 2.6;
        } else {
          this.bonusBusSpawnTimer = 0.5;
        }
      }
      this.spawnTimer = Math.max(this.spawnTimer, 1.2);
      return;
    }

    this.spawnTimer -= simDt;
    if (this.spawnTimer <= 0) {
      this.spawnCustomerVehicle();
      const base = getSpawnIntervalSec(this.state);
      this.spawnTimer = this.state.started ? base * (0.75 + Math.random() * 0.5) : 3.5;
    }

    // Option B: Dedicated TIR Fast Diesel Bay spawning (Tier 3–4)
    if (this.state.started && isHeavyTruckBayUnlocked(this.state) && this.layout.tirBay) {
      this.tirSpawnTimer -= simDt*(flow(this.state.dayTimeHours).heavy>1?1.22:1);
      if (this.tirSpawnTimer <= 0) {
        const spawned = this.spawnTirVehicle();
        this.tirSpawnTimer = spawned ? 8.5 + Math.random() * 5.0 : 1.6;
      }
    }
  }

  private findFreeFacilitySlot(facility: ServiceFacilityKind, slotCount: number): number | undefined {
    const active = this.facilityVehicles.filter((fv) => fv.facility === facility);
    for (let slot = 0; slot < slotCount; slot++) {
      const occupied = active.some(
        (fv) => fv.serviceSlot === slot && (fv.stage !== 'exiting' || fv.dist < 74)
      );
      if (!occupied) return slot;
    }
    return undefined;
  }

  private updateFacilityVehicleSpawning(simDt: number): void {
    const isBattery = this.state.settings.quality === 'battery';
    const trafficBoost = Math.sqrt(Math.max(1, getExpansionTrafficMultiplier(this.state)));
    const intervalMult = (isBattery ? 1.45 : 1.0) / trafficBoost;
    const expDef = getStationExpansionDef(this.state.stationExpansion);

    // 1. Car Wash (1 slot in Tier 1–2, 2 slots in Tier 3–4)
    if (this.state.facilities.carWash >= 1) {
      this.carWashSpawnTimer -= simDt*(this.state.activeWeather==='rain'?.78:1);
      if (this.carWashSpawnTimer <= 0) {
        const freeSlot = this.findFreeFacilitySlot('carWash', expDef.carWashSlotCount);
        if (freeSlot !== undefined) {
          this.spawnFacilityVehicle('carWash', freeSlot);
        }
        const carWashFlow = Math.max(0.5, getFacilityFlowMultiplier(this.state, 'carWash'));
        this.carWashSpawnTimer = ((2.2 + Math.random() * 1.8) * intervalMult) / carWashFlow;
      }
    }

    // 2. Tire Service (1 slot in Tier 1–2, 2 slots in Tier 3–4)
    if (this.state.facilities.tireService >= 1) {
      this.tireSpawnTimer -= simDt;
      if (this.tireSpawnTimer <= 0) {
        const freeSlot = this.findFreeFacilitySlot('tireService', expDef.tireSlotCount);
        if (freeSlot !== undefined) {
          this.spawnFacilityVehicle('tireService', freeSlot);
        }
        const tireFlow = Math.max(0.5, getFacilityFlowMultiplier(this.state, 'tireService'));
        this.tireSpawnTimer = ((2.6 + Math.random() * 2.0) * intervalMult) / tireFlow;
      }
    }

    // 3. EV Charger (Rear Land — only spawns when Rear Land is unlocked & EV Charger >= 1)
    if (
      this.state.rearLandUnlocked &&
      this.state.facilities.evCharger >= 1 &&
      !this.hiddenForReveal.has('facility:evCharger')
    ) {
      this.evSpawnTimer -= simDt;
      if (this.evSpawnTimer <= 0) {
        const evTier = Math.max(1, Math.min(5, Math.ceil((this.state.facilities.evCharger * 5) / 8)));
        const evSlotCount = Math.min(
          this.layout.facilityServiceSlots.evSlots.length,
          evTier === 1 ? 2 : evTier === 2 ? 3 : evTier === 3 ? 4 : 5
        );
        const freeSlot = this.findFreeFacilitySlot('evCharger', evSlotCount);
        if (freeSlot !== undefined) {
          this.spawnFacilityVehicle('evCharger', freeSlot);
        }
        const evFlow = Math.max(0.5, getFacilityFlowMultiplier(this.state, 'evCharger'));
        this.evSpawnTimer = ((2.1 + Math.random() * 1.7) * intervalMult) / evFlow;
      }
    }
  }

  private updateCustomerVehicles(simDt: number, lightsOn: boolean, nightFactor: number): void {
    const L = this.layout;
    const securityBonus =
      nightFactor > 0.25 && this.state.staff.security > 0 ? getSecurityNightBonus(this.state) : null;
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const car = this.vehicles[i];
      const pump = car.isTirBay || car.bayIndex < 0 ? undefined : this.pumps[car.bayIndex];

      if (car.stage === 'queued') {
        // Advance forward smoothly if a lower-index queue slot is now empty
        if (car.queueSlotIndex > 0) {
          const lowerIdx = car.queueSlotIndex - 1;
          const slotTaken = this.vehicles.some(
            (v) => v.id !== car.id && v.stage === 'queued' && v.queueSlotIndex === lowerIdx
          );
          if (!slotTaken) {
            car.queueSlotIndex = lowerIdx;
            car.path = this.getQueueSlotPath({ x: car.x, y: car.y }, lowerIdx);
            car.dist = 0;
            car.waitTimer = 0;
          }
        }

        if (car.dist < car.path.totalLength) {
          const occupants = this.collectRoadOccupants();
          const blocked = this.isPathBlockedAhead(`c_${car.id}`, occupants);
          if (blocked) {
            car.waitTimer += simDt;
            car.stuckSec += simDt;
          } else {
            car.waitTimer = 0;
            car.stuckSec = 0;
            car.dist += car.speed * 0.92 * simDt;
          }
          const pose = samplePathAtDistance(car.path, car.dist);
          car.x = pose.x;
          car.y = pose.y;
          car.angle = pose.angle;
        } else {
          // Parked at queue slot facing North
          car.angle = -Math.PI / 2;
          car.waitTimer = 0;
          car.stuckSec = 0;
          car.queueWaitSec += simDt;

          // Frontmost queued car enters immediately when a pump bay+side is free and entryX merge is clear
          if (car.queueSlotIndex === 0) {
            const freeLane = this.findFreePumpLane(isPriorityVehicle(car.kind));
            if (freeLane && this.isEntryMergeClear(car.y)) {
              this.reservePumpSide(freeLane.pump, freeLane.side, car.id);
              car.bayIndex = freeLane.pump.index;
              car.side = freeLane.side;
              car.bayReleased = false;
              car.path = getBayEntryFromQueuePathForLayout(
                L,
                { x: car.x, y: car.y },
                freeLane.pump.index,
                freeLane.side
              );
              car.dist = 0;
              car.waitTimer = 0;
              car.stuckSec = 0;
              car.stage = 'entering';
              car.queueSlotIndex = -1;
            }
          }

          // Gentle patience drain ONLY if stuck waiting > 25s
          if (car.stage === 'queued' && car.queueWaitSec > 25 && this.state.started) {
            const drain = securityBonus ? 0.025 / Math.max(1, securityBonus.patienceMult) : 0.025;
            car.patience = Math.max(0, car.patience - drain * simDt);
            if (car.patience <= 0 && this.isEntryMergeClear(car.y)) {
              car.stage = 'exiting';
              car.queueSlotIndex = -1;
              car.bayReleased = true;
              car.path = buildSmoothPath(
                [
                  { x: car.x, y: car.y },
                  { x: L.entryX, y: car.y },
                  { x: L.entryX, y: L.upperExitY },
                  { x: L.exitX, y: L.upperExitY },
                  { x: L.exitX, y: L.highwayEastY },
                  { x: L.worldW + 90, y: L.highwayEastY },
                ],
                18
              );
              car.dist = 0;
              car.waitTimer = 0;
              car.stuckSec = 0;
            }
          }
        }
      } else if (car.stage === 'entering') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`c_${car.id}`, occupants);
        if (blocked) {
          car.waitTimer += simDt;
          car.stuckSec += simDt;
        } else {
          car.waitTimer = 0;
          car.stuckSec = 0;
          car.dist += car.speed * simDt;
        }

        const pose = samplePathAtDistance(car.path, car.dist);
        car.x = pose.x;
        car.y = pose.y;
        car.angle = pose.angle;

        if (car.dist >= car.path.totalLength) {
          car.stage = 'fueling';
          car.waitTimer = 0;
          car.stuckSec = 0;
          car.angle = 0; // Facing East neatly beside horizontal pump island or TIR dispenser
          car.fuelingElapsedSec = 0;
          const baseRate = getBaseFillRatePerSec(this.state, false) * (car.isTirBay ? 1.45 : 1.0);
          car.expectedFillDurationSec = 1 / Math.max(0.05, baseRate);
          car.fuelBadge.setVisible(true);
          car.barBg.setVisible(true);
          car.barFill.setVisible(true);
          if (!car.isTirBay) {
            this.maybeSpawnPedestrianFromCar(car);
          }
        }
      } else if (car.stage === 'fueling') {
        car.fuelingElapsedSec += simDt;
        const hasFuel = this.state.fuels[car.fuelType] > 0.5 || !this.state.started;
        const stalled = this.state.started && (!hasFuel || Boolean(pump?.broken));
        const hasAttendant =
          !car.isTirBay &&
          this.state.staffOps.restingSec <= 0 &&
          this.attendants.some((a) => {
            const bay=this.layout.pumpBays[car.bayIndex];
            return a.assignedBay===car.bayIndex && bay && Math.hypot(a.x-bay.pumpX+42,a.y-bay.pumpY)<10;
          });
        if (!stalled) {
          // Overdrive 2.0x & staff efficiency multipliers are applied inside getBaseFillRatePerSec;
          // TIR Fast Diesel Bay fills at 1.45x high-flow rate
          const fillRate = getBaseFillRatePerSec(this.state, hasAttendant) * (car.isTirBay ? 1.45 : 1.0);
          const deltaProgress = fillRate * simDt;
          car.fuelProgress = Math.min(1, car.fuelProgress + deltaProgress);
          if (this.state.started) {
            this.state.fuels[car.fuelType] = Math.max(
              0,
              this.state.fuels[car.fuelType] - car.fuelNeeded * deltaProgress
            );
          }
          car.patience = Math.min(1, car.patience + 0.1 * simDt);
        } else {
          const patienceDrain = securityBonus ? 0.055 / Math.max(1, securityBonus.patienceMult) : 0.055;
          car.patience = Math.max(0, car.patience - patienceDrain * simDt);
        }

        // Fuel badge + progress bar neatly above horizontal vehicle
        const barY = car.y - 24;
        car.fuelBadge.setPosition(car.x - 24, barY);
        car.barBg.setPosition(car.x + 8, barY);
        car.barFill.setPosition(car.x - 12, barY);
        car.barFill.width = Math.round(40 * car.fuelProgress);

        // Tiny red patience bar below horizontal vehicle when stalled
        if (stalled) {
          const patY = car.y + 22;
          car.patBarBg.setVisible(true).setPosition(car.x, patY);
          car.patBarFill.setVisible(true).setPosition(car.x - 18, patY);
          car.patBarFill.width = Math.max(0, Math.round(36 * car.patience));
          if (car.patience < 0.35 && !this.isReduceMotion()) {
            car.patBarFill.setAlpha(0.6 + Math.sin(this.clockSec * 14) * 0.4);
          } else {
            car.patBarFill.setAlpha(1);
          }
        } else {
          car.patBarBg.setVisible(false);
          car.patBarFill.setVisible(false);
        }

        const resolveExitPath = (): SampledPath => {
          if (car.isTirBay && this.tirExitPath) return this.tirExitPath;
          return car.side === 'bottom'
            ? this.bayExitPathsBottom[car.bayIndex]
            : this.bayExitPathsTop[car.bayIndex];
        };

        if (car.patience <= 0) {
          car.stage = 'exiting';
          car.path = resolveExitPath();
          car.dist = 0;
          car.waitTimer = 0;
          car.stuckSec = 0;
          car.fuelBadge.setVisible(false);
          car.priorityBadge?.setVisible(false);
          car.priorityRing?.setVisible(false);
          car.barBg.setVisible(false);
          car.barFill.setVisible(false);
          car.patBarBg.setVisible(false);
          car.patBarFill.setVisible(false);
          // Delayed bay/side release: keep slot locked until car physically clears the island!

          adjustStarRating(this.state, -0.12);
          this.spawnFloatingText(car.x, car.y - 28, '-0.12 Puan', '#f87171');
          this.bus.emit('toast', {
            text: 'Bir müşteri beklemekten sıkılıp ayrıldı (-0.12 Puan).',
            tone: 'warn',
          });
          this.bus.emit('state:changed');
        } else if (car.fuelProgress >= 1) {
          car.stage = 'exiting';
          car.path = resolveExitPath();
          car.dist = 0;
          car.waitTimer = 0;
          car.stuckSec = 0;
          car.fuelBadge.setVisible(false);
          car.priorityBadge?.setVisible(false);
          car.priorityRing?.setVisible(false);
          car.barBg.setVisible(false);
          car.barFill.setVisible(false);
          car.patBarBg.setVisible(false);
          car.patBarFill.setVisible(false);
          // Delayed bay/side release: keep slot locked until car physically clears the island!

          if (this.state.started) {
            if (car.isTirBay) {
              const revenue = getHeavyTruckRevenue(this.state, car.fuelNeeded);
              addCash(this.state, revenue);
              this.state.stats.carsServed += 1;
              this.state.stats.litersSold += car.fuelNeeded;
              recordDailyMetric(this.state, {
                carsServed: 1,
                litersSold: car.fuelNeeded,
                facilityName: 'Ağır Vasıta TIR',
                facilityRevenue: revenue,
              });
              adjustStarRating(this.state, 0.04);
              if (this.state.loyalty.tier > 0) {
                recordLoyaltyVisit(this.state, car.fuelNeeded);
              }
              soundEngine.playCashRegister(true);
              this.burstParticles(car.x, car.y - 10, 'p_spark', 12);
              this.spawnFloatingText(car.x, car.y - 30, `TIR +${formatTL(revenue)}`, '#fde047', {
                pill: true,
                pillColor: 0xf59e0b,
                fontSize: '13px',
              });
              this.handleCatalogVisit(this.resolveVehicleCatalogId(car.texKey, car.kind), car.x, car.y - 44);
              this.handleContractResult(
                recordContractProgress(this.state, 'cars', 1),
                car.x,
                car.y - 30
              );
              this.handleContractResult(
                recordContractProgress(this.state, 'liters', car.fuelNeeded),
                car.x,
                car.y - 30
              );
              this.bus.emit('state:changed');
            } else {
              const revenue = getFuelRevenueForVehicle(this.state, car.kind, car.fuelType, car.fuelNeeded);
              addCash(this.state, revenue);
              this.state.stats.carsServed += 1;
              this.state.stats.litersSold += car.fuelNeeded;
              recordDailyMetric(this.state, {
                carsServed: 1,
                litersSold: car.fuelNeeded,
                facilityName: 'Akaryakıt Pompası',
                facilityRevenue: revenue,
              });
              this.handleCatalogVisit(
                this.resolveVehicleCatalogId(car.texKey, car.kind),
                car.x,
                car.y - 44
              );
              adjustStarRating(this.state, car.kind === 'vip' ? 0.05 : 0.02);
              if (car.kind === 'vip') {
                this.state.stats.vipServed += 1;
                this.addTrauma(0.24);
              }
              if (this.state.loyalty.tier > 0) {
                recordLoyaltyVisit(this.state, car.fuelNeeded);
              }

              const fastServed =
                car.playerBoosted || car.fuelingElapsedSec <= car.expectedFillDurationSec * 1.15;
              const special = isSpecialCustomer(car.kind)
                ? handleSpecialCustomerServed(this.state, car.kind, fastServed)
                : null;

              const isHighlight = car.kind === 'vip' || car.kind === 'influencer' || isPriorityVehicle(car.kind);
              soundEngine.playCashRegister(isHighlight);
              this.burstParticles(car.x, car.y - 10, 'p_spark', isHighlight ? 12 : 7);

              if (special && special.isSpecial) {
                const totalCash = revenue + special.bonusCash;
                if (isPriorityVehicle(car.kind)) {
                  if (fastServed) {
                    this.spawnFloatingText(
                      car.x,
                      car.y - 34,
                      `Öncelik +${formatTL(totalCash)} • +${special.starDelta.toFixed(1)}★`,
                      '#7dd3fc',
                      {
                        pill: true,
                        pillColor: car.kind === 'ambulance' ? 0xef4444 : 0x2563eb,
                        fontSize: '12px',
                      }
                    );
                    this.bus.emit('toast', { text: special.toast, tone: 'success' });
                  } else {
                    this.spawnFloatingText(car.x, car.y - 28, `+${formatTL(totalCash)}`, '#4ade80');
                  }
                } else if (car.kind === 'influencer') {
                  this.spawnFloatingText(
                    car.x,
                    car.y - 34,
                    `İnfluencer +${special.starDelta.toFixed(1)}★ • +%${special.marketShareDelta.toFixed(1)} Pazar!`,
                    '#f472b6',
                    { pill: true, pillColor: 0xec4899, fontSize: '12px' }
                  );
                  this.bus.emit('toast', { text: special.toast, tone: 'gold' });
                } else {
                  const tag = car.kind === 'taxi' ? 'Taksi' : 'Kurye';
                  this.spawnFloatingText(car.x, car.y - 28, `+${formatTL(totalCash)} ${tag}`, '#fde047');
                }
              } else {
                this.spawnFloatingText(
                  car.x,
                  car.y - 28,
                  car.kind === 'vip' ? `VIP +${formatTL(revenue)}` : `+${formatTL(revenue)}`,
                  car.kind === 'vip' ? '#fde047' : '#4ade80'
                );
              }

              this.handleContractResult(
                recordContractProgress(this.state, 'cars', 1),
                car.x,
                car.y - 28
              );
              this.handleContractResult(
                recordContractProgress(this.state, 'liters', car.fuelNeeded),
                car.x,
                car.y - 28
              );
              this.bus.emit('state:changed');
            }
          }

          // ~50% of non-TIR passenger cars route into the Right-Side Otopark if unlocked & a bay is free
          const canPark =
            !car.isTirBay &&
            car.kind !== 'truck' &&
            car.kind !== 'bus' &&
            car.kind !== 'ambulance' &&
            car.kind !== 'police' &&
            (this.state.upgrades.parkingLot ?? 0) >= 1 &&
            Math.random() < 0.50;
          if (canPark) {
            const freeParkSlot = this.findFreeParkingSlot();
            if (freeParkSlot !== null) {
              this.maybeSpawnHappyReaction(car);
              this.spawnParkingVehicleFromFuelCar(car, freeParkSlot);
              this.vehicles.splice(i, 1);
              continue;
            }
          }

          // Occasional fuel theft event on departing standard customer cars
          if (
            this.state.started &&
            !isGodMode(this.state) &&
            this.fuelTheftTimer <= 0 &&
            !car.isTirBay &&
            !isPriorityVehicle(car.kind) &&
            !isSpecialCustomer(car.kind) &&
            car.kind !== 'truck' &&
            car.kind !== 'bus'
          ) {
            this.markCarAsFuelThief(car);
          }

          if (!car.isFuelThief) {
            this.maybeSpawnHappyReaction(car);
          }
        }
      } else if (car.stage === 'exiting') {
        if (car.isFuelThief) {
          car.theftElapsedSec += simDt;
          if (this.state.staff.security >= 1 && car.theftElapsedSec >= 1.2) {
            this.catchFuelThief(car, true);
          }
        }
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`c_${car.id}`, occupants);
        if (blocked) {
          car.waitTimer += simDt;
          car.stuckSec += simDt;
        } else {
          car.waitTimer = 0;
          car.stuckSec = 0;
          const speedMult = car.isFuelThief ? 1.24 : 1.08;
          car.dist += car.speed * speedMult * simDt;
        }

        const pose = samplePathAtDistance(car.path, car.dist);
        car.x = pose.x;
        car.y = pose.y;
        car.angle = pose.angle;

        // Delayed bay/side release ONLY after fully clearing the horizontal pump island or TIR bay
        if (!car.bayReleased) {
          if (car.isTirBay && L.tirBay) {
            if (car.dist >= 96 && car.x >= L.tirBay.stopX + 86) {
              this.releaseVehicleReservation(car);
            }
          } else {
            const bay = L.pumpBays[car.bayIndex];
            if (bay && car.dist >= 78 && car.x >= bay.stopX + 68) {
              this.releaseVehicleReservation(car);
            }
          }
        }

        if (car.dist >= car.path.totalLength) {
          if (car.isFuelThief) {
            this.bus.emit('toast', { text: 'Kaçak araç uzaklaştı', tone: 'warn' });
          }
          this.destroyCustomerVehicle(car);
          this.vehicles.splice(i, 1);
          continue;
        }
      }

      if (car.popScale > 0) {
        car.popScale = Math.max(0, car.popScale - simDt * 0.9);
      }
      const s = car.baseScale;
      const sx = s * (1 + car.popScale);
      const sy = s * (1 - car.popScale * 0.55);
      car.sprite.setPosition(car.x, car.y).setDepth(this.getYSortDepth(car.y));
      car.sprite.setData('baseScaleX', sx);
      car.sprite.setData('baseScaleY', sy);
      car.sprite.setScale(sx, sy);
      const poseAngle = car.stage === 'fueling' ? 0 : car.angle;
      const frontOffset = Math.round(getVehicleHeadlightOffset(car.kind) / Math.max(0.25, s));
      this.applyVehicle25DPose(car.sprite, poseAngle, undefined, undefined, car.headlight, frontOffset);
      car.hitZone.setPosition(car.x, car.y);
      if (car.theftPill) {
        car.theftPill.setPosition(car.x, car.y - 30);
        if (!this.isReduceMotion()) {
          const pulse = 1 + Math.sin(this.clockSec * 8) * 0.04;
          car.theftPill.setScale(pulse);
        }
      }

      // Update priority vehicle badge & <= 1.8Hz gentle pulse ring (static when reduceMotion is active)
      if (car.priorityBadge && car.priorityRing) {
        const showPriority = car.stage !== 'exiting';
        car.priorityBadge.setVisible(showPriority);
        car.priorityRing.setVisible(showPriority);
        if (showPriority) {
          const badgeY = car.stage === 'fueling' ? car.y - 40 : car.y - 24;
          car.priorityBadge.setPosition(car.x, badgeY);
          car.priorityRing.setPosition(car.x, badgeY);
          if (this.isReduceMotion()) {
            const staticColor = car.kind === 'ambulance' ? 0xef4444 : 0x2563eb;
            car.priorityRing.setScale(1).setAlpha(0.75).setStrokeStyle(2, staticColor, 0.85);
          } else {
            // Strictly <= 1.8 Hz (1.4 Hz smooth oscillation)
            const wave = Math.sin(this.clockSec * 1.4 * Math.PI * 2);
            const ringColor = wave >= 0 ? 0xef4444 : 0x2563eb;
            car.priorityRing
              .setScale(0.95 + Math.abs(wave) * 0.14)
              .setAlpha(0.55 + Math.abs(wave) * 0.35)
              .setStrokeStyle(2, ringColor, 0.88);
          }
        }
      }

      car.headlight.setAlpha(lightsOn ? (car.stage === 'fueling' || car.stage === 'queued' ? 0.35 : 0.7) : 0);
    }
  }

  private computeTireLiftFactor(fv: FacilityVehicle): number {
    if (fv.facility !== 'tireService' || fv.stage !== 'servicing') return 0;
    const p = Phaser.Math.Clamp(1 - fv.serviceTimer / Math.max(0.1, fv.serviceDuration), 0, 1);
    if (p < 0.22) {
      const t = p / 0.22;
      return t * t * (3 - 2 * t);
    }
    if (p <= 0.78) {
      return 1;
    }
    const t = (1 - p) / 0.22;
    return t * t * (3 - 2 * t);
  }

  private updateFacilityVehicles(simDt: number, lightsOn: boolean): void {
    const overdriveSpeedMult = this.state.overdriveTimerSec > 0 ? 1.35 : 1.0;
    const detailerSpeedMult = getFacilityServiceSpeedMultiplier(this.state);
    const isBattery = this.state.settings.quality === 'battery';
    const reduceMotion = this.isReduceMotion();

    for (let i = this.facilityVehicles.length - 1; i >= 0; i--) {
      const fv = this.facilityVehicles[i];

      if (fv.stage === 'entering') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`f_${fv.id}`, occupants);
        if (blocked) {
          fv.waitTimer += simDt;
        } else {
          fv.waitTimer = 0;
          fv.dist += fv.speed * simDt;
        }

        const pose = samplePathAtDistance(fv.path, fv.dist);
        fv.x = pose.x;
        fv.y = pose.y;
        fv.angle = pose.angle;

        if (fv.dist >= fv.path.totalLength) {
          fv.stage = 'servicing';
          fv.waitTimer = 0;
          fv.serviceTimer = fv.serviceDuration;
          fv.fxTimer = 0.22;
          fv.angle = -Math.PI / 2;
          fv.barBg.setVisible(true);
          fv.barFill.setVisible(true);
          const barOffsetY = Math.max(18, Math.round(62 * fv.baseScale));
          if (fv.pctText) {
            fv.pctText.setText('%0').setPosition(fv.x, fv.y - barOffsetY - 10).setVisible(true);
          }
          if (fv.liftShadow) {
            fv.liftShadow.setVisible(true);
          }
          if (fv.facility === 'evCharger' && this.state.started) {
            soundEngine.playEvPlugIn();
          }
        }
      } else if (fv.stage === 'servicing') {
        const rate = (1 / Math.max(1.2, fv.serviceDuration)) * overdriveSpeedMult * detailerSpeedMult;
        fv.progress = Math.min(1, fv.progress + rate * simDt);
        fv.serviceTimer = Math.max(0, fv.serviceDuration * (1 - fv.progress));

        if (fv.mudOverlay) {
          fv.mudOverlay.setAlpha(Math.max(0, 0.92 * (1 - fv.progress)));
        }

        const sweepAmp = 32 * fv.baseScale;
        if (fv.facility === 'carWash' && !isBattery) {
          fv.fxTimer -= simDt;
          if (fv.fxTimer <= 0) {
            const sweepY = fv.y + (reduceMotion ? 0 : Math.sin(this.time.now * 0.0045 + fv.serviceSlot) * sweepAmp);
            const sideOffset = (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 14) * fv.baseScale;
            this.burstParticles(fv.x + sideOffset, sweepY, 'p_foam', 2);
            fv.fxTimer = 0.24;
          }
        } else if (fv.facility === 'tireService' && !isBattery) {
          const liftT = this.computeTireLiftFactor(fv);
          if (liftT > 0.8) {
            fv.fxTimer -= simDt;
            if (fv.fxTimer <= 0) {
              const wheelX = fv.x + (Math.random() < 0.5 ? -1 : 1) * 28 * fv.baseScale;
              const wheelY = fv.y + (Math.random() < 0.5 ? -1 : 1) * 28 * fv.baseScale;
              this.burstParticles(wheelX, wheelY, 'p_foam', 1);
              fv.fxTimer = 0.52 + Math.random() * 0.34;
            }
          }
        }

        const barOffsetY = Math.max(18, Math.round(62 * fv.baseScale));
        const innerBarW = Math.max(16, Math.min(36, Math.round(fv.laneW - 5)));
        fv.barBg.setPosition(fv.x, fv.y - barOffsetY);
        fv.barBg.width = innerBarW + 2;
        fv.barFill.setPosition(fv.x - innerBarW * 0.5, fv.y - barOffsetY);
        fv.barFill.width = Math.round(innerBarW * fv.progress);
        if (fv.pctText) {
          fv.pctText.setPosition(fv.x, fv.y - barOffsetY - 10).setText(`%${Math.round(fv.progress * 100)}`);
        }

        if (fv.progress >= 1) {
          fv.stage = 'exiting';
          fv.waitTimer = 0;
          fv.serviceTimer = 0;
          fv.barBg.setVisible(false);
          fv.barFill.setVisible(false);
          fv.pctText?.setVisible(false);
          fv.liftShadow?.setVisible(false);
          if (fv.mudOverlay) fv.mudOverlay.setAlpha(0);
          fv.dist = 0;
          fv.path =
            fv.facility === 'evCharger'
              ? getEvExitPathForLayout(this.layout, fv.serviceSlot)
              : buildFacilityExitPathForLayout(this.layout, { x: fv.x, y: fv.y });

          if (fv.facility === 'carWash') {
            // Crisp white sparkle + rinse burst on wash completion
            this.burstParticles(fv.x, fv.y - 4, 'p_foam', isBattery ? 4 : 10);
            this.burstParticles(fv.x, fv.y - 6, 'p_spark', isBattery ? 3 : 8);
            if (this.state.started) {
              const payout = getCarWashPayout(this.state);
              addCash(this.state, payout);
              recordFacilityTransaction(this.state, 'carWash', payout, false);
              recordDailyMetric(this.state, {
                carsServed: 1,
                facilityName: 'Oto Yıkama',
                facilityRevenue: payout,
              });
              this.state.stats.carsWashed += 1;
              soundEngine.playWashBubbles();
              this.spawnFloatingText(fv.x, fv.y - 32, `+${formatTL(payout)} Yıkama`, '#38bdf8');
              this.handleCatalogVisit(this.resolveVehicleCatalogId(fv.texKey), fv.x, fv.y - 44);
              this.handleContractResult(
                recordContractProgress(this.state, 'special', 1),
                fv.x,
                fv.y - 32
              );
              this.bus.emit('facility:serviceComplete', { facility: 'carWash', amount: payout });
              const combo = tryResolveCrossSellCombo(this.state, 'carWash');
              if (combo?.triggered) {
                const targetPlot = this.layout.facilityPlots.find((p) => p.id === combo.targetFacility);
                const cx = targetPlot ? targetPlot.x : fv.x;
                const cy = targetPlot ? targetPlot.y - 18 : fv.y - 50;
                this.spawnFloatingText(cx, cy, `+${formatTL(combo.amount)} Kombo!`, '#fde68a');
                this.burstParticles(cx, cy + 10, 'p_spark', isBattery ? 3 : 7);
              }
              this.bus.emit('state:changed');
            }
          } else if (fv.facility === 'tireService') {
            if (this.state.started) {
              const payout = getTireServicePayout(this.state);
              addCash(this.state, payout);
              recordFacilityTransaction(this.state, 'tireService', payout, false);
              recordDailyMetric(this.state, {
                carsServed: 1,
                facilityName: 'Lastik & Bakım',
                facilityRevenue: payout,
              });
              this.state.stats.tiresServiced += 1;
              soundEngine.playCashRegister(false);
              this.burstParticles(fv.x, fv.y - 8, 'p_spark', isBattery ? 4 : 9);
              this.spawnFloatingText(fv.x, fv.y - 32, `+${formatTL(payout)} Bakım`, '#f59e0b');
              this.handleCatalogVisit(this.resolveVehicleCatalogId(fv.texKey), fv.x, fv.y - 44);
              this.handleContractResult(
                recordContractProgress(this.state, 'special', 1),
                fv.x,
                fv.y - 32
              );
              this.bus.emit('facility:serviceComplete', { facility: 'tireService', amount: payout });
              this.bus.emit('state:changed');
            }
          } else {
            if (this.state.started) {
              const payout = getEvChargePayout(this.state);
              addCash(this.state, payout);
              recordFacilityTransaction(this.state, 'evCharger', payout, false);
              recordDailyMetric(this.state, {
                carsServed: 1,
                evCharged: 1,
                facilityName: 'EV Hızlı Şarj',
                facilityRevenue: payout,
              });
              this.state.stats.evCharged += 1;
              soundEngine.playEvChime();
              this.burstParticles(fv.x, fv.y - 8, 'p_spark', isBattery ? 4 : 10);
              this.spawnFloatingText(fv.x, fv.y - 32, `+${formatTL(payout)} EV Şarj`, '#22c55e');
              this.handleCatalogVisit(this.resolveVehicleCatalogId(fv.texKey, 'ev'), fv.x, fv.y - 44);
              this.handleContractResult(
                recordContractProgress(this.state, 'special', 1),
                fv.x,
                fv.y - 32
              );
              this.bus.emit('facility:serviceComplete', { facility: 'evCharger', amount: payout });
              const combo = tryResolveCrossSellCombo(this.state, 'evCharger');
              if (combo?.triggered) {
                const targetPlot = this.layout.facilityPlots.find((p) => p.id === combo.targetFacility);
                const cx = targetPlot ? targetPlot.x : fv.x;
                const cy = targetPlot ? targetPlot.y - 18 : fv.y - 50;
                this.spawnFloatingText(cx, cy, `+${formatTL(combo.amount)} Kombo!`, '#fde68a');
                this.burstParticles(cx, cy + 10, 'p_spark', isBattery ? 3 : 7);
              }
              this.bus.emit('state:changed');
            }
          }
        }
      } else if (fv.stage === 'exiting') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`f_${fv.id}`, occupants);
        if (blocked) {
          fv.waitTimer += simDt;
        } else {
          fv.waitTimer = 0;
          fv.dist += fv.speed * 1.1 * simDt;
        }

        const pose = samplePathAtDistance(fv.path, fv.dist);
        fv.x = pose.x;
        fv.y = pose.y;
        fv.angle = pose.angle;

        if (fv.dist >= fv.path.totalLength) {
          this.destroyFacilityVehicle(fv);
          this.facilityVehicles.splice(i, 1);
          continue;
        }
      }

      if (fv.popScale > 0) {
        fv.popScale = Math.max(0, fv.popScale - simDt * 0.9);
      }
      const liftT = this.computeTireLiftFactor(fv);
      const liftScale = 1 + 0.085 * liftT;
      const s = fv.baseScale * liftScale;
      const sx = s * (1 + fv.popScale);
      const sy = s * (1 - fv.popScale * 0.55);
      const spriteY = fv.y - 2.5 * liftT;
      fv.sprite.setPosition(fv.x, spriteY).setDepth(this.getYSortDepth(fv.y));
      fv.sprite.setData('baseScaleX', sx);
      fv.sprite.setData('baseScaleY', sy);
      fv.sprite.setScale(sx, sy);
      if (fv.mudOverlay) {
        fv.mudOverlay.setScale(sx, sy);
      }
      const poseAngle = fv.stage === 'servicing' ? -Math.PI / 2 : fv.angle;
      this.applyVehicle25DPose(
        fv.sprite,
        poseAngle,
        fv.liftShadow ?? undefined,
        fv.mudOverlay ?? undefined,
        fv.headlight,
        48
      );
      if (fv.liftShadow) {
        if (fv.facility === 'tireService' && fv.stage === 'servicing') {
          fv.liftShadow
            .setVisible(true)
            .setPosition(fv.x + 1.5 * liftT, fv.y + 7 + 3 * liftT)
            .setRotation(0)
            .setScale(0.76 * (1 + 0.09 * liftT), 1 + 0.09 * liftT)
            .setAlpha(0.32 - 0.12 * liftT)
            .setDepth(Math.max(10.5, fv.sprite.depth - 0.18));
        } else {
          fv.liftShadow.setVisible(false);
        }
      }
      fv.hitZone.setPosition(fv.x, fv.y);
      fv.headlight.setAlpha(lightsOn ? (fv.stage === 'servicing' ? 0.25 : 0.65) : 0);
    }
  }

  private destroyParkingVehicle(pv: ParkingVehicle): void {
    if (!pv.slotReleased && this.occupiedParkingSlots.get(pv.slotIndex) === pv.id) {
      this.occupiedParkingSlots.delete(pv.slotIndex);
      pv.slotReleased = true;
    }
    if (pv.releasePumpBay) {
      const pump = this.pumps[pv.releasePumpBay.bayIndex];
      if (pump) {
        if (pump.reservedTopVehicleId === pv.releasePumpBay.vehicleId) pump.reservedTopVehicleId = null;
        if (pump.reservedBottomVehicleId === pv.releasePumpBay.vehicleId) pump.reservedBottomVehicleId = null;
      }
      pv.releasePumpBay = undefined;
    }
    this.releaseRoadVisual(pv);
    pv.barBg.destroy();
    pv.barFill.destroy();
  }

  private computeParkingDuration(): number {
    const valetEase = Math.max(
      0.75,
      Math.min(1.25, 1 + (getValetTurnoverMultiplier(this.state) - 1) * 0.25)
    );
    return Math.max(18, (22 + Math.random() * 10) / valetEase);
  }

  private findFreeParkingSlot(): number | null {
    const lvl = this.state.upgrades.parkingLot ?? 0;
    if (lvl <= 0) return null;
    const capacity = Math.min(getParkingCapacity(lvl), this.layout.parkingSlots.length);
    for (let slotIdx = 0; slotIdx < capacity; slotIdx++) {
      if (!this.occupiedParkingSlots.has(slotIdx)) {
        return slotIdx;
      }
    }
    return null;
  }

  private spawnParkingVehicleFromFuelCar(car: CustomerVehicle, slotIndex: number): void {
    const L = this.layout;
    const id = this.nextParkingVehicleId++;
    this.occupiedParkingSlots.set(slotIndex, id);

    // Route via invisible parkingApproachX (38-40px left of exitX) so northbound parking cars never meet southbound exiting cars head-on
    const path = getParkingFromPointPathForLayout(L, { x: car.x, y: car.y }, slotIndex);

    const texKey = car.texKey;
    const baseScale = car.baseScale;
    const bay = L.pumpBays[car.bayIndex];
    const releasePumpBay =
      !car.bayReleased && bay
        ? {
            bayIndex: car.bayIndex,
            side: car.side,
            vehicleId: car.id,
            stopX: bay.stopX,
          }
        : undefined;

    // Destroy original CustomerVehicle visuals without releasing its pump reservation (handed off above)
    car.bayReleased = true;
    this.destroyCustomerVehicle(car);

    const headlight = this.add
      .image(car.x, car.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.58, 0.48)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(10.6);

    const sprite = this.add
      .image(car.x, car.y, texKey)
      .setScale(baseScale)
      .setDepth(this.getYSortDepth(car.y));

    this.applyVehicle25DPose(
      sprite,
      car.angle,
      undefined,
      undefined,
      headlight,
      Math.round(getVehicleHeadlightOffset(car.kind) / Math.max(0.25, baseScale))
    );

    const barBg = this.add
      .rectangle(car.x, car.y - 22, 34, 4.5, 0x0b1426, 0.9)
      .setStrokeStyle(1, 0x475569, 0.85)
      .setVisible(false)
      .setDepth(25.5);

    const barFill = this.add
      .rectangle(car.x - 16, car.y - 22, 0, 2.5, 0x22c55e, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(25.6);

    this.parkingVehicles.push({
      id,
      kind: car.kind,
      slotIndex,
      stage: 'entering',
      path,
      dist: 0,
      speed: car.speed,
      waitTimer: 0,
      stuckSec: 0,
      parkTimer: 0,
      parkDuration: this.computeParkingDuration(),
      baseScale,
      sprite,
      headlight,
      barBg,
      barFill,
      x: car.x,
      y: car.y,
      angle: car.angle,
      slotReleased: false,
      releasePumpBay,
    });
    this.updateParkingVisuals();
  }

  private spawnDirectParkingVehicle(): boolean {
    if (!this.state.started) return false;
    if ((this.state.upgrades.parkingLot ?? 0) <= 0) return false;
    const slotIndex = this.findFreeParkingSlot();
    if (slotIndex === null) return false;
    if (!this.isEntranceClear(58)) return false;

    const L = this.layout;
    const id = this.nextParkingVehicleId++;
    this.occupiedParkingSlots.set(slotIndex, id);

    const kind: VehicleKind = Math.random() < 0.6 ? 'sedan' : 'suv';
    const texKey = this.pickTextureForKind(kind);
    const baseScale = this.getVehicleDisplayScale(kind, texKey);
    const path = getParkingEntryPathForLayout(L, slotIndex);
    const startPose = samplePathAtDistance(path, 0);

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.58, 0.48)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(10.6);

    const sprite = this.add
      .image(startPose.x, startPose.y, texKey)
      .setScale(baseScale)
      .setDepth(this.getYSortDepth(startPose.y));

    this.applyVehicle25DPose(
      sprite,
      startPose.angle,
      undefined,
      undefined,
      headlight,
      Math.round(getVehicleHeadlightOffset(kind) / Math.max(0.25, baseScale))
    );

    const barBg = this.add
      .rectangle(startPose.x, startPose.y - 22, 34, 4.5, 0x0b1426, 0.9)
      .setStrokeStyle(1, 0x475569, 0.85)
      .setVisible(false)
      .setDepth(25.5);

    const barFill = this.add
      .rectangle(startPose.x - 16, startPose.y - 22, 0, 2.5, 0x22c55e, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(25.6);

    this.parkingVehicles.push({
      id,
      kind,
      slotIndex,
      stage: 'entering',
      path,
      dist: 0,
      speed: VEHICLE_SPECS[kind].speed,
      waitTimer: 0,
      stuckSec: 0,
      parkTimer: 0,
      parkDuration: this.computeParkingDuration(),
      baseScale,
      sprite,
      headlight,
      barBg,
      barFill,
      x: startPose.x,
      y: startPose.y,
      angle: startPose.angle,
      slotReleased: false,
    });
    this.updateParkingVisuals();
    return true;
  }

  private isExitClearForParking(pv: ParkingVehicle): boolean {
    const occupants = this.collectRoadOccupants();
    const self = occupants.find(v => v.uid === `p_${pv.id}`);
    return Boolean(self && !parkingExitBlocker(this.layout, self, occupants));
  }

  private updateParkingSpawning(simDt: number): void {
    if (!this.state.started || (this.state.upgrades.parkingLot ?? 0) <= 0) return;
    this.parkingSpawnTimer -= simDt;
    if (this.parkingSpawnTimer <= 0) {
      this.spawnDirectParkingVehicle();
      const valetMult = Math.max(1, getValetTurnoverMultiplier(this.state));
      const parkMult = Math.max(1, getRearParkTrafficMultiplier(this.state));
      this.parkingSpawnTimer = (3.6 + Math.random() * 2.4) / (valetMult * parkMult);
    }
  }

  private updateParkingVehicles(simDt: number, lightsOn: boolean): void {
    const L = this.layout;
    for (let i = this.parkingVehicles.length - 1; i >= 0; i--) {
      const pv = this.parkingVehicles[i];

      if (pv.stage === 'entering') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`p_${pv.id}`, occupants);
        if (blocked) {
          pv.waitTimer += simDt;
          pv.stuckSec += simDt;
        } else {
          pv.waitTimer = 0;
          pv.stuckSec = 0;
          pv.dist += pv.speed * simDt;
        }

        const pose = samplePathAtDistance(pv.path, pv.dist);
        pv.x = pose.x;
        pv.y = pose.y;
        pv.angle = pose.angle;

        // Release handed-off pump bay ONLY after fully clearing the island
        if (pv.releasePumpBay && pv.dist >= 78 && pv.x >= pv.releasePumpBay.stopX + 68) {
          const pump = this.pumps[pv.releasePumpBay.bayIndex];
          if (pump) {
            if (pump.reservedTopVehicleId === pv.releasePumpBay.vehicleId) pump.reservedTopVehicleId = null;
            if (pump.reservedBottomVehicleId === pv.releasePumpBay.vehicleId) pump.reservedBottomVehicleId = null;
          }
          pv.releasePumpBay = undefined;
        }

        if (pv.dist >= pv.path.totalLength) {
          pv.stage = 'parked';
          pv.waitTimer = 0;
          pv.stuckSec = 0;
          pv.angle = 0;
          pv.parkTimer = 0;
          pv.parkDuration = this.computeParkingDuration();
          pv.barBg.setVisible(true);
          pv.barFill.setVisible(true);
          this.spawnParkingShopperPedestrian(pv);
          this.updateParkingVisuals();
        }
      } else if (pv.stage === 'parked') {
        pv.parkTimer += simDt;
        const progress = Math.min(1, pv.parkTimer / Math.max(1.2, pv.parkDuration));
        const barColor =
          progress > 0.85
            ? 0x38bdf8 // crisp sky: about to depart
            : pv.parkDuration >= 26
              ? 0xf59e0b // warm amber: long stay
              : 0x22c55e; // crisp emerald: short stay
        pv.barBg.setPosition(pv.x, pv.y - 22);
        pv.barFill.setPosition(pv.x - 16, pv.y - 22);
        pv.barFill.setFillStyle(barColor, 1);
        pv.barFill.width = Math.round(32 * progress);

        const shopperCleared = !pv.shoppingPedestrianId || pv.parkTimer >= pv.parkDuration + 18;
        const ready = pv.parkTimer >= pv.parkDuration && shopperCleared;
        const canLeave = ready && this.isExitClearForParking(pv);
        if (ready && !canLeave) pv.waitTimer += simDt;
        if (canLeave) {
          pv.shoppingPedestrianId = undefined;
          const fee = getParkingFee(this.state);
          if (this.state.started && fee > 0) {
            addCash(this.state, fee);
            soundEngine.playCashRegister(false);
            this.spawnFloatingText(pv.x, pv.y - 26, `+${formatTL(fee)} Otopark`, '#4ade80');
            this.bus.emit('state:changed');
          }
          pv.stage = 'exiting';
          pv.path = getParkingExitPathForLayout(L, pv.slotIndex);
          pv.dist = 0;
          pv.waitTimer = 0;
          pv.stuckSec = 0;
          pv.barBg.setVisible(false);
          pv.barFill.setVisible(false);
        }
      } else if (pv.stage === 'exiting') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`p_${pv.id}`, occupants);
        if (blocked) {
          pv.waitTimer += simDt;
          pv.stuckSec += simDt;
        } else {
          pv.waitTimer = 0;
          pv.stuckSec = 0;
          pv.dist += pv.speed * 1.06 * simDt;
        }

        const pose = samplePathAtDistance(pv.path, pv.dist);
        pv.x = pose.x;
        pv.y = pose.y;
        pv.angle = pose.angle;

        if (!pv.slotReleased && pv.dist >= 56) {
          if (this.occupiedParkingSlots.get(pv.slotIndex) === pv.id) {
            this.occupiedParkingSlots.delete(pv.slotIndex);
          }
          pv.slotReleased = true;
          this.updateParkingVisuals();
        }

        if (pv.dist >= pv.path.totalLength) {
          this.destroyParkingVehicle(pv);
          this.parkingVehicles.splice(i, 1);
          this.updateParkingVisuals();
          continue;
        }
      }

      pv.sprite.setPosition(pv.x, pv.y).setDepth(this.getYSortDepth(pv.y));
      const poseAngle = pv.stage === 'parked' ? 0 : pv.angle;
      const frontOffset = Math.round(getVehicleHeadlightOffset(pv.kind) / Math.max(0.25, pv.baseScale));
      this.applyVehicle25DPose(pv.sprite, poseAngle, undefined, undefined, pv.headlight, frontOffset);
      pv.headlight.setAlpha(lightsOn ? (pv.stage === 'parked' ? 0.16 : 0.62) : 0);
    }
  }

  private updatePedestrians(simDt: number): void {
    const walkSpeed = 54;
    const walkwayY = this.layout.walkwayY;

    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const ped = this.pedestrians[i];

      if (ped.stage === 'fading') {
        ped.alpha -= simDt * 2.2;
        if (ped.alpha <= 0) {
          ped.sprite.destroy();
          this.pedestrians.splice(i, 1);
          continue;
        }
        ped.sprite.setAlpha(ped.alpha);
        continue;
      }

      if (ped.stage === 'shopping') {
        ped.pauseTimer -= simDt;
        ped.bobPhase += simDt * 5;
        ped.sprite
          .setPosition(ped.x, ped.y)
          .setRotation(0)
          .setScale(0.74)
          .setDepth(this.getYSortDepth(ped.y));

        if (ped.pauseTimer <= 0) {
          if (this.state.started) {
            const supplyId: SupplyId = ped.destination === 'market' ? 'marketStock' : 'cafeStock';
            if (isSupplyEmpty(this.state, supplyId)) {
              if (Math.random() < 0.45) {
                this.spawnFloatingText(ped.x, ped.y - 20, 'Stok Bitti!', '#f59e0b');
              }
            } else {
              consumeSupply(this.state, supplyId, ped.destination === 'market' ? 1.8 : 2.0);
              const payout = getPedestrianShopPayout(
                this.state,
                ped.destination,
                this.getOccupiedParkingCount()
              );
              addCash(this.state, payout);
              recordFacilityTransaction(this.state, ped.destination, payout, false);
              recordDailyMetric(this.state, {
                facilityName: ped.destination === 'market' ? '7/24 Market' : 'Otoyol Kafe',
                facilityRevenue: payout,
              });
              const label = ped.destination === 'market' ? 'Market' : 'Kafe';
              const color = ped.destination === 'market' ? '#f87171' : '#fbbf24';
              this.spawnFloatingText(ped.x, ped.y - 20, `+${formatTL(payout)} ${label}`, color);
              this.bus.emit('facility:serviceComplete', { facility: ped.destination, amount: payout });
              this.bus.emit('state:changed');
            }
          }

          ped.stage = 'returning';
          if (ped.sourceParkingVehicleId !== undefined) {
            const laneX = Math.min(ped.sourceX - 2, this.layout.parkingAreaRect.x - 12);
            ped.waypoints = [
              { x: laneX, y: walkwayY },
              { x: laneX, y: ped.sourceY },
              { x: ped.sourceX, y: ped.sourceY },
            ];
          } else {
            ped.waypoints = [
              { x: ped.sourceX, y: walkwayY },
              { x: ped.sourceX, y: ped.sourceY },
            ];
          }
          ped.waypointIdx = 0;
        }
        continue;
      }

      const target = ped.waypoints[ped.waypointIdx];
      if (!target) {
        ped.sprite.destroy();
        this.pedestrians.splice(i, 1);
        continue;
      }

      const dx = target.x - ped.x;
      const dy = target.y - ped.y;
      const dist = Math.hypot(dx, dy);
      let bounce = 0;
      if (dist <= 3) {
        ped.x = target.x;
        ped.y = target.y;
        ped.waypointIdx += 1;
        if (ped.waypointIdx >= ped.waypoints.length) {
          if (ped.stage === 'to_shop') {
            ped.stage = 'shopping';
            ped.sprite.setRotation(0);
          } else {
            if (ped.sourceParkingVehicleId !== undefined) {
              const pv = this.parkingVehicles.find((p) => p.id === ped.sourceParkingVehicleId);
              if (pv && pv.shoppingPedestrianId === ped.id) {
                pv.shoppingPedestrianId = undefined;
              }
            }
            // Returning: disappear cleanly back at car or sidewalk edge
            ped.sprite.destroy();
            this.pedestrians.splice(i, 1);
            continue;
          }
        } else if (ped.stage === 'returning') {
          if (ped.sourceParkingVehicleId !== undefined) {
            const pvStillParked = this.parkingVehicles.some(
              (p) => p.id === ped.sourceParkingVehicleId && p.stage === 'parked'
            );
            if (!pvStillParked) {
              ped.stage = 'fading';
            }
          } else if (ped.sourceVehicleId > 0) {
            const carStillHere = this.vehicles.some(
              (v) => v.id === ped.sourceVehicleId && v.stage === 'fueling'
            );
            if (!carStillHere) {
              ped.stage = 'fading';
            }
          }
        }
      } else {
        const step = Math.min(dist, walkSpeed * simDt);
        ped.x += (dx / dist) * step;
        ped.y += (dy / dist) * step;
        if (Math.abs(dx) > 0.5) {
          ped.sprite.setFlipX(dx < 0);
        }
        ped.bobPhase += simDt * 12;
        bounce = this.isReduceMotion() ? 0 : Math.abs(Math.sin(ped.bobPhase)) * 2.2;
      }

      ped.sprite
        .setPosition(ped.x, ped.y - bounce)
        .setRotation(0)
        .setScale(0.74)
        .setDepth(this.getYSortDepth(ped.y));
    }

    this.updateShopperDoorCounters();
  }

  private updateShopperDoorCounters(): void {
    for (const id of ['market', 'highwayCafe'] as const) {
      const vis = this.facilities.get(id);
      if (!vis?.shopperBadgeBg || !vis.shopperBadgeText) continue;
      if (!vis.unlocked || this.getBadgeZoomBoost() > 1.06) {
        vis.shopperBadgeBg.setVisible(false);
        vis.shopperBadgeText.setVisible(false);
        continue;
      }
      let count = 0;
      for (const ped of this.pedestrians) {
        if (ped.destination === id && (ped.stage === 'shopping' || ped.stage === 'to_shop')) {
          count += 1;
        }
      }
      if (count > 0) {
        vis.shopperBadgeBg.setVisible(true);
        vis.shopperBadgeText.setText(String(count)).setVisible(true);
      } else {
        vis.shopperBadgeBg.setVisible(false);
        vis.shopperBadgeText.setVisible(false);
      }
    }
  }

  private updateTanker(simDt: number, lightsOn: boolean): void {
    const t = this.tanker;
    const order = this.state.deliveries?.tanker;
    if (!this.state.started || !order) return;
    if (t.stage === 'idle') {
      if (order.stage === 'arriving' && !order.pathProgress && !this.isEntranceClear(102, true)) return;
      this.startTankerDelivery(order);
    }
    const L = this.layout;

    if (t.stage === 'arriving') {
      const occupants = this.collectRoadOccupants();
      const blocked = this.isPathBlockedAhead('tanker', occupants);
      if (blocked) {
        t.waitTimer += simDt;
      } else {
        t.waitTimer = 0;
        t.dist += 108 * simDt;
      }
      const pose = samplePathAtDistance(t.path, t.dist);
      t.x = pose.x;
      t.y = pose.y;
      t.angle = pose.angle;

      if (t.dist >= t.path.totalLength) {
        t.stage = 'refilling';
        t.waitTimer = 0;
        t.angle = -Math.PI / 2;
        order.stage = this.state.tankerStage = 'refilling';
        order.pathProgress = 1;
        this.bus.emit('hud:tick');
      }
    } else if (t.stage === 'refilling') {
      t.refillElapsed += simDt;
      const progress = Math.min(1, t.refillElapsed / t.refillDuration);
      for (const ft of FUEL_TYPE_LIST) {
        if (!order.remaining[ft]) continue;
        if (Math.random() < 0.14) {
          this.burstParticles(this.tankHatchWorldX, this.tankHatchWorldYs[ft], 'p_spark', 1);
        }
      }

      if (refillTanker(this.state, progress)) {
        t.stage = 'leaving';
        t.path = this.tankerExitPath;
        t.dist = 0;
        t.waitTimer = 0;
        this.bus.emit('game:checkpoint');
        this.spawnFloatingText(
          L.tankerLaneX - 24,
          L.tankerStopY - 46,
          `+${Math.round(t.litersToDeliver)} L DOLDU`,
          '#38bdf8',
          { originX: 0, pill: true, pillColor: 0x38bdf8 }
        );
        this.bus.emit('tanker:refillComplete', { target: t.target, liters: t.litersToDeliver });
      }
    } else if (t.stage === 'leaving') {
      const occupants = this.collectRoadOccupants();
      const blocked = this.isPathBlockedAhead('tanker', occupants);
      if (blocked) {
        t.waitTimer += simDt;
      } else {
        t.waitTimer = 0;
        t.dist += 116 * simDt;
      }
      const pose = samplePathAtDistance(t.path, t.dist);
      t.x = pose.x;
      t.y = pose.y;
      t.angle = pose.angle;

      if (t.dist >= t.path.totalLength) {
        t.stage = 'idle';
        t.waitTimer = 0;
        t.sprite.setVisible(false);
        t.headlight.setVisible(false);
        delete this.state.deliveries!.tanker;
        this.state.tankerActive = false;
        this.state.tankerStage = 'idle';
        this.bus.emit('state:changed');
        return;
      }
    }

    order.pathProgress = Math.min(1, t.dist / t.path.totalLength);
    t.sprite.setPosition(t.x, t.y).setDepth(this.getYSortDepth(t.y));
    const tankerPoseAngle = t.stage === 'refilling' ? -Math.PI / 2 : t.angle;
    this.applyVehicle25DPose(t.sprite, tankerPoseAngle, undefined, undefined, t.headlight, 86);
    t.headlight.setAlpha(lightsOn ? 0.72 : 0);
  }

  private updateLounge(): void {
    if (!this.staffLoungeSprite || !this.loungeZone) return;
    const level = this.state.rearLandUnlocked ? this.state.loungeLevel ?? 0 : -2;
    if (level !== this.drawnLounge) {
      this.drawnLounge = level;
      const bounds = this.layout.loungeRect;
      this.staffLoungeSprite.setTexture(level > 0 ? ensureLounge(this, level) : 'rear_locked_pad')
        .setDisplaySize(level>0?bounds.w:bounds.h*4/3, bounds.h).setVisible(level >= 0);
      this.staffLoungeNightOverlay?.setVisible(level > 0);
      this.staffLoungeBadgeText?.setVisible(level >= 0);
      this.staffLoungeBadgeBg?.setVisible(level >= 0);
      if (level >= 0) this.loungeZone.setInteractive({ useHandCursor: true });
      else this.loungeZone.disableInteractive();
    }
    if (level >= 0) {
      const title = level && this.getBadgeZoomBoost() <= 1.06
        ? 'Ofis · Sv.' + level + ' · ' + (this.state.loungeSeats?.length ?? 0) + '/' + loungeSeats[level]
        : 'Dinlenme Ofisi';
      if (this.staffLoungeBadgeText?.text !== title) {
        this.staffLoungeBadgeText?.setText(title);
        if (this.staffLoungeBadgeBg && this.staffLoungeBadgeText) {
          this.applyPillBadgeLayout(this.staffLoungeBadgeBg, this.staffLoungeBadgeText, this.staffLoungeBadgeBg.width, 12);
        }
      }
    }
  }

  private chore(a:AttendantEntity,dt:number){
    const c=this.layout.canopyRect;
    const stop=a.stop;
    const x=c.x+12+(stop%5)*(c.w-24)/4;
    const y=Math.round((this.layout.upperExitY+c.y)/2)+(stop<5?-5:14)+Math.sin(stop*7)*5;
    const near=Math.hypot(a.x-x,a.y-y)<3;
    const job=a.cycle%5;
    if(near){
      a.taskTime+=dt;
      if(a.taskTime>3+(a.index%4)*.76){
        const taken=new Set(this.attendants.map(b=>b.stop));
        for(let k=0;k<10;k++){
          const n=(stop+3+a.index*3+k)%10;
          if(!taken.has(n)){a.stop=n;break;}
        }
        a.taskTime=0;
        a.cycle++;
      }
    }
    if(!near && job!==1) return {x,y};
    const wave=this.isReduceMotion()?0:Math.sin(this.clockSec*5+a.index);
    const g=a.prop.setPosition(a.x,a.y).setDepth(this.getYSortDepth(a.y)+.04);
    const hand=a.sprite.flipX?-7:7;
    g.setScale(hand<0?-1:1,1);
    if(job===0){
      const end=11+wave*5;
      g.lineStyle(2,0xeac38c).lineBetween(4,-18,end,0);
      g.fillStyle(0xc38b42).fillRoundedRect(end-5,-2,11,4,1);
      g.lineStyle(1,0xfde3a2).lineBetween(end-4,1,end+4,1);
    }else if(job===1){
      g.fillStyle(0x192337).fillEllipse(10+wave,-5,11,13).fillTriangle(7,-14,13,-14,10,-9);
      g.fillStyle(0x50627b).fillEllipse(8+wave,-7,2,6);
    }else if(job===2){
      g.fillStyle(0x38693f).fillEllipse(20,1,15,7);
      g.fillStyle(0x7cae46).fillCircle(18,-2,4).fillCircle(23,-1,3);
      g.fillStyle(0x398e8d).fillRoundedRect(6,-12,10,7,2);
      g.lineStyle(2,0x88cebb).lineBetween(14,-9,20,-11);
      g.fillStyle(0x9fddff).fillCircle(21,-7+wave*2,1.1).fillCircle(19,-5-wave*2,.9);
    }else if(job===3){
      g.fillStyle(0x53606d).fillRoundedRect(10,-16,4,16,1);
      g.fillStyle(0xb7c3c9).fillRoundedRect(8,-19,8,6,1);
      g.fillStyle(0xfcda75).fillRoundedRect(6,-14+wave*3,6,5,1);
    }
    if(job<4) g.lineStyle(2.7,0xe3b18a).lineBetween(4,-14,8,-11+wave*2);
    return {x,y};
  }

  private updateAttendants(simDt: number): void {
    for(const a of this.attendants) a.prop.clear();
    this.updateLounge();
    const L = this.layout;
    const resting = this.state.staffOps.restingSec > 0;
    const fatigue = this.state.staffOps.fatigue;
    const eff = getStaffEfficiencyMultiplier(this.state);
    const reduceMotion = this.isReduceMotion();
    const rosterAttendants = (this.state.staffRoster ?? []).filter((m) => m.role === 'attendant');

    if (this.staffRestBanner) {
      this.staffRestBanner.setVisible(resting && this.attendants.length > 0);
    }

    const getLoungeSeat = (idx: number) => {
      const seat = this.state.loungeSeats?.indexOf(rosterAttendants[idx]?.id) ?? -1;
      if (seat < 0) return { x: this.attendants[idx].homeX, y: this.attendants[idx].homeY };
      return {
        x: L.staffLoungePos.x + ((seat % 4) - 1.5) * 17,
        y: L.staffLoungePos.y + 19 + Math.floor(seat / 4) * 9,
      };
    };

    if (resting) {
      for (const att of this.attendants) {
        att.assignedBay = null;
        const seat = getLoungeSeat(att.index);
        const dx = seat.x - att.x;
        const dy = seat.y - att.y;
        const dist = Math.hypot(dx, dy);
        let bounce = 0;
        if (dist > 2) {
          const step = Math.min(dist, 190 * simDt);
          att.x += (dx / dist) * step;
          att.y += (dy / dist) * step;
          if (Math.abs(dx) > 0.5) att.sprite.setFlipX(dx < 0);
          if (!reduceMotion) {
            att.bobPhase += simDt * 11;
            bounce = Math.abs(Math.sin(att.bobPhase)) * 2.0;
          }
        }
        att.sprite
          .setPosition(att.x, att.y - bounce)
          .setRotation(0)
          .setScale(0.74)
          .setDepth(this.getYSortDepth(att.y));
      }
      return;
    }

    const busyFuelingBays = new Set<number>(
      this.vehicles
        .filter((v) => !v.isTirBay && (v.stage === 'fueling' || (v.stage==='entering' && v.path.totalLength-v.dist<90)) && v.bayIndex >= 0)
        .map((v) => v.bayIndex)
    );

    const isMemberResting = (idx: number): boolean => rosterAttendants[idx]?.status === 'resting';

    const claimedBays = new Set<number>();
    for (const att of this.attendants) {
      if (isMemberResting(att.index)) {
        att.assignedBay = null;
        continue;
      }
      if (att.assignedBay !== null && !busyFuelingBays.has(att.assignedBay)) {
        att.assignedBay = null;
      }
      if (att.assignedBay !== null) {
        claimedBays.add(att.assignedBay);
      }
    }

    for(const idx of busyFuelingBays){
      const bay=L.pumpBays[idx];
      if(!bay || claimedBays.has(idx)) continue;
      let best:AttendantEntity|undefined;
      let distance=Infinity;
      for(const a of this.attendants){
        if(a.assignedBay!==null || isMemberResting(a.index)) continue;
        const d=Math.hypot(a.x-bay.pumpX+42,a.y-bay.pumpY);
        if(d<distance){best=a;distance=d;}
      }
      if(best){best.assignedBay=idx;best.taskTime=0;}
    }

    const fatigueSpeedFactor = fatigue > 75 ? 0.78 : 1.0;
    const moveSpeed = Math.max(46, Math.min(145, 92 * eff * fatigueSpeedFactor));

    for (const att of this.attendants) {
      let tx = att.homeX;
      let ty = att.homeY;
      if (isMemberResting(att.index)) {
        const seat = getLoungeSeat(att.index);
        tx = seat.x;
        ty = seat.y;
      } else if (att.assignedBay !== null && L.pumpBays[att.assignedBay]) {
        const bay = L.pumpBays[att.assignedBay];
        tx = bay.pumpX - 42;
        ty = bay.pumpY;
      } else { const spot=this.chore(att,simDt);tx=spot.x;ty=spot.y; }
      const dx = tx - att.x;
      const dy = ty - att.y;
      const dist = Math.hypot(dx, dy);
      let bounce = 0;
      if (dist > 2) {
        const step = Math.min(dist, (isMemberResting(att.index) ? 195 : att.assignedBay!==null? Math.max(155,moveSpeed):moveSpeed*.63) * simDt);
        att.x += (dx / dist) * step;
        att.y += (dy / dist) * step;
        if (Math.abs(dx) > 0.5) {
          att.sprite.setFlipX(dx < 0);
        }
        if (!reduceMotion) {
          att.bobPhase += simDt * 12 * (moveSpeed / 92);
          bounce = Math.abs(Math.sin(att.bobPhase)) * 2.2;
        }
      }
      att.sprite
        .setPosition(att.x, att.y - bounce)
        .setRotation(0)
        .setScale(0.74)
        .setDepth(this.getYSortDepth(att.y));
    }
  }

  private ensureSpecialistTextures(): void {
    const makeTex = (
      key: string,
      draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
    ) => {
      createHiDpiCanvasTexture(this, key, 36, 44, draw);
    };

    const drawRounded = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    };

    const drawUprightSpecialist = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      opts: {
        pants: string;
        torso: string;
        accent: string;
        cap: string;
        capBrim: string;
        toolColor: string;
        apron?: string;
      }
    ) => {
      // Soft ground shadow under boots
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx, 38.5, 9.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Boots & legs
      ctx.fillStyle = '#1e293b';
      drawRounded(ctx, cx - 5.5, 33.5, 4.4, 4.6, 1.6);
      ctx.fill();
      drawRounded(ctx, cx + 1.1, 33.5, 4.4, 4.6, 1.6);
      ctx.fill();
      ctx.fillStyle = opts.pants;
      drawRounded(ctx, cx - 5.2, 26.5, 4.2, 8.2, 1.6);
      ctx.fill();
      drawRounded(ctx, cx + 1.0, 26.5, 4.2, 8.2, 1.6);
      ctx.fill();

      // Torso jacket / coveralls
      ctx.fillStyle = opts.torso;
      drawRounded(ctx, cx - 8.2, 15.2, 16.4, 13.5, 4.5);
      ctx.fill();
      if (opts.apron) {
        ctx.fillStyle = opts.apron;
        drawRounded(ctx, cx - 5.5, 16.8, 11, 13.5, 2.5);
        ctx.fill();
      }
      ctx.fillStyle = opts.accent;
      ctx.fillRect(cx - 5.5, 19.2, 11, 2.2);

      // Tool / prop held on right hand
      ctx.fillStyle = opts.toolColor;
      drawRounded(ctx, cx + 6.5, 20.5, 5.2, 3.2, 1.2);
      ctx.fill();

      // Friendly 2.5D head + eyes
      ctx.fillStyle = '#f5cba7';
      ctx.beginPath();
      ctx.arc(cx, 11.2, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx - 1.8, 11.5, 0.9, 0, Math.PI * 2);
      ctx.arc(cx + 2.0, 11.5, 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Uniform cap + brim
      ctx.fillStyle = opts.cap;
      ctx.beginPath();
      ctx.arc(cx, 9.2, 5.8, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = opts.capBrim;
      drawRounded(ctx, cx - 5.8, 8.2, 12.6, 2.2, 1.0);
      ctx.fill();
    };

    // Standing 2.5D Mechanic (blue coveralls + silver wrench)
    makeTex('staff_technician', (ctx) => {
      drawUprightSpecialist(ctx, 18, {
        pants: '#1e3a8a',
        torso: '#1d4ed8',
        accent: '#60a5fa',
        cap: '#1e3a8a',
        capBrim: '#93c5fd',
        toolColor: '#cbd5e1',
      });
    });

    // Standing 2.5D Detailing Specialist (teal uniform + white buffing cloth)
    makeTex('staff_detailer', (ctx) => {
      drawUprightSpecialist(ctx, 18, {
        pants: '#115e59',
        torso: '#0f766e',
        accent: '#38bdf8',
        cap: '#0369a1',
        capBrim: '#bae6fd',
        toolColor: '#f8fafc',
      });
    });

    // Standing 2.5D Barista / Cafe Chef (crisp shirt + warm brown coffee apron)
    makeTex('staff_barista', (ctx) => {
      drawUprightSpecialist(ctx, 18, {
        pants: '#334155',
        torso: '#f1f5f9',
        accent: '#d97706',
        apron: '#78350f',
        cap: '#451a03',
        capBrim: '#fef3c7',
        toolColor: '#fef3c7',
      });
    });
  }

  private syncShopSpecialists(): void {
    if (!this.layout) return;
    for (const sp of this.shopSpecialists) {
      sp.sprite.destroy();
    }
    this.shopSpecialists = [];

    const L = this.layout;
    const isFacilityVisible = (id: FacilityId) =>
      (this.state.facilities[id] ?? 0) >= 1 && !this.hiddenForReveal.has(`facility:${id}`);
    const getRoleMaxLevel = (role: ShopSpecialistRole): number => {
      const members = (this.state.staffRoster ?? []).filter((m) => m.role === role);
      if (members.length === 0) return 1;
      return Math.max(...members.map((m) => m.level ?? 1));
    };

    // 1. Standing 2.5D Mechanic beside Tire Service bay (royal-blue coveralls + wrench)
    if ((this.state.staff.technician ?? 0) >= 1 && isFacilityVisible('tireService')) {
      const plot = L.facilityPlots.find((p) => p.id === 'tireService');
      if (plot) {
        const baseX = plot.bounds.x + 12;
        const baseY = plot.y + 8;
        const texKey = getStaffTextureKey('technician', 0, getRoleMaxLevel('technician'));
        const sprite = this.add
          .image(baseX, baseY, texKey)
          .setOrigin(0.5, 0.84)
          .setScale(0.72)
          .setRotation(0)
          .setDepth(this.getYSortDepth(baseY));
        this.shopSpecialists.push({
          role: 'technician',
          facilityId: 'tireService',
          sprite,
          baseX,
          baseY,
          phase: 0.4,
          axis: 'y',
          range: 8,
          facingAngle: 0,
        });
      }
    }

    // 2. Standing 2.5D Detailing Specialist beside Car Wash bay (teal waterproof apron + wand)
    if ((this.state.staff.detailer ?? 0) >= 1 && isFacilityVisible('carWash')) {
      const plot = L.facilityPlots.find((p) => p.id === 'carWash');
      if (plot) {
        const baseX = plot.bounds.x + 12;
        const baseY = plot.y + 8;
        const texKey = getStaffTextureKey('detailer', 0, getRoleMaxLevel('detailer'));
        const sprite = this.add
          .image(baseX, baseY, texKey)
          .setOrigin(0.5, 0.84)
          .setScale(0.72)
          .setRotation(0)
          .setDepth(this.getYSortDepth(baseY));
        this.shopSpecialists.push({
          role: 'detailer',
          facilityId: 'carWash',
          sprite,
          baseX,
          baseY,
          phase: 1.9,
          axis: 'y',
          range: 8,
          facingAngle: 0,
        });
      }
    }

    // 3. Standing 2.5D Barista / Market Clerk along front sidewalk of Highway Cafe (or Market)
    if ((this.state.staff.barista ?? 0) >= 1) {
      const targetId: FacilityId | null = isFacilityVisible('highwayCafe')
        ? 'highwayCafe'
        : isFacilityVisible('market')
          ? 'market'
          : null;
      const plot = targetId ? L.facilityPlots.find((p) => p.id === targetId) : undefined;
      if (plot && targetId) {
        const baseX = plot.x;
        const baseY = L.walkwayY + 2;
        const texKey = getStaffTextureKey('barista', 0, getRoleMaxLevel('barista'));
        const sprite = this.add
          .image(baseX, baseY, texKey)
          .setOrigin(0.5, 0.84)
          .setScale(0.72)
          .setRotation(0)
          .setDepth(this.getYSortDepth(baseY));
        this.shopSpecialists.push({
          role: 'barista',
          facilityId: targetId,
          sprite,
          baseX,
          baseY,
          phase: 3.1,
          axis: 'x',
          range: 18,
          facingAngle: 0,
        });
      }
    }

    // 4. Patrolling 2.5D Uniformed Security Officer along the front forecourt / office walkway
    if ((this.state.staff.security ?? 0) >= 1) {
      const baseX = L.officePlot ? L.officePlot.x : L.forecourtBounds.x + 84;
      const baseY = L.walkwayY + 3;
      const texKey = getStaffTextureKey('security', 0, getRoleMaxLevel('security'));
      const sprite = this.add
        .image(baseX, baseY, texKey)
        .setOrigin(0.5, 0.84)
        .setScale(0.72)
        .setRotation(0)
        .setDepth(this.getYSortDepth(baseY));
      this.shopSpecialists.push({
        role: 'security',
        sprite,
        baseX,
        baseY,
        phase: 1.1,
        axis: 'x',
        range: 24,
        facingAngle: 0,
      });
    }

    // 5. High-Vis 2.5D Warehouse & Supply Clerk near Supply Ramp (or Market loading edge)
    if ((this.state.staff.warehouseClerk ?? 0) >= 1) {
      const marketPlot = L.facilityPlots.find((p) => p.id === 'market');
      const baseX = L.supplyRampPos
        ? L.supplyRampPos.x
        : marketPlot
          ? marketPlot.x + 26
          : L.forecourtBounds.x + L.forecourtBounds.w - 72;
      const baseY = L.supplyRampPos ? L.supplyRampPos.y + 8 : L.walkwayY + 2;
      const texKey = getStaffTextureKey('warehouseClerk', 0, getRoleMaxLevel('warehouseClerk'));
      const sprite = this.add
        .image(baseX, baseY, texKey)
        .setOrigin(0.5, 0.84)
        .setScale(0.72)
        .setRotation(0)
        .setDepth(this.getYSortDepth(baseY));
      this.shopSpecialists.push({
        role: 'warehouseClerk',
        sprite,
        baseX,
        baseY,
        phase: 2.6,
        axis: 'x',
        range: 14,
        facingAngle: 0,
      });
    }
  }

  private updateShopSpecialists(simDt: number): void {
    if (this.shopSpecialists.length === 0) return;
    const reduceMotion = this.isReduceMotion();
    const resting = this.state.staffOps.restingSec > 0;

    for (const sp of this.shopSpecialists) {
      const member = this.state.staffRoster.find(m => m.role === sp.role);
      const seat = member ? this.state.loungeSeats?.indexOf(member.id) ?? -1 : -1;
      const destinationX = seat >= 0 ? this.layout.staffLoungePos.x + ((seat % 4) - 1.5) * 17 : sp.baseX;
      const destinationY = seat >= 0 ? this.layout.staffLoungePos.y + 19 + Math.floor(seat / 4) * 9 : sp.baseY;
      const distance = Math.hypot(destinationX - sp.sprite.x, destinationY - sp.sprite.y);
      if (seat >= 0 || distance > sp.range + 6) {
        const fraction = Math.min(1, 170 * simDt / Math.max(1, distance));
        const y = sp.sprite.y + (destinationY - sp.sprite.y) * fraction;
        sp.sprite.setPosition(sp.sprite.x + (destinationX - sp.sprite.x) * fraction, y)
          .setDepth(this.getYSortDepth(y));
        continue;
      }
      if (reduceMotion || resting || member?.status === 'resting') {
        sp.sprite
          .setPosition(sp.baseX, sp.baseY)
          .setRotation(0)
          .setScale(0.72)
          .setDepth(this.getYSortDepth(sp.baseY));
        continue;
      }

      const bayBusy =
        sp.role === 'technician'
          ? this.facilityVehicles.some((fv) => fv.facility === 'tireService' && fv.stage === 'servicing')
          : sp.role === 'detailer'
            ? this.facilityVehicles.some((fv) => fv.facility === 'carWash' && fv.stage === 'servicing')
            : sp.role === 'security'
              ? this.getNightFactor() > 0.35 || this.vehicles.some((v) => v.theftPill !== null)
              : sp.role === 'warehouseClerk'
                ? this.state.supplyTruckActive
                : this.pedestrians.some((ped) => ped.destination === sp.facilityId && ped.stage === 'shopping');

      const rate = bayBusy ? 2.1 : 0.95;
      sp.phase += simDt * rate;
      const offset = Math.sin(sp.phase) * sp.range;
      const vel = Math.cos(sp.phase);
      const bounce = Math.abs(Math.sin(sp.phase * 3)) * (bayBusy ? 2.0 : 1.1);

      if (sp.axis === 'y') {
        const py = sp.baseY + offset;
        sp.sprite
          .setPosition(sp.baseX, py - bounce)
          .setRotation(0)
          .setScale(0.72)
          .setDepth(this.getYSortDepth(py));
      } else {
        const px = sp.baseX + offset;
        sp.sprite
          .setPosition(px, sp.baseY - bounce)
          .setFlipX(vel < 0)
          .setRotation(0)
          .setScale(0.72)
          .setDepth(this.getYSortDepth(sp.baseY));
      }
    }
  }

  private updateBreakdowns(simDt: number): void {
    if (!this.state.started) return;

    if (this.state.stats.carsServed >= 3) {
      this.breakdownTimer -= simDt;
      if (this.breakdownTimer <= 0) {
        const candidates = this.pumps.filter(
          (p) =>
            p.unlocked &&
            !p.broken &&
            p.reservedTopVehicleId === null &&
            p.reservedBottomVehicleId === null
        );
        if (candidates.length > 0 && !this.pumps.some((p) => p.broken)) {
          const target = candidates[Math.floor(Math.random() * candidates.length)];
          target.broken = true;
          target.repairProgress = 0;
          target.brokenSinceSec = 0;
          target.repairBadge.setVisible(true);
          target.repairBarBg.setVisible(true);
          target.repairBarFill.setVisible(true);
          soundEngine.playPumpAlert();
          this.bus.emit('toast', {
            text: `Pompa #${target.index + 1} arızalandı! Tamir etmek için üzerine dokun.`,
            tone: 'warn',
          });
        }
        this.breakdownTimer = (46 + Math.random() * 28) * getBreakdownIntervalMultiplier(this.state);
      }
    }

    const reduceMotion = this.isReduceMotion();
    const mgr = this.state.staff.manager;
    const tech = this.state.staff.technician;
    const autoRepairDelay = Math.max(1.2, 3.5 - tech * 0.45);
    for (const p of this.pumps) {
      if (!p.broken) continue;
      p.brokenSinceSec += simDt;
      p.smokeTimer -= simDt;
      if (p.smokeTimer <= 0) {
        this.burstParticles(p.sprite.x, p.sprite.y - 10, 'p_smoke', 1);
        p.smokeTimer = 0.34;
      }

      const pulse = reduceMotion ? 0.55 : 0.52 + Math.sin(this.clockSec * 7) * 0.06;
      p.repairBadge.setScale(pulse);
      p.repairBarFill.width = Math.round(40 * p.repairProgress);

      if ((mgr > 0 || tech > 0) && p.brokenSinceSec > autoRepairDelay) {
        p.repairProgress += (0.12 + mgr * 0.05 + tech * 0.08) * simDt;
        if (p.repairProgress >= 1) {
          this.finishPumpRepair(p, false, mgr > 0 ? 'manager' : 'technician');
        }
      }
    }
  }

  private updateOilSpills(simDt: number): void {
    if (!this.state.started) return;

    if (this.state.stats.carsServed >= 2 && this.spills.length < 2) {
      this.spillSpawnTimer -= simDt;
      if (this.spillSpawnTimer <= 0) {
        this.spawnOilSpill();
        this.spillSpawnTimer = 38 + Math.random() * 17;
      }
    }

    const reduceMotion = this.isReduceMotion();
    const mgr = this.state.staff.manager;
    const tech = this.state.staff.technician;
    const autoSpillDelay = Math.max(1.8, 6.0 - tech * 0.7);
    for (let i = this.spills.length - 1; i >= 0; i--) {
      const sp = this.spills[i];
      sp.ageSec += simDt;

      if (!reduceMotion) {
        const pulse = 0.56 + Math.sin(this.clockSec * 3.4 + sp.id) * 0.035;
        sp.sprite.setScale(pulse);
        sp.ring.setScale(0.95 + Math.sin(this.clockSec * 4.2 + sp.id) * 0.08);
        sp.ring.setAlpha(0.32 + Math.sin(this.clockSec * 4.2 + sp.id) * 0.22);
      } else {
        sp.sprite.setScale(0.56);
        sp.ring.setScale(1);
        sp.ring.setAlpha(0.45);
      }

      if ((mgr > 0 || tech > 0) && sp.ageSec >= autoSpillDelay) {
        this.cleanOilSpill(sp, true, mgr > 0 ? 'manager' : 'technician');
      }
    }
  }

  private spawnOilSpill(): void {
    if (this.spills.length >= 2) return;
    const freeSpots = this.oilSpillCandidates.filter((cand) =>
      this.spills.every((sp) => Math.hypot(sp.x - cand.x, sp.y - cand.y) > 30)
    );
    if (freeSpots.length === 0) return;

    const spot = freeSpots[Math.floor(Math.random() * freeSpots.length)];
    const ring = this.add
      .circle(spot.x, spot.y, 19, 0xf59e0b, 0.08)
      .setStrokeStyle(1.6, 0xf59e0b, 0.65)
      .setDepth(4.8);
    const sprite = this.add.image(spot.x, spot.y, 'oil_spill').setScale(0.56).setDepth(5);
    const hitZone = this.add
      .zone(spot.x, spot.y, 54, 54)
      .setInteractive({ useHandCursor: true })
      .setDepth(33);

    const entity: OilSpillEntity = {
      id: this.nextSpillId++,
      x: spot.x,
      y: spot.y,
      ageSec: 0,
      sprite,
      ring,
      hitZone,
    };

    hitZone.on('station:tap', () => this.cleanOilSpill(entity, false));
    this.spills.push(entity);
  }

  private cleanOilSpill(
    spill: OilSpillEntity,
    byStaff: boolean,
    staffActor: 'manager' | 'technician' = 'manager'
  ): void {
    const idx = this.spills.indexOf(spill);
    if (idx === -1) return;
    this.spills.splice(idx, 1);

    spill.sprite.destroy();
    spill.ring.destroy();
    spill.hitZone.destroy();

    if (!byStaff) {
      soundEngine.unlock();
    }
    if (!this.state.started) return;

    const isBattery = this.state.settings.quality === 'battery';
    this.state.stats.spillsCleaned += 1;
    const bonus = getSpillCleanBonus(this.state);
    addCash(this.state, bonus);
    adjustStarRating(this.state, 0.08);
    soundEngine.playCleanSparkle();
    if (!byStaff) {
      soundEngine.triggerHaptic(14);
    }
    this.burstParticles(spill.x, spill.y, 'p_spark', isBattery ? 5 : byStaff ? 7 : 12);
    const cleanLabel = !byStaff
      ? `TEMİZ +${formatTL(bonus)}`
      : staffActor === 'technician'
        ? `TEKNİSYEN TEMİZ +${formatTL(bonus)}`
        : `MÜDÜR TEMİZ +${formatTL(bonus)}`;
    this.spawnFloatingText(spill.x, spill.y - 24, cleanLabel, '#4ade80');
    this.handleContractResult(
      recordContractProgress(this.state, 'special', 1),
      spill.x,
      spill.y - 24
    );
    this.bus.emit('spill:cleaned', { amount: bonus });
    this.bus.emit('state:changed');
  }

  private updateDynamicOverlayArt(simDt: number, nightFactor: number, isRain: boolean): void {
    const L = this.layout;
    const g = this.dynamicGfx;
    g.clear();

    // 1. Active fuel hoses from horizontal pump edges (Side A top / Side B bottom) & TIR Fast Diesel Bay
    for (const car of this.vehicles) {
      if (car.stage !== 'fueling') continue;
      if (car.isTirBay && L.tirBay) {
        const startX = L.tirBay.dispenserX;
        const startY = L.tirBay.dispenserY + 12;
        const endX = car.x - 8;
        const endY = car.y - 8;
        const midX = (startX + endX) / 2 - 6;
        const midY = (startY + endY) / 2 + 4;

        g.lineStyle(5, 0x0f172a, 0.95);
        g.beginPath();
        g.moveTo(startX, startY);
        g.lineTo(midX, midY);
        g.lineTo(endX, endY);
        g.strokePath();

        g.lineStyle(2.8, 0xf59e0b, 0.98);
        g.beginPath();
        g.moveTo(startX, startY);
        g.lineTo(midX, midY);
        g.lineTo(endX, endY);
        g.strokePath();
        continue;
      }

      const bay = L.pumpBays[car.bayIndex];
      if (!bay) continue;
      const isBottom = car.side === 'bottom';
      const startX = bay.pumpX - 6;
      const startY = isBottom ? bay.pumpY + 12 : bay.pumpY - 12;
      const endX = car.x - 4;
      const endY = isBottom ? car.y - 8 : car.y + 8;
      const midX = (startX + endX) / 2 - 5;
      const midY = (startY + endY) / 2;

      g.lineStyle(3.5, 0x0f172a, 0.95);
      g.beginPath();
      g.moveTo(startX, startY);
      g.lineTo(midX, midY);
      g.lineTo(endX, endY);
      g.strokePath();

      g.lineStyle(2, FUEL_TYPES[car.fuelType].hex, 0.95);
      g.beginPath();
      g.moveTo(startX, startY);
      g.lineTo(midX, midY);
      g.lineTo(endX, endY);
      g.strokePath();
    }

    // 2. Tanker fuel transfer hoses colored per tank receiving fuel
    if (this.tanker.stage === 'refilling') {
      const pulseAlpha = 0.62 + Math.sin(this.clockSec * 12) * 0.34;
      for (const ft of FUEL_TYPE_LIST) {
        if ((this.tanker.deliveries[ft] ?? 0) <= 0) continue;
        const hatchY = this.tankHatchWorldYs[ft];
        g.lineStyle(5.5, 0x0f172a, 1);
        g.beginPath();
        g.moveTo(this.tanker.x - 14, this.tanker.y);
        g.lineTo(this.tankHatchWorldX, hatchY);
        g.strokePath();

        g.lineStyle(2.6, FUEL_TYPES[ft].hex, pulseAlpha);
        g.beginPath();
        g.moveTo(this.tanker.x - 14, this.tanker.y);
        g.lineTo(this.tankHatchWorldX, hatchY);
        g.strokePath();
      }
    }

    // 3 & 4. Drive-in Service Overlays strictly ABOVE vehicles (depth 17):
    // Car Wash sweeping blue-and-steel gantry arch + rotating cylindrical brushes,
    // and EV curved rubber charging cable + gliding emerald pulse dots.
    const reduceMotion = this.isReduceMotion();
    const cwGfx = this.carWashBrushGfx;
    const fxGfx = this.serviceEffectGfx;
    cwGfx.clear();
    fxGfx.clear();

    const evPlot = L.facilityPlots.find((p) => p.id === 'evCharger');

    for (const fv of this.facilityVehicles) {
      if (fv.stage !== 'servicing') continue;

      if (fv.facility === 'carWash') {
        const brushRadius = Math.max(3.6, 12.5 * fv.baseScale);
        const brushSpreadX = 32 * fv.baseScale;
        const gantryHalfW = 44 * fv.baseScale;
        const sweepAmp = 32 * fv.baseScale;
        const sweepY = fv.y + (reduceMotion ? 0 : Math.sin(this.time.now * 0.0045 + fv.serviceSlot) * sweepAmp);
        const rot = reduceMotion ? 0 : this.time.now * 0.015 + fv.serviceSlot * 1.7;

        // Rotating blue-and-white cylindrical bristle brushes scrubbing left & right sides of the car
        for (const side of [-1, 1] as const) {
          const bx = fv.x + side * brushSpreadX;
          const by = sweepY;
          const spinAngle = side < 0 ? rot : -rot;

          cwGfx.fillStyle(0x0f172a, 0.24);
          cwGfx.fillCircle(bx + 1, by + 1.5, brushRadius + 0.6);

          cwGfx.fillStyle(0x0284c7, 0.94);
          cwGfx.fillCircle(bx, by, brushRadius);

          // 6 alternating sky-blue and crisp white rotating bristle spokes
          for (let k = 0; k < 6; k++) {
            const a = spinAngle + (k * Math.PI) / 3;
            const spokeColor = k % 2 === 0 ? 0xf8fafc : 0x7dd3fc;
            cwGfx.lineStyle(Math.max(1.1, 3.6 * fv.baseScale), spokeColor, 0.92);
            cwGfx.beginPath();
            cwGfx.moveTo(bx, by);
            cwGfx.lineTo(bx + Math.cos(a) * (brushRadius - 0.5), by + Math.sin(a) * (brushRadius - 0.5));
            cwGfx.strokePath();
          }

          cwGfx.lineStyle(1.0, 0xe0f2fe, 0.78);
          cwGfx.strokeCircle(bx, by, brushRadius);
          cwGfx.fillStyle(0x334155, 1);
          cwGfx.fillCircle(bx, by, Math.max(1.3, 4.4 * fv.baseScale));
          cwGfx.fillStyle(0xe2e8f0, 0.9);
          cwGfx.fillCircle(bx - 0.3, by - 0.3, Math.max(0.6, 1.9 * fv.baseScale));
        }

        // Realistic blue-and-steel sliding overhead gantry arch spanning the car
        const beamH = Math.max(4.4, 15 * fv.baseScale);
        cwGfx.fillStyle(0x0f172a, 0.25);
        cwGfx.fillRoundedRect(fv.x - gantryHalfW + 1, sweepY - beamH * 0.35, gantryHalfW * 2, beamH + 0.5, 2.2);

        // Side steel rail carriages
        const railW = Math.max(3.2, 10.5 * fv.baseScale);
        const railH = Math.max(7, 23 * fv.baseScale);
        cwGfx.fillStyle(0x334155, 0.98);
        cwGfx.fillRoundedRect(fv.x - gantryHalfW - railW * 0.3, sweepY - railH * 0.5, railW, railH, 1.4);
        cwGfx.fillRoundedRect(fv.x + gantryHalfW - railW * 0.7, sweepY - railH * 0.5, railW, railH, 1.4);
        cwGfx.fillStyle(0x94a3b8, 0.9);
        cwGfx.fillRect(fv.x - gantryHalfW - 0.4, sweepY - railH * 0.36, railW * 0.44, railH * 0.72);
        cwGfx.fillRect(fv.x + gantryHalfW - railW * 0.36, sweepY - railH * 0.36, railW * 0.44, railH * 0.72);

        // Brushed-steel crossbar + royal blue gantry shroud
        cwGfx.fillStyle(0x475569, 0.98);
        cwGfx.fillRoundedRect(fv.x - gantryHalfW, sweepY - beamH * 0.5, gantryHalfW * 2, beamH, 2.0);
        cwGfx.fillStyle(0xcbd5e1, 0.85);
        cwGfx.fillRect(fv.x - gantryHalfW + 2, sweepY - beamH * 0.38, gantryHalfW * 2 - 4, Math.max(1.0, beamH * 0.25));

        const shroudW = Math.round(gantryHalfW * 1.24);
        cwGfx.fillStyle(0x0369a1, 0.98);
        cwGfx.fillRoundedRect(fv.x - shroudW / 2, sweepY - beamH * 0.44, shroudW, beamH * 0.88, 1.8);
        cwGfx.fillStyle(0x38bdf8, 0.9);
        cwGfx.fillRect(fv.x - shroudW / 2 + 2, sweepY - beamH * 0.18, Math.max(2, shroudW - 4), Math.max(1.0, beamH * 0.24));
      } else if (fv.facility === 'evCharger' && evPlot) {
        // Rear Land EV Charger pedestal -> car charge port with curved dark rubber cable
        const x0 = fv.x + 6;
        const y0 = L.rearEvRect.y + 24;
        const x2 = fv.x + 4;
        const y2 = fv.y - 4;
        const cx = Math.max(x0, x2) + 8;
        const cy = (y0 + y2) * 0.5 + 2;

        const evalQuad = (t: number) => {
          const omt = 1 - t;
          return {
            x: omt * omt * x0 + 2 * omt * t * cx + t * t * x2,
            y: omt * omt * y0 + 2 * omt * t * cy + t * t * y2,
          };
        };

        const steps = 12;
        // Soft ground shadow beneath cable
        fxGfx.lineStyle(3.2, 0x0f172a, 0.28);
        fxGfx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const pt = evalQuad(s / steps);
          if (s === 0) fxGfx.moveTo(pt.x + 1, pt.y + 1.5);
          else fxGfx.lineTo(pt.x + 1, pt.y + 1.5);
        }
        fxGfx.strokePath();

        // Dark rubber charging cable (0x1e293b, 2.2px)
        fxGfx.lineStyle(2.2, 0x1e293b, 0.98);
        fxGfx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const pt = evalQuad(s / steps);
          if (s === 0) fxGfx.moveTo(pt.x, pt.y);
          else fxGfx.lineTo(pt.x, pt.y);
        }
        fxGfx.strokePath();

        // Matte charger plug connector caps
        fxGfx.fillStyle(0x334155, 1);
        fxGfx.fillCircle(x0, y0, 2.2);
        fxGfx.fillCircle(x2, y2, 2.2);

        // 2 subtle emerald energy pulse dots gliding smoothly from charger into the car
        const baseT = reduceMotion ? 0.32 : (this.clockSec * 0.72 + fv.serviceSlot * 0.31) % 1;
        for (let k = 0; k < 2; k++) {
          const t = (baseT + k * 0.5) % 1;
          const pt = evalQuad(t);
          fxGfx.fillStyle(0x22c55e, 0.32);
          fxGfx.fillCircle(pt.x, pt.y, 3.3);
          fxGfx.fillStyle(0x22c55e, 0.96);
          fxGfx.fillCircle(pt.x, pt.y, 2);
        }
      }
    }

    // 4b. Rear Facility Service Effects (VIP Detay polish sparkle sweep & Fuel Silo hose transfer line)
    for (const rv of this.rearFacilityVehicles) {
      if (rv.stage !== 'servicing') continue;
      if (rv.facilityId === 'detailGarage') {
        const sweepT = reduceMotion ? 0.5 : (this.clockSec * 1.15) % 1;
        const ox = (sweepT - 0.5) * 32;
        fxGfx.lineStyle(2.2, 0xfef08a, 0.72);
        fxGfx.beginPath();
        fxGfx.moveTo(rv.x + ox - 8, rv.y - 12);
        fxGfx.lineTo(rv.x + ox + 8, rv.y + 12);
        fxGfx.strokePath();
        fxGfx.fillStyle(0xf8fafc, 0.85);
        fxGfx.fillCircle(rv.x + ox, rv.y, 2.2);
      } else if (rv.facilityId === 'fuelSilo') {
        const siloPlot = L.rearFacilityPlots.find((p) => p.id === 'fuelSilo');
        if (siloPlot) {
          const x0 = siloPlot.x - 10;
          const y0 = siloPlot.y + 6;
          const x2 = rv.x - 4;
          const y2 = rv.y - 8;
          const cx = Math.min(x0, x2) - 8;
          const cy = (y0 + y2) * 0.5;
          fxGfx.lineStyle(2.2, 0x1e293b, 0.94);
          fxGfx.beginPath();
          const steps = 10;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const omt = 1 - t;
            const px = omt * omt * x0 + 2 * omt * t * cx + t * t * x2;
            const py = omt * omt * y0 + 2 * omt * t * cy + t * t * y2;
            if (s === 0) fxGfx.moveTo(px, py);
            else fxGfx.lineTo(px, py);
          }
          fxGfx.strokePath();
          const ptT = reduceMotion ? 0.45 : (this.clockSec * 0.85) % 1;
          const omt = 1 - ptT;
          const px = omt * omt * x0 + 2 * omt * ptT * cx + ptT * ptT * x2;
          const py = omt * omt * y0 + 2 * omt * ptT * cy + ptT * ptT * y2;
          fxGfx.fillStyle(0x22c55e, 0.34);
          fxGfx.fillCircle(px, py, 3.6);
          fxGfx.fillStyle(0x4ade80, 0.96);
          fxGfx.fillCircle(px, py, 2.0);
        }
      }
    }

    // 5. Overdrive subtle warm golden forecourt accent lines on ground (no harsh red/yellow box)
    const odGfx = this.overdriveGfx;
    if (this.state.overdriveTimerSec > 0) {
      const pulse = reduceMotion ? 0.42 : 0.34 + Math.sin(this.clockSec * 6) * 0.12;
      const { x, y, w, h } = L.canopyRect;
      odGfx.setVisible(true);
      odGfx.clear();
      odGfx.lineStyle(2, 0xf59e0b, pulse);
      odGfx.beginPath();
      odGfx.moveTo(x + 18, y + 2);
      odGfx.lineTo(x + w - 18, y + 2);
      odGfx.moveTo(x + 18, y + h - 2);
      odGfx.lineTo(x + w - 18, y + h - 2);
      odGfx.strokePath();

      if (!reduceMotion && this.state.settings.quality !== 'battery') {
        this.overdriveSparkTimer -= simDt;
        if (this.overdriveSparkTimer <= 0) {
          this.burstParticles(
            L.canopyRect.x + 24 + Math.random() * (L.canopyRect.w - 48),
            L.canopyRect.y + 12,
            'p_spark',
            1
          );
          this.overdriveSparkTimer = 0.32;
        }
      }
    } else if (odGfx.visible) {
      odGfx.clear();
      odGfx.setVisible(false);
    }

    // 6. Natural wet asphalt rain sheen (no neon reflections)
    const isCool = this.state.settings.nightLightTone === 'cool';
    this.updateWetReflections(nightFactor, isRain, isCool);

    // 7. Calm, Realistic Practical Nighttime Station Lighting (warm amber vs cool modern LED, zero neon)
    const streetTone = isCool ? 0xdbeafe : 0xffe09a;
    const forecourtTone = isCool ? 0xe0f2fe : 0xffe8b6;
    const facilityTone = isCool ? 0xe0f2fe : 0xfff0c8;
    const lampStrength = nightFactor > 0.05 ? nightFactor : isRain ? 0.12 : 0;
    for (const p of this.pumps) {
      p.downlight.setTint(forecourtTone).setAlpha(p.unlocked ? lampStrength * 0.30 : 0);
      p.nightOverlay.setAlpha(p.unlocked ? lampStrength * 0.85 : 0);
    }
    const tirUnlocked = isHeavyTruckBayUnlocked(this.state);
    this.tirBayNightOverlay?.setAlpha(tirUnlocked ? lampStrength * 0.85 : 0);
    this.tirBayDownlight?.setTint(forecourtTone).setAlpha(tirUnlocked ? lampStrength * 0.30 : 0);
    this.tankPadNightOverlay?.setAlpha(lampStrength * 0.82);
    this.totemNightOverlay?.setAlpha(lampStrength * 0.85);
    this.comfortSignNightOverlay?.setAlpha(lampStrength * 0.82);
    this.airWaterNightOverlay?.setAlpha(this.airWaterUnlocked ? lampStrength * 0.84 : 0);

    const rearOpen = Boolean(this.state.rearLandUnlocked);
    this.officeGlow?.setTint(facilityTone).setAlpha(lampStrength * 0.24);
    this.officeNightOverlay?.setAlpha(lampStrength * 0.86);
    this.rearSolarNightOverlay?.setAlpha(rearOpen && this.rearSolarUnlocked ? lampStrength * 0.84 : 0);

    for (const vis of this.facilities.values()) {
      const active = vis.unlocked && (vis.id !== 'evCharger' || rearOpen);
      vis.glow.setTint(facilityTone).setAlpha(active ? lampStrength * 0.24 : 0);
      vis.nightOverlay.setAlpha(active ? lampStrength * 0.86 : 0);
    }

    for (const rvis of this.rearFacilityVisuals.values()) {
      const active = rearOpen && rvis.unlocked;
      rvis.glow.setTint(facilityTone).setAlpha(active ? lampStrength * 0.22 : 0);
      rvis.nightOverlay.setAlpha(active ? lampStrength * 0.86 : 0);
    }

    const eastOpen = Boolean(this.state.eastWingUnlocked);
    for (const hvis of this.hospitalityVisuals.values()) {
      const active = eastOpen && hvis.unlocked;
      hvis.glow.setTint(facilityTone).setAlpha(active ? lampStrength * 0.24 : 0);
      hvis.nightOverlay.setAlpha(active ? lampStrength * 0.86 : 0);
    }
    this.updateGardenLights(lampStrength);
    this.supplyRampNightOverlay?.setAlpha(lampStrength * 0.82);
    this.staffLoungeNightOverlay?.setAlpha(lampStrength * 0.84);

    for (const dv of this.decorSlotVisuals.values()) {
      const glowActive =
        dv.unlocked && dv.placedId !== null && Boolean(DECORATION_DEFS[dv.placedId]?.hasNightGlow);
      dv.nightOverlay.setVisible(glowActive && nightFactor > 0.04);
      dv.nightOverlay.setAlpha(glowActive ? nightFactor * 0.88 : 0);
    }

    for (const glow of this.streetLampGlows) {
      glow.setTint(streetTone).setAlpha(lampStrength * 0.23);
    }
    for (const bulb of this.streetLampBulbs) {
      bulb.setFillStyle(streetTone, lampStrength * 0.78);
    }
  }

  private updateWetReflections(nightFactor: number, isRain: boolean, isCool = false): void {
    const L = this.layout;
    const rg = this.reflectionGfx;
    const active = (isRain||this.wetness>.04) && !(getCurrentSeason(this.state).snow && this.state.settings.weatherMode==='auto') && this.state.settings.quality !== 'battery';
    if (!active) {
      if (rg.visible) {
        rg.clear();
        rg.setVisible(false);
      }
      return;
    }

    rg.setVisible(true);
    rg.clear();

    // Subtle natural wet-asphalt puddle sheen (neutral sky/lamp tint, zero neon)
    const sheenColor = nightFactor > 0.35 ? (isCool ? 0xe0f2fe : 0xfff4d6) : 0xe2e8f0;
    const sheenAlpha = this.wetness*(nightFactor > 0.35 ? 0.12 : 0.14);
    const puddles: [number, number, number, number][] = [
      [L.worldW * 0.22, L.upperExitY + 14, 46, 14],
      [L.worldW * 0.52, L.canopyRect.y + 24, 54, 16],
      [L.worldW * 0.76, L.upperExitY + 8, 42, 12],
      [L.worldW * 0.34, L.highwayEastY, 68, 14],
      [L.worldW * 0.7, L.highwayWestY, 62, 13],
    ];
    rg.fillStyle(sheenColor, sheenAlpha);
    for (const [px, py, pw, ph] of puddles) {
      rg.fillEllipse(px, py, pw, ph);
    }
  }

  private wetness=0;
  private updateAtmosphereAndRain(dt: number, nightFactor: number, isRain: boolean): void {
    const { left, top, width, height } = this.visibleWorld;
    const h = this.state.dayTimeHours;
    const biome = getBiomeByIndex(this.renderedBiomeIndex >= 0 ? this.renderedBiomeIndex : this.state.branchIndex);

    if (h >= 17.5 && h < 19.6) {
      // Natural warm golden-hour sunset transitioning into twilight
      const t = (h - 17.5) / 2.1;
      const sunsetAlpha = Math.sin(t * Math.PI) * 0.22;
      const duskAlpha = nightShade(nightFactor,this.state.settings.nightBrightness);
      if (duskAlpha > sunsetAlpha) {
        this.ambientOverlay.setVisible(true).setFillStyle(biome.nightTintHex, duskAlpha);
      } else if (sunsetAlpha > 0.005) {
        this.ambientOverlay.setVisible(true).setFillStyle(biome.sunsetTintHex, sunsetAlpha);
      } else {
        this.ambientOverlay.setVisible(false);
      }
    } else if (h >= 5.2 && h < 7.8) {
      // Natural dawn transitioning from deep night through warm sunrise to bright day
      const t = (h - 5.2) / 2.6;
      const nightAlpha = nightShade(nightFactor,this.state.settings.nightBrightness);
      const sunriseAlpha = Math.sin(t * Math.PI) * 0.18;
      if (nightAlpha > sunriseAlpha) {
        this.ambientOverlay.setVisible(true).setFillStyle(biome.nightTintHex, nightAlpha);
      } else if (sunriseAlpha > 0.005) {
        this.ambientOverlay.setVisible(true).setFillStyle(biome.sunsetTintHex, sunriseAlpha);
      } else {
        this.ambientOverlay.setVisible(false);
      }
    } else if (nightFactor > 0.01) {
      // Real deep nighttime darkness (practical warm lights & headlights shine cleanly at depth 28.45-29)
      this.ambientOverlay.setVisible(true).setFillStyle(biome.nightTintHex, nightShade(nightFactor,this.state.settings.nightBrightness));
    } else if (isRain) {
      // Overcast daytime rain cloud cover
      this.ambientOverlay.setVisible(true).setFillStyle(0x334155, 0.18);
    } else {
      // Pure bright sunlit daylight
      this.ambientOverlay.setVisible(false);
    }

    const snow=getCurrentSeason(this.state).snow && this.state.settings.weatherMode==='auto';
    this.wetness+=((isRain?1:0)-this.wetness)*Math.min(1,dt*(isRain?.9:.14));
    const gust=.19+.13*Math.sin(this.time.now*.00036);
    const rg = this.rainGfx;
    rg.clear();
    if(!snow && this.wetness>.32 && this.state.settings.quality!=='battery'){
      for(const person of this.pedestrians){
        if(person.stage==='shopping'||!person.sprite.visible || person.alpha<.6)continue;
        const x=person.sprite.x+3,y=person.sprite.y-26;
        rg.lineStyle(1,0x313747,.94).lineBetween(x,y,x-1,y+17);
        rg.fillStyle([0xcb3a41,0x28609b,0xefac39][person.id%3]);
        rg.beginPath();rg.arc(x,y,12,Math.PI,2*Math.PI);rg.closePath();rg.fillPath();
        rg.fillStyle(0xffffff,.26).fillTriangle(x,y-11,x-5,y,x+2,y);
      }
      if(!this.isReduceMotion()){
        for(const car of this.vehicles){
          const spr=car.sprite;
          if(spr.getData('dirMode')!=='front'||spr.displayWidth<20)continue;
          const x=spr.x,y=spr.y-spr.displayHeight*.08;
          const angle=-1.55+Math.sin(this.clockSec*6+car.id)*.85;
          rg.lineStyle(1,0x1e293b,.8);
          for(const dx of [-4,3])rg.lineBetween(x+dx,y,x+dx+6*Math.cos(angle),y+6*Math.sin(angle));
        }
      }
    }
    if (isRain && !snow && this.wetness>.01 && !this.isReduceMotion()) {
      const activeCount =
        this.state.settings.quality === 'high'
          ? this.rainDrops.length
          : this.state.settings.quality === 'balanced'
            ? 52
            : 24;

      rg.lineStyle(1.4, 0xbae6fd, this.wetness*(.36+.11*Math.sin(this.time.now*.0007)));
      rg.beginPath();
      for (let i = 0; i < activeCount; i++) {
        const drop = this.rainDrops[i];
        drop.x = (1 + drop.x - drop.speed * gust * dt / width) % 1;
        drop.y = (drop.y + drop.speed * dt / height) % 1;
        const x = left + drop.x * width;
        const y = top + drop.y * height;
        rg.moveTo(x, y);
        rg.lineTo(x - drop.len * gust, y + drop.len);
      }
      rg.strokePath();
    }

    if(!this.isReduceMotion() && this.state.settings.quality!=='battery'){
      if(getCurrentSeason(this.state).id==='autumn'){
        for(let i=0;i<18;i++){
          const x=left+(this.clockSec*34+i*127)%width;
          const y=top+(this.clockSec*23+i*71+Math.sin(this.clockSec+i)*6)%height;
          rg.fillStyle(i%2?0xe19737:0xb86428,.78).fillEllipse(x,y,5,2);
        }
      }
      if(!snow&&this.wetness>.22){
        rg.lineStyle(1,0xe0f5ff,.55*this.wetness);
        for(const car of this.vehicles)if(car.stage==='entering'||car.stage==='exiting'){
          const y=car.y+car.sprite.displayHeight*.34;
          for(const side of [-1,1])rg.lineBetween(car.x+side*12,y,car.x+side*18,y-3-Math.sin(this.clockSec*18));
        }
      }
    }
    if(this.state.settings.quality!=='battery'){
      const morning=Math.max(0,1-Math.abs(h-6.3)/1.3);
      if(morning>0&&this.state.settings.weatherMode==='auto'){
        for(let i=0;i<6;i++){
          const drift=this.isReduceMotion()?0:Math.sin(this.clockSec*.09+i)*width*.15;
          rg.fillStyle(0xe1e8ed,morning*.065).fillEllipse(left+width*(i%3+.5)/3+drift,top+height*(.32+.35*Math.floor(i/3)),width*.74,height*.24);
        }
      }
      if(snow&&this.wetness>.1){
        for(const b of this.layout.facilityPlots){
          if(!this.facilities.get(b.id)?.unlocked||b.id==='evCharger')continue;
          const roof=this.facilities.get(b.id)!.sprite;
          rg.fillStyle(0xf1f6ff,this.wetness*.73).fillRoundedRect(roof.x-roof.displayWidth*.29,roof.y-roof.displayHeight*.32,roof.displayWidth*.58,3,1.5);
        }
      }
    }
    const sg = this.snowGfx;
    if (sg) {
      sg.clear();
      if (snow && isRain && this.wetness>.01 && !this.isReduceMotion() && this.state.settings.quality !== 'battery') {
        const snowCount = this.state.settings.quality === 'high' ? this.snowFlakes.length : 42;
        sg.fillStyle(0xf1f5f9, this.wetness*.78);
        for (let i = 0; i < snowCount; i++) {
          const f = this.snowFlakes[i];
          f.y = (f.y + f.speedY * dt / height) % 1;
          f.x = (1 + f.x + Math.sin(this.clockSec * 1.1 + f.driftPhase) * f.driftAmp * dt / width) % 1;
          sg.fillCircle(left + f.x * width, top + f.y * height, f.r);
        }
      }
    }
  }

  private burstParticles(x: number, y: number, key: 'p_spark' | 'p_smoke' | 'p_foam', count: number): void {
    const reduceMotion = this.isReduceMotion();
    const effectiveCount = reduceMotion ? Math.max(1, Math.floor(count * 0.4)) : count;
    const budget = reduceMotion ? 12 : this.state.settings.quality === 'battery' ? 18 : 64;
    for (let i = 0; i < effectiveCount; i++) {
      if (this.particles.length >= budget) break;
      const sprite = this.add.image(x, y, key).setDepth(31);
      if (key === 'p_smoke') {
        sprite.setAlpha(0.75);
        this.particles.push({
          sprite,
          vx: (Math.random() - 0.5) * 16,
          vy: -24 - Math.random() * 18,
          life: 0,
          maxLife: 1.05,
          startScale: 0.35,
          endScale: 1.2,
        });
      } else if (key === 'p_foam') {
        sprite.setAlpha(0.8);
        this.particles.push({
          sprite,
          vx: (Math.random() - 0.5) * 20,
          vy: -16 - Math.random() * 16,
          life: 0,
          maxLife: 0.9,
          startScale: 0.28,
          endScale: 0.72,
        });
      } else {
        const ang = Math.random() * Math.PI * 2;
        const spd = 35 + Math.random() * 65;
        sprite.setBlendMode(Phaser.BlendModes.ADD);
        this.particles.push({
          sprite,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0,
          maxLife: 0.52,
          startScale: 0.7,
          endScale: 0.05,
        });
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.sprite.destroy();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      p.sprite.setScale(p.startScale + (p.endScale - p.startScale) * t);
      p.sprite.setAlpha(1 - t);
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    label: string,
    color: string,
    options?: { originX?: number; pill?: boolean; pillColor?: number; fontSize?: string }
  ): void {
    if(this.film)return;
    const originX = options?.originX ?? 0.5;
    const isPill = Boolean(options?.pill);
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: options?.fontSize ?? '16px',
        fontStyle: '800',
        color,
        stroke: '#0f172a',
        strokeThickness: isPill ? 0 : 3,
        resolution: this.getTextResolution(),
      })
      .setOrigin(originX, 0.5);

    if (options?.pill) {
      const padX = 8;
      const padY = 4;
      const w = txt.width + padX * 2;
      const h = txt.height + padY * 2;
      const bgX = originX === 0 ? -padX : originX === 1 ? -w + padX : -w / 2;
      const g = this.add.graphics();
      g.fillStyle(0x070d19, 0.9);
      g.fillRoundedRect(bgX, -h / 2, w, h, 7);
      g.lineStyle(1.4, options.pillColor ?? 0x38bdf8, 0.72);
      g.strokeRoundedRect(bgX, -h / 2, w, h, 7);

      const container = this.add.container(x, y, [g, txt]).setDepth(36);
      this.tweens.add({
        targets: container,
        y: y - 34,
        alpha: 0,
        duration: 950,
        ease: 'Cubic.easeOut',
        onComplete: () => container.destroy(),
      });
      return;
    }

    txt.setPosition(x, y).setDepth(36);
    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private popObject(obj: Phaser.GameObjects.Image, baseScaleX: number, baseScaleY = baseScaleX): void {
    if (this.isReduceMotion()) return;
    this.tweens.killTweensOf(obj);
    obj.setScale(baseScaleX * 1.18, baseScaleY * 0.88);
    this.tweens.add({
      targets: obj,
      scaleX: baseScaleX,
      scaleY: baseScaleY,
      duration: 210,
      ease: 'Back.easeOut',
    });
  }

  private addTrauma(amount: number): void {
    if (this.isReduceMotion()) return;
    this.trauma = Math.min(0.65, this.trauma + amount);
  }

  private updateCameraShake(dt: number): void {
    const cam = this.cameras?.main;
    if (!cam || !this.layout || cam.width <= 0 || cam.height <= 0) return;
    const { centerY } = this.getCameraVerticalBounds();
    const baseCx = (this.layout.worldW + this.terminalWidth) / 2 + this.camOffsetX;
    const baseCy = centerY + this.camOffsetY;
    if (this.isReduceMotion() || this.trauma <= 0.001) {
      this.trauma = 0;
      cam.centerOn(baseCx, baseCy);
      return;
    }
    this.trauma = Math.max(0, this.trauma - 2.1 * dt);
    const mag = this.trauma * this.trauma * 7;
    const ox = Math.sin(this.clockSec * 47) * mag;
    const oy = Math.cos(this.clockSec * 53) * mag;
    cam.centerOn(baseCx + ox, baseCy + oy);
  }

  private updateAirWaterVisuals(animateNew = false): void {
    const isHidden = this.hiddenForReveal.has('airWater');
    const rawLvl = this.state.upgrades.airWater ?? 0;
    const displayLvl = isHidden
      ? (this.hiddenRevealPrevLevel.get('airWater') ?? Math.max(0, rawLvl - 1))
      : rawLvl;
    const unlocked = displayLvl >= 1;
    const wasUnlocked = this.airWaterUnlocked;
    this.airWaterUnlocked = unlocked;
    if (this.airWaterSprite) {
      if (isHidden) {
        this.tweens.killTweensOf(this.airWaterSprite);
      }
      this.airWaterSprite
        .setTexture(unlocked ? 'prop_air_water_day' : 'prop_air_water_locked')
        .setScale(AIR_WATER_SCALE);
      if (animateNew && unlocked && !wasUnlocked) {
        this.popObject(this.airWaterSprite, AIR_WATER_SCALE);
      }
    }
    if (this.airWaterNightOverlay && !unlocked) {
      this.airWaterNightOverlay.setAlpha(0);
    }
  }

  private updateAirWaterService(simDt: number): void {
    if (!this.state.started || !this.layout) return;
    if ((this.state.upgrades.airWater ?? 0) < 1) return;

    this.airWaterServiceTimer -= simDt;
    if (this.airWaterServiceTimer > 0) return;
    this.airWaterServiceTimer = 11 + Math.random() * 4;

    const fee = getAirWaterFee(this.state);
    if (fee > 0) {
      addCash(this.state, fee);
    }
    this.state.starRating = Math.min(5, this.state.starRating + 0.015);

    const pos = this.layout.airWaterPos;
    this.spawnFloatingText(pos.x + 12, pos.y - 26, `+₺${fee} Hava & Su`, '#38bdf8');
    this.burstParticles(pos.x + 6, pos.y - 8, 'p_foam', 4);
    this.bus.emit('state:changed');
  }

  private clearGiftBoxesAndConfetti(): void {
    for (const box of this.activeGiftBoxes) {
      box.bobTween?.stop();
      box.squeezeTween?.stop();
      box.container.destroy();
    }
    this.activeGiftBoxes = [];

    for (const c of this.confettiPieces) {
      c.rect.destroy();
    }
    this.confettiPieces = [];
  }

  private getGiftRevealKey(payload: GiftRevealPayload): string {
    if (payload.kind === 'facility') return `facility:${payload.id ?? ''}`;
    if (payload.kind === 'rearFacility') return `rearFacility:${payload.id ?? ''}`;
    if (payload.kind === 'hospitality') return `hospitality:${payload.id ?? ''}`;
    if (payload.kind === 'office') return 'office';
    if (payload.kind === 'pump') return `pump:${payload.pumpIndex ?? -1}`;
    if (payload.kind === 'parkingLot') return 'parkingLot';
    return 'airWater';
  }

  private getGiftBoxScale(kind: GiftRevealPayload['kind']): number {
    if (kind === 'facility') return 1.22;
    if (kind === 'rearFacility') return 1.18;
    if (kind === 'hospitality') return 1.24;
    if (kind === 'office') return 1.22;
    if (kind === 'pump') return 1.08;
    if (kind === 'parkingLot') return 1.25;
    if (kind === 'airWater') return 0.96;
    return GIFT_BOX_SCALE;
  }

  private refreshVisualForReveal(payload: GiftRevealPayload): void {
    if (payload.kind === 'facility') {
      this.updateFacilityVisuals(false);
      this.syncShopSpecialists();
    } else if (payload.kind === 'rearFacility') {
      this.updateRearFacilityVisuals(false);
    } else if (payload.kind === 'hospitality') {
      this.updateHospitalityVisuals(false);
    } else if (payload.kind === 'office') {
      this.updateOfficeVisuals(false);
    } else if (payload.kind === 'pump') {
      this.updatePumpVisuals(false);
    } else if (payload.kind === 'parkingLot') {
      this.updateParkingVisuals();
    } else if (payload.kind === 'airWater') {
      this.updateAirWaterVisuals(false);
    }
  }

  private playRevealPopIn(
    target: { active?: boolean; setScale: (x: number, y?: number) => unknown },
    baseScaleX: number,
    baseScaleY = baseScaleX
  ): void {
    if (this.isReduceMotion()) {
      target.setScale(baseScaleX, baseScaleY);
      return;
    }
    this.tweens.killTweensOf(target);
    target.setScale(baseScaleX * 0.25, baseScaleY * 0.25);
    this.tweens.add({
      targets: target,
      scaleX: baseScaleX * 1.12,
      scaleY: baseScaleY * 1.12,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (target.active === false) return;
        this.tweens.add({
          targets: target,
          scaleX: baseScaleX,
          scaleY: baseScaleY,
          duration: 160,
          ease: 'Back.easeOut',
        });
      },
    });
  }

  private resolveGiftRevealPosition(payload: GiftRevealPayload): Vec2 | null {
    if (!this.layout) return null;
    const L = this.layout;
    if (payload.kind === 'facility') {
      const plot = L.facilityPlots.find((p) => p.id === payload.id);
      return plot ? { x: plot.x, y: plot.y } : null;
    }
    if (payload.kind === 'rearFacility') {
      const rfPlot = L.rearFacilityPlots.find((p) => p.id === payload.id);
      return rfPlot ? { x: rfPlot.x, y: rfPlot.y } : null;
    }
    if (payload.kind === 'hospitality') {
      const hPlot = L.hospitalityPlots.find((p) => p.id === payload.id);
      return hPlot ? { x: hPlot.x, y: hPlot.y } : null;
    }
    if (payload.kind === 'office') {
      return { x: L.officePlot.x, y: L.officePlot.y };
    }
    if (payload.kind === 'pump') {
      const idx = payload.pumpIndex ?? -1;
      const bay = L.pumpBays[idx];
      return bay ? { x: bay.pumpX, y: bay.pumpY } : null;
    }
    if (payload.kind === 'parkingLot') {
      return {
        x: L.parkingAreaRect.x + L.parkingAreaRect.w * 0.5,
        y: L.parkingAreaRect.y + L.parkingAreaRect.h * 0.5,
      };
    }
    if (payload.kind === 'airWater') {
      return { x: L.airWaterPos.x, y: L.airWaterPos.y };
    }
    return null;
  }

  private spawnGiftBoxReveal(payload: GiftRevealPayload): void {
    const pos = this.resolveGiftRevealPosition(payload);
    if (!pos) return;

    const key = this.getGiftRevealKey(payload);
    if (!this.hiddenRevealPrevLevel.has(key)) {
      if (payload.kind === 'facility' && payload.id) {
        const cur = this.state.facilities[payload.id as FacilityId] ?? 0;
        this.hiddenRevealPrevLevel.set(key, Math.max(0, cur - 1));
      } else if (payload.kind === 'rearFacility' && payload.id) {
        const cur = this.state.rearFacilities?.[payload.id as RearFacilityId] ?? 0;
        this.hiddenRevealPrevLevel.set(key, Math.max(0, cur - 1));
      } else if (payload.kind === 'hospitality' && payload.id) {
        const cur = this.state.hospitality?.[payload.id as HospitalityFacilityId] ?? 0;
        this.hiddenRevealPrevLevel.set(key, Math.max(0, cur - 1));
      } else if (payload.kind === 'office') {
        this.hiddenRevealPrevLevel.set(key, Math.max(1, (this.state.officeLevel ?? 1) - 1));
      } else if (payload.kind === 'parkingLot') {
        this.hiddenRevealPrevLevel.set(key, Math.max(0, (this.state.upgrades.parkingLot ?? 0) - 1));
      } else if (payload.kind === 'airWater') {
        this.hiddenRevealPrevLevel.set(key, Math.max(0, (this.state.upgrades.airWater ?? 0) - 1));
      }
    }
    this.hiddenForReveal.add(key);
    this.refreshVisualForReveal(payload);

    if (this.activeGiftBoxes.some((b) => b.key === key && !b.opening)) {
      return;
    }

    const boxScale = this.getGiftBoxScale(payload.kind);
    const boxSprite = this.add.image(0, 0, 'prop_gift_box').setScale(boxScale);

    const pillTxt = this.add
      .text(0, 0, 'Dokun ve Aç!', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: '800',
        color: '#f8fafc',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    const pillW = Math.max(82, pillTxt.width + 16);
    const pillH = 22;
    const pillBg = this.add.graphics();
    pillBg.fillStyle(0x0f172a, 0.94);
    pillBg.fillRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, 10);
    pillBg.lineStyle(1.4, 0xfbbf24, 0.9);
    pillBg.strokeRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, 10);
    const pillOffsetY = Math.round(48 * boxScale + 8);
    const pillContainer = this.add.container(0, pillOffsetY, [pillBg, pillTxt]);

    const container = this.add.container(pos.x, pos.y, [boxSprite, pillContainer]).setDepth(38);
    container.setSize(Math.round(96 * boxScale + 12), Math.round(96 * boxScale + 24));
    container.setInteractive({ useHandCursor: true });

    const entry: ActiveGiftBox = {
      key,
      payload,
      baseScale: boxScale,
      x: pos.x,
      y: pos.y,
      container,
      boxSprite,
      pillContainer,
      opening: false,
    };

    if (!this.isReduceMotion()) {
      entry.bobTween = this.tweens.add({
        targets: boxSprite,
        y: -7,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      entry.squeezeTween = this.tweens.add({
        targets: boxSprite,
        scaleX: boxScale * 1.07,
        scaleY: boxScale * 0.93,
        duration: 480,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    container.on('station:tap', () => this.unwrapGiftBox(entry));

    this.activeGiftBoxes.push(entry);
  }

  private unwrapGiftBox(entry: ActiveGiftBox): void {
    if (entry.opening) return;
    entry.opening = true;

    entry.container.disableInteractive();
    entry.bobTween?.stop();
    entry.squeezeTween?.stop();
    entry.pillContainer.destroy();

    // Reveal the hidden entity right now and play elastic pop-in on its sprite(s)
    this.hiddenForReveal.delete(entry.key);
    this.hiddenRevealPrevLevel.delete(entry.key);
    this.refreshVisualForReveal(entry.payload);
    if (entry.payload.kind === 'facility' && entry.payload.id) {
      const vis = this.facilities.get(entry.payload.id as FacilityId);
      if (vis) {
        if (entry.payload.id === 'evCharger' && this.layout) {
          const evScaleX = this.layout.rearEvRect.w / REAR_EV_TEX_W;
          const evScaleY = this.layout.rearEvRect.h / REAR_EV_TEX_H;
          this.playRevealPopIn(vis.sprite, evScaleX, evScaleY);
          if (vis.nightOverlay.visible) {
            this.playRevealPopIn(vis.nightOverlay, evScaleX, evScaleY);
          }
        } else {
          const targetScale = this.getFacilityLevelScale(vis.baseScale, Math.max(1, vis.level));
          this.playRevealPopIn(vis.sprite, targetScale);
          if (vis.nightOverlay.visible) {
            this.playRevealPopIn(vis.nightOverlay, targetScale);
          }
        }
      }
    } else if (entry.payload.kind === 'rearFacility' && entry.payload.id) {
      const rvis = this.rearFacilityVisuals.get(entry.payload.id as RearFacilityId);
      if (rvis) {
        const targetScale = this.getRearFacilityLevelScale(rvis.baseScale, Math.max(1, rvis.level));
        this.playRevealPopIn(rvis.sprite, targetScale);
        if (rvis.nightOverlay.visible) {
          this.playRevealPopIn(rvis.nightOverlay, targetScale);
        }
      }
    } else if (entry.payload.kind === 'hospitality' && entry.payload.id) {
      const hvis = this.hospitalityVisuals.get(entry.payload.id as HospitalityFacilityId);
      if (hvis) {
        const targetScale = this.getHospitalityLevelScale(hvis.baseScale, Math.max(1, hvis.level));
        this.playRevealPopIn(hvis.sprite, targetScale);
        if (hvis.nightOverlay.visible) {
          this.playRevealPopIn(hvis.nightOverlay, targetScale);
        }
      }
    } else if (entry.payload.kind === 'office') {
      const targetScale = this.getOfficeLevelScale(this.state.officeLevel);
      if (this.officeSprite) this.playRevealPopIn(this.officeSprite, targetScale);
      if (this.officeNightOverlay) this.playRevealPopIn(this.officeNightOverlay, targetScale);
    } else if (entry.payload.kind === 'pump') {
      const idx = entry.payload.pumpIndex ?? -1;
      const pump = this.pumps[idx];
      if (pump) {
        this.playRevealPopIn(pump.sprite, PUMP_HORIZ_SCALE);
        this.playRevealPopIn(pump.nightOverlay, PUMP_HORIZ_SCALE);
        this.playRevealPopIn(pump.brandTrim, 1);
      }
    } else if (entry.payload.kind === 'parkingLot') {
      const boost = this.getBadgeZoomBoost();
      if (this.parkingHeaderBg?.visible) this.playRevealPopIn(this.parkingHeaderBg, boost);
      if (this.parkingHeaderText?.visible) this.playRevealPopIn(this.parkingHeaderText, boost);
      if (this.valetMarkerGroup?.visible) this.playRevealPopIn(this.valetMarkerGroup, 1);
    } else if (entry.payload.kind === 'airWater') {
      if (this.airWaterSprite) this.playRevealPopIn(this.airWaterSprite, AIR_WATER_SCALE);
      if (this.airWaterNightOverlay) this.playRevealPopIn(this.airWaterNightOverlay, AIR_WATER_SCALE);
    }

    soundEngine.unlock();
    soundEngine.playGiftUnwrap();
    soundEngine.triggerHaptic([14, 28, 18]);

    const { x, y, baseScale } = entry;
    const reduceMotion = this.isReduceMotion();

    // 1. Crimson ribbon strips untying and curling outward
    for (const dir of [-1, 1]) {
      const ribbon = this.add
        .rectangle(x + dir * 4, y - 8, 22, 6, 0xdc2626, 0.98)
        .setStrokeStyle(1, 0xfbbf24, 0.9)
        .setDepth(39);
      this.tweens.add({
        targets: ribbon,
        x: x + dir * (48 + Math.random() * 14),
        y: y - 34 - Math.random() * 12,
        angle: dir * 210,
        scaleX: 0.45,
        alpha: 0,
        duration: reduceMotion ? 160 : 380,
        ease: 'Cubic.easeOut',
        onComplete: () => ribbon.destroy(),
      });
    }

    // 2. Pop-off lid visual
    const lid = this.add
      .rectangle(x, y - 16, 46, 12, 0xef4444, 0.98)
      .setStrokeStyle(1.4, 0xfbbf24, 0.95)
      .setDepth(39);
    this.tweens.add({
      targets: lid,
      y: y - 62,
      x: x + (Math.random() > 0.5 ? 14 : -14),
      angle: Math.random() > 0.5 ? 24 : -24,
      alpha: 0,
      duration: reduceMotion ? 150 : 320,
      ease: 'Cubic.easeOut',
      onComplete: () => lid.destroy(),
    });

    // 3. Box pop-open scale 1.0 -> 1.28 -> 0 over ~320ms
    this.tweens.add({
      targets: entry.boxSprite,
      scaleX: baseScale * 1.28,
      scaleY: baseScale * 1.28,
      y: -8,
      duration: reduceMotion ? 90 : 140,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (!entry.container.active) return;
        this.tweens.add({
          targets: entry.boxSprite,
          scaleX: 0,
          scaleY: 0,
          alpha: 0,
          duration: reduceMotion ? 90 : 180,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            entry.container.destroy();
            const idx = this.activeGiftBoxes.indexOf(entry);
            if (idx >= 0) this.activeGiftBoxes.splice(idx, 1);
          },
        });
      },
    });

    // 4. Staggered multi-color firework starbursts + 28 tumbling confetti strips
    this.launchFireworkBurst(x - 16, y - 24);
    this.time.delayedCall(140, () => {
      if (!this.scene.isActive()) return;
      this.launchFireworkBurst(x + 18, y - 30);
    });
    this.spawnConfettiBurst(x, y - 8, 28);

    // 5. Crisp floating "YENİ AÇILDI!" banner
    this.spawnFloatingText(x, y - 18, 'YENİ AÇILDI!', '#fde047', {
      pill: true,
      pillColor: 0xfbbf24,
      fontSize: '13px',
    });
  }

  private launchFireworkBurst(cx: number, cy: number): void {
    const palette = [0xfbbf24, 0xef4444, 0x22c55e, 0x38bdf8, 0xa855f7];
    const rays = this.isReduceMotion() ? 6 : 12;
    const ring = this.add.circle(cx, cy, 4, 0xfef08a, 0.85).setDepth(39.4);
    this.tweens.add({
      targets: ring,
      scale: 5.2,
      alpha: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    for (let i = 0; i < rays; i++) {
      const angle = (Math.PI * 2 * i) / rays + (Math.random() - 0.5) * 0.22;
      const dist = 30 + Math.random() * 24;
      const color = palette[i % palette.length];
      const spark = this.add.rectangle(cx, cy, 7, 2.6, color, 1).setDepth(39.5);
      spark.setRotation(angle);
      this.tweens.add({
        targets: spark,
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        scaleX: 0.25,
        alpha: 0,
        duration: 420 + Math.random() * 140,
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }

  private spawnConfettiBurst(cx: number, cy: number, count: number): void {
    const palette = [0xfbbf24, 0xef4444, 0x22c55e, 0x38bdf8, 0xa855f7];
    const effective = this.isReduceMotion() ? Math.min(10, count) : count;
    for (let i = 0; i < effective; i++) {
      const color = palette[i % palette.length];
      const w = 5 + Math.random() * 3.5;
      const h = 3 + Math.random() * 2.2;
      const rect = this.add
        .rectangle(cx + (Math.random() - 0.5) * 14, cy + (Math.random() - 0.5) * 8, w, h, color, 1)
        .setDepth(39.5);
      const spread = -Math.PI * 0.88 + Math.random() * Math.PI * 0.76;
      const speed = 75 + Math.random() * 105;
      this.confettiPieces.push({
        rect,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed - 30,
        rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (4 + Math.random() * 7),
        flutterPhase: Math.random() * Math.PI * 2,
        flutterSpeed: 7 + Math.random() * 6,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.3,
      });
    }
  }

  private updateConfetti(dt: number): void {
    for (let i = this.confettiPieces.length - 1; i >= 0; i--) {
      const c = this.confettiPieces[i];
      c.life += dt;
      if (c.life >= c.maxLife) {
        c.rect.destroy();
        this.confettiPieces.splice(i, 1);
        continue;
      }
      c.vy += 265 * dt;
      c.vx *= Math.max(0, 1 - 1.3 * dt);
      c.rect.x += c.vx * dt;
      c.rect.y += c.vy * dt;
      c.rect.rotation += c.rotSpeed * dt;
      c.flutterPhase += c.flutterSpeed * dt;
      c.rect.setScale(1, 0.35 + 0.65 * Math.abs(Math.sin(c.flutterPhase)));
      const fadeStart = 0.68;
      const t = c.life / c.maxLife;
      if (t > fadeStart) {
        c.rect.setAlpha(Math.max(0, 1 - (t - fadeStart) / (1 - fadeStart)));
      }
    }
  }

  /**
   * Read-only diagnostic summary for automated playtesting verification.
   */
  public getDebugSnapshot() {
    const occupants = this.collectRoadOccupants();
    const blockedVehicles = occupants.filter(v => v.waitTimer >= 2).map(v => ({
      id: v.uid, x: Math.round(v.x), y: Math.round(v.y), stage: v.stage,
      waitSeconds: Number(v.waitTimer.toFixed(1)),
      blockedBy: findRoadBlocker(this.layout, v, occupants)?.uid ?? null,
    }));
    return {
      framed:this.film?.target?this.cameras.main.worldView.contains(this.film.target.x,this.film.target.y):null,
      subject:this.film?.target?.kind,filmShot:this.film?.shot,zoom:this.cameras.main.zoom,
      workers:this.attendants.map(a=>[a.x,a.y,a.assignedBay,a.cycle]),
      blockedVehicles,
      waitingCars: this.state.waitingCars ?? 0,
      longestWait: this.state.dailyTracker.longestWait ?? 0,
      stationExpansion: this.state.stationExpansion,
      worldW: this.layout?.worldW ?? 880,
      worldH: this.layout?.worldH ?? 680,
      userZoomFactor: Number(this.userZoomFactor.toFixed(2)),
      overlapCount: this.lastOverlapCount,
      maxOverlapEver: this.maxOverlapEver,
      minVehicleGap: this.lastMinVehicleGap,
      activeVehicles: this.vehicles.length,
      fuelingVehicles: this.vehicles.filter((v) => v.stage === 'fueling').length,
      ambientCars: this.ambientCars.length,
      unlockedPumps: this.pumps.filter((p) => p.unlocked).length,
      totalPumpBays: this.pumps.length,
      brokenPumps: this.pumps.filter((p) => p.broken).length,
      attendants: this.attendants.length,
      tankerStage: this.tanker.stage,
      unlockedFacilities: [...this.facilities.values()].filter((f) => f.unlocked).map((f) => f.id),
      activeEvent: this.state.activeEvent ? DYNAMIC_EVENTS[this.state.activeEvent.id].title : null,
      fuels: { ...this.state.fuels },
      facilityVehicles: this.facilityVehicles.length,
      pedestrians: this.pedestrians.length,
      spills: this.spills.length,
      starRating: this.state.starRating,
      biomeIndex: this.renderedBiomeIndex,
      overdriveActive: this.state.overdriveTimerSec > 0,
      overdriveCharge: this.state.overdriveCharge,
      reflectionsVisible: Boolean(this.reflectionGfx?.visible),
      fpsMode: this.state.settings.fpsMode,
      colorBlindSafe: this.state.settings.colorBlindSafe,
      staffResting: this.state.staffOps.restingSec > 0,
      staffFatigue: Math.round(this.state.staffOps.fatigue),
      investments: { ...this.state.investments },
      staffCounts: { ...this.state.staff },
      dualSideUnlocked: isDualSideFuelingUnlocked(this.state),
      tirBayUnlocked: isHeavyTruckBayUnlocked(this.state),
      queuedVehicles: this.vehicles.filter((v) => v.stage === 'queued').length,
      activeFuelingLanes: getTotalActiveFuelingLanes(this.state),
      occupiedParkingCount: this.getOccupiedParkingCount(),
      parkingCapacity: getParkingCapacity(this.state.upgrades.parkingLot ?? 0),
      activeGiftBoxCount: this.activeGiftBoxes.length,
      hiddenRevealCount: this.hiddenForReveal.size,
      rearFacilityVehicles: this.rearFacilityVehicles.length,
      eastWingUnlocked: Boolean(this.state.eastWingUnlocked),
      hospitalityVehicles: this.motelVehicles.length + this.dinerVehicles.length,
      helicopterActive: Boolean(this.helicopter),
      supplyTruckActive: Boolean(this.supplyTruck),
      catalogUnlockedCount: VEHICLE_CATALOG_IDS.filter(
        (id) => Boolean(this.state.vehicleCatalog?.[id]?.unlocked)
      ).length,
      season: getCurrentSeason(this.state).id,
      activeTheftCount: this.vehicles.filter((v) => v.isFuelThief).length,
      pumpOrientation: 'horizontal-stacked' as const,
      placedDecorCount: Object.keys(this.state.decorations ?? {}).filter((slotId) => {
        const sid = slotId as DecorSlotId;
        return isDecorSlotUnlocked(this.state, sid) && Boolean(this.state.decorations?.[sid]);
      }).length,
      activeFestivalTheme: getActiveFestivalTheme(this.state),
      verticalVehicleCount: this.countVerticalVehicles(),
    };
  }

  // =========================================================================
  // v22.0 14-Slot Interactive Decorations, Wayfinding Signs, Happy Reactions & Festivals
  // =========================================================================

  private getDecorDisplayScale(): number {
    return Math.min(72 / DECOR_TEX_W, 70 / DECOR_TEX_H);
  }

  private getDecorStateKey(): string {
    if (!this.layout || !this.state) return '';
    const parts: string[] = [];
    for (const slot of this.layout.decorSlots) {
      const unlocked = isDecorSlotUnlocked(this.state, slot.id);
      const decorId = unlocked ? (this.state.decorations?.[slot.id] ?? '') : '';
      parts.push(`${slot.id}:${unlocked ? 1 : 0}:${decorId}`);
    }
    return parts.join('|');
  }

  private createDecorAndWayfinding(): void {
    const L = this.layout;
    const decorScale = this.getDecorDisplayScale();

    for (const slot of L.decorSlots) {
      const yDepth = this.getYSortDepth(slot.y);

      const emptyMarker = this.add
        .image(slot.x, slot.y, 'decor_slot_empty')
        .setOrigin(0.5, 0.55)
        .setScale(0.56)
        .setAlpha(0.62)
        .setDepth(2.8)
        .setVisible(false);

      const decorSprite = this.add
        .image(slot.x, slot.y, getDecorTextureKey('flower_bed', false))
        .setOrigin(0.5, 0.80)
        .setScale(decorScale)
        .setDepth(yDepth)
        .setVisible(false);

      const nightOverlay = this.add
        .image(slot.x, slot.y, getDecorTextureKey('flower_bed', true))
        .setOrigin(0.5, 0.80)
        .setScale(decorScale)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(28.45)
        .setAlpha(0)
        .setVisible(false);

      const zone = this.add
        .zone(slot.x, slot.y - 6, 44, 44)
        .setInteractive({ useHandCursor: true })
        .setDepth(22);

      zone.on('station:tap', () => {
        soundEngine.unlock();
        if (!this.canInteractWithWorld()) return;
        if (!isDecorSlotUnlocked(this.state, slot.id)) return;
        soundEngine.playUiClick();
        this.bus.emit('scene:focusUpgrade', {
          tab: 'facilities',
          selector: '[data-card-id="decor-shop-panel"]',
          openDecorSlot: slot.id,
        });
      });

      this.decorSlotVisuals.set(slot.id, {
        id: slot.id,
        x: slot.x,
        y: slot.y,
        emptyMarker,
        decorSprite,
        nightOverlay,
        zone,
        placedId: null,
        unlocked: false,
      });
    }

    const signScale = Math.min(62 / WAYFINDING_SIGN_W, 55 / WAYFINDING_SIGN_H);
    for (const sign of L.wayfindingSigns) {
      const texKey = sign.kind === 'entrance' ? 'sign_wayfinding_entrance' : 'sign_wayfinding_plaza';
      const spr = this.add
        .image(sign.x, sign.y, texKey)
        .setOrigin(0.5, 0.85)
        .setScale(signScale)
        .setDepth(this.getYSortDepth(sign.y));
      if (sign.kind === 'plaza') {
        spr.setVisible(Boolean(this.state.rearLandUnlocked || this.state.eastWingUnlocked));
      }
      this.wayfindingSignSprites.push({ kind: sign.kind, sprite: spr });
    }
  }

  private updateDecorSlotsVisuals(animateChanged = false, changedSlotId?: DecorSlotId): void {
    if (!this.layout || this.decorSlotVisuals.size === 0) return;
    const decorScale = this.getDecorDisplayScale();
    const nightFactor = this.getNightFactor();

    for (const slot of this.layout.decorSlots) {
      const dv = this.decorSlotVisuals.get(slot.id);
      if (!dv) continue;

      const unlocked = isDecorSlotUnlocked(this.state, slot.id);
      const nextDecorId: DecorationId | null = unlocked
        ? (this.state.decorations?.[slot.id] ?? null)
        : null;
      const prevPlacedId = dv.placedId;

      dv.unlocked = unlocked;
      dv.placedId = nextDecorId;

      if (!unlocked) {
        dv.emptyMarker.setVisible(false);
        dv.decorSprite.setVisible(false);
        dv.nightOverlay.setVisible(false).setAlpha(0);
        dv.zone.disableInteractive();
        continue;
      }

      dv.zone.setInteractive({ useHandCursor: true });

      if (!nextDecorId) {
        dv.emptyMarker.setVisible(true);
        dv.decorSprite.setVisible(false);
        dv.nightOverlay.setVisible(false).setAlpha(0);
        continue;
      }

      dv.emptyMarker.setVisible(false);
      const dayKey = getDecorTextureKey(nextDecorId, false);
      const nightKey = getDecorTextureKey(nextDecorId, true);
      const hasGlow = Boolean(DECORATION_DEFS[nextDecorId]?.hasNightGlow);

      dv.decorSprite.setTexture(dayKey).setScale(decorScale).setVisible(true);
      dv.nightOverlay
        .setTexture(nightKey)
        .setScale(decorScale)
        .setVisible(hasGlow && nightFactor > 0.04)
        .setAlpha(hasGlow ? nightFactor * 0.88 : 0);

      if (animateChanged && (changedSlotId === slot.id || prevPlacedId !== nextDecorId)) {
        this.popObject(dv.decorSprite, decorScale, decorScale);
        if (hasGlow) {
          this.popObject(dv.nightOverlay, decorScale, decorScale);
        }
        this.burstParticles(dv.x, dv.y - 16, 'p_spark', 10);
      }
    }

    this.renderedDecorKey = this.getDecorStateKey();
  }

  private updateWayfindingSigns(): void {
    const showPlaza = Boolean(this.state?.rearLandUnlocked || this.state?.eastWingUnlocked);
    for (const ws of this.wayfindingSignSprites) {
      if (ws.kind === 'plaza') {
        ws.sprite.setVisible(showPlaza);
      } else {
        ws.sprite.setVisible(true);
      }
    }
  }

  private maybeSpawnHappyReaction(car: CustomerVehicle): void {
    if (!this.state.started || car.isFuelThief) return;
    if (this.state.starRating < 3.8) return;
    if (Math.random() >= 0.35) return;

    const phrase =
      HAPPY_REACTION_TEXTS[Math.floor(Math.random() * HAPPY_REACTION_TEXTS.length)] ?? 'Harika!';
    const label = Math.random() < 0.55 ? `${car.plateCode} • ${phrase}` : phrase;
    const rx = car.x;
    const ry = car.y - 46;
    this.time.delayedCall(220, () => {
      if (!this.scene?.isActive()) return;
      this.spawnFloatingText(rx, ry, label, '#fefce8', {
        pill: true,
        pillColor: 0x38bdf8,
        fontSize: '11.5px',
      });
    });
  }

  private drawCatenarySpan(
    gfx: Phaser.GameObjects.Graphics,
    x0: number,
    x1: number,
    y: number,
    sag: number,
    swags: number,
    itemsPerSwag: number,
    cordColor: number,
    onItem: (px: number, py: number, idx: number, isAnchor: boolean) => void
  ): void {
    const swagW = (x1 - x0) / Math.max(1, swags);
    gfx.lineStyle(1.3, cordColor, 0.78);
    let globalIdx = 0;

    for (let s = 0; s < swags; s++) {
      const sx0 = x0 + s * swagW;
      const sx1 = sx0 + swagW;
      const cx = (sx0 + sx1) * 0.5;
      const cy = y + sag * 2;

      gfx.beginPath();
      const segs = 12;
      for (let k = 0; k <= segs; k++) {
        const t = k / segs;
        const omt = 1 - t;
        const px = omt * omt * sx0 + 2 * omt * t * cx + t * t * sx1;
        const py = omt * omt * y + 2 * omt * t * cy + t * t * y;
        if (k === 0) gfx.moveTo(px, py);
        else gfx.lineTo(px, py);
      }
      gfx.strokePath();

      onItem(sx0, y, globalIdx, true);
      for (let i = 1; i < itemsPerSwag; i++) {
        const t = i / itemsPerSwag;
        const omt = 1 - t;
        const px = omt * omt * sx0 + 2 * omt * t * cx + t * t * sx1;
        const py = omt * omt * y + 2 * omt * t * cy + t * t * y;
        onItem(px, py, globalIdx++, false);
      }
    }
    onItem(x1, y, globalIdx, true);
  }

  private updateFestivalDecor(nightFactor: number): void {
    if (!this.layout || !this.festivalGfx || !this.festivalGlowGfx) return;
    const theme = getActiveFestivalTheme(this.state);
    const reduceMotion = this.isReduceMotion();
    const rearOpen = Boolean(this.state.rearLandUnlocked);
    const eastOpen = Boolean(this.state.eastWingUnlocked);
    const nightBucket = Math.round(nightFactor * 20);
    const staticKey = `${theme}:${this.layout.tier}:${rearOpen ? 1 : 0}:${eastOpen ? 1 : 0}:${nightBucket}:${reduceMotion ? 1 : 0}`;

    if (theme === 'none') {
      if (this.renderedFestivalTheme !== 'none') {
        this.festivalGfx.clear();
        this.festivalGlowGfx.clear();
        this.renderedFestivalTheme = 'none';
        this.renderedFestivalKey = staticKey;
      }
      return;
    }

    // Static themes only redraw when state/night changes; new_year gently twinkles unless reduceMotion
    const needsAnimate = theme === 'new_year' && !reduceMotion;
    if (!needsAnimate && this.renderedFestivalKey === staticKey) {
      return;
    }

    this.renderedFestivalTheme = theme;
    this.renderedFestivalKey = staticKey;

    const gfx = this.festivalGfx;
    const glow = this.festivalGlowGfx;
    gfx.clear();
    glow.clear();

    const L = this.layout;
    const frontPlots = L.facilityPlots.filter((p) => p.id !== 'evCharger');
    const rightFrontPlot = frontPlots[frontPlots.length - 1];
    const frontX0 = L.officePlot.bounds.x + 12;
    const frontX1 = rightFrontPlot ? rightFrontPlot.bounds.x + rightFrontPlot.bounds.w - 12 : L.worldW - 60;
    const frontY = L.officePlot.bounds.y + 4;

    const spans: Array<{ x0: number; x1: number; y: number; sag: number; swags: number; items: number }> = [
      { x0: frontX0, x1: frontX1, y: frontY, sag: 8, swags: 4, items: 7 },
      {
        x0: L.canopyRect.x + 16,
        x1: L.canopyRect.x + L.canopyRect.w - 16,
        y: L.canopyRect.y + 6,
        sag: 7,
        swags: 3,
        items: 7,
      },
      {
        x0: Math.max(24, L.totemPos.x + 14),
        x1: L.entryX + 44,
        y: L.lowerRoadY - 12,
        sag: 6,
        swags: 1,
        items: 6,
      },
    ];

    if (rearOpen) {
      spans.push({
        x0: L.rearLandRect.x + 48,
        x1: L.rearLandRect.x + L.rearLandRect.w - 48,
        y: L.rearMidStripY - 14,
        sag: 8,
        swags: 3,
        items: 7,
      });
    }

    if (eastOpen) {
      spans.push({
        x0: L.plazaRect.x + 48,
        x1: L.plazaRect.x + L.plazaRect.w - 48,
        y: L.plazaRect.y + 22,
        sag: 8,
        swags: 3,
        items: 7,
      });
    }

    if (theme === 'new_year') {
      const bulbColors = [0xfbbf24, 0xf59e0b, 0x10b981, 0xfde68a, 0xdc2626];
      const glowColors = [0xfde68a, 0xfbbf24, 0x6ee7b7, 0xfffbeb, 0xfca5a5];

      for (const sp of spans) {
        this.drawCatenarySpan(gfx, sp.x0, sp.x1, sp.y, sp.sag, sp.swags, sp.items, 0x2f3b2e, (px, py, idx, isAnchor) => {
          if (isAnchor) {
            gfx.fillStyle(0x3f4e3c, 0.9);
            gfx.fillCircle(px, py, 2.0);
            return;
          }
          const cIdx = idx % bulbColors.length;
          const twinkle = reduceMotion ? 0.88 : 0.68 + 0.32 * Math.sin(this.clockSec * 2.4 + idx * 0.92);
          gfx.fillStyle(0x1f2937, 0.9);
          gfx.fillRect(px - 1, py - 0.5, 2, 2);
          gfx.fillStyle(bulbColors[cIdx], 0.92);
          gfx.fillCircle(px, py + 3.2, 2.4);
          gfx.fillStyle(0xfffbeb, 0.65 * twinkle);
          gfx.fillCircle(px - 0.6, py + 2.5, 0.9);

          if (nightFactor > 0.06) {
            const gAlpha = nightFactor * twinkle;
            glow.fillStyle(glowColors[cIdx], gAlpha * 0.22);
            glow.fillCircle(px, py + 3.2, 8.5);
            glow.fillStyle(0xfffbeb, gAlpha * 0.48);
            glow.fillCircle(px, py + 3.2, 3.2);
          }
        });
      }
      return;
    }

    if (theme === 'spring_fest') {
      const pastelColors = [0xfb7185, 0xfde047, 0x86efac, 0x7dd3fc];
      for (const sp of spans) {
        this.drawCatenarySpan(gfx, sp.x0, sp.x1, sp.y, sp.sag, sp.swags, sp.items, 0x574838, (px, py, idx, isAnchor) => {
          if (isAnchor) {
            // Tiny spring blossom rosette at swag anchor points
            gfx.fillStyle(0xfef3c7, 0.95);
            gfx.fillCircle(px - 2.2, py, 2.0);
            gfx.fillCircle(px + 2.2, py, 2.0);
            gfx.fillCircle(px, py - 2.2, 2.0);
            gfx.fillCircle(px, py + 2.2, 2.0);
            gfx.fillStyle(0xf59e0b, 0.98);
            gfx.fillCircle(px, py, 1.5);
            if (nightFactor > 0.1) {
              glow.fillStyle(0xfde68a, nightFactor * 0.24);
              glow.fillCircle(px, py, 6.5);
            }
            return;
          }
          const col = pastelColors[idx % pastelColors.length];
          gfx.fillStyle(col, 0.92);
          gfx.fillTriangle(px - 4.4, py + 0.5, px + 4.4, py + 0.5, px, py + 8.6);
          gfx.lineStyle(0.9, 0x3b2f26, 0.45);
          gfx.strokeTriangle(px - 4.4, py + 0.5, px + 4.4, py + 0.5, px, py + 8.6);
        });
      }
      return;
    }

    // 'republic_fest' — Bayram Süslemesi (crisp Turkish crimson & white pennant garlands)
    for (const sp of spans) {
      this.drawCatenarySpan(gfx, sp.x0, sp.x1, sp.y, sp.sag, sp.swags, sp.items, 0x334155, (px, py, idx, isAnchor) => {
        if (isAnchor) {
          gfx.fillStyle(0xdc2626, 0.96);
          gfx.fillCircle(px, py, 2.6);
          gfx.fillStyle(0xf8fafc, 0.96);
          gfx.fillCircle(px, py, 1.1);
          if (nightFactor > 0.1) {
            glow.fillStyle(0xfef3c7, nightFactor * 0.26);
            glow.fillCircle(px, py, 7.0);
          }
          return;
        }
        const isCrimson = idx % 2 === 0;
        gfx.fillStyle(isCrimson ? 0xdc2626 : 0xf8fafc, 0.95);
        gfx.fillTriangle(px - 4.6, py + 0.5, px + 4.6, py + 0.5, px, py + 9.2);
        gfx.lineStyle(0.9, 0x1e293b, 0.42);
        gfx.strokeTriangle(px - 4.6, py + 0.5, px + 4.6, py + 0.5, px, py + 9.2);
        if (isCrimson) {
          gfx.fillStyle(0xf8fafc, 0.92);
          gfx.fillCircle(px, py + 3.8, 1.05);
        }
      });
    }
  }

  private createSecurityCameras(): void {
    if (!this.layout) return;
    const L = this.layout;
    const { x, y, w, h } = L.canopyRect;
    const corners: Array<{ px: number; py: number; dx: number; dy: number }> = [
      { px: x - 10, py: y - 8, dx: 1, dy: 1 },
      { px: x + w + 10, py: y - 8, dx: -1, dy: 1 },
      { px: x - 10, py: y + h + 6, dx: 1, dy: -1 },
      { px: x + w + 10, py: y + h + 6, dx: -1, dy: -1 },
    ];

    this.securityCameraGfxs = [];
    this.securityCameras = [];

    for (let i = 0; i < corners.length; i++) {
      const c = corners[i];
      const camDepth = this.getYSortDepth(c.py);
      const g = this.add.graphics().setDepth(camDepth);
      this.securityCameraGfxs.push(g);

      // Shadow + concrete base plinth
      g.fillStyle(0x0f172a, 0.2);
      g.fillEllipse(c.px + 2, c.py + 2, 10, 6);
      g.fillStyle(0x64748b, 1);
      g.fillCircle(c.px, c.py, 4);
      // Dark steel pole
      g.lineStyle(2.6, 0x334155, 0.98);
      g.beginPath();
      g.moveTo(c.px, c.py);
      g.lineTo(c.px, c.py - 18);
      g.strokePath();
      // Subtle metallic highlight
      g.lineStyle(1, 0x94a3b8, 0.7);
      g.beginPath();
      g.moveTo(c.px - 0.6, c.py);
      g.lineTo(c.px - 0.6, c.py - 18);
      g.strokePath();

      // Angled CCTV camera housing pointing inward toward pumps
      const headX = c.px + c.dx * 4;
      const headY = c.py - 19 + c.dy * 2;
      g.fillStyle(0xe2e8f0, 0.98);
      g.fillRoundedRect(headX - 4, headY - 2.5, 8, 5, 1.5);
      g.fillStyle(0x1e293b, 1);
      g.fillCircle(headX + c.dx * 3, headY + c.dy * 1.2, 1.8);

      const led = this.add
        .circle(headX + c.dx * 1.5, headY - 1.5, 1.5, 0xef4444, 0.85)
        .setDepth(camDepth + 0.04);
      this.securityCameras.push({
        x: c.px,
        y: c.py,
        led,
        phase: i * 1.35,
      });
    }
  }

  private updateSecurityCameras(): void {
    const hasSecurity = (this.state.staff?.security ?? 0) >= 1;
    const reduceMotion = this.isReduceMotion();
    for (const cam of this.securityCameras) {
      if (reduceMotion) {
        cam.led.setAlpha(hasSecurity ? 0.92 : 0.65);
        cam.led.setScale(hasSecurity ? 1.2 : 1.0);
      } else {
        const wave = Math.sin(this.clockSec * (hasSecurity ? 4.2 : 2.6) + cam.phase);
        const on = wave > 0;
        cam.led.setAlpha(on ? (hasSecurity ? 0.98 : 0.8) : 0.16);
        cam.led.setScale(hasSecurity && on ? 1.35 : 1.0);
      }
    }
  }

  private createFlagPoles(): void {
    if (!this.layout) return;
    const L = this.layout;
    const baseY = Math.round(L.highwayTopY - 6);
    const leftX = Math.round(Math.min(L.entryX + 42, (L.entryX + L.canopyRect.x) * 0.5));
    const rightX = Math.round(
      Math.max(
        L.canopyRect.x + L.canopyRect.w + 26,
        Math.min(L.parkingApproachX - 30, L.exitX - 58)
      )
    );

    const poleDepth = this.getYSortDepth(baseY);
    const baseGfx = this.add.graphics().setDepth(poleDepth);
    this.flagPoleBaseGfx = baseGfx;
    this.flagGfx = this.add.graphics().setDepth(poleDepth + 0.05);
    this.flagPoles = [];

    const specs: Array<{ x: number; dir: 1 | -1; phase: number }> = [
      { x: leftX, dir: 1, phase: 0 },
      { x: rightX, dir: 1, phase: 1.7 },
    ];

    for (const spec of specs) {
      const topY = baseY - 52;
      // Ground shadow + stone plinth
      baseGfx.fillStyle(0x0f172a, 0.2);
      baseGfx.fillEllipse(spec.x + 2, baseY + 2, 12, 6);
      baseGfx.fillStyle(0x94a3b8, 1);
      baseGfx.fillCircle(spec.x, baseY, 4.2);
      baseGfx.fillStyle(0x475569, 1);
      baseGfx.fillCircle(spec.x, baseY, 2.2);

      // Tapered metallic flagpole mast
      baseGfx.lineStyle(3, 0x334155, 0.98);
      baseGfx.beginPath();
      baseGfx.moveTo(spec.x, baseY);
      baseGfx.lineTo(spec.x, topY);
      baseGfx.strokePath();
      baseGfx.lineStyle(1.2, 0xe2e8f0, 0.92);
      baseGfx.beginPath();
      baseGfx.moveTo(spec.x - 0.5, baseY);
      baseGfx.lineTo(spec.x - 0.5, topY);
      baseGfx.strokePath();

      // Golden finial sphere
      baseGfx.fillStyle(0xd97706, 1);
      baseGfx.fillCircle(spec.x, topY - 2, 2.6);
      baseGfx.fillStyle(0xfef08a, 0.92);
      baseGfx.fillCircle(spec.x - 0.6, topY - 2.6, 1.0);

      this.flagPoles.push({
        x: spec.x,
        y: baseY,
        topY,
        phase: spec.phase,
        dir: spec.dir,
      });
    }
    this.updateFlagPoles();
  }

  private updateFlagPoles(): void {
    const g = this.flagGfx;
    if (!g || this.flagPoles.length === 0) return;
    g.clear();

    const theme = getBrandColorTheme(this.state.brandColor);
    const style = this.state.settings?.flagStyle ?? 'classic';
    const reduceMotion = this.isReduceMotion();
    const now = this.time.now;
    const flagW = 28;
    const flagH = 16;

    for (const pole of this.flagPoles) {
      const waveA = reduceMotion ? 0 : Math.sin(now * 0.004 + pole.phase) * 2.1;
      const waveB = reduceMotion ? 0 : Math.sin(now * 0.004 + pole.phase + 1.4) * 3.0;
      const x0 = pole.x + pole.dir * 1.2;
      const xMid = x0 + pole.dir * (flagW * 0.5);
      const xEnd = x0 + pole.dir * flagW;
      const yTop = pole.topY + 1;
      const yBot = yTop + flagH;

      // Primary waving fabric body
      g.fillStyle(theme.primaryNum, 0.96);
      g.beginPath();
      g.moveTo(x0, yTop);
      g.lineTo(xMid, yTop + waveA);
      g.lineTo(xEnd, yTop + waveB);
      g.lineTo(xEnd, yBot + waveB);
      g.lineTo(xMid, yBot + waveA);
      g.lineTo(x0, yBot);
      g.closePath();
      g.fillPath();

      // Style-specific crisp geometric emblem (zero emoji, zero neon)
      const cyMid = (yTop + yBot) * 0.5 + waveA * 0.65;
      if (style === 'classic') {
        g.fillStyle(0xf8fafc, 0.92);
        g.fillRect(x0 + 1, yTop + 4 + waveA * 0.25, flagW - 2, 2.5);
        g.fillStyle(theme.accentNum, 0.95);
        g.fillRect(x0 + 1, yTop + 9.5 + waveA * 0.45, flagW - 2, 2.5);
      } else if (style === 'star') {
        g.fillStyle(0xfef08a, 0.96);
        const cx = xMid;
        const outerR = 4.2;
        const innerR = 1.9;
        g.beginPath();
        for (let k = 0; k < 10; k++) {
          const r = k % 2 === 0 ? outerR : innerR;
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          const px = cx + Math.cos(a) * r;
          const py = cyMid + Math.sin(a) * r;
          if (k === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.fillPath();
      } else if (style === 'wave') {
        g.lineStyle(2.4, 0xf8fafc, 0.92);
        g.beginPath();
        g.moveTo(x0 + 1, yTop + 6);
        g.lineTo(xMid, yTop + 3.5 + waveA);
        g.lineTo(xEnd - 1, yTop + 7 + waveB);
        g.strokePath();
        g.lineStyle(2.0, theme.accentNum, 0.95);
        g.beginPath();
        g.moveTo(x0 + 1, yTop + 11.5);
        g.lineTo(xMid, yTop + 9 + waveA);
        g.lineTo(xEnd - 1, yTop + 12.5 + waveB);
        g.strokePath();
      } else {
        // diamond
        g.fillStyle(0xf8fafc, 0.95);
        g.beginPath();
        g.moveTo(xMid, cyMid - 4.8);
        g.lineTo(xMid + 5.6, cyMid);
        g.lineTo(xMid, cyMid + 4.8);
        g.lineTo(xMid - 5.6, cyMid);
        g.closePath();
        g.fillPath();
        g.fillStyle(theme.accentNum, 0.95);
        g.fillCircle(xMid, cyMid, 1.8);
      }

      // Subtle fabric outline
      g.lineStyle(0.9, 0x0f172a, 0.25);
      g.beginPath();
      g.moveTo(x0, yTop);
      g.lineTo(xMid, yTop + waveA);
      g.lineTo(xEnd, yTop + waveB);
      g.lineTo(xEnd, yBot + waveB);
      g.lineTo(xMid, yBot + waveA);
      g.lineTo(x0, yBot);
      g.closePath();
      g.strokePath();
    }
  }

  private markCarAsFuelThief(car: CustomerVehicle): void {
    car.isFuelThief = true;
    car.theftElapsedSec = 0;
    this.fuelTheftTimer =
      FUEL_THEFT_MIN_INTERVAL_SEC +
      Math.random() * (FUEL_THEFT_MAX_INTERVAL_SEC - FUEL_THEFT_MIN_INTERVAL_SEC);
    soundEngine.playAlertHorn();

    const label = this.add
      .text(0, 0, 'KAÇAK! YAKALA', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '11px',
        fontStyle: '800',
        color: '#fef2f2',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    const pillW = Math.max(96, Math.round(label.width + 16));
    const pillH = 22;
    const bg = this.add
      .rectangle(0, 0, pillW, pillH, 0x991b1b, 0.96)
      .setStrokeStyle(1.4, 0xfca5a5, 0.95);
    const pill = this.add.container(car.x, car.y - 30, [bg, label]).setDepth(36);
    pill.setSize(pillW + 10, pillH + 10);
    pill.setInteractive({ useHandCursor: true });
    pill.on('station:tap', () => this.catchFuelThief(car, false));
    car.theftPill = pill;
  }

  private catchFuelThief(car: CustomerVehicle, autoCaught = false): void {
    if (!car.isFuelThief) return;
    car.isFuelThief = false;
    car.theftElapsedSec = 0;
    car.theftPill?.destroy();
    car.theftPill = null;

    const amount = awardFuelTheftCaught(this.state);
    soundEngine.playCatchCulprit();
    this.burstParticles(car.x, car.y - 8, 'p_spark', 12);
    this.spawnFloatingText(
      car.x,
      car.y - 32,
      `+${formatTL(amount)} Yakalandı!`,
      '#fde047',
      { pill: true, pillColor: 0x0f766e, fontSize: '12px' }
    );
    this.bus.emit('security:theftCaught', { amount, autoCaught });
    this.bus.emit('state:changed');
  }

  private isRearRampBusy(entryLimitY: number): boolean {
    const L = this.layout;
    if (this.tanker && this.tanker.stage === 'leaving') return true;
    if (
      this.tanker &&
      this.tanker.stage !== 'idle' &&
      this.tanker.stage !== 'refilling' &&
      this.tanker.y < L.upperExitY + 55
    ) {
      return true;
    }
    const evEntering = this.facilityVehicles.some(
      (fv) =>
        fv.facility === 'evCharger' &&
        fv.stage === 'entering' &&
        fv.y > entryLimitY + 12 &&
        fv.dist < 250
    );
    if (evEntering) return true;
    const rearEntering = this.rearFacilityVehicles.some(
      (rv) => rv.stage === 'entering' && rv.y > entryLimitY + 12 && rv.dist < 240
    );
    if (rearEntering) return true;
    const motelEntering = this.motelVehicles.some(
      (mv) => mv.stage === 'entering' && mv.y > entryLimitY + 12 && mv.dist < 320
    );
    if (motelEntering) return true;
    return this.dinerVehicles.some(
      (dv) => dv.stage === 'entering' && dv.y > entryLimitY + 12 && dv.dist < 320
    );
  }

  private updateRearFacilityTraffic(simDt: number, lightsOn: boolean): void {
    if (!this.layout || !this.state.rearLandUnlocked) return;
    const L = this.layout;
    const isBattery = this.state.settings.quality === 'battery';

    // 1. Spawning for vehicle-serviced rear facilities (max 1 active vehicle per facility slot)
    const vehicleIds: Array<'fuelSilo' | 'driverRest' | 'detailGarage'> = [
      'fuelSilo',
      'driverRest',
      'detailGarage',
    ];
    for (const fid of vehicleIds) {
      const lvl = this.state.rearFacilities?.[fid] ?? 0;
      if (lvl < 1 || this.hiddenForReveal.has(`rearFacility:${fid}`)) continue;
      this.rearFacilitySpawnTimers[fid] -= simDt;
      if (this.rearFacilitySpawnTimers[fid] > 0) continue;

      const occupied = this.rearFacilityVehicles.some((rv) => rv.facilityId === fid);
      if (occupied) {
        this.rearFacilitySpawnTimers[fid] = 1.5;
        continue;
      }
      if (!this.isEntranceClear(54) || this.isRearRampBusy(L.rearUpperRoadY)) {
        this.rearFacilitySpawnTimers[fid] = 0.85;
        continue;
      }
      this.spawnRearFacilityVehicle(fid, lvl);
      const baseInt = fid === 'detailGarage' ? 7.0 : fid === 'driverRest' ? 8.2 : 9.5;
      const lvlSpeedup = Math.max(0.58, 1 - (lvl - 1) * 0.08);
      this.rearFacilitySpawnTimers[fid] =
        (baseInt + Math.random() * 3.5) * lvlSpeedup * (isBattery ? 1.3 : 1.0);
    }

    // 2. Spawning strolling pedestrians for greenPark (max 2 active)
    const parkLvl = this.state.rearFacilities?.greenPark ?? 0;
    if (parkLvl >= 1 && !this.hiddenForReveal.has('rearFacility:greenPark')) {
      this.rearFacilitySpawnTimers.greenPark -= simDt;
      if (this.rearFacilitySpawnTimers.greenPark <= 0) {
        if (this.rearFacilityPedestrians.length < 2) {
          this.spawnGreenParkPedestrian();
        }
        this.rearFacilitySpawnTimers.greenPark = (6.5 + Math.random() * 4.5) * (isBattery ? 1.3 : 1.0);
      }
    }

    // 3. Update active rear facility vehicles
    for (let i = this.rearFacilityVehicles.length - 1; i >= 0; i--) {
      const rv = this.rearFacilityVehicles[i];
      if (rv.stage === 'entering') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`rf_${rv.id}`, occupants);
        if (blocked) {
          rv.waitTimer += simDt;
          rv.stuckSec += simDt;
        } else {
          rv.waitTimer = 0;
          rv.stuckSec = 0;
          rv.dist += rv.speed * simDt;
        }
        const pose = samplePathAtDistance(rv.path, rv.dist);
        rv.x = pose.x;
        rv.y = pose.y;
        rv.angle = pose.angle;

        if (rv.dist >= rv.path.totalLength) {
          rv.stage = 'servicing';
          rv.waitTimer = 0;
          rv.stuckSec = 0;
          rv.angle = -Math.PI / 2;
          rv.barBg.setVisible(true);
          rv.barFill.setVisible(true);
          if (rv.facilityId === 'detailGarage' && !rv.polishPlayed && this.state.started) {
            rv.polishPlayed = true;
            soundEngine.playVipPolish();
          }
          if (rv.facilityId === 'driverRest') {
            const pedKey = pickPedestrianKeyForVehicle(rv.texKey);
            rv.driverPed = this.add
              .image(rv.x + 14, rv.y, pedKey)
              .setOrigin(0.5, 0.84)
              .setScale(0.68)
              .setRotation(0)
              .setDepth(this.getYSortDepth(rv.y));
            rv.driverPhase = 0;
          }
        }
      } else if (rv.stage === 'servicing') {
        rv.progress = Math.min(1, rv.progress + simDt / Math.max(2, rv.serviceDuration));
        const barOffsetY = 22;
        const innerBarW = 28;
        rv.barBg.setPosition(rv.x, rv.y - barOffsetY);
        rv.barFill.setPosition(rv.x - innerBarW * 0.5, rv.y - barOffsetY);
        rv.barFill.width = Math.round(innerBarW * rv.progress);

        if (rv.driverPed) {
          rv.driverPhase = (rv.driverPhase ?? 0) + simDt;
          const p = rv.progress;
          const walkOut = p < 0.25 ? p / 0.25 : p > 0.75 ? (1 - p) / 0.25 : 1;
          const moving = p < 0.25 || p > 0.75;
          const bounce = moving && !this.isReduceMotion() ? Math.abs(Math.sin(rv.driverPhase * 9)) * 2.0 : 0;
          const pedY = rv.y - walkOut * 14;
          rv.driverPed
            .setPosition(rv.x + 14 + walkOut * 10, pedY - bounce)
            .setFlipX(p > 0.75)
            .setRotation(0)
            .setDepth(this.getYSortDepth(pedY))
            .setAlpha(walkOut > 0.08 ? 1 : 0.4);
        }

        if (rv.progress >= 1) {
          rv.stage = 'exiting';
          rv.waitTimer = 0;
          rv.stuckSec = 0;
          rv.barBg.setVisible(false);
          rv.barFill.setVisible(false);
          rv.driverPed?.destroy();
          rv.driverPed = undefined;
          rv.dist = 0;
          rv.path = getRearFacilityExitPathForLayout(L, rv.facilityId);

          if (this.state.started) {
            const reward = getRearFacilityServiceReward(this.state, rv.facilityId);
            if (reward > 0) {
              addCash(this.state, reward);
              const facName =
                rv.facilityId === 'detailGarage'
                  ? 'VIP Detay Garajı'
                  : rv.facilityId === 'driverRest'
                    ? 'Şoför Dinlenme'
                    : 'Yakıt Silosu';
              recordDailyMetric(this.state, {
                carsServed: 1,
                facilityName: facName,
                facilityRevenue: reward,
              });
              if (rv.facilityId === 'detailGarage') {
                soundEngine.playCashRegister(true);
                this.burstParticles(rv.x, rv.y - 8, 'p_spark', isBattery ? 4 : 8);
                this.spawnFloatingText(rv.x, rv.y - 28, `+${formatTL(reward)} VIP Detay`, '#fde047');
              } else if (rv.facilityId === 'driverRest') {
                soundEngine.playCashRegister(false);
                this.spawnFloatingText(rv.x, rv.y - 28, `+${formatTL(reward)} Şoför Dinlenme`, '#38bdf8');
              } else {
                soundEngine.playCashRegister(false);
                this.burstParticles(rv.x, rv.y - 6, 'p_spark', isBattery ? 3 : 6);
                this.spawnFloatingText(rv.x, rv.y - 28, `+${formatTL(reward)} Silo İkmal`, '#4ade80');
              }
              this.handleCatalogVisit(this.resolveVehicleCatalogId(rv.texKey), rv.x, rv.y - 42);
              this.bus.emit('state:changed');
            }
          }
        }
      } else if (rv.stage === 'exiting') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`rf_${rv.id}`, occupants);
        if (blocked) {
          rv.waitTimer += simDt;
          rv.stuckSec += simDt;
        } else {
          rv.waitTimer = 0;
          rv.stuckSec = 0;
          rv.dist += rv.speed * 1.1 * simDt;
        }
        const pose = samplePathAtDistance(rv.path, rv.dist);
        rv.x = pose.x;
        rv.y = pose.y;
        rv.angle = pose.angle;

        if (rv.dist >= rv.path.totalLength) {
          this.destroyRearFacilityVehicle(rv);
          this.rearFacilityVehicles.splice(i, 1);
          continue;
        }
      }

      rv.sprite.setPosition(rv.x, rv.y).setDepth(this.getYSortDepth(rv.y));
      const rvPoseAngle = rv.stage === 'servicing' ? -Math.PI / 2 : rv.angle;
      this.applyVehicle25DPose(rv.sprite, rvPoseAngle, undefined, undefined, rv.headlight, 46);
      rv.headlight.setAlpha(lightsOn ? 0.28 : 0);
    }

    // 4. Update greenPark strolling pedestrians
    const reduceMotion = this.isReduceMotion();
    for (let i = this.rearFacilityPedestrians.length - 1; i >= 0; i--) {
      const rp = this.rearFacilityPedestrians[i];
      rp.bobPhase += simDt;
      const walkSpeed = 24;
      if (rp.stage === 'entering') {
        const dx = rp.targetX - rp.x;
        const dy = rp.targetY - rp.y;
        const d = Math.hypot(dx, dy);
        if (d <= walkSpeed * simDt + 1.5) {
          rp.x = rp.targetX;
          rp.y = rp.targetY;
          rp.stage = 'resting';
          rp.restTimer = 4.0 + Math.random() * 2.5;
        } else {
          rp.x += (dx / d) * walkSpeed * simDt;
          rp.y += (dy / d) * walkSpeed * simDt;
          if (Math.abs(dx) > 0.5) rp.sprite.setFlipX(dx < 0);
        }
      } else if (rp.stage === 'resting') {
        rp.restTimer -= simDt;
        if (rp.restTimer <= 0) {
          rp.stage = 'returning';
          if (this.state.started) {
            const reward = getRearFacilityServiceReward(this.state, 'greenPark');
            if (reward > 0 && Math.random() < 0.72) {
              addCash(this.state, reward);
              this.spawnFloatingText(rp.x, rp.y - 20, `+${formatTL(reward)} Park`, '#86efac');
              this.bus.emit('state:changed');
            } else {
              adjustStarRating(this.state, 0.005);
              this.spawnFloatingText(rp.x, rp.y - 20, '+Memnuniyet', '#86efac');
            }
          }
        }
      } else {
        const dx = rp.startX - rp.x;
        const dy = rp.startY - rp.y;
        const d = Math.hypot(dx, dy);
        if (d <= walkSpeed * simDt + 2) {
          rp.sprite.destroy();
          this.rearFacilityPedestrians.splice(i, 1);
          continue;
        }
        rp.x += (dx / d) * walkSpeed * simDt;
        rp.y += (dy / d) * walkSpeed * simDt;
        if (Math.abs(dx) > 0.5) rp.sprite.setFlipX(dx < 0);
        if (d < 14) {
          rp.alpha = Math.max(0, d / 14);
        }
      }
      const bounce = rp.stage === 'resting' || reduceMotion ? 0 : Math.abs(Math.sin(rp.bobPhase * 9)) * 2.0;
      rp.sprite
        .setPosition(rp.x, rp.y - bounce)
        .setRotation(0)
        .setDepth(this.getYSortDepth(rp.y))
        .setAlpha(rp.alpha);
    }
  }

  private spawnRearFacilityVehicle(
    facilityId: 'fuelSilo' | 'driverRest' | 'detailGarage',
    level: number
  ): void {
    const L = this.layout;
    const path = getRearFacilityEntryPathForLayout(L, facilityId);
    const startPose = samplePathAtDistance(path, 0);

    let texKey = 'car_van';
    let baseScale = 0.36;
    let speed = 108;
    let serviceDuration = Math.max(4.8, 7.6 - level * 0.45);
    let physicalLen = 52;
    let barColor = 0x22c55e;

    if (facilityId === 'detailGarage') {
      const choices = ['veh_supercar', 'veh_limousine', 'car_vip', 'veh_classic_club', 'veh_pickup', 'veh_armored', 'car_suv_0'];
      texKey = choices[Math.floor(Math.random() * choices.length)];
      baseScale = 0.36;
      speed = 118;
      serviceDuration = Math.max(4.5, 7.0 - level * 0.4);
      barColor = 0xf59e0b;
      physicalLen = 48;
    } else if (facilityId === 'driverRest') {
      const choices = [
        'car_truck',
        'heavy_dump_truck',
        'heavy_concrete_mixer',
        'heavy_lowbed',
        'veh_reefer',
        'veh_shuttle',
        'veh_camper',
        'car_van',
        'car_minibus_0',
      ];
      texKey = choices[Math.floor(Math.random() * choices.length)];
      const isHeavyRest = texKey === 'car_truck' || isV23HeavyKey(texKey);
      baseScale = isHeavyRest ? 0.34 : 0.37;
      speed = 104;
      serviceDuration = Math.max(5.5, 8.8 - level * 0.45);
      barColor = 0x38bdf8;
      physicalLen = vehicleLength(texKey) || 50;
    }

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.75, 0.45)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(10.6);
    const sprite = this.add
      .image(startPose.x, startPose.y, texKey)
      .setScale(baseScale)
      .setDepth(this.getYSortDepth(startPose.y));
    this.applyVehicle25DPose(sprite, startPose.angle, undefined, undefined, headlight, 46);
    const barW = 30;
    const barBg = this.add
      .rectangle(startPose.x, startPose.y - 22, barW, 5, 0x0b1426, 0.9)
      .setStrokeStyle(1, 0x475569, 0.9)
      .setVisible(false)
      .setDepth(25.5);
    const barFill = this.add
      .rectangle(startPose.x - (barW - 2) * 0.5, startPose.y - 22, 0, 3, barColor, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(25.6);

    this.rearFacilityVehicles.push({
      id: this.nextRearVehicleId++,
      facilityId,
      texKey,
      stage: 'entering',
      path,
      dist: 0,
      speed,
      waitTimer: 0,
      stuckSec: 0,
      progress: 0,
      serviceDuration,
      baseScale,
      physicalLen,
      sprite,
      headlight,
      barBg,
      barFill,
      x: startPose.x,
      y: startPose.y,
      angle: startPose.angle,
    });
  }

  private spawnGreenParkPedestrian(): void {
    const L = this.layout;
    const slot = L.rearFacilityServiceSlots.greenPark;
    const startX = slot.x + (Math.random() - 0.5) * 14;
    const startY = L.rearUpperRoadY - 8;
    const targetX = slot.x + (Math.random() - 0.5) * 28;
    const targetY = slot.y - 20 - Math.random() * 14;
    const pedKey = pickPedestrianKeyForVehicle();
    const sprite = this.add
      .image(startX, startY, pedKey)
      .setOrigin(0.5, 0.84)
      .setScale(0.68)
      .setRotation(0)
      .setDepth(this.getYSortDepth(startY));

    this.rearFacilityPedestrians.push({
      id: this.nextRearPedId++,
      stage: 'entering',
      startX,
      startY,
      targetX,
      targetY,
      restTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
      sprite,
      x: startX,
      y: startY,
      alpha: 1,
    });
  }

  // =========================================================================
  // v19.0 Live Hospitality Traffic (Motel, Drive-Thru Diner, VIP Helicopter)
  // & Animated Supply Truck
  // =========================================================================

  private destroyMotelVehicle(mv: MotelVehicle): void {
    this.releaseRoadVisual(mv);
  }

  private destroyDinerVehicle(dv: DinerVehicle): void {
    this.releaseRoadVisual(dv);
    dv.barBg.destroy();
    dv.barFill.destroy();
  }

  private destroyHelicopter(): void {
    if (!this.helicopter) return;
    this.helicopter.shadow.destroy();
    this.helicopter.bodySprite.destroy();
    this.helicopter.nightOverlay.destroy();
    this.helicopter.rotorSprite.destroy();
    this.helicopter.vipPed?.destroy();
    this.helicopter = null;
  }

  private destroySupplyTruck(): void {
    if (!this.supplyTruck) return;
    this.supplyTruck.sprite.destroy();
    this.supplyTruck.headlight.destroy();
    this.supplyTruck.pillContainer.destroy();
    this.supplyTruck = null;
  }

  private handleMotelDawnCheckout(guests: number, revenue: number): void {
    if (!this.layout) return;
    const L = this.layout;
    const motelPlot = L.hospitalityPlots.find((p) => p.id === 'motel');

    if (guests > 0 && revenue > 0 && this.state.started) {
      soundEngine.playCashRegisterChime();
      if (motelPlot) {
        this.burstParticles(motelPlot.x, motelPlot.y - 10, 'p_spark', 14);
        this.spawnFloatingText(
          motelPlot.x,
          motelPlot.y - 34,
          `+${formatTL(revenue)} Otel Çıkış (${guests} Oda)`,
          '#fde047',
          { pill: true, pillColor: 0xf59e0b, fontSize: '13px' }
        );
      }
    }

    // Stagger parked motel car departures so they never overlap on plazaRoadY
    let staggerIdx = 0;
    for (const mv of this.motelVehicles) {
      if (mv.stage === 'parked') {
        mv.exitDelaySec = staggerIdx * 1.65 + 0.15;
        staggerIdx += 1;
      }
    }
  }

  private pickHospitalityVehicleTexture(): string {
    const activeEventId = this.state?.activeEvent?.id;
    const r = Math.random();
    if (activeEventId === 'classic_meetup') {
      if (r < 0.30) return 'veh_classic_club';
      if (r < 0.56) return 'veh_beetle';
      if (r < 0.78) return 'veh_retro_sedan';
    } else if (activeEventId === 'biker_convoy') {
      if (r < 0.52) return this.pickAnyMotorcycleTexture();
    }
    if (r < 0.11) return 'veh_camper';
    if (r < 0.18) return 'veh_beetle';
    if (r < 0.24) return 'veh_classic_club';
    if (r < 0.31) return 'veh_retro_sedan';
    if (r < 0.39) return 'veh_pickup';
    if (r < 0.44) return 'veh_rally';
    if (r < 0.53) return this.pickAnyMotorcycleTexture();
    if (r < 0.58) return 'veh_supercar';
    if (r < 0.70) return `car_hatch_${Math.floor(Math.random() * 2)}`;
    if (r < 0.85) return `car_sedan_${Math.floor(Math.random() * 4)}`;
    return `car_suv_${Math.floor(Math.random() * 3)}`;
  }

  private spawnMotelVehicle(slotIndex: number): void {
    const L = this.layout;
    const path = getMotelEntryPathForLayout(L, slotIndex);
    const startPose = samplePathAtDistance(path, 0);
    const texKey = this.pickHospitalityVehicleTexture();
    const catalogId = this.resolveVehicleCatalogId(texKey);
    const baseScale = texKey === 'veh_motorcycle' || isV23MotoKey(texKey) ? 0.32 : 0.34;
    const physicalLen = 58;

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.68, 0.42)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(10.6);
    const sprite = this.add
      .image(startPose.x, startPose.y, texKey)
      .setScale(baseScale)
      .setDepth(this.getYSortDepth(startPose.y));
    this.applyVehicle25DPose(sprite, startPose.angle, undefined, undefined, headlight, 46);

    this.motelVehicles.push({
      id: this.nextHospitalityVehicleId++,
      slotIndex,
      texKey,
      catalogId,
      stage: 'entering',
      path,
      dist: 0,
      speed: 112,
      waitTimer: 0,
      stuckSec: 0,
      exitDelaySec: -1,
      baseScale,
      physicalLen,
      sprite,
      headlight,
      x: startPose.x,
      y: startPose.y,
      angle: startPose.angle,
    });
  }

  private spawnDinerVehicle(queueSlot: number, dinerLevel: number): void {
    const L = this.layout;
    const path = getDinerEntryPathForLayout(L, queueSlot);
    const startPose = samplePathAtDistance(path, 0);
    const texKey = this.pickHospitalityVehicleTexture();
    const catalogId = this.resolveVehicleCatalogId(texKey);
    const baseScale = texKey === 'veh_motorcycle' || isV23MotoKey(texKey) ? 0.32 : 0.34;
    const physicalLen = 58;
    const orderDuration = Math.max(3.2, 6.2 - (dinerLevel - 1) * 0.55);

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.68, 0.42)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(10.6);
    const sprite = this.add
      .image(startPose.x, startPose.y, texKey)
      .setScale(baseScale)
      .setDepth(this.getYSortDepth(startPose.y));
    this.applyVehicle25DPose(sprite, startPose.angle, undefined, undefined, headlight, 46);
    const barW = 28;
    const barBg = this.add
      .rectangle(startPose.x, startPose.y - 20, barW, 5, 0x0b1426, 0.9)
      .setStrokeStyle(1, 0x475569, 0.9)
      .setVisible(false)
      .setDepth(25.5);
    const barFill = this.add
      .rectangle(startPose.x - (barW - 2) * 0.5, startPose.y - 20, 0, 3, 0xf59e0b, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(25.6);

    this.dinerVehicles.push({
      id: this.nextHospitalityVehicleId++,
      queueSlot,
      texKey,
      catalogId,
      stage: 'entering',
      path,
      dist: 0,
      speed: 112,
      waitTimer: 0,
      stuckSec: 0,
      orderProgress: 0,
      orderDuration,
      baseScale,
      physicalLen,
      sprite,
      headlight,
      barBg,
      barFill,
      x: startPose.x,
      y: startPose.y,
      angle: startPose.angle,
    });
  }

  private spawnHelicopter(): void {
    if (!this.layout || this.helicopter) return;
    const L = this.layout;
    const startX = L.worldW + 150;
    const startY = L.plazaRect.y - 115;
    const targetX = L.helipadCenter.x;
    const targetY = L.helipadCenter.y;
    const exitX = -165;
    const exitY = L.plazaRect.y - 120;

    const approachAngle = Math.atan2(targetY - startY, targetX - startX);
    const facingLeft = Math.cos(approachAngle) < 0;
    const bankTilt = facingLeft ? -0.07 : 0.07;

    const shadow = this.add
      .ellipse(startX + 26, startY + 34, 88, 38, 0x0f172a, 0.14)
      .setDepth(26.5);
    const bodySprite = this.add
      .image(startX, startY, 'helicopter_body_day')
      .setScale(1.12)
      .setFlipX(facingLeft)
      .setRotation(bankTilt)
      .setDepth(27.5);
    const nightOverlay = this.add
      .image(startX, startY, 'helicopter_body_night')
      .setScale(1.12)
      .setFlipX(facingLeft)
      .setRotation(bankTilt)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.5);
    const rotorSprite = this.add
      .image(startX, startY - 6 * 1.12, 'helicopter_rotor')
      .setScale(1.12)
      .setDepth(27.8);

    this.helicopter = {
      stage: 'approaching',
      timer: 0,
      duration: 2.8,
      startX,
      startY,
      targetX,
      targetY,
      exitX,
      exitY,
      x: startX,
      y: startY,
      altitude: 1.0,
      rotorAngle: 0,
      rotorSpeed: 22,
      shadow,
      bodySprite,
      nightOverlay,
      rotorSprite,
      vipPedProgress: 0,
      payoutDone: false,
    };

    if (this.state.started) {
      soundEngine.playHelicopterRotor();
    }
  }

  private updateHospitalityTraffic(simDt: number, lightsOn: boolean, nightFactor: number): void {
    if (!this.layout) return;
    const L = this.layout;
    const eastOpen = Boolean(this.state.eastWingUnlocked);
    const isBattery = this.state.settings.quality === 'battery';

    // ------------------------------------------------------------------
    // 1. MINI OTEL (up to 3 parked cars + guest check-ins up to capacity)
    // ------------------------------------------------------------------
    const motelLvl = eastOpen ? (this.state.hospitality?.motel ?? 0) : 0;
    if (
      this.state.started &&
      motelLvl >= 1 &&
      !this.hiddenForReveal.has('hospitality:motel')
    ) {
      this.motelSpawnTimer -= simDt*(flow(this.state.dayTimeHours).heavy>1?1.2:1);
      if (this.motelSpawnTimer <= 0) {
        const trip=this.state.routes.active;
        const cap = getMotelCapacity(this.state) - (trip && trip.phase!=='departure' && trip.phase!=='result' ? trip.rooms : 0);
        const occupiedSlots = new Set(
          this.motelVehicles.filter((m) => m.stage !== 'exiting').map((m) => m.slotIndex)
        );
        let freeSlot = -1;
        for (let s = 0; s < L.motelParkingSlots.length; s++) {
          if (!occupiedSlots.has(s)) {
            freeSlot = s;
            break;
          }
        }
        const alreadyEntering = this.motelVehicles.some((m) => m.stage === 'entering');
        if (
          freeSlot !== -1 &&
          !alreadyEntering &&
          this.isEntranceClear(50) &&
          !this.isRearRampBusy(L.plazaRoadY)
        ) {
          this.spawnMotelVehicle(freeSlot);
          this.motelSpawnTimer = Math.max(5.5, 11.5 - motelLvl * 1.1) + Math.random() * 3.5;
        } else {
          // If visual bays are full but room capacity still has vacancies, gently fill rooms over time
          if (freeSlot === -1 && this.state.motelGuestsCheckedIn < cap) {
            this.state.motelGuestsCheckedIn = Math.min(cap, this.state.motelGuestsCheckedIn + 1);
            this.bus.emit('state:changed');
          }
          this.motelSpawnTimer = 2.4;
        }
      }
    }

    for (let i = this.motelVehicles.length - 1; i >= 0; i--) {
      const mv = this.motelVehicles[i];
      if (mv.stage === 'entering') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`mt_${mv.id}`, occupants);
        if (blocked) {
          mv.waitTimer += simDt;
          mv.stuckSec += simDt;
        } else {
          mv.waitTimer = 0;
          mv.stuckSec = 0;
          mv.dist += mv.speed * simDt;
        }
        const pose = samplePathAtDistance(mv.path, mv.dist);
        mv.x = pose.x;
        mv.y = pose.y;
        mv.angle = pose.angle;

        if (mv.dist >= mv.path.totalLength) {
          mv.stage = 'parked';
          mv.waitTimer = 0;
          mv.stuckSec = 0;
          mv.angle = -Math.PI / 2;
          const trip=this.state.routes.active;
          const cap = getMotelCapacity(this.state) - (trip && trip.phase!=='departure' && trip.phase!=='result' ? trip.rooms : 0);
          if (cap > 0 && this.state.motelGuestsCheckedIn < cap) {
            const perCar = Math.max(1, Math.ceil(cap / 3));
            this.state.motelGuestsCheckedIn = Math.min(cap, this.state.motelGuestsCheckedIn + perCar);
            this.spawnFloatingText(mv.x, mv.y - 24, 'Otel Giriş', '#93c5fd');
            this.bus.emit('state:changed');
          }
          this.handleCatalogVisit(mv.catalogId, mv.x, mv.y - 36);
        }
      } else if (mv.stage === 'parked') {
        if (mv.exitDelaySec >= 0) {
          mv.exitDelaySec -= simDt;
          if (mv.exitDelaySec <= 0) {
            // Check plazaRoadY clearance below the stall before pulling out
            const pullOutBusy = this.collectRoadOccupants().some(
              (o) =>
                o.uid !== `mt_${mv.id}` &&
                Math.abs(o.y - L.plazaRoadY) < 28 &&
                Math.abs(o.x - mv.x) < 62
            );
            if (!pullOutBusy) {
              mv.stage = 'exiting';
              mv.path = getMotelExitPathForLayout(L, mv.slotIndex);
              mv.dist = 0;
              mv.waitTimer = 0;
              mv.stuckSec = 0;
            } else {
              mv.exitDelaySec = 0.55;
            }
          }
        }
      } else if (mv.stage === 'exiting') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`mt_${mv.id}`, occupants);
        if (blocked) {
          mv.waitTimer += simDt;
          mv.stuckSec += simDt;
        } else {
          mv.waitTimer = 0;
          mv.stuckSec = 0;
          mv.dist += mv.speed * 1.08 * simDt;
        }
        const pose = samplePathAtDistance(mv.path, mv.dist);
        mv.x = pose.x;
        mv.y = pose.y;
        mv.angle = pose.angle;

        if (mv.dist >= mv.path.totalLength) {
          this.destroyMotelVehicle(mv);
          this.motelVehicles.splice(i, 1);
          continue;
        }
      }

      mv.sprite.setPosition(mv.x, mv.y).setDepth(this.getYSortDepth(mv.y));
      const mvPoseAngle = mv.stage === 'parked' ? -Math.PI / 2 : mv.angle;
      this.applyVehicle25DPose(mv.sprite, mvPoseAngle, undefined, undefined, mv.headlight, 46);
      mv.headlight.setAlpha(lightsOn && mv.stage !== 'parked' ? 0.3 : 0);
    }

    // ------------------------------------------------------------------
    // 2. 24 SAAT DRIVE-THRU LOKANTA (sequential 3-slot queue [0],[1],[2])
    // ------------------------------------------------------------------
    const dinerLvl = eastOpen ? (this.state.hospitality?.diner ?? 0) : 0;
    if (
      this.state.started &&
      dinerLvl >= 1 &&
      !this.hiddenForReveal.has('hospitality:diner')
    ) {
      this.dinerSpawnTimer -= simDt*(flow(this.state.dayTimeHours).courier>1?1.2:1);
      if (this.dinerSpawnTimer <= 0) {
        const anyEntering = this.dinerVehicles.some((d) => d.stage === 'entering');
        const activeNonExiting = this.dinerVehicles.filter((d) => d.stage !== 'exiting');
        const hasSlot0 = activeNonExiting.some((d) => d.queueSlot === 0);
        const hasSlot1 = activeNonExiting.some((d) => d.queueSlot === 1);
        const hasSlot2 = activeNonExiting.some((d) => d.queueSlot === 2);

        // Only target a slot strictly behind the rear-most occupied slot so entering cars never pass through queued cars
        let targetSlot = -1;
        if (!hasSlot2 && !hasSlot1 && !hasSlot0) targetSlot = 0;
        else if (!hasSlot2 && !hasSlot1) targetSlot = 1;
        else if (!hasSlot2) targetSlot = 2;

        if (
          targetSlot !== -1 &&
          !anyEntering &&
          this.isEntranceClear(50) &&
          !this.isRearRampBusy(L.plazaRoadY)
        ) {
          this.spawnDinerVehicle(targetSlot, dinerLvl);
          const bikerMult = this.state.activeEvent?.id === 'biker_convoy' ? 0.7 : 1.0;
          this.dinerSpawnTimer =
            (Math.max(4.5, 8.8 - dinerLvl * 0.75) + Math.random() * 2.5) *
            bikerMult *
            (isBattery ? 1.25 : 1.0);
        } else {
          this.dinerSpawnTimer = 1.2;
        }
      }
    }

    // Advance sequential queue slots cleanly once the slot ahead is free & clear by >= 48px
    const slot0 = L.dinerQueueSlots[0];
    const slot1 = L.dinerQueueSlots[1];
    const slot0Taken = this.dinerVehicles.some((d) => d.stage !== 'exiting' && d.queueSlot === 0);
    const slot0ClearOfExit = !this.dinerVehicles.some(
      (d) => d.stage === 'exiting' && Math.hypot(d.x - slot0.x, d.y - slot0.y) < 48
    );
    if (!slot0Taken && slot0ClearOfExit) {
      const car1 = this.dinerVehicles.find((d) => d.stage === 'queued' && d.queueSlot === 1);
      if (car1) {
        car1.queueSlot = 0;
        car1.stage = 'advancing';
        car1.path = buildSmoothPath([{ x: car1.x, y: car1.y }, { x: slot0.x, y: slot0.y }], 6);
        car1.dist = 0;
      }
    }
    const slot1Taken = this.dinerVehicles.some((d) => d.stage !== 'exiting' && d.queueSlot === 1);
    const slot1ClearOfCar0 = !this.dinerVehicles.some(
      (d) => d.queueSlot === 0 && Math.hypot(d.x - slot1.x, d.y - slot1.y) < 48
    );
    if (!slot1Taken && slot1ClearOfCar0) {
      const car2 = this.dinerVehicles.find((d) => d.stage === 'queued' && d.queueSlot === 2);
      if (car2) {
        car2.queueSlot = 1;
        car2.stage = 'advancing';
        car2.path = buildSmoothPath([{ x: car2.x, y: car2.y }, { x: slot1.x, y: slot1.y }], 6);
        car2.dist = 0;
      }
    }

    for (let i = this.dinerVehicles.length - 1; i >= 0; i--) {
      const dv = this.dinerVehicles[i];
      if (dv.stage === 'entering' || dv.stage === 'advancing') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`dn_${dv.id}`, occupants);
        if (blocked) {
          dv.waitTimer += simDt;
          dv.stuckSec += simDt;
        } else {
          dv.waitTimer = 0;
          dv.stuckSec = 0;
          dv.dist += (dv.stage === 'advancing' ? 62 : dv.speed) * simDt;
        }
        const pose = samplePathAtDistance(dv.path, dv.dist);
        dv.x = pose.x;
        dv.y = pose.y;
        dv.angle = pose.angle;

        if (dv.dist >= dv.path.totalLength) {
          dv.waitTimer = 0;
          dv.stuckSec = 0;
          dv.angle = 0;
          if (dv.queueSlot === 0) {
            dv.stage = 'ordering';
            dv.barBg.setVisible(true);
            dv.barFill.setVisible(true);
          } else {
            dv.stage = 'queued';
          }
        }
      } else if (dv.stage === 'ordering') {
        const outOfStock = isSupplyEmpty(this.state, 'dinerStock');
        const innerBarW = 26;
        dv.barBg.setPosition(dv.x, dv.y - 20).setVisible(true);
        dv.barFill
          .setPosition(dv.x - innerBarW * 0.5, dv.y - 20)
          .setFillStyle(outOfStock ? 0xef4444 : 0xf59e0b, 1)
          .setVisible(true);

        if (!outOfStock) {
          dv.orderProgress = Math.min(1, dv.orderProgress + simDt / Math.max(2, dv.orderDuration));
        }
        dv.barFill.width = Math.round(innerBarW * dv.orderProgress);

        if (dv.orderProgress >= 1 && !outOfStock) {
          consumeSupply(this.state, 'dinerStock', 2.5);
          if (this.state.started) {
            const payout = getDinerOrderPayout(this.state);
            if (payout > 0) {
              addCash(this.state, payout);
              recordDailyMetric(this.state, {
                carsServed: 1,
                facilityName: 'Drive-Thru Lokanta',
                facilityRevenue: payout,
              });
              soundEngine.playCashRegister(false);
              this.burstParticles(dv.x, dv.y - 6, 'p_spark', isBattery ? 3 : 6);
              this.spawnFloatingText(dv.x, dv.y - 26, `+${formatTL(payout)} Drive-Thru`, '#fbbf24');
              this.bus.emit('state:changed');
            }
            this.handleCatalogVisit(dv.catalogId, dv.x, dv.y - 40);
          }
          dv.stage = 'exiting';
          dv.barBg.setVisible(false);
          dv.barFill.setVisible(false);
          dv.path = getDinerExitPathForLayout(L);
          dv.dist = 0;
          dv.waitTimer = 0;
          dv.stuckSec = 0;
        }
      } else if (dv.stage === 'exiting') {
        const occupants = this.collectRoadOccupants();
        const blocked = this.isPathBlockedAhead(`dn_${dv.id}`, occupants);
        if (blocked) {
          dv.waitTimer += simDt;
          dv.stuckSec += simDt;
        } else {
          dv.waitTimer = 0;
          dv.stuckSec = 0;
          dv.dist += dv.speed * 1.08 * simDt;
        }
        const pose = samplePathAtDistance(dv.path, dv.dist);
        dv.x = pose.x;
        dv.y = pose.y;
        dv.angle = pose.angle;

        if (dv.dist >= dv.path.totalLength) {
          this.destroyDinerVehicle(dv);
          this.dinerVehicles.splice(i, 1);
          continue;
        }
      }

      dv.sprite.setPosition(dv.x, dv.y).setDepth(this.getYSortDepth(dv.y));
      const dvPoseAngle = dv.stage === 'ordering' || dv.stage === 'queued' ? 0 : dv.angle;
      this.applyVehicle25DPose(dv.sprite, dvPoseAngle, undefined, undefined, dv.headlight, 46);
      dv.headlight.setAlpha(lightsOn && dv.stage !== 'queued' ? 0.28 : 0);
    }

    // ------------------------------------------------------------------
    // 3. VIP HELİKOPTER (periodic fly-in, landing, VIP guest & takeoff)
    // ------------------------------------------------------------------
    const heliLvl = eastOpen ? (this.state.hospitality?.helipad ?? 0) : 0;
    if (
      this.state.started &&
      heliLvl >= 1 &&
      !this.hiddenForReveal.has('hospitality:helipad') &&
      !this.helicopter
    ) {
      this.helicopterTimer -= simDt;
      if (this.helicopterTimer <= 0) {
        this.spawnHelicopter();
        const baseInterval = Math.max(20, 32 - (heliLvl - 1) * 4.5);
        this.helicopterTimer = baseInterval + Math.random() * 8;
      }
    }

    if (this.helicopter) {
      const h = this.helicopter;
      const reduceMotion = this.isReduceMotion();
      h.timer += simDt;

      if (h.stage === 'approaching') {
        const t = Math.min(1, h.timer / h.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        h.x = Phaser.Math.Linear(h.startX, h.targetX, ease);
        h.y = Phaser.Math.Linear(h.startY, h.targetY, ease);
        h.altitude = Phaser.Math.Linear(1.0, 0.55, ease);
        h.rotorSpeed = 22;
        if (t >= 1) {
          h.stage = 'descending';
          h.timer = 0;
          h.duration = 2.0;
        }
      } else if (h.stage === 'descending') {
        const t = Math.min(1, h.timer / h.duration);
        const ease = 1 - Math.pow(1 - t, 2);
        h.x = h.targetX;
        h.y = h.targetY;
        h.altitude = Phaser.Math.Linear(0.55, 0, ease);
        h.rotorSpeed = Phaser.Math.Linear(22, 12, ease);
        // Smoothly level upright 3/4 side-profile onto helipad
        h.bodySprite.setRotation(Phaser.Math.Linear(h.bodySprite.rotation, 0, Math.min(1, simDt * 3.5)));
        if (t >= 1) {
          h.stage = 'landed';
          h.timer = 0;
          h.duration = 4.2;
          h.altitude = 0;
          this.handleCatalogVisit('helicopter', h.targetX, h.targetY - 38);
          h.vipPed = this.add
            .image(h.targetX, h.targetY + 18, pickPedestrianKeyForVehicle(undefined, 'helicopter'))
            .setOrigin(0.5, 0.84)
            .setScale(0.72)
            .setRotation(0)
            .setDepth(this.getYSortDepth(h.targetY + 18));
          h.vipPedProgress = 0;
        }
      } else if (h.stage === 'landed') {
        const t = Math.min(1, h.timer / h.duration);
        h.altitude = 0;
        h.rotorSpeed = t < 0.72 ? Math.max(3.5, 12 - t * 14) : Phaser.Math.Linear(3.5, 16, (t - 0.72) / 0.28);

        if (h.vipPed) {
          const heliPlot = L.hospitalityPlots.find((p) => p.id === 'helipad');
          const carpetEndY = L.plazaRoadY - 6;
          const startPedY = (heliPlot ? heliPlot.y : h.targetY) + 18;
          const walkOut = t < 0.42 ? t / 0.42 : t < 0.62 ? 1 : Math.max(0, (1 - t) / 0.38);
          const walking = t < 0.42 || t >= 0.62;
          const bounce = walking && !reduceMotion ? Math.abs(Math.sin(this.clockSec * 10)) * 2.0 : 0;
          const pedY = Phaser.Math.Linear(startPedY, carpetEndY, walkOut);
          h.vipPed
            .setPosition(h.targetX, pedY - bounce)
            .setRotation(0)
            .setDepth(this.getYSortDepth(pedY))
            .setAlpha(walkOut > 0.04 ? 1 : 0.2);
        }

        if (!h.payoutDone && t >= 0.45 && this.state.started) {
          h.payoutDone = true;
          const payout = getHelipadVipPayout(this.state);
          if (payout > 0) {
            addCash(this.state, payout);
            recordDailyMetric(this.state, {
              carsServed: 1,
              facilityName: 'VIP Helikopter Pisti',
              facilityRevenue: payout,
            });
            soundEngine.playCashRegister(true);
            this.burstParticles(h.targetX, h.targetY - 12, 'p_spark', isBattery ? 6 : 16);
            this.spawnFloatingText(
              h.targetX,
              h.targetY - 38,
              `+${formatTL(payout)} VIP Helikopter!`,
              '#fde047',
              { pill: true, pillColor: 0xf59e0b, fontSize: '13.5px' }
            );
            this.bus.emit('state:changed');
          }
        }

        if (t >= 1) {
          h.vipPed?.destroy();
          h.vipPed = undefined;
          h.stage = 'ascending';
          h.timer = 0;
          h.duration = 1.8;
          if (this.state.started) {
            soundEngine.playHelicopterRotor();
          }
        }
      } else if (h.stage === 'ascending') {
        const t = Math.min(1, h.timer / h.duration);
        const ease = t * t;
        h.x = h.targetX;
        h.y = h.targetY;
        h.altitude = Phaser.Math.Linear(0, 0.55, ease);
        h.rotorSpeed = Phaser.Math.Linear(16, 23, ease);
        const departAngle = Math.atan2(h.exitY - h.targetY, h.exitX - h.targetX);
        const departLeft = Math.cos(departAngle) < 0;
        const targetTilt = departLeft ? -0.08 : 0.08;
        h.bodySprite.setFlipX(departLeft);
        h.nightOverlay.setFlipX(departLeft);
        h.bodySprite.setRotation(Phaser.Math.Linear(h.bodySprite.rotation, targetTilt, Math.min(1, simDt * 3.0)));
        if (t >= 1) {
          h.stage = 'departing';
          h.timer = 0;
          h.duration = 2.8;
        }
      } else if (h.stage === 'departing') {
        const t = Math.min(1, h.timer / h.duration);
        const ease = t * t;
        h.x = Phaser.Math.Linear(h.targetX, h.exitX, ease);
        h.y = Phaser.Math.Linear(h.targetY, h.exitY, ease);
        h.altitude = Phaser.Math.Linear(0.55, 1.0, ease);
        h.rotorSpeed = 23;
        if (t >= 1) {
          this.destroyHelicopter();
          return;
        }
      }

      if (this.helicopter) {
        const scale = Phaser.Math.Linear(0.84, 1.12, h.altitude);
        const hoverY = reduceMotion ? 0 : Math.sin(this.clockSec * 5) * 1.4 * h.altitude;
        const bodyY = h.y - h.altitude * 22 + hoverY;
        h.rotorAngle += (reduceMotion ? 4 : h.rotorSpeed) * simDt;

        h.shadow
          .setPosition(h.x + 8 + h.altitude * 26, h.y + 8 + h.altitude * 32)
          .setScale(Phaser.Math.Linear(0.76, 1.18, h.altitude))
          .setAlpha(Phaser.Math.Linear(0.36, 0.12, h.altitude));
        h.bodySprite.setPosition(h.x, bodyY).setScale(scale);
        h.nightOverlay
          .setPosition(h.x, bodyY)
          .setScale(scale)
          .setFlipX(h.bodySprite.flipX)
          .setRotation(h.bodySprite.rotation)
          .setAlpha(nightFactor > 0.08 ? nightFactor * 0.9 : 0);
        h.rotorSprite
          .setPosition(h.x, bodyY - 6 * scale)
          .setScale(scale)
          .setRotation(h.rotorAngle)
          .setAlpha(h.rotorSpeed > 12 ? 0.72 : 0.92);
      }
    }
  }

  private spawnSupplyTruck(order: SupplyOrder): void {
    const L = this.layout;
    const path = order.stage === 'leaving'
      ? getSupplyTruckExitPathForLayout(L) : getSupplyTruckEntryPathForLayout(L);
    const dist = order.pathProgress * path.totalLength;
    const startPose = samplePathAtDistance(path, dist);
    const duration = 2.6 / getRosterRoleSpeedMultiplier(this.state, 'warehouseClerk');

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.7, 0.48)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(10.6);
    const sprite = this.add
      .image(startPose.x, startPose.y, 'veh_supply_truck')
      .setScale(0.46)
      .setDepth(this.getYSortDepth(startPose.y));
    this.applyVehicle25DPose(sprite, startPose.angle, undefined, undefined, headlight, 56);

    const pillBg = this.add
      .rectangle(0, 0, 108, 24, 0x0b1220, 0.94)
      .setStrokeStyle(1.3, 0x38bdf8, 0.9);
    const pillTxt = this.add
      .text(0, -4, 'Mal Boşaltılıyor...', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '9.5px',
        fontStyle: '800',
        color: '#e0f2fe',
        strokeThickness: 0,
        resolution: this.getTextResolution(),
      })
      .setOrigin(0.5);
    const barBg = this.add.rectangle(0, 6, 86, 4, 0x1e293b, 0.95);
    const barFill = this.add.rectangle(-43, 6, 0, 3, 0x38bdf8, 1).setOrigin(0, 0.5);
    const pillContainer = this.add
      .container(startPose.x, startPose.y - 30, [pillBg, pillTxt, barBg, barFill])
      .setDepth(26.4)
      .setVisible(false);

    pillContainer.setVisible(order.stage === 'unloading');
    this.supplyTruck = {
      stage: order.stage,
      target: order.target,
      path,
      dist,
      speed: 145 * order.speedFactor,
      waitTimer: 0,
      stuckSec: 0,
      unloadElapsed: duration * order.unloadProgress,
      unloadDuration: duration,
      sprite,
      headlight,
      pillContainer,
      barFill,
      x: startPose.x,
      y: startPose.y,
      angle: startPose.angle,
    };
    this.state.supplyTruckActive = true;
  }

  private updateSupplyTruck(simDt: number, lightsOn: boolean): void {
    if (!this.layout) return;
    const L = this.layout;

    const order = this.state.deliveries?.supply;
    if (!this.state.started || !order) return;
    if (!this.supplyTruck) {
      if (order.stage === 'arriving' && !order.pathProgress && !this.isEntranceClear(64, true)) return;
      this.spawnSupplyTruck(order);
    }

    const truck = this.supplyTruck;
    this.state.supplyEta = truck && truck.stage !== 'leaving'
      ? Math.ceil(Math.max(0, truck.path.totalLength - truck.dist) / truck.speed + truck.unloadDuration - truck.unloadElapsed)
      : 0;
    if (!truck) return;

    if (truck.stage === 'arriving') {
      const occupants = this.collectRoadOccupants();
      const blocked = this.isPathBlockedAhead('supply_truck', occupants);
      if (blocked) {
        truck.waitTimer += simDt;
        truck.stuckSec += simDt;
      } else {
        truck.waitTimer = 0;
        truck.stuckSec = 0;
        truck.dist += truck.speed * simDt;
      }
      const pose = samplePathAtDistance(truck.path, truck.dist);
      truck.x = pose.x;
      truck.y = pose.y;
      truck.angle = pose.angle;

      if (truck.dist >= truck.path.totalLength) {
        order.stage = truck.stage = 'unloading';
        truck.waitTimer = 0;
        truck.stuckSec = 0;
        truck.angle = -Math.PI / 2;
        truck.pillContainer.setPosition(truck.x, truck.y - 30).setVisible(true);
      }
    } else if (truck.stage === 'unloading') {
      truck.unloadElapsed += simDt;
      const progress = Math.min(1, truck.unloadElapsed / truck.unloadDuration);
      truck.barFill.width = Math.round(86 * progress);
      truck.pillContainer.setPosition(truck.x, truck.y - 30);

      if (unloadSupply(this.state, progress)) {
        this.bus.emit('game:checkpoint');
        if (this.state.started) {
          soundEngine.playTruckUnload();
        }
        this.handleCatalogVisit('supply_truck', truck.x, truck.y - 42);
        this.burstParticles(truck.x, truck.y - 8, 'p_spark', 10);
        this.spawnFloatingText(truck.x, truck.y - 30, '+Stok Dolu!', '#4ade80', {
          pill: true,
          pillColor: 0x22c55e,
          fontSize: '12.5px',
        });
        this.bus.emit('supply:delivered', { target: truck.target });
        this.bus.emit('state:changed');
        this.updateStockWarningBadges();

        truck.stage = 'leaving';
        truck.pillContainer.setVisible(false);
        truck.path = getSupplyTruckExitPathForLayout(L);
        truck.dist = 0;
        truck.waitTimer = 0;
        truck.stuckSec = 0;
      }
    } else if (truck.stage === 'leaving') {
      const occupants = this.collectRoadOccupants();
      const blocked = this.isPathBlockedAhead('supply_truck', occupants);
      if (blocked) {
        truck.waitTimer += simDt;
        truck.stuckSec += simDt;
      } else {
        truck.waitTimer = 0;
        truck.stuckSec = 0;
        truck.dist += truck.speed * 1.1 * simDt;
      }
      const pose = samplePathAtDistance(truck.path, truck.dist);
      truck.x = pose.x;
      truck.y = pose.y;
      truck.angle = pose.angle;

      if (truck.dist >= truck.path.totalLength) {
        this.destroySupplyTruck();
        delete this.state.deliveries!.supply;
        this.state.supplyTruckActive = false;
        this.bus.emit('state:changed');
        return;
      }
    }

    order.pathProgress = Math.min(1, truck.dist / truck.path.totalLength);
    truck.sprite.setPosition(truck.x, truck.y).setDepth(this.getYSortDepth(truck.y));
    const truckPoseAngle = truck.stage === 'unloading' ? -Math.PI / 2 : truck.angle;
    this.applyVehicle25DPose(truck.sprite, truckPoseAngle, undefined, undefined, truck.headlight, 56);
    truck.headlight.setAlpha(lightsOn && truck.stage !== 'unloading' ? 0.65 : 0);
  }
}
