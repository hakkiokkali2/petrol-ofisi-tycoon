import Phaser from 'phaser';
import { generateFacilityTextures } from '../assets/facilityTextures';
import { generateStationTextures } from '../assets/textureGenerator';
import { soundEngine } from '../core/audio';
import { DYNAMIC_EVENTS, FUEL_TYPES, FUEL_TYPE_LIST, PRICING_POLICIES, VEHICLE_SPECS } from '../core/config';
import {
  addCash,
  adjustStarRating,
  getBaseFillRatePerSec,
  getCarWashPayout,
  getEvChargePayout,
  getFuelRetailPrice,
  getFuelRevenueForVehicle,
  getMaxFuelCapacity,
  getPedestrianShopPayout,
  getRepairBonus,
  getSpawnIntervalSec,
  getSpillCleanBonus,
  getStaffEfficiencyMultiplier,
  getTapFillBoost,
  getTapTipAmount,
  getTireServicePayout,
  handleSpecialCustomerServed,
  isPriorityVehicle,
  isSpecialCustomer,
  pickFuelVehicleAndType,
  recordContractProgress,
  recordLoyaltyVisit,
  registerComboTapWithOverdrive,
} from '../core/economy';
import type { EventBus } from '../core/eventBus';
import { formatTL } from '../core/format';
import type { FacilityId, FuelType, RuntimeGameState, VehicleKind } from '../core/types';
import { BIOMES, getBiomeByIndex, type BiomePalette } from './biomes';
import {
  CANOPY_RECT,
  ENTRY_X,
  EXIT_X,
  FACILITY_PLOTS,
  FACILITY_SERVICE_SLOTS,
  FORECOURT_BOUNDS,
  HIGHWAY_BOTTOM_Y,
  HIGHWAY_EAST_Y,
  HIGHWAY_MEDIAN_Y,
  HIGHWAY_TOP_Y,
  HIGHWAY_WEST_Y,
  LED_SIGN_POS,
  LOWER_ROAD_Y,
  PUMP_BAYS,
  SERVICE_APRON_Y,
  TANKER_LANE_X,
  TANKER_STOP_Y,
  TANK_HATCH_X,
  TANK_HATCH_YS,
  TOTEM_POS,
  UPPER_EXIT_Y,
  WALKWAY_Y,
  WORLD_H,
  WORLD_W,
  getBayEntryPath,
  getBayExitPath,
  getCarWashEntryPath,
  getCarWashExitPath,
  getEvEntryPath,
  getEvExitPath,
  getTankerEntryPath,
  getTankerExitPath,
  getTireServiceEntryPath,
  getTireServiceExitPath,
  samplePathAtDistance,
  type SampledPath,
} from './layout';

type ServiceFacilityKind = 'carWash' | 'tireService' | 'evCharger';

const trOneDecimal = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatOneDecimalPrice(value: number): string {
  return `₺${trOneDecimal.format(value)}`;
}

function getVehicleBaseScale(kind: VehicleKind): number {
  if (kind === 'bus') return 0.46;
  if (kind === 'truck') return 0.45;
  if (kind === 'minibus' || kind === 'ambulance') return 0.48;
  if (kind === 'courier') return 0.485;
  return 0.49;
}

function getVehicleHeadlightOffset(kind: VehicleKind): number {
  if (kind === 'truck') return 36;
  if (kind === 'bus') return 33;
  if (kind === 'minibus' || kind === 'ambulance') return 30;
  if (kind === 'courier') return 26;
  return 24;
}

const OIL_SPILL_CANDIDATES: readonly { x: number; y: number }[] = [
  { x: 144, y: 432 },
  { x: 662, y: 428 },
  { x: 662, y: 264 },
  { x: 280, y: 434 },
  { x: 465, y: 434 },
  { x: 136, y: 262 },
];

interface PumpEntity {
  index: number;
  sprite: Phaser.GameObjects.Image;
  hitZone: Phaser.GameObjects.Zone;
  repairBadge: Phaser.GameObjects.Image;
  repairBarBg: Phaser.GameObjects.Rectangle;
  repairBarFill: Phaser.GameObjects.Rectangle;
  downlight: Phaser.GameObjects.Image;
  cbFuelStrip: Phaser.GameObjects.Container;
  unlocked: boolean;
  broken: boolean;
  repairProgress: number; // 0..1
  brokenSinceSec: number;
  smokeTimer: number;
  reservedVehicleId: number | null;
}

interface CustomerVehicle {
  id: number;
  kind: VehicleKind;
  fuelType: FuelType;
  bayIndex: number;
  stage: 'entering' | 'fueling' | 'exiting';
  path: SampledPath;
  dist: number;
  speed: number;
  waitTimer: number;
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
}

interface FacilityVehicle {
  id: number;
  facility: ServiceFacilityKind;
  evSlot: 0 | 1 | null;
  stage: 'entering' | 'servicing' | 'exiting';
  path: SampledPath;
  dist: number;
  speed: number;
  progress: number; // 0..1
  serviceDuration: number;
  fxTimer: number;
  baseScale: number;
  sprite: Phaser.GameObjects.Image;
  mudOverlay: Phaser.GameObjects.Image | null;
  headlight: Phaser.GameObjects.Image;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  hitZone: Phaser.GameObjects.Zone;
  x: number;
  y: number;
  angle: number;
  popScale: number;
}

interface PedestrianEntity {
  id: number;
  destination: 'market' | 'highwayCafe';
  sourceVehicleId: number;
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
  homeX: number;
  homeY: number;
  assignedBay: number | null;
  bobPhase: number;
}

interface TankerEntity {
  sprite: Phaser.GameObjects.Image;
  headlight: Phaser.GameObjects.Image;
  stage: 'idle' | 'arriving' | 'refilling' | 'leaving';
  target: FuelType | 'all';
  deliveries: Partial<Record<FuelType, number>>;
  deliveredByFuel: Record<FuelType, number>;
  path: SampledPath;
  dist: number;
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
  levelBadgeBg: Phaser.GameObjects.Rectangle;
  levelText: Phaser.GameObjects.Text;
  glow: Phaser.GameObjects.Image;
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

export class StationScene extends Phaser.Scene {
  private state!: RuntimeGameState;
  private bus!: EventBus;

  private pumps: PumpEntity[] = [];
  private bayEntryPaths: SampledPath[] = [];
  private bayExitPaths: SampledPath[] = [];
  private carWashEntryPath!: SampledPath;
  private carWashExitPath!: SampledPath;
  private tireEntryPath!: SampledPath;
  private tireExitPath!: SampledPath;
  private evEntryPaths!: [SampledPath, SampledPath];
  private evExitPaths!: [SampledPath, SampledPath];

  private vehicles: CustomerVehicle[] = [];
  private facilityVehicles: FacilityVehicle[] = [];
  private pedestrians: PedestrianEntity[] = [];
  private ambientCars: AmbientCar[] = [];
  private attendants: AttendantEntity[] = [];
  private facilities = new Map<FacilityId, FacilityVisual>();
  private spills: OilSpillEntity[] = [];
  private particles: FloatingParticle[] = [];
  private rainDrops: RainDrop[] = [];

  private tanker!: TankerEntity;
  private tankerEntryPath!: SampledPath;
  private tankerExitPath!: SampledPath;

  private groundImage!: Phaser.GameObjects.Image;
  private perimeterTrees: Phaser.GameObjects.Image[] = [];
  private perimeterTreeMeta: { baseScale: number; extra: boolean }[] = [];
  private canopyGfx!: Phaser.GameObjects.Graphics;
  private renderedBiomeIndex = -1;

  private reflectionGfx!: Phaser.GameObjects.Graphics;
  private dynamicGfx!: Phaser.GameObjects.Graphics;
  private overdriveGfx!: Phaser.GameObjects.Graphics;
  private rainGfx!: Phaser.GameObjects.Graphics;
  private ambientOverlay!: Phaser.GameObjects.Rectangle;
  private solarGroup!: Phaser.GameObjects.Container;
  private canopyTitleText!: Phaser.GameObjects.Text;
  private totemPolicyText!: Phaser.GameObjects.Text;
  private totemFuelTexts!: Record<FuelType, Phaser.GameObjects.Text>;
  private totemGlow!: Phaser.GameObjects.Image;
  private ledBillboardGfx!: Phaser.GameObjects.Graphics;
  private ledBillboardText!: Phaser.GameObjects.Text;
  private ledGlow!: Phaser.GameObjects.Image;
  private lowFuelBanner!: Phaser.GameObjects.Container;
  private lowFuelBannerText!: Phaser.GameObjects.Text;
  private staffRestBanner!: Phaser.GameObjects.Container;
  private tankHatchCbGroup!: Phaser.GameObjects.Container;
  private carWashBrushGfx!: Phaser.GameObjects.Graphics;

  private nextVehicleId = 1;
  private nextFacilityVehicleId = 1;
  private nextPedestrianId = 1;
  private nextSpillId = 1;
  private spawnTimer = 1.4;
  private pendingBonusBuses = 0;
  private bonusBusSpawnTimer = 0;
  private carWashSpawnTimer = 2.6;
  private tireSpawnTimer = 3.4;
  private evSpawnTimer = 2.8;
  private ambientSpawnTimer = 0.8;
  private breakdownTimer = 42;
  private spillSpawnTimer = 26;
  private foamTimer = 0;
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

  constructor() {
    super('station');
  }

  public bindRuntime(state: RuntimeGameState, bus: EventBus): void {
    this.state = state;
    this.bus = bus;
  }

  create(): void {
    this.pumps = [];
    this.vehicles = [];
    this.facilityVehicles = [];
    this.pedestrians = [];
    this.ambientCars = [];
    this.attendants = [];
    this.facilities.clear();
    this.spills = [];
    this.particles = [];
    this.rainDrops = [];
    this.perimeterTrees = [];
    this.perimeterTreeMeta = [];
    this.renderedBiomeIndex = -1;
    this.overdriveEmitting = false;
    this.pendingBonusBuses = 0;
    this.bonusBusSpawnTimer = 0;
    this.spillSpawnTimer = 26;
    this.unsubscribers = [];

    generateStationTextures(this);
    generateFacilityTextures(this);

    this.bayEntryPaths = PUMP_BAYS.map((b) => getBayEntryPath(b.index));
    this.bayExitPaths = PUMP_BAYS.map((b) => getBayExitPath(b.index));
    this.carWashEntryPath = getCarWashEntryPath();
    this.carWashExitPath = getCarWashExitPath();
    this.tireEntryPath = getTireServiceEntryPath();
    this.tireExitPath = getTireServiceExitPath();
    this.evEntryPaths = [getEvEntryPath(0), getEvEntryPath(1)];
    this.evExitPaths = [getEvExitPath(0), getEvExitPath(1)];
    this.tankerEntryPath = getTankerEntryPath();
    this.tankerExitPath = getTankerExitPath();

    this.drawWorldBase();
    this.createFacilities();
    this.createPumpsAndCanopy();
    this.createRoadsideSigns();
    this.createTanker();
    this.createDynamicLayers();
    this.initRainPool();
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
    this.scale.on('resize', this.handleResize, this);

    this.unsubscribers.push(
      this.bus.on('station:nameChanged', (name) => {
        if (this.canopyTitleText) this.canopyTitleText.setText(name.toLocaleUpperCase('tr-TR'));
      }),
      this.bus.on('policy:changed', () => {
        this.updateTotemSign();
      }),
      this.bus.on('upgrade:bought', (ev) => {
        this.syncAllVisualsFromState(true, ev.category === 'facility' ? (ev.id as FacilityId) : undefined);
      }),
      this.bus.on('tanker:dispatch', ({ target, deliveries, liters }) => {
        this.startTankerDelivery(target, deliveries, liters);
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
      })
    );

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      if (this.mediaMotionQuery && this.mediaMotionListener) {
        this.mediaMotionQuery.removeEventListener?.('change', this.mediaMotionListener);
      }
      this.mediaMotionQuery = null;
      this.mediaMotionListener = null;
      for (const unsub of this.unsubscribers) unsub();
      this.unsubscribers = [];
    });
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

    if (this.isReduceMotion()) {
      this.trauma = 0;
      const cam = this.cameras?.main;
      if (cam && cam.width > 0 && cam.height > 0) {
        cam.centerOn(WORLD_W / 2, WORLD_H / 2);
      }
    }
  }

  private handleResize(gameSize?: Phaser.Structs.Size): void {
    if (!gameSize) return;
    this.applyCameraFit(gameSize.width, gameSize.height);
  }

  private applyCameraFit(viewW: number, viewH: number): void {
    const cam = this.cameras?.main;
    if (!cam || !Number.isFinite(viewW) || !Number.isFinite(viewH) || viewW <= 0 || viewH <= 0) {
      return;
    }
    const zoom = Math.min(viewW / WORLD_W, viewH / WORLD_H);
    if (!Number.isFinite(zoom) || zoom <= 0) return;
    cam.setViewport(0, 0, viewW, viewH);
    cam.setZoom(zoom);
    cam.centerOn(WORLD_W / 2, WORLD_H / 2);
  }

  private addFocusShortcutZone(
    x: number,
    y: number,
    w: number,
    h: number,
    depth: number,
    tab: 'station' | 'staff' | 'facilities',
    selector: string
  ): Phaser.GameObjects.Zone {
    const zone = this.add
      .zone(x, y, w, h)
      .setInteractive({ useHandCursor: true })
      .setDepth(depth);
    zone.on('pointerdown', () => {
      soundEngine.unlock();
      if (!this.state.started) return;
      soundEngine.playUiClick();
      this.bus.emit('scene:focusUpgrade', { tab, selector });
    });
    return zone;
  }

  private bakeBiomeGroundTexture(biome: BiomePalette): string {
    // Bake extended static ground + asphalt + highway into ONE cached GPU texture per biome
    const key = `world_ground_biome_${biome.index}`;
    if (this.textures.exists(key)) return key;

    const PAD_X = 360;
    const PAD_Y = 220;
    const texW = WORLD_W + PAD_X * 2;
    const texH = WORLD_H + PAD_Y * 2;

    const cTex = this.textures.createCanvas(key, texW, texH);
    if (!cTex) return key;

    const ctx = cTex.getContext();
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

    // Biome landscaping base with mowed stripes
    ctx.fillStyle = biome.grassBase;
    ctx.fillRect(0, 0, texW, texH);
    ctx.fillStyle = biome.grassStripe;
    for (let x = 0; x < texW; x += 64) {
      ctx.fillRect(x, 0, 32, texH);
    }

    // Station concrete perimeter curb
    ctx.fillStyle = biome.curbOuter;
    rrect(ox + FORECOURT_BOUNDS.x - 4, oy + 48, FORECOURT_BOUNDS.w + 8, 454, 16);
    ctx.fill();

    // Forecourt asphalt (connects seamlessly up to sidewalk edge at y=176)
    ctx.fillStyle = biome.asphaltMain;
    rrect(ox + FORECOURT_BOUNDS.x, oy + 174, FORECOURT_BOUNDS.w, 324, 12);
    ctx.fill();

    // Service apron strip directly beneath Car Wash, Tire Service & EV Charger
    ctx.fillStyle = biome.asphaltMain;
    ctx.fillRect(ox + 22, oy + 174, 756, 40);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.fillRect(ox + 22, oy + 174, 756, 40);

    // Realistic painted service apron boxes
    const drawApronBox = (cx: number, cy: number, bw: number, bh: number, stroke: string) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      rrect(ox + cx - bw / 2, oy + cy - bh / 2, bw, bh, 6);
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    };
    drawApronBox(FACILITY_SERVICE_SLOTS.carWash.x, SERVICE_APRON_Y, 40, 36, 'rgba(255, 255, 255, 0.65)');
    drawApronBox(FACILITY_SERVICE_SLOTS.tireService.x, SERVICE_APRON_Y, 40, 36, 'rgba(250, 204, 21, 0.72)');
    drawApronBox(FACILITY_SERVICE_SLOTS.evSlots[0].x, SERVICE_APRON_Y, 36, 36, 'rgba(22, 163, 74, 0.78)');
    drawApronBox(FACILITY_SERVICE_SLOTS.evSlots[1].x, SERVICE_APRON_Y, 36, 36, 'rgba(22, 163, 74, 0.78)');

    // Upper facility plaza paving (frames FACILITY_PLOTS y=56..160)
    ctx.fillStyle = biome.plazaBg;
    rrect(ox + 20, oy + 50, 760, 114, 12);
    ctx.fill();

    // Subtle stone/concrete paving joints along plaza
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
    ctx.lineWidth = 1;
    for (let gx = 68; gx < 760; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(ox + gx, oy + 52);
      ctx.lineTo(ox + gx, oy + 162);
      ctx.stroke();
    }

    // Pedestrian sidewalk strip centered on WALKWAY_Y = 169
    ctx.fillStyle = biome.sidewalkBg;
    ctx.fillRect(ox + 22, oy + WALKWAY_Y - 7, 756, 14);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
    ctx.lineWidth = 1;
    for (let sx = 46; sx < 774; sx += 36) {
      ctx.beginPath();
      ctx.moveTo(ox + sx, oy + WALKWAY_Y - 7);
      ctx.lineTo(ox + sx, oy + WALKWAY_Y + 7);
      ctx.stroke();
    }
    ctx.strokeStyle = biome.sidewalkBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox + 22, oy + WALKWAY_Y + 7);
    ctx.lineTo(ox + 778, oy + WALKWAY_Y + 7);
    ctx.stroke();

    // Underground fuel tank concrete pad (left side)
    ctx.fillStyle = biome.plazaBg;
    rrect(ox + 20, oy + 280, 88, 134, 10);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Color-coded underground tank hatches (Benzin / Dizel / LPG)
    for (const ft of FUEL_TYPE_LIST) {
      const hy = TANK_HATCH_YS[ft];
      const fDef = FUEL_TYPES[ft];
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(ox + TANK_HATCH_X, oy + hy, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = fDef.color;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ox + TANK_HATCH_X, oy + hy, 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = fDef.color;
      ctx.font = '800 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fDef.short, ox + TANK_HATCH_X, oy + hy + 0.5);
    }

    // Forecourt lane guidance lines (clean white road paint)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox + ENTRY_X, oy + LOWER_ROAD_Y);
    ctx.lineTo(ox + 590, oy + LOWER_ROAD_Y);
    ctx.moveTo(ox + TANKER_LANE_X, oy + UPPER_EXIT_Y);
    ctx.lineTo(ox + EXIT_X, oy + UPPER_EXIT_Y);
    ctx.stroke();

    // 4 Pump bay parking boxes + crisp white bay numbers
    for (const bay of PUMP_BAYS) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
      rrect(ox + bay.laneX - 20, oy + bay.stopY - 48, 40, 96, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.font = '800 16px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(bay.index + 1), ox + bay.laneX, oy + bay.stopY + 34);
    }

    // Entry & exit landscaped curb divider
    ctx.fillStyle = biome.dividerBg;
    rrect(ox + 160, oy + 478, 488, 22, 8);
    ctx.fill();
    ctx.strokeStyle = biome.curbOuter;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Clean white entry & exit road arrows
    const drawArrow = (ax: number, ay: number, dirY: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ax, ay + dirY * 10);
      ctx.lineTo(ax - 8, ay - dirY * 6);
      ctx.lineTo(ax + 8, ay - dirY * 6);
      ctx.closePath();
      ctx.fill();
    };
    drawArrow(ox + ENTRY_X, oy + 482, -1, 'rgba(255, 255, 255, 0.85)');
    drawArrow(ox + EXIT_X, oy + 482, 1, 'rgba(255, 255, 255, 0.85)');

    // Dual-lane highway harmonized with realistic daytime asphalt
    ctx.fillStyle = biome.asphaltMain;
    ctx.fillRect(0, oy + HIGHWAY_TOP_Y, texW, HIGHWAY_BOTTOM_Y - HIGHWAY_TOP_Y);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(0, oy + HIGHWAY_TOP_Y, texW, HIGHWAY_BOTTOM_Y - HIGHWAY_TOP_Y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fillRect(0, oy + HIGHWAY_TOP_Y, texW, 3);
    ctx.fillRect(0, oy + HIGHWAY_BOTTOM_Y - 3, texW, 3);

    // Center highway yellow median dashes
    ctx.fillStyle = 'rgba(250, 204, 21, 0.88)';
    for (let x = 16; x < texW; x += 48) {
      ctx.fillRect(x, oy + HIGHWAY_MEDIAN_Y - 2, 26, 4);
    }

    // Subtle white lane dashes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    for (let x = 20; x < texW; x += 64) {
      ctx.fillRect(x, oy + HIGHWAY_EAST_Y - 1, 20, 2);
      ctx.fillRect(x, oy + HIGHWAY_WEST_Y - 1, 20, 2);
    }

    cTex.refresh();
    return key;
  }

  private drawWorldBase(): void {
    const initialBiome = getBiomeByIndex(this.state.branchIndex);
    const groundKey = this.bakeBiomeGroundTexture(initialBiome);
    this.groundImage = this.add.image(WORLD_W / 2, WORLD_H / 2, groundKey).setDepth(0);

    // Decorative corner greenery (kept strictly outside all vehicle paths and unclipped on 800x640 view)
    const treeSpecs: [number, number, number, boolean][] = [
      [22, 427, 0.44, false],
      [212, 486, 0.48, false],
      [330, 486, 0.48, false],
      [472, 486, 0.48, false],
      [590, 486, 0.48, false],
      [774, 416, 0.44, false],
      [774, 244, 0.44, false],
      // Extra coastal greenery shown only for high treeCountScale biomes (e.g. Antalya)
      [271, 486, 0.42, true],
      [531, 486, 0.42, true],
    ];
    for (const [tx, ty, scale, extra] of treeSpecs) {
      const sprite = this.add
        .image(tx, ty, initialBiome.treeKey)
        .setScale(scale)
        .setVisible(!extra || initialBiome.treeCountScale > 1.0)
        .setDepth(16);
      this.perimeterTrees.push(sprite);
      this.perimeterTreeMeta.push({ baseScale: scale, extra });
    }
  }

  private drawCanopyFascia(biome: BiomePalette): void {
    const g = this.canopyGfx;
    g.clear();
    const { x, y, w, h } = CANOPY_RECT;

    g.fillStyle(0x0f172a, 0.16);
    g.fillRoundedRect(x, y, w, h, 12);

    g.fillStyle(biome.canopyColor, 0.96);
    g.fillRoundedRect(x - 4, y - 10, w + 8, 22, 8);
    g.fillRoundedRect(x - 4, y + h - 8, w + 8, 12, 5);
    g.fillRect(x - 4, y + 6, 8, h - 10);
    g.fillRect(x + w - 4, y + 6, 8, h - 10);

    g.fillStyle(biome.canopyTrim, 1);
    g.fillRect(x, y + 8, w, 3.5);
    g.fillRect(x, y + h - 9, w, 2.5);

    g.lineStyle(2, 0x94a3b8, 0.35);
    for (const bay of PUMP_BAYS) {
      g.beginPath();
      g.moveTo(bay.pumpX, y + 12);
      g.lineTo(bay.pumpX, y + h - 9);
      g.strokePath();
    }
  }

  private applyActiveBiome(): void {
    const biome = getBiomeByIndex(this.state.branchIndex);
    const groundKey = this.bakeBiomeGroundTexture(biome);
    if (this.groundImage) {
      this.groundImage.setTexture(groundKey);
    }
    this.cameras.main?.setBackgroundColor(biome.grassBase);

    const treeScaleFactor = biome.treeCountScale > 1.0 ? Math.min(1.06, biome.treeCountScale) : 1.0;
    for (let i = 0; i < this.perimeterTrees.length; i++) {
      const tree = this.perimeterTrees[i];
      const meta = this.perimeterTreeMeta[i];
      tree.setTexture(biome.treeKey);
      tree.setScale(meta.baseScale * treeScaleFactor);
      tree.setVisible(!meta.extra || biome.treeCountScale > 1.0);
    }

    if (this.canopyGfx) {
      this.drawCanopyFascia(biome);
    }
    this.renderedBiomeIndex = biome.index;
  }

  private createFacilities(): void {
    for (const plot of FACILITY_PLOTS) {
      const sprite = this.add
        .image(plot.x, plot.y, 'fac_locked')
        .setScale(0.5, 0.44)
        .setDepth(6);

      const glow = this.add
        .image(plot.x, plot.y + 34, 'p_glow')
        .setScale(1.25, 0.62)
        .setTint(0xfff0c8)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(28.5);

      const levelBadgeBg = this.add
        .rectangle(plot.x, plot.y - 49, 108, 16, 0xffffff, 0.94)
        .setStrokeStyle(1, 0xcbd5e1, 1)
        .setDepth(8);

      const levelText = this.add
        .text(plot.x, plot.y - 49, plot.label, {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '9.5px',
          fontStyle: '800',
          color: '#0f172a',
        })
        .setOrigin(0.5)
        .setDepth(9);

      this.addFocusShortcutZone(
        plot.x,
        plot.y,
        plot.w,
        plot.h,
        10,
        'facilities',
        `[data-card-id="facility-${plot.id}"]`
      );

      this.facilities.set(plot.id, {
        id: plot.id,
        sprite,
        levelBadgeBg,
        levelText,
        glow,
        unlocked: false,
        level: 0,
      });
    }

    // Animated rotating wash brushes inside Car Wash bay
    this.carWashBrushGfx = this.add.graphics().setDepth(8);
  }

  private createPumpsAndCanopy(): void {
    // 4 Pump Islands
    for (const bay of PUMP_BAYS) {
      const sprite = this.add.image(bay.pumpX, bay.pumpY, 'pump_locked').setScale(0.5).setDepth(12);
      const downlight = this.add
        .image(bay.laneX - 14, bay.pumpY, 'p_glow')
        .setScale(1.65)
        .setTint(0xfff6dc)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(28.5);

      const repairBadge = this.add
        .image(bay.pumpX, bay.pumpY - 30, 'repair_badge')
        .setScale(0.55)
        .setVisible(false)
        .setDepth(32);

      const repairBarBg = this.add
        .rectangle(bay.pumpX, bay.pumpY - 52, 42, 6, 0x0f172a, 0.92)
        .setVisible(false)
        .setDepth(32);
      const repairBarFill = this.add
        .rectangle(bay.pumpX - 20, bay.pumpY - 52, 0, 4, 0x22c55e, 1)
        .setOrigin(0, 0.5)
        .setVisible(false)
        .setDepth(33);

      // Color-blind safe geometric fuel markers (B circle, D square, L diamond) on pump island
      const cbB = this.add.image(-12, 0, 'fuel_badge_cb_benzin').setScale(0.32);
      const cbD = this.add.image(0, 0, 'fuel_badge_cb_dizel').setScale(0.32);
      const cbL = this.add.image(12, 0, 'fuel_badge_cb_lpg').setScale(0.32);
      const cbFuelStrip = this.add
        .container(bay.pumpX, bay.pumpY + 34, [cbB, cbD, cbL])
        .setDepth(23)
        .setVisible(false);

      // Generous >= 64x72 interactive tap zone covering both pump & lane
      const hitZone = this.add
        .zone(bay.pumpX + 18, bay.pumpY, 72, 92)
        .setInteractive({ useHandCursor: true })
        .setDepth(34);

      const entity: PumpEntity = {
        index: bay.index,
        sprite,
        hitZone,
        repairBadge,
        repairBarBg,
        repairBarFill,
        downlight,
        cbFuelStrip,
        unlocked: bay.index === 0,
        broken: false,
        repairProgress: 0,
        brokenSinceSec: 0,
        smokeTimer: 0,
        reservedVehicleId: null,
      };

      hitZone.on('pointerdown', () => this.handleBayTap(entity));
      this.pumps.push(entity);
    }

    // Color-blind safe geometric tank hatch overlays (B circle, D square, L diamond)
    this.tankHatchCbGroup = this.add.container(0, 0).setDepth(14).setVisible(false);
    for (const ft of FUEL_TYPE_LIST) {
      const badge = this.add
        .image(TANK_HATCH_X, TANK_HATCH_YS[ft], `fuel_badge_cb_${ft}`)
        .setScale(0.58);
      this.tankHatchCbGroup.add(badge);
    }

    // Architectural Skylight Canopy Frame (open center so cars stay 100% readable)
    this.canopyGfx = this.add.graphics().setDepth(24);
    const { x, y, w, h } = CANOPY_RECT;
    this.drawCanopyFascia(getBiomeByIndex(this.state.branchIndex));

    this.canopyTitleText = this.add
      .text(x + w / 2, y + 1, this.state.stationName.toLocaleUpperCase('tr-TR'), {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: '800',
        color: '#ffffff',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5)
      .setDepth(25);

    this.solarGroup = this.add.container(0, 0).setDepth(26);

    // Subtle Staff Break ("Mola") indicator near station building sidewalk (no emoji)
    this.staffRestBanner = this.add.container(98, WALKWAY_Y - 14).setDepth(26).setVisible(false);
    const restBg = this.add
      .rectangle(0, 0, 56, 17, 0x0f172a, 0.9)
      .setStrokeStyle(1.4, 0xf59e0b, 0.95);
    const restTxt = this.add
      .text(0, 0, 'MOLA', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '9.5px',
        fontStyle: '800',
        color: '#fde68a',
        letterSpacing: 0.8,
      })
      .setOrigin(0.5);
    this.staffRestBanner.add([restBg, restTxt]);

    // Low / Empty Fuel Alert Banner
    this.lowFuelBanner = this.add.container(x + w / 2, y + h / 2).setDepth(35).setVisible(false);
    const lfBg = this.add
      .rectangle(0, 0, 248, 34, 0xdc2626, 0.96)
      .setStrokeStyle(2, 0xffffff, 0.9);
    this.lowFuelBannerText = this.add
      .text(0, 0, 'DÜŞÜK YAKIT • TANKER ÇAĞIR', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: '800',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.lowFuelBanner.add([lfBg, this.lowFuelBannerText]);
  }

  private createRoadsideSigns(): void {
    // Left Roadside Price Totem (clean matte dark charcoal board with crisp digits, practical light at night only)
    const g = this.add.graphics().setDepth(18);
    g.fillStyle(0x1e293b, 0.98);
    g.fillRoundedRect(TOTEM_POS.x - 44, TOTEM_POS.y - 28, 88, 56, 8);
    g.lineStyle(2, 0xdc2626, 1);
    g.strokeRoundedRect(TOTEM_POS.x - 44, TOTEM_POS.y - 28, 88, 56, 8);
    g.fillStyle(0xdc2626, 1);
    g.fillRect(TOTEM_POS.x - 42, TOTEM_POS.y - 28, 84, 3);
    g.fillStyle(0x475569, 0.55);
    g.fillRect(TOTEM_POS.x - 36, TOTEM_POS.y - 11, 72, 1);

    this.totemGlow = this.add
      .image(TOTEM_POS.x, TOTEM_POS.y, 'p_glow')
      .setScale(1.1, 0.85)
      .setTint(0xfff4d6)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.5);

    this.totemPolicyText = this.add
      .text(TOTEM_POS.x, TOTEM_POS.y - 18, 'DENGELİ', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '8px',
        fontStyle: '800',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(19);

    const makeFuelLine = (yOff: number, color: string) =>
      this.add
        .text(TOTEM_POS.x, TOTEM_POS.y + yOff, '', {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '9.5px',
          fontStyle: '800',
          color,
        })
        .setOrigin(0.5)
        .setDepth(19);

    this.totemFuelTexts = {
      benzin: makeFuelLine(-4, '#86efac'),
      dizel: makeFuelLine(8, '#fcd34d'),
      lpg: makeFuelLine(20, '#7dd3fc'),
    };

    // Right LED Billboard (practical illumination at night only)
    this.ledGlow = this.add
      .image(LED_SIGN_POS.x, LED_SIGN_POS.y, 'p_glow')
      .setScale(1.05, 0.7)
      .setTint(0xfff0c8)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(28.5);

    this.ledBillboardGfx = this.add.graphics().setDepth(18);
    this.ledBillboardText = this.add
      .text(LED_SIGN_POS.x, LED_SIGN_POS.y, 'LED', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '10px',
        fontStyle: '800',
        color: '#64748b',
      })
      .setOrigin(0.5)
      .setDepth(19);

    // Direct stage shortcut zones (kept strictly below oil spills=33, bays=34, vehicles=35)
    this.addFocusShortcutZone(64, 347, 86, 134, 10, 'station', '#fuel-market-section');
    this.addFocusShortcutZone(TOTEM_POS.x, TOTEM_POS.y, 92, 58, 19.5, 'station', '#policy-section');
    this.addFocusShortcutZone(
      LED_SIGN_POS.x,
      LED_SIGN_POS.y,
      88,
      44,
      19.5,
      'staff',
      '[data-card-id="staff-ledSign"]'
    );

    this.updateTotemSign();
    this.updateLedBillboard();
  }

  private createTanker(): void {
    const headlight = this.add
      .image(-200, HIGHWAY_EAST_Y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.75, 0.65)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setVisible(false)
      .setDepth(29);

    const sprite = this.add
      .image(-200, HIGHWAY_EAST_Y, 'tanker_truck')
      .setScale(0.5)
      .setVisible(false)
      .setDepth(21);

    this.tanker = {
      sprite,
      headlight,
      stage: 'idle',
      target: 'all',
      deliveries: {},
      deliveredByFuel: { benzin: 0, dizel: 0, lpg: 0 },
      path: this.tankerEntryPath,
      dist: 0,
      litersToDeliver: 0,
      refillElapsed: 0,
      refillDuration: 2.6,
      x: -200,
      y: HIGHWAY_EAST_Y,
      angle: 0,
    };
  }

  private createDynamicLayers(): void {
    // Wet asphalt neon reflections strictly above asphalt (0) & below downlights (4) / vehicles (15+)
    this.reflectionGfx = this.add.graphics().setDepth(3).setVisible(false);

    // Dynamic fuel hoses, tanker transfer hoses, tire pulse, EV charge arcs
    this.dynamicGfx = this.add.graphics().setDepth(22);

    // Pulsing Turbo Overdrive canopy rim above canopy fascia (24) & title (25), below solar panels (26)
    this.overdriveGfx = this.add.graphics().setDepth(25.5).setVisible(false);

    // Day/Night ambient tint overlay (hidden in daylight to avoid GPU overdraw)
    this.ambientOverlay = this.add
      .rectangle(WORLD_W / 2, WORLD_H / 2, WORLD_W + 720, WORLD_H + 440, 0x050b1d, 0)
      .setVisible(false)
      .setDepth(28);

    // Rain overlay above ambient tint
    this.rainGfx = this.add.graphics().setDepth(30);
  }

  private initRainPool(): void {
    this.rainDrops = [];
    for (let i = 0; i < 95; i++) {
      this.rainDrops.push({
        x: -200 + Math.random() * (WORLD_W + 400),
        y: -150 + Math.random() * (WORLD_H + 300),
        len: 12 + Math.random() * 14,
        speed: 440 + Math.random() * 210,
      });
    }
  }

  private seedAmbientTraffic(): void {
    for (let i = 0; i < 3; i++) {
      this.spawnAmbientCar(-1, 140 + i * 260);
    }
  }

  private spawnAmbientCar(dir: 1 | -1, startX?: number): void {
    const textures = [
      'car_sedan_0',
      'car_sedan_1',
      'car_sedan_2',
      'car_sedan_3',
      'car_suv_0',
      'car_suv_1',
      'car_minibus_0',
      'car_ev_0',
      'car_ev_1',
    ];
    const key = textures[Math.floor(Math.random() * textures.length)];
    const y = dir === -1 ? HIGHWAY_WEST_Y : HIGHWAY_EAST_Y;
    const x = startX ?? (dir === -1 ? WORLD_W + 130 : -130);
    const speed = 125 + Math.random() * 70;

    for (const c of this.ambientCars) {
      if (c.dir === dir && Math.abs(c.x - x) < 110) return;
    }

    const headlight = this.add
      .image(x, y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.62, 0.52)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setRotation(dir === 1 ? 0 : Math.PI)
      .setAlpha(0)
      .setDepth(29);

    const sprite = this.add
      .image(x, y, key)
      .setScale(0.47)
      .setRotation(dir === 1 ? 0 : Math.PI)
      .setDepth(15);

    this.ambientCars.push({ sprite, headlight, x, y, dir, speed });
  }

  private syncAllVisualsFromState(animateNew: boolean, justBoughtFacility?: FacilityId): void {
    // 1. Sync Pumps
    for (const p of this.pumps) {
      const shouldBeUnlocked = p.index < this.state.upgrades.pumps;
      if (shouldBeUnlocked && !p.unlocked) {
        p.unlocked = true;
        p.sprite.setTexture('pump_active');
        if (animateNew) {
          this.burstParticles(p.sprite.x, p.sprite.y, 'p_spark', 12);
          this.popObject(p.sprite, 0.5, 0.5);
        }
      } else {
        p.unlocked = shouldBeUnlocked;
        p.sprite.setTexture(shouldBeUnlocked ? 'pump_active' : 'pump_locked');
      }
      p.cbFuelStrip.setVisible(this.state.settings.colorBlindSafe && p.unlocked);
    }

    // 2. Sync Facilities
    const texMap: Record<FacilityId, string> = {
      market: 'fac_market',
      carWash: 'fac_carwash',
      tireService: 'fac_tire',
      evCharger: 'fac_ev',
      highwayCafe: 'fac_cafe',
    };
    for (const plot of FACILITY_PLOTS) {
      const vis = this.facilities.get(plot.id);
      if (!vis) continue;
      const lvl = this.state.facilities[plot.id];
      const wasUnlocked = vis.unlocked;
      vis.level = lvl;
      vis.unlocked = lvl > 0;
      vis.sprite.setTexture(lvl > 0 ? texMap[plot.id] : 'fac_locked');
      vis.sprite.setScale(0.5, 0.44);
      vis.levelText.setText(lvl > 0 ? `${plot.label} • Sv.${lvl}` : plot.label);
      vis.levelText.setColor(lvl > 0 ? '#0f172a' : '#64748b');
      vis.levelBadgeBg.setStrokeStyle(1.5, lvl > 0 ? 0x16a34a : 0xcbd5e1, 1);

      if (animateNew && justBoughtFacility === plot.id) {
        this.popObject(vis.sprite, 0.5, 0.44);
        this.burstParticles(plot.x, plot.y, 'p_spark', wasUnlocked ? 10 : 18);
        if (!wasUnlocked) this.addTrauma(0.28);
      }
    }

    // 3. Sync Solar Panels on Canopy Roof
    this.solarGroup.removeAll(true);
    const solarLvl = this.state.upgrades.solarRoof;
    if (solarLvl > 0) {
      const g = this.add.graphics();
      const count = solarLvl;
      const panelW = 74;
      const gap = 14;
      const totalW = count * panelW + (count - 1) * gap;
      const startX = CANOPY_RECT.x + (CANOPY_RECT.w - totalW) / 2;
      const py = CANOPY_RECT.y - 19;
      for (let i = 0; i < count; i++) {
        const px = startX + i * (panelW + gap);
        g.fillStyle(0x0c4a6e, 1);
        g.fillRoundedRect(px, py, panelW, 11, 2);
        g.lineStyle(1.2, 0x38bdf8, 0.9);
        g.strokeRoundedRect(px, py, panelW, 11, 2);
        g.lineStyle(1, 0x7dd3fc, 0.45);
        for (let c = 1; c < 4; c++) {
          g.beginPath();
          g.moveTo(px + (panelW / 4) * c, py);
          g.lineTo(px + (panelW / 4) * c, py + 11);
          g.strokePath();
        }
      }
      this.solarGroup.add(g);
    }

    // 4. Sync Attendants
    const targetCount = this.state.staff.attendant;
    while (this.attendants.length < targetCount) {
      const idx = this.attendants.length;
      const homeX = 205 + idx * 125;
      const homeY = 264;
      const sprite = this.add.image(homeX, homeY, 'attendant').setScale(0.62).setDepth(20);
      this.attendants.push({
        index: idx,
        sprite,
        homeX,
        homeY,
        assignedBay: null,
        bobPhase: idx * 1.4,
      });
    }
    while (this.attendants.length > targetCount) {
      const removed = this.attendants.pop();
      removed?.sprite.destroy();
    }

    // 5. Sync Signs & Name
    this.canopyTitleText.setText(this.state.stationName.toLocaleUpperCase('tr-TR'));
    this.updateTotemSign();
    this.updateLedBillboard();
  }

  private updateTotemSign(): void {
    const policy = PRICING_POLICIES[this.state.pricingPolicy];
    this.totemPolicyText.setText(policy.label.toLocaleUpperCase('tr-TR'));
    const policyColors = { economic: '#22c55e', balanced: '#f5b841', premium: '#e879f9' };
    this.totemPolicyText.setColor(policyColors[this.state.pricingPolicy]);

    for (const ft of FUEL_TYPE_LIST) {
      const price = getFuelRetailPrice(this.state, ft);
      this.totemFuelTexts[ft].setText(`${FUEL_TYPES[ft].short} ${formatOneDecimalPrice(price)}`);
    }
  }

  private updateLedBillboard(): void {
    const lvl = this.state.staff.ledSign;
    const g = this.ledBillboardGfx;
    g.clear();
    const x = LED_SIGN_POS.x - 42;
    const y = LED_SIGN_POS.y - 20;
    g.fillStyle(lvl > 0 ? 0xffffff : 0xe2e8f0, 0.98);
    g.fillRoundedRect(x, y, 84, 40, 8);
    g.lineStyle(2, lvl > 0 ? 0xdc2626 : 0x94a3b8, 1);
    g.strokeRoundedRect(x, y, 84, 40, 8);
    if (lvl > 0) {
      g.fillStyle(0xdc2626, 0.96);
      g.fillRoundedRect(x + 4, y + 4, 76, 32, 5);
      this.ledBillboardText.setText(`7/24 VIP\nTABELA Sv.${lvl}`);
      this.ledBillboardText.setColor('#ffffff');
    } else {
      this.ledBillboardText.setText('TABELA\nKAPALI');
      this.ledBillboardText.setColor('#64748b');
    }
  }

  private destroyCustomerVehicle(car: CustomerVehicle): void {
    car.sprite.destroy();
    car.fuelBadge.destroy();
    car.priorityBadge?.destroy();
    car.priorityRing?.destroy();
    car.headlight.destroy();
    car.barBg.destroy();
    car.barFill.destroy();
    car.patBarBg.destroy();
    car.patBarFill.destroy();
    car.hitZone.destroy();
  }

  private destroyFacilityVehicle(fv: FacilityVehicle): void {
    fv.sprite.destroy();
    fv.mudOverlay?.destroy();
    fv.headlight.destroy();
    fv.barBg.destroy();
    fv.barFill.destroy();
    fv.hitZone.destroy();
  }

  private resetEntitiesForBranchChange(): void {
    for (const v of this.vehicles) {
      this.destroyCustomerVehicle(v);
    }
    this.vehicles = [];

    for (const fv of this.facilityVehicles) {
      this.destroyFacilityVehicle(fv);
    }
    this.facilityVehicles = [];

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
      p.reservedVehicleId = null;
      p.repairBadge.setVisible(false);
      p.repairBarBg.setVisible(false);
      p.repairBarFill.setVisible(false);
    }

    this.tanker.stage = 'idle';
    this.tanker.target = 'all';
    this.tanker.deliveries = {};
    this.tanker.deliveredByFuel = { benzin: 0, dizel: 0, lpg: 0 };
    this.tanker.sprite.setVisible(false);
    this.tanker.headlight.setVisible(false);
    this.state.tankerActive = false;
    this.state.tankerStage = 'idle';
    this.spawnTimer = 1.1;
    this.pendingBonusBuses = 0;
    this.bonusBusSpawnTimer = 0;
    this.carWashSpawnTimer = 2.6;
    this.tireSpawnTimer = 3.4;
    this.evSpawnTimer = 2.8;
    this.spillSpawnTimer = 26;
    this.overdriveGfx?.clear();
    this.overdriveGfx?.setVisible(false);
    this.reflectionGfx?.clear();
    this.reflectionGfx?.setVisible(false);

    this.resetAdaptiveQualityWarmup();
    this.applyActiveBiome();
    this.syncAllVisualsFromState(false);
    this.syncSettingsVisuals();
  }

  private startTankerDelivery(
    target: FuelType | 'all',
    deliveries: Partial<Record<FuelType, number>>,
    liters: number
  ): void {
    if (this.tanker.stage !== 'idle') return;

    const normalized: Partial<Record<FuelType, number>> = {};
    let sum = 0;
    for (const ft of FUEL_TYPE_LIST) {
      const qty = deliveries[ft] ?? 0;
      if (qty > 0) {
        normalized[ft] = qty;
        sum += qty;
      }
    }
    if (sum <= 0 && liters > 0) {
      if (target === 'all') {
        const share = liters / FUEL_TYPE_LIST.length;
        for (const ft of FUEL_TYPE_LIST) normalized[ft] = share;
      } else {
        normalized[target] = liters;
      }
      sum = liters;
    }

    this.tanker.stage = 'arriving';
    this.tanker.target = target;
    this.tanker.deliveries = normalized;
    this.tanker.deliveredByFuel = { benzin: 0, dizel: 0, lpg: 0 };
    this.tanker.path = this.tankerEntryPath;
    this.tanker.dist = 0;
    this.tanker.litersToDeliver = sum;
    this.tanker.refillElapsed = 0;
    this.tanker.refillDuration = Math.max(1.6, 2.7 - this.state.upgrades.autoTanker * 0.25);
    this.tanker.sprite.setVisible(true);
    this.tanker.headlight.setVisible(true);
    this.state.tankerActive = true;
    this.state.tankerStage = 'arriving';
    soundEngine.playTankerHorn();
  }

  private handleBayTap(pump: PumpEntity): void {
    soundEngine.unlock();
    if (!this.state.started) return;

    if (pump.broken) {
      pump.repairProgress = Math.min(1, pump.repairProgress + 0.36);
      soundEngine.playRepairTap();
      this.popObject(pump.repairBadge, 0.55, 0.55);
      this.burstParticles(pump.sprite.x, pump.sprite.y - 16, 'p_spark', 6);
      if (pump.repairProgress >= 1) {
        this.finishPumpRepair(pump, true);
      }
      return;
    }

    const car = this.vehicles.find((v) => v.bayIndex === pump.index && v.stage === 'fueling');
    if (car) {
      this.tapFuelingVehicle(car);
      return;
    }

    if (!pump.unlocked) {
      soundEngine.playUiClick();
      this.bus.emit('scene:focusUpgrade', {
        tab: 'station',
        selector: '[data-card-id="station-pumps"]',
      });
    }
  }

  private triggerOverdrivePresentation(): void {
    soundEngine.playOverdriveStart();
    soundEngine.triggerHaptic([20, 40, 20]);
    this.addTrauma(0.3);
    for (let i = 0; i < 4; i++) {
      const bx = CANOPY_RECT.x + 56 + (CANOPY_RECT.w - 112) * (i / 3);
      this.burstParticles(bx, CANOPY_RECT.y + 18, 'p_spark', 5);
    }
    this.spawnFloatingText(
      CANOPY_RECT.x + CANOPY_RECT.w / 2,
      CANOPY_RECT.y + 42,
      'ALTIN AKIŞ! 2x HIZ',
      '#fde047',
      { pill: true, pillColor: 0xfbbf24, fontSize: '15px' }
    );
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

  private finishPumpRepair(pump: PumpEntity, playerBonus: boolean): void {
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
    this.spawnFloatingText(
      pump.sprite.x,
      pump.sprite.y - 34,
      playerBonus ? `TAMİR +${formatTL(bonus)}` : `MÜDÜR TAMİR +${formatTL(bonus)}`,
      '#4ade80'
    );
    if (this.state.started) {
      this.handleContractResult(
        recordContractProgress(this.state, 'special', 1),
        pump.sprite.x,
        pump.sprite.y - 34
      );
    }
    this.bus.emit('state:changed');
  }

  private isEntranceClear(): boolean {
    if (this.vehicles.some((v) => v.stage === 'entering' && v.dist < 115)) return false;
    if (this.facilityVehicles.some((fv) => fv.stage === 'entering' && fv.dist < 115)) return false;
    return true;
  }

  private spawnBonusBuses(count: number): void {
    const qty = Math.max(1, Math.min(4, Math.floor(count)));
    this.pendingBonusBuses = Math.min(6, this.pendingBonusBuses + qty);
    if (this.spawnCustomerVehicle(0, 'bus', 'dizel', false)) {
      this.pendingBonusBuses -= 1;
      this.bonusBusSpawnTimer = 2.4;
    } else {
      this.bonusBusSpawnTimer = 0.25;
    }
  }

  private spawnCustomerVehicle(
    initialDist = 0,
    forcedKind?: VehicleKind,
    forcedFuelType?: FuelType,
    ignoreEntranceCheck = false
  ): boolean {
    const freeBays = this.pumps.filter((p) => p.unlocked && !p.broken && p.reservedVehicleId === null);
    if (freeBays.length === 0) return false;

    const stockedFuels = FUEL_TYPE_LIST.filter((ft) => this.state.fuels[ft] >= 15);
    if (this.state.started && !forcedFuelType && stockedFuels.length === 0) return false;

    if (!ignoreEntranceCheck && !this.isEntranceClear()) return false;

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
    let chosenBay: PumpEntity;
    if (priority) {
      // Priority vehicles prefer the closest/frontmost available bay (lowest index)
      const sorted = [...freeBays].sort((a, b) => a.index - b.index);
      chosenBay = sorted[0];
    } else {
      chosenBay = freeBays[Math.floor(Math.random() * freeBays.length)];
    }

    const spec = VEHICLE_SPECS[kind];
    const fuelNeeded = Math.max(10, Math.round(spec.fuelMin + Math.random() * (spec.fuelMax - spec.fuelMin)));
    const baseScale = getVehicleBaseScale(kind);

    const texKey = this.pickTextureForKind(kind);
    const path = this.bayEntryPaths[chosenBay.index];
    const startDist = Math.max(0, Math.min(path.totalLength * 0.55, initialDist));
    const startPose = samplePathAtDistance(path, startDist);

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(kind === 'bus' || kind === 'truck' ? 0.7 : 0.62, 0.52)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(29);

    const sprite = this.add
      .image(startPose.x, startPose.y, texKey)
      .setScale(baseScale)
      .setRotation(startPose.angle)
      .setDepth(20);

    const cb = this.state.settings.colorBlindSafe;
    const fuelBadge = this.add
      .image(startPose.x - 28, startPose.y - 38, cb ? `fuel_badge_cb_${fuelType}` : `fuel_badge_${fuelType}`)
      .setScale(cb ? 0.56 : 0.46)
      .setVisible(false)
      .setDepth(28);

    let priorityRing: Phaser.GameObjects.Arc | null = null;
    let priorityBadge: Phaser.GameObjects.Image | null = null;
    if (priority) {
      const ringColor = kind === 'ambulance' ? 0xef4444 : 0x2563eb;
      priorityRing = this.add
        .circle(startPose.x, startPose.y - 26, 11, ringColor, 0.14)
        .setStrokeStyle(2, ringColor, 0.82)
        .setDepth(28.2);
      priorityBadge = this.add
        .image(
          startPose.x,
          startPose.y - 26,
          kind === 'ambulance' ? 'badge_priority_ambulance' : 'badge_priority_police'
        )
        .setScale(0.46)
        .setDepth(28.4);
      if (this.state.started) {
        soundEngine.playEmergencyChime();
      }
    }

    const barBg = this.add
      .rectangle(startPose.x + 8, startPose.y - 38, 42, 7, 0x0b1426, 0.9)
      .setStrokeStyle(1, 0x475569, 0.9)
      .setVisible(false)
      .setDepth(27);

    const barColor =
      kind === 'vip'
        ? 0xf5b841
        : kind === 'influencer'
          ? 0xec4899
          : priority
            ? 0xef4444
            : FUEL_TYPES[fuelType].hex;
    const barFill = this.add
      .rectangle(startPose.x - 12, startPose.y - 38, 0, 5, barColor, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(27);

    const patBarBg = this.add
      .rectangle(startPose.x, startPose.y + 34, 38, 5, 0x0b1426, 0.92)
      .setStrokeStyle(1, 0x7f1d1d, 0.95)
      .setVisible(false)
      .setDepth(27);

    const patBarFill = this.add
      .rectangle(startPose.x - 18, startPose.y + 34, 36, 3, 0xef4444, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(27);

    const hitZone = this.add
      .zone(startPose.x, startPose.y, 58, 62)
      .setInteractive({ useHandCursor: true })
      .setDepth(35);

    const id = this.nextVehicleId++;
    chosenBay.reservedVehicleId = id;

    const car: CustomerVehicle = {
      id,
      kind,
      fuelType,
      bayIndex: chosenBay.index,
      stage: 'entering',
      path,
      dist: startDist,
      speed: spec.speed,
      waitTimer: 0,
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
    };

    hitZone.on('pointerdown', () => {
      soundEngine.unlock();
      if (car.stage === 'fueling') {
        this.tapFuelingVehicle(car);
      }
    });

    this.vehicles.push(car);
    return true;
  }

  private spawnFacilityVehicle(facility: ServiceFacilityKind, evSlot: 0 | 1 | null = null): void {
    if (!this.isEntranceClear()) return;

    let path: SampledPath;
    let texKey: string;
    let speed = 116;
    let duration = 4.2;
    let barColor = 0x38bdf8;
    let mudOverlay: Phaser.GameObjects.Image | null = null;
    const baseScale = 0.48;

    if (facility === 'carWash') {
      path = this.carWashEntryPath;
      texKey = Math.random() < 0.55 ? `car_sedan_${Math.floor(Math.random() * 4)}` : `car_suv_${Math.floor(Math.random() * 3)}`;
      speed = 114;
      duration = Math.max(2.8, 4.4 - this.state.facilities.carWash * 0.16);
      barColor = 0x38bdf8;
    } else if (facility === 'tireService') {
      path = this.tireEntryPath;
      texKey = Math.random() < 0.65 ? `car_sedan_${Math.floor(Math.random() * 4)}` : `car_suv_${Math.floor(Math.random() * 3)}`;
      speed = 112;
      duration = Math.max(3.0, 4.8 - this.state.facilities.tireService * 0.18);
      barColor = 0xf59e0b;
    } else {
      const slot = evSlot ?? 0;
      path = this.evEntryPaths[slot];
      texKey = `car_ev_${Math.floor(Math.random() * 2)}`;
      speed = 122;
      duration = Math.max(3.2, 5.1 - this.state.facilities.evCharger * 0.2);
      barColor = 0x22d3ee;
    }

    const startPose = samplePathAtDistance(path, 0);

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.58, 0.48)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(29);

    const sprite = this.add
      .image(startPose.x, startPose.y, texKey)
      .setScale(baseScale)
      .setRotation(startPose.angle)
      .setDepth(18);

    if (facility === 'carWash') {
      mudOverlay = this.add
        .image(startPose.x, startPose.y, 'mud_overlay')
        .setScale(baseScale)
        .setRotation(startPose.angle)
        .setAlpha(0.92)
        .setDepth(18.5);
    }

    const barBg = this.add
      .rectangle(startPose.x, startPose.y - 30, 38, 6, 0x0b1426, 0.9)
      .setStrokeStyle(1, 0x475569, 0.9)
      .setVisible(false)
      .setDepth(27);

    const barFill = this.add
      .rectangle(startPose.x - 18, startPose.y - 30, 0, 4, barColor, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(27);

    const hitZone = this.add
      .zone(startPose.x, startPose.y, 44, 52)
      .setInteractive({ useHandCursor: true })
      .setDepth(35);

    const fv: FacilityVehicle = {
      id: this.nextFacilityVehicleId++,
      facility,
      evSlot,
      stage: 'entering',
      path,
      dist: 0,
      speed,
      progress: 0,
      serviceDuration: duration,
      fxTimer: 0,
      baseScale,
      sprite,
      mudOverlay,
      headlight,
      barBg,
      barFill,
      hitZone,
      x: startPose.x,
      y: startPose.y,
      angle: startPose.angle,
      popScale: 0,
    };

    hitZone.on('pointerdown', () => {
      soundEngine.unlock();
      if (fv.stage === 'servicing') {
        this.tapFacilityVehicle(fv);
      }
    });

    this.facilityVehicles.push(fv);
  }

  private maybeSpawnPedestrianFromCar(car: CustomerVehicle): void {
    if (this.pedestrians.length >= 6) return;
    const marketOpen = this.state.facilities.market >= 1;
    const cafeOpen = this.state.facilities.highwayCafe >= 1;
    if (!marketOpen && !cafeOpen) return;
    if (Math.random() > 0.55) return;

    const options: ('market' | 'highwayCafe')[] = [];
    if (marketOpen) options.push('market');
    if (cafeOpen) options.push('highwayCafe');
    const destination = options[Math.floor(Math.random() * options.length)];
    const destX = destination === 'market' ? FACILITY_PLOTS[0].x : FACILITY_PLOTS[4].x;

    const startX = car.x + 12;
    const startY = car.y;
    const texKey = `pedestrian_${Math.floor(Math.random() * 3)}`;

    const sprite = this.add
      .image(startX, startY, texKey)
      .setScale(0.56)
      .setDepth(21.5);

    this.pedestrians.push({
      id: this.nextPedestrianId++,
      destination,
      sourceVehicleId: car.id,
      sourceX: startX,
      sourceY: startY,
      stage: 'to_shop',
      waypoints: [
        { x: startX, y: WALKWAY_Y },
        { x: destX, y: WALKWAY_Y },
      ],
      waypointIdx: 0,
      pauseTimer: 1.4,
      bobPhase: Math.random() * Math.PI * 2,
      sprite,
      x: startX,
      y: startY,
      alpha: 1,
    });
  }

  private pickTextureForKind(kind: VehicleKind): string {
    switch (kind) {
      case 'taxi':
        return 'veh_taxi';
      case 'courier':
        return 'veh_courier';
      case 'influencer':
        return 'veh_influencer';
      case 'ambulance':
        return 'veh_ambulance';
      case 'police':
        return 'veh_police';
      case 'bus':
        return 'car_bus';
      case 'truck':
        return 'car_truck';
      case 'vip':
        return 'car_vip';
      case 'ev':
        return `car_ev_${Math.floor(Math.random() * 2)}`;
      case 'minibus':
        return `car_minibus_${Math.floor(Math.random() * 2)}`;
      case 'suv':
        return `car_suv_${Math.floor(Math.random() * 3)}`;
      case 'sedan':
      default:
        return `car_sedan_${Math.floor(Math.random() * 4)}`;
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

    this.updateAdaptiveQuality(rawDeltaMs, dt);

    const targetBiome = Math.max(0, Math.min(BIOMES.length - 1, this.state.branchIndex));
    if (targetBiome !== this.renderedBiomeIndex) {
      this.applyActiveBiome();
    }

    const nightFactor = this.getNightFactor();
    const isRain = this.state.activeWeather === 'rain';
    const lightsOn = nightFactor > 0.25 || isRain;

    this.updateAmbientTraffic(simDt, lightsOn);
    this.updateCustomerSpawning(simDt);
    this.updateCustomerVehicles(simDt, lightsOn);
    this.updateFacilityVehicleSpawning(simDt);
    this.updateFacilityVehicles(simDt, lightsOn);
    this.updatePedestrians(simDt);
    this.updateTanker(simDt, lightsOn);
    this.updateAttendants(simDt);
    this.updateBreakdowns(simDt);
    this.updateOilSpills(simDt);
    this.updateDynamicOverlayArt(simDt, nightFactor, isRain);
    this.updateParticles(dt);
    this.updateAtmosphereAndRain(dt, nightFactor, isRain);
    this.updateCameraShake(dt);
  }

  private updateAmbientTraffic(simDt: number, lightsOn: boolean): void {
    this.ambientSpawnTimer -= simDt;
    if (this.ambientSpawnTimer <= 0) {
      const maxAmbient = this.state.settings.quality === 'battery' ? 4 : 7;
      if (this.ambientCars.length < maxAmbient) {
        const dir: 1 | -1 = Math.random() < 0.85 ? -1 : 1;
        const eastSafe =
          dir === -1 ||
          (!this.vehicles.some((v) => v.y > 495) &&
            !this.facilityVehicles.some((fv) => fv.y > 495) &&
            !(this.tanker.stage !== 'idle' && this.tanker.y > 495));
        if (eastSafe) {
          this.spawnAmbientCar(dir);
        }
      }
      this.ambientSpawnTimer = 1.6 + Math.random() * 2.2;
    }

    for (let i = this.ambientCars.length - 1; i >= 0; i--) {
      const c = this.ambientCars[i];
      c.x += c.dir * c.speed * simDt;
      c.sprite.setPosition(c.x, c.y);
      const frontOffset = c.dir * 24;
      c.headlight.setPosition(c.x + frontOffset, c.y);
      c.headlight.setAlpha(lightsOn ? 0.58 : 0);

      if ((c.dir === -1 && c.x < -180) || (c.dir === 1 && c.x > WORLD_W + 180)) {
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
          this.bonusBusSpawnTimer = 2.4;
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
  }

  private updateFacilityVehicleSpawning(simDt: number): void {
    const isBattery = this.state.settings.quality === 'battery';
    const intervalMult = isBattery ? 1.45 : 1.0;

    // 1. Car Wash (max 1)
    if (this.state.facilities.carWash >= 1) {
      this.carWashSpawnTimer -= simDt;
      if (this.carWashSpawnTimer <= 0) {
        const activeWash = this.facilityVehicles.filter((fv) => fv.facility === 'carWash').length;
        if (activeWash < 1) {
          this.spawnFacilityVehicle('carWash');
        }
        this.carWashSpawnTimer = (3.4 + Math.random() * 2.4) * intervalMult;
      }
    }

    // 2. Tire Service (max 1)
    if (this.state.facilities.tireService >= 1) {
      this.tireSpawnTimer -= simDt;
      if (this.tireSpawnTimer <= 0) {
        const activeTire = this.facilityVehicles.filter((fv) => fv.facility === 'tireService').length;
        if (activeTire < 1) {
          this.spawnFacilityVehicle('tireService');
        }
        this.tireSpawnTimer = (4.2 + Math.random() * 2.6) * intervalMult;
      }
    }

    // 3. EV Charger (max 2, slot 0 and slot 1)
    if (this.state.facilities.evCharger >= 1) {
      this.evSpawnTimer -= simDt;
      if (this.evSpawnTimer <= 0) {
        const evVehicles = this.facilityVehicles.filter((fv) => fv.facility === 'evCharger');
        if (evVehicles.length < 2) {
          const freeSlot = ([0, 1] as (0 | 1)[]).find(
            (slot) => !evVehicles.some((fv) => fv.evSlot === slot && (fv.stage !== 'exiting' || fv.dist < 48))
          );
          if (freeSlot !== undefined) {
            this.spawnFacilityVehicle('evCharger', freeSlot);
          }
        }
        this.evSpawnTimer = (3.6 + Math.random() * 2.4) * intervalMult;
      }
    }
  }

  private isVehicleBlockedAhead(car: CustomerVehicle): boolean {
    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    for (const other of this.vehicles) {
      if (other.id === car.id || other.stage === 'fueling') continue;
      if (other.stage !== car.stage) continue;
      const dx = other.x - car.x;
      const dy = other.y - car.y;
      const d = Math.hypot(dx, dy);
      if (d < 70 && d > 1) {
        const dot = (dx * fx + dy * fy) / d;
        if (dot > 0.65) return true;
      }
    }
    return false;
  }

  private updateCustomerVehicles(simDt: number, lightsOn: boolean): void {
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const car = this.vehicles[i];
      const pump = this.pumps[car.bayIndex];

      if (car.stage === 'entering') {
        const blocked = this.isVehicleBlockedAhead(car) && car.waitTimer < 2.2;
        if (blocked) {
          car.waitTimer += simDt;
        } else {
          car.waitTimer = 0;
          car.dist += car.speed * simDt;
        }

        const pose = samplePathAtDistance(car.path, car.dist);
        car.x = pose.x;
        car.y = pose.y;
        car.angle = pose.angle;

        if (car.dist >= car.path.totalLength) {
          car.stage = 'fueling';
          car.angle = -Math.PI / 2; // Facing North neatly beside pump
          car.fuelingElapsedSec = 0;
          car.expectedFillDurationSec = 1 / Math.max(0.05, getBaseFillRatePerSec(this.state, false));
          car.fuelBadge.setVisible(true);
          car.barBg.setVisible(true);
          car.barFill.setVisible(true);
          this.maybeSpawnPedestrianFromCar(car);
        }
      } else if (car.stage === 'fueling') {
        car.fuelingElapsedSec += simDt;
        const hasFuel = this.state.fuels[car.fuelType] > 0.5 || !this.state.started;
        const stalled = this.state.started && (!hasFuel || pump.broken);
        const hasAttendant =
          this.state.staffOps.restingSec <= 0 &&
          this.attendants.some((a) => a.assignedBay === car.bayIndex);
        if (!stalled) {
          // Overdrive 2.0x & staff efficiency multipliers are applied inside getBaseFillRatePerSec
          const fillRate = getBaseFillRatePerSec(this.state, hasAttendant);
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
          car.patience = Math.max(0, car.patience - 0.055 * simDt);
        }

        // Fuel badge + progress bar aligned neatly above vehicle
        const barY = car.y - (car.kind === 'truck' ? 46 : car.kind === 'bus' ? 43 : 38);
        car.fuelBadge.setPosition(car.x - 24, barY);
        car.barBg.setPosition(car.x + 8, barY);
        car.barFill.setPosition(car.x - 12, barY);
        car.barFill.width = Math.round(40 * car.fuelProgress);

        // Tiny red patience bar below vehicle when stalled
        if (stalled) {
          const patY = car.y + (car.kind === 'truck' ? 42 : car.kind === 'bus' ? 40 : 34);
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

        if (car.patience <= 0) {
          car.stage = 'exiting';
          car.path = this.bayExitPaths[car.bayIndex];
          car.dist = 0;
          car.fuelBadge.setVisible(false);
          car.priorityBadge?.setVisible(false);
          car.priorityRing?.setVisible(false);
          car.barBg.setVisible(false);
          car.barFill.setVisible(false);
          car.patBarBg.setVisible(false);
          car.patBarFill.setVisible(false);
          pump.reservedVehicleId = null;

          adjustStarRating(this.state, -0.12);
          this.spawnFloatingText(car.x, car.y - 34, '-0.12 Puan', '#f87171');
          this.bus.emit('toast', {
            text: 'Bir müşteri beklemekten sıkılıp ayrıldı (-0.12 Puan).',
            tone: 'warn',
          });
          this.bus.emit('state:changed');
        } else if (car.fuelProgress >= 1) {
          car.stage = 'exiting';
          car.path = this.bayExitPaths[car.bayIndex];
          car.dist = 0;
          car.fuelBadge.setVisible(false);
          car.priorityBadge?.setVisible(false);
          car.priorityRing?.setVisible(false);
          car.barBg.setVisible(false);
          car.barFill.setVisible(false);
          car.patBarBg.setVisible(false);
          car.patBarFill.setVisible(false);
          pump.reservedVehicleId = null;

          if (this.state.started) {
            const revenue = getFuelRevenueForVehicle(this.state, car.kind, car.fuelType, car.fuelNeeded);
            addCash(this.state, revenue);
            this.state.stats.carsServed += 1;
            this.state.stats.litersSold += car.fuelNeeded;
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
                    car.y - 38,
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
                  this.spawnFloatingText(car.x, car.y - 34, `+${formatTL(totalCash)}`, '#4ade80');
                }
              } else if (car.kind === 'influencer') {
                this.spawnFloatingText(
                  car.x,
                  car.y - 38,
                  `İnfluencer +${special.starDelta.toFixed(1)}★ • +%${special.marketShareDelta.toFixed(1)} Pazar!`,
                  '#f472b6',
                  { pill: true, pillColor: 0xec4899, fontSize: '12px' }
                );
                this.bus.emit('toast', { text: special.toast, tone: 'gold' });
              } else {
                const tag = car.kind === 'taxi' ? 'Taksi' : 'Kurye';
                this.spawnFloatingText(car.x, car.y - 34, `+${formatTL(totalCash)} ${tag}`, '#fde047');
              }
            } else {
              this.spawnFloatingText(
                car.x,
                car.y - 34,
                car.kind === 'vip' ? `VIP +${formatTL(revenue)}` : `+${formatTL(revenue)}`,
                car.kind === 'vip' ? '#fde047' : '#4ade80'
              );
            }

            this.handleContractResult(
              recordContractProgress(this.state, 'cars', 1),
              car.x,
              car.y - 34
            );
            this.handleContractResult(
              recordContractProgress(this.state, 'liters', car.fuelNeeded),
              car.x,
              car.y - 34
            );
            this.bus.emit('state:changed');
          }
        }
      } else if (car.stage === 'exiting') {
        const blocked = this.isVehicleBlockedAhead(car) && car.waitTimer < 2.0;
        if (blocked) {
          car.waitTimer += simDt;
        } else {
          car.waitTimer = 0;
          car.dist += car.speed * 1.08 * simDt;
        }

        const pose = samplePathAtDistance(car.path, car.dist);
        car.x = pose.x;
        car.y = pose.y;
        car.angle = pose.angle;

        if (car.dist >= car.path.totalLength) {
          this.destroyCustomerVehicle(car);
          this.vehicles.splice(i, 1);
          continue;
        }
      }

      if (car.popScale > 0) {
        car.popScale = Math.max(0, car.popScale - simDt * 0.9);
      }
      const s = car.baseScale;
      car.sprite.setPosition(car.x, car.y);
      car.sprite.setRotation(car.angle);
      car.sprite.setScale(s * (1 + car.popScale), s * (1 - car.popScale * 0.55));
      car.hitZone.setPosition(car.x, car.y);

      // Update priority vehicle badge & <= 1.8Hz gentle pulse ring (static when reduceMotion is active)
      if (car.priorityBadge && car.priorityRing) {
        const showPriority = car.stage !== 'exiting';
        car.priorityBadge.setVisible(showPriority);
        car.priorityRing.setVisible(showPriority);
        if (showPriority) {
          const badgeY = car.stage === 'fueling' ? car.y - 55 : car.y - 26;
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

      const hOffset = getVehicleHeadlightOffset(car.kind);
      const hx = car.x + Math.cos(car.angle) * hOffset;
      const hy = car.y + Math.sin(car.angle) * hOffset;
      car.headlight.setPosition(hx, hy);
      car.headlight.setRotation(car.angle);
      car.headlight.setAlpha(lightsOn ? (car.stage === 'fueling' ? 0.35 : 0.7) : 0);
    }
  }

  private updateFacilityVehicles(simDt: number, lightsOn: boolean): void {
    const overdriveSpeedMult = this.state.overdriveTimerSec > 0 ? 1.35 : 1.0;
    const isBattery = this.state.settings.quality === 'battery';

    for (let i = this.facilityVehicles.length - 1; i >= 0; i--) {
      const fv = this.facilityVehicles[i];

      if (fv.stage === 'entering') {
        fv.dist += fv.speed * simDt;
        const pose = samplePathAtDistance(fv.path, fv.dist);
        fv.x = pose.x;
        fv.y = pose.y;
        fv.angle = pose.angle;

        if (fv.dist >= fv.path.totalLength) {
          fv.stage = 'servicing';
          fv.angle = -Math.PI / 2;
          fv.barBg.setVisible(true);
          fv.barFill.setVisible(true);
        }
      } else if (fv.stage === 'servicing') {
        const rate = (1 / Math.max(1.2, fv.serviceDuration)) * overdriveSpeedMult;
        fv.progress = Math.min(1, fv.progress + rate * simDt);

        if (fv.mudOverlay) {
          fv.mudOverlay.setAlpha(Math.max(0, 0.92 * (1 - fv.progress)));
        }

        if (fv.facility === 'carWash' && !isBattery) {
          fv.fxTimer -= simDt;
          if (fv.fxTimer <= 0) {
            this.burstParticles(fv.x + (Math.random() - 0.5) * 24, fv.y - 6, 'p_foam', 2);
            fv.fxTimer = 0.28;
          }
        }

        fv.barBg.setPosition(fv.x, fv.y - 31);
        fv.barFill.setPosition(fv.x - 18, fv.y - 31);
        fv.barFill.width = Math.round(36 * fv.progress);

        if (fv.progress >= 1) {
          fv.stage = 'exiting';
          fv.barBg.setVisible(false);
          fv.barFill.setVisible(false);
          if (fv.mudOverlay) fv.mudOverlay.setAlpha(0);
          fv.dist = 0;

          if (fv.facility === 'carWash') {
            fv.path = this.carWashExitPath;
            if (this.state.started) {
              const payout = getCarWashPayout(this.state);
              addCash(this.state, payout);
              this.state.stats.carsWashed += 1;
              soundEngine.playWashBubbles();
              this.burstParticles(fv.x, fv.y - 8, 'p_foam', isBattery ? 4 : 10);
              this.spawnFloatingText(fv.x, fv.y - 32, `+${formatTL(payout)} Yıkama`, '#38bdf8');
              this.handleContractResult(
                recordContractProgress(this.state, 'special', 1),
                fv.x,
                fv.y - 32
              );
              this.bus.emit('facility:serviceComplete', { facility: 'carWash', amount: payout });
              this.bus.emit('state:changed');
            }
          } else if (fv.facility === 'tireService') {
            fv.path = this.tireExitPath;
            if (this.state.started) {
              const payout = getTireServicePayout(this.state);
              addCash(this.state, payout);
              this.state.stats.tiresServiced += 1;
              soundEngine.playCashRegister(false);
              this.burstParticles(fv.x, fv.y - 8, 'p_spark', isBattery ? 4 : 9);
              this.spawnFloatingText(fv.x, fv.y - 32, `+${formatTL(payout)} Bakım`, '#f59e0b');
              this.handleContractResult(
                recordContractProgress(this.state, 'special', 1),
                fv.x,
                fv.y - 32
              );
              this.bus.emit('facility:serviceComplete', { facility: 'tireService', amount: payout });
              this.bus.emit('state:changed');
            }
          } else {
            const slot = fv.evSlot ?? 0;
            fv.path = this.evExitPaths[slot];
            if (this.state.started) {
              const payout = getEvChargePayout(this.state);
              addCash(this.state, payout);
              this.state.stats.evCharged += 1;
              soundEngine.playEvChime();
              this.burstParticles(fv.x, fv.y - 8, 'p_spark', isBattery ? 4 : 10);
              this.spawnFloatingText(fv.x, fv.y - 32, `+${formatTL(payout)} EV Şarj`, '#22d3ee');
              this.handleContractResult(
                recordContractProgress(this.state, 'special', 1),
                fv.x,
                fv.y - 32
              );
              this.bus.emit('facility:serviceComplete', { facility: 'evCharger', amount: payout });
              this.bus.emit('state:changed');
            }
          }
        }
      } else if (fv.stage === 'exiting') {
        fv.dist += fv.speed * 1.1 * simDt;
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
      const s = fv.baseScale;
      fv.sprite.setPosition(fv.x, fv.y);
      fv.sprite.setRotation(fv.angle);
      fv.sprite.setScale(s * (1 + fv.popScale), s * (1 - fv.popScale * 0.55));
      if (fv.mudOverlay) {
        fv.mudOverlay.setPosition(fv.x, fv.y);
        fv.mudOverlay.setRotation(fv.angle);
        fv.mudOverlay.setScale(s * (1 + fv.popScale), s * (1 - fv.popScale * 0.55));
      }
      fv.hitZone.setPosition(fv.x, fv.y);

      fv.headlight
        .setPosition(fv.x + Math.cos(fv.angle) * 22, fv.y + Math.sin(fv.angle) * 22)
        .setRotation(fv.angle)
        .setAlpha(lightsOn ? (fv.stage === 'servicing' ? 0.25 : 0.65) : 0);
    }
  }

  private updatePedestrians(simDt: number): void {
    const walkSpeed = 54;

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
        ped.sprite.setScale(0.56 + Math.sin(ped.bobPhase) * 0.02);

        if (ped.pauseTimer <= 0) {
          if (this.state.started) {
            const payout = getPedestrianShopPayout(this.state, ped.destination);
            addCash(this.state, payout);
            const label = ped.destination === 'market' ? 'Market' : 'Kafe';
            const color = ped.destination === 'market' ? '#f87171' : '#fbbf24';
            this.spawnFloatingText(ped.x, ped.y - 20, `+${formatTL(payout)} ${label}`, color);
            this.bus.emit('facility:serviceComplete', { facility: ped.destination, amount: payout });
            this.bus.emit('state:changed');
          }

          ped.stage = 'returning';
          ped.waypoints = [
            { x: ped.sourceX, y: WALKWAY_Y },
            { x: ped.sourceX, y: ped.sourceY },
          ];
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
      if (dist <= 3) {
        ped.x = target.x;
        ped.y = target.y;
        ped.waypointIdx += 1;
        if (ped.waypointIdx >= ped.waypoints.length) {
          if (ped.stage === 'to_shop') {
            ped.stage = 'shopping';
            ped.sprite.setRotation(-Math.PI / 2);
          } else {
            // Returning: disappear cleanly if back at car, or fade out gently if car already left
            ped.sprite.destroy();
            this.pedestrians.splice(i, 1);
            continue;
          }
        } else if (ped.stage === 'returning') {
          const carStillHere = this.vehicles.some(
            (v) => v.id === ped.sourceVehicleId && v.stage === 'fueling'
          );
          if (!carStillHere) {
            ped.stage = 'fading';
          }
        }
      } else {
        const step = Math.min(dist, walkSpeed * simDt);
        ped.x += (dx / dist) * step;
        ped.y += (dy / dist) * step;
        ped.sprite.setRotation(Math.atan2(dy, dx));
        ped.bobPhase += simDt * 12;
        ped.sprite.setScale(0.56 + Math.sin(ped.bobPhase) * 0.035);
      }

      ped.sprite.setPosition(ped.x, ped.y);
    }
  }

  private updateTanker(simDt: number, lightsOn: boolean): void {
    const t = this.tanker;
    if (t.stage === 'idle') return;

    if (t.stage === 'arriving') {
      t.dist += 108 * simDt;
      const pose = samplePathAtDistance(t.path, t.dist);
      t.x = pose.x;
      t.y = pose.y;
      t.angle = pose.angle;

      if (t.dist >= t.path.totalLength) {
        t.stage = 'refilling';
        t.angle = -Math.PI / 2;
        this.state.tankerStage = 'refilling';
        this.bus.emit('hud:tick');
      }
    } else if (t.stage === 'refilling') {
      t.refillElapsed += simDt;
      const progress = Math.min(1, t.refillElapsed / t.refillDuration);
      const maxCap = getMaxFuelCapacity(this.state);

      for (const ft of FUEL_TYPE_LIST) {
        const planned = t.deliveries[ft] ?? 0;
        if (planned <= 0) continue;
        const desired = planned * progress;
        const chunk = Math.max(0, desired - t.deliveredByFuel[ft]);
        if (chunk > 0) {
          t.deliveredByFuel[ft] += chunk;
          this.state.fuels[ft] = Math.min(maxCap, this.state.fuels[ft] + chunk);
        }
        if (Math.random() < 0.14) {
          this.burstParticles(TANK_HATCH_X + 6, TANK_HATCH_YS[ft], 'p_spark', 1);
        }
      }

      if (t.refillElapsed >= t.refillDuration) {
        t.stage = 'leaving';
        t.path = this.tankerExitPath;
        t.dist = 0;
        this.state.tankerStage = 'leaving';
        this.state.stats.tankersCalled += 1;
        this.spawnFloatingText(
          TANKER_LANE_X - 24,
          TANKER_STOP_Y - 46,
          `+${Math.round(t.litersToDeliver)} L DOLDU`,
          '#38bdf8',
          { originX: 0, pill: true, pillColor: 0x38bdf8 }
        );
        this.bus.emit('tanker:refillComplete', { target: t.target, liters: t.litersToDeliver });
      }
    } else if (t.stage === 'leaving') {
      t.dist += 116 * simDt;
      const pose = samplePathAtDistance(t.path, t.dist);
      t.x = pose.x;
      t.y = pose.y;
      t.angle = pose.angle;

      if (t.dist >= t.path.totalLength) {
        t.stage = 'idle';
        t.sprite.setVisible(false);
        t.headlight.setVisible(false);
        this.state.tankerActive = false;
        this.state.tankerStage = 'idle';
        this.bus.emit('state:changed');
        return;
      }
    }

    t.sprite.setPosition(t.x, t.y).setRotation(t.angle);
    t.headlight
      .setPosition(t.x + Math.cos(t.angle) * 44, t.y + Math.sin(t.angle) * 44)
      .setRotation(t.angle)
      .setAlpha(lightsOn ? 0.72 : 0);
  }

  private updateAttendants(simDt: number): void {
    const resting = this.state.staffOps.restingSec > 0;
    const fatigue = this.state.staffOps.fatigue;
    const eff = getStaffEfficiencyMultiplier(this.state);
    const reduceMotion = this.isReduceMotion();

    if (this.staffRestBanner) {
      this.staffRestBanner.setVisible(resting && this.attendants.length > 0);
    }

    if (resting) {
      for (const att of this.attendants) {
        att.assignedBay = null;
        const restX = 68 + att.index * 22;
        const restY = WALKWAY_Y + 3;
        const dx = restX - att.sprite.x;
        const dy = restY - att.sprite.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 2) {
          const step = Math.min(dist, 64 * simDt);
          att.sprite.x += (dx / dist) * step;
          att.sprite.y += (dy / dist) * step;
          att.sprite.setRotation(Math.atan2(dy, dx));
        } else {
          att.sprite.setRotation(Math.PI / 2);
        }
        att.sprite.setScale(0.62);
      }
      return;
    }

    const busyFuelingBays = new Set<number>(
      this.vehicles.filter((v) => v.stage === 'fueling').map((v) => v.bayIndex)
    );

    const claimedBays = new Set<number>();
    for (const att of this.attendants) {
      if (att.assignedBay !== null && !busyFuelingBays.has(att.assignedBay)) {
        att.assignedBay = null;
      }
      if (att.assignedBay !== null) {
        claimedBays.add(att.assignedBay);
      }
    }

    for (const att of this.attendants) {
      if (att.assignedBay !== null) continue;
      for (const bayIdx of busyFuelingBays) {
        if (!claimedBays.has(bayIdx)) {
          att.assignedBay = bayIdx;
          claimedBays.add(bayIdx);
          break;
        }
      }
    }

    const fatigueSpeedFactor = fatigue > 75 ? 0.78 : 1.0;
    const moveSpeed = Math.max(46, Math.min(145, 92 * eff * fatigueSpeedFactor));

    for (const att of this.attendants) {
      let tx = att.homeX;
      let ty = att.homeY;
      if (att.assignedBay !== null) {
        const bay = PUMP_BAYS[att.assignedBay];
        tx = bay.pumpX + 16;
        ty = bay.pumpY + 18;
      }
      const dx = tx - att.sprite.x;
      const dy = ty - att.sprite.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const step = Math.min(dist, moveSpeed * simDt);
        att.sprite.x += (dx / dist) * step;
        att.sprite.y += (dy / dist) * step;
        att.sprite.setRotation(Math.atan2(dy, dx));
        if (!reduceMotion) {
          att.bobPhase += simDt * 12 * (moveSpeed / 92);
          att.sprite.setScale(0.62 + Math.sin(att.bobPhase) * 0.04);
        } else {
          att.sprite.setScale(0.62);
        }
      } else {
        att.sprite.setScale(0.62);
      }
    }
  }

  private updateBreakdowns(simDt: number): void {
    if (!this.state.started) return;

    if (this.state.stats.carsServed >= 3) {
      this.breakdownTimer -= simDt;
      if (this.breakdownTimer <= 0) {
        const candidates = this.pumps.filter((p) => p.unlocked && !p.broken && p.reservedVehicleId === null);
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
        this.breakdownTimer = 46 + Math.random() * 28;
      }
    }

    const reduceMotion = this.isReduceMotion();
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

      if (this.state.staff.manager > 0 && p.brokenSinceSec > 3.5) {
        p.repairProgress += (0.12 + this.state.staff.manager * 0.05) * simDt;
        if (p.repairProgress >= 1) {
          this.finishPumpRepair(p, false);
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

      if (this.state.staff.manager > 0 && sp.ageSec >= 6.0) {
        this.cleanOilSpill(sp, true);
      }
    }
  }

  private spawnOilSpill(): void {
    if (this.spills.length >= 2) return;
    const freeSpots = OIL_SPILL_CANDIDATES.filter((cand) =>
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

    hitZone.on('pointerdown', () => this.cleanOilSpill(entity, false));
    this.spills.push(entity);
  }

  private cleanOilSpill(spill: OilSpillEntity, byManager: boolean): void {
    const idx = this.spills.indexOf(spill);
    if (idx === -1) return;
    this.spills.splice(idx, 1);

    spill.sprite.destroy();
    spill.ring.destroy();
    spill.hitZone.destroy();

    if (!byManager) {
      soundEngine.unlock();
    }
    if (!this.state.started) return;

    const isBattery = this.state.settings.quality === 'battery';
    this.state.stats.spillsCleaned += 1;
    const bonus = getSpillCleanBonus(this.state);
    addCash(this.state, bonus);
    adjustStarRating(this.state, 0.08);
    soundEngine.playCleanSparkle();
    if (!byManager) {
      soundEngine.triggerHaptic(14);
    }
    this.burstParticles(spill.x, spill.y, 'p_spark', isBattery ? 5 : byManager ? 7 : 12);
    this.spawnFloatingText(
      spill.x,
      spill.y - 24,
      byManager ? `MÜDÜR TEMİZ +${formatTL(bonus)}` : `TEMİZ +${formatTL(bonus)}`,
      '#4ade80'
    );
    this.handleContractResult(
      recordContractProgress(this.state, 'special', 1),
      spill.x,
      spill.y - 24
    );
    this.bus.emit('spill:cleaned', { amount: bonus });
    this.bus.emit('state:changed');
  }

  private updateDynamicOverlayArt(simDt: number, nightFactor: number, isRain: boolean): void {
    const g = this.dynamicGfx;
    g.clear();

    // 1. Active fuel hoses from pump nozzle to fueling cars (color-coded by FuelType)
    for (const car of this.vehicles) {
      if (car.stage !== 'fueling') continue;
      const bay = PUMP_BAYS[car.bayIndex];
      const startX = bay.pumpX + 8;
      const startY = bay.pumpY - 2;
      const endX = car.x - 12;
      const endY = car.y + 4;
      const midX = (startX + endX) / 2;
      const midY = (startY + endY) / 2 + 12;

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
        const hatchY = TANK_HATCH_YS[ft];
        g.lineStyle(5.5, 0x0f172a, 1);
        g.beginPath();
        g.moveTo(this.tanker.x - 14, this.tanker.y);
        g.lineTo(TANK_HATCH_X, hatchY);
        g.strokePath();

        g.lineStyle(2.6, FUEL_TYPES[ft].hex, pulseAlpha);
        g.beginPath();
        g.moveTo(this.tanker.x - 14, this.tanker.y);
        g.lineTo(TANK_HATCH_X, hatchY);
        g.strokePath();
      }
    }

    // 3. Active facility vehicle service indicators (Tire wrench dot & EV energy arc)
    for (const fv of this.facilityVehicles) {
      if (fv.stage !== 'servicing') continue;
      if (fv.facility === 'tireService') {
        const pulse = 5 + Math.sin(this.clockSec * 9) * 2.2;
        g.fillStyle(0xf59e0b, 0.85);
        g.fillCircle(fv.x + 16, fv.y - 10, pulse);
        g.lineStyle(1.6, 0xfef3c7, 0.95);
        g.strokeCircle(fv.x + 16, fv.y - 10, pulse + 1);
      } else if (fv.facility === 'evCharger') {
        const pulse = 0.55 + Math.sin(this.clockSec * 11) * 0.38;
        const pedX = fv.x;
        const pedY = FACILITY_PLOTS[3].bounds.y + FACILITY_PLOTS[3].bounds.h - 2;
        g.lineStyle(4, 0x083344, 0.9);
        g.beginPath();
        g.moveTo(pedX, pedY);
        g.lineTo(fv.x, fv.y - 14);
        g.strokePath();
        g.lineStyle(2, 0x22d3ee, pulse);
        g.beginPath();
        g.moveTo(pedX, pedY);
        g.lineTo(fv.x + Math.sin(this.clockSec * 18) * 2.5, (pedY + fv.y - 14) / 2);
        g.lineTo(fv.x, fv.y - 14);
        g.strokePath();
      }
    }

    // 4. Car Wash animated rotating brushes & rising foam bubbles
    const cwGfx = this.carWashBrushGfx;
    cwGfx.clear();
    if (this.state.facilities.carWash > 0) {
      const plot = FACILITY_PLOTS[1];
      const scrubbing = this.facilityVehicles.some(
        (fv) => fv.facility === 'carWash' && fv.stage === 'servicing'
      );
      const speed = scrubbing ? 11 : 6;
      const amp = scrubbing ? 7 : 4.5;
      const spin = Math.sin(this.clockSec * speed) * amp;
      cwGfx.fillStyle(0x38bdf8, scrubbing ? 0.72 : 0.52);
      cwGfx.fillCircle(plot.x - 19, plot.y - 2 + spin * 0.35, 10.5);
      cwGfx.fillCircle(plot.x + 19, plot.y - 2 - spin * 0.35, 10.5);
      cwGfx.lineStyle(2, 0xe0f2fe, 0.78);
      cwGfx.strokeCircle(plot.x - 19, plot.y - 2 + spin * 0.35, 10.5);
      cwGfx.strokeCircle(plot.x + 19, plot.y - 2 - spin * 0.35, 10.5);

      this.foamTimer -= simDt;
      if (this.foamTimer <= 0 && this.state.settings.quality !== 'battery') {
        this.burstParticles(plot.x + (Math.random() - 0.5) * 44, plot.y + 4, 'p_foam', 1);
        this.foamTimer = scrubbing ? 0.25 : 0.52;
      }
    }

    // 5. Overdrive subtle warm golden canopy rim highlight on dedicated overlay above canopy (depth 25.5)
    const odGfx = this.overdriveGfx;
    if (this.state.overdriveTimerSec > 0) {
      const reduceMotion = this.isReduceMotion();
      const pulse = reduceMotion ? 0.65 : 0.58 + Math.sin(this.clockSec * 8) * 0.16;
      const lx = CANOPY_RECT.x - 5;
      const ty = CANOPY_RECT.y - 11;
      odGfx.setVisible(true);
      odGfx.clear();
      odGfx.lineStyle(3, 0xd97706, pulse);
      odGfx.strokeRoundedRect(lx, ty, CANOPY_RECT.w + 10, CANOPY_RECT.h + 16, 11);

      if (!reduceMotion && this.state.settings.quality !== 'battery') {
        this.overdriveSparkTimer -= simDt;
        if (this.overdriveSparkTimer <= 0) {
          this.burstParticles(
            CANOPY_RECT.x + 24 + Math.random() * (CANOPY_RECT.w - 48),
            CANOPY_RECT.y + 12,
            'p_spark',
            1
          );
          this.overdriveSparkTimer = 0.28;
        }
      }
    } else if (odGfx.visible) {
      odGfx.clear();
      odGfx.setVisible(false);
    }

    // 6. Natural wet asphalt rain sheen (no neon reflections)
    this.updateWetReflections(nightFactor, isRain);

    // 7. Practical Nighttime Station Lighting (completely OFF during clear daylight!)
    const lampStrength = nightFactor > 0.05 ? nightFactor : isRain ? 0.12 : 0;
    for (const p of this.pumps) {
      p.downlight.setAlpha(p.unlocked ? lampStrength * 0.68 : 0);
    }
    this.totemGlow.setAlpha(lampStrength * 0.42);
    const ledLvl = this.state.staff.ledSign;
    this.ledGlow.setAlpha(ledLvl > 0 ? lampStrength * 0.46 : 0);

    for (const vis of this.facilities.values()) {
      vis.glow.setAlpha(vis.unlocked ? lampStrength * 0.5 : 0);
    }
  }

  private updateWetReflections(nightFactor: number, isRain: boolean): void {
    const rg = this.reflectionGfx;
    const active = isRain && this.state.settings.quality !== 'battery';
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
    const sheenColor = nightFactor > 0.35 ? 0xfff4d6 : 0xe2e8f0;
    const sheenAlpha = nightFactor > 0.35 ? 0.12 : 0.14;
    const puddles: [number, number, number, number][] = [
      [180, 260, 44, 14],
      [420, 310, 52, 16],
      [610, 250, 38, 12],
      [270, 528, 64, 14],
      [560, 562, 58, 13],
    ];
    rg.fillStyle(sheenColor, sheenAlpha);
    for (const [px, py, pw, ph] of puddles) {
      rg.fillEllipse(px, py, pw, ph);
    }
  }

  private updateAtmosphereAndRain(dt: number, nightFactor: number, isRain: boolean): void {
    const h = this.state.dayTimeHours;
    const biome = getBiomeByIndex(this.renderedBiomeIndex >= 0 ? this.renderedBiomeIndex : this.state.branchIndex);

    if (h >= 17.5 && h < 19.6) {
      // Natural warm golden-hour sunset transitioning into twilight
      const t = (h - 17.5) / 2.1;
      const sunsetAlpha = Math.sin(t * Math.PI) * 0.22;
      const duskAlpha = Math.max(0, (t - 0.55) / 0.45) * 0.42;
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
      const nightAlpha = Math.max(0, 1 - t * 1.45) * 0.64;
      const sunriseAlpha = Math.sin(t * Math.PI) * 0.18;
      if (nightAlpha > sunriseAlpha) {
        this.ambientOverlay.setVisible(true).setFillStyle(biome.nightTintHex, nightAlpha);
      } else if (sunriseAlpha > 0.005) {
        this.ambientOverlay.setVisible(true).setFillStyle(biome.sunsetTintHex, sunriseAlpha);
      } else {
        this.ambientOverlay.setVisible(false);
      }
    } else if (nightFactor > 0.01) {
      // Real deep nighttime darkness (practical warm lights & headlights shine cleanly at depth 28.5-29)
      this.ambientOverlay.setVisible(true).setFillStyle(biome.nightTintHex, nightFactor * 0.64);
    } else if (isRain) {
      // Overcast daytime rain cloud cover
      this.ambientOverlay.setVisible(true).setFillStyle(0x334155, 0.18);
    } else {
      // Pure bright sunlit daylight
      this.ambientOverlay.setVisible(false);
    }

    const rg = this.rainGfx;
    rg.clear();
    if (!isRain) return;

    const activeCount =
      this.state.settings.quality === 'high'
        ? this.rainDrops.length
        : this.state.settings.quality === 'balanced'
          ? 52
          : 24;

    rg.lineStyle(1.4, 0xbae6fd, 0.42);
    rg.beginPath();
    for (let i = 0; i < activeCount; i++) {
      const drop = this.rainDrops[i];
      drop.x -= drop.speed * 0.22 * dt;
      drop.y += drop.speed * dt;
      if (drop.y > WORLD_H + 120 || drop.x < -220) {
        drop.x = -100 + Math.random() * (WORLD_W + 320);
        drop.y = -120 - Math.random() * 60;
      }
      rg.moveTo(drop.x, drop.y);
      rg.lineTo(drop.x - drop.len * 0.22, drop.y + drop.len);
    }
    rg.strokePath();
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
    const originX = options?.originX ?? 0.5;
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: options?.fontSize ?? '14px',
        fontStyle: '800',
        color,
        stroke: '#070d19',
        strokeThickness: options?.pill ? 2.5 : 4,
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
    if (!cam || cam.width <= 0 || cam.height <= 0) return;
    if (this.isReduceMotion() || this.trauma <= 0.001) {
      this.trauma = 0;
      cam.centerOn(WORLD_W / 2, WORLD_H / 2);
      return;
    }
    this.trauma = Math.max(0, this.trauma - 2.1 * dt);
    const mag = this.trauma * this.trauma * 7;
    const ox = Math.sin(this.clockSec * 47) * mag;
    const oy = Math.cos(this.clockSec * 53) * mag;
    cam.centerOn(WORLD_W / 2 + ox, WORLD_H / 2 + oy);
  }

  /**
   * Read-only diagnostic summary for automated playtesting verification.
   */
  public getDebugSnapshot() {
    return {
      activeVehicles: this.vehicles.length,
      fuelingVehicles: this.vehicles.filter((v) => v.stage === 'fueling').length,
      ambientCars: this.ambientCars.length,
      unlockedPumps: this.pumps.filter((p) => p.unlocked).length,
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
    };
  }
}
