import Phaser from 'phaser';
import { generateFacilityTextures } from '../assets/facilityTextures';
import { generateStationTextures } from '../assets/textureGenerator';
import { soundEngine } from '../core/audio';
import { DYNAMIC_EVENTS, PRICING_POLICIES, VEHICLE_SPECS } from '../core/config';
import {
  addCash,
  getBaseFillRatePerSec,
  getFuelRevenueForVehicle,
  getMaxFuelCapacity,
  getRepairBonus,
  getSpawnIntervalSec,
  getTapFillBoost,
  getTapTipAmount,
  pickVehicleKind,
  registerComboTap,
} from '../core/economy';
import type { EventBus } from '../core/eventBus';
import { formatPriceDecimal, formatTL } from '../core/format';
import type { FacilityId, RuntimeGameState, VehicleKind } from '../core/types';
import {
  CANOPY_RECT,
  ENTRY_X,
  EXIT_X,
  FACILITY_PLOTS,
  FORECOURT_BOUNDS,
  HIGHWAY_BOTTOM_Y,
  HIGHWAY_EAST_Y,
  HIGHWAY_MEDIAN_Y,
  HIGHWAY_TOP_Y,
  HIGHWAY_WEST_Y,
  LED_SIGN_POS,
  LOWER_ROAD_Y,
  PUMP_BAYS,
  TANKER_LANE_X,
  TANKER_STOP_Y,
  TANK_HATCH_X,
  TANK_HATCH_Y,
  TOTEM_POS,
  UPPER_EXIT_Y,
  WORLD_H,
  WORLD_W,
  getBayEntryPath,
  getBayExitPath,
  getTankerEntryPath,
  getTankerExitPath,
  samplePathAtDistance,
  type SampledPath,
} from './layout';

interface PumpEntity {
  index: number;
  sprite: Phaser.GameObjects.Image;
  hitZone: Phaser.GameObjects.Zone;
  repairBadge: Phaser.GameObjects.Image;
  repairBarBg: Phaser.GameObjects.Rectangle;
  repairBarFill: Phaser.GameObjects.Rectangle;
  downlight: Phaser.GameObjects.Image;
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
  bayIndex: number;
  stage: 'entering' | 'fueling' | 'exiting';
  path: SampledPath;
  dist: number;
  speed: number;
  waitTimer: number;
  fuelNeeded: number;
  fuelProgress: number; // 0..1
  sprite: Phaser.GameObjects.Image;
  headlight: Phaser.GameObjects.Image;
  barBg: Phaser.GameObjects.Rectangle;
  barFill: Phaser.GameObjects.Rectangle;
  hitZone: Phaser.GameObjects.Zone;
  x: number;
  y: number;
  angle: number;
  popScale: number;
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

export class StationScene extends Phaser.Scene {
  private state!: RuntimeGameState;
  private bus!: EventBus;

  private pumps: PumpEntity[] = [];
  private bayEntryPaths: SampledPath[] = [];
  private bayExitPaths: SampledPath[] = [];
  private vehicles: CustomerVehicle[] = [];
  private ambientCars: AmbientCar[] = [];
  private attendants: AttendantEntity[] = [];
  private facilities = new Map<FacilityId, FacilityVisual>();
  private particles: FloatingParticle[] = [];
  private rainDrops: RainDrop[] = [];

  private tanker!: TankerEntity;
  private tankerEntryPath!: SampledPath;
  private tankerExitPath!: SampledPath;

  private dynamicGfx!: Phaser.GameObjects.Graphics;
  private rainGfx!: Phaser.GameObjects.Graphics;
  private ambientOverlay!: Phaser.GameObjects.Rectangle;
  private solarGroup!: Phaser.GameObjects.Container;
  private canopyTitleText!: Phaser.GameObjects.Text;
  private totemPriceText!: Phaser.GameObjects.Text;
  private totemPolicyText!: Phaser.GameObjects.Text;
  private totemGlow!: Phaser.GameObjects.Image;
  private ledBillboardGfx!: Phaser.GameObjects.Graphics;
  private ledBillboardText!: Phaser.GameObjects.Text;
  private ledGlow!: Phaser.GameObjects.Image;
  private lowFuelBanner!: Phaser.GameObjects.Container;
  private carWashBrushGfx!: Phaser.GameObjects.Graphics;

  private nextVehicleId = 1;
  private spawnTimer = 1.4;
  private ambientSpawnTimer = 0.8;
  private breakdownTimer = 42;
  private foamTimer = 0;
  private clockSec = 0;
  private trauma = 0;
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
    this.ambientCars = [];
    this.attendants = [];
    this.facilities.clear();
    this.particles = [];
    this.rainDrops = [];
    this.unsubscribers = [];

    generateStationTextures(this);
    generateFacilityTextures(this);

    this.bayEntryPaths = PUMP_BAYS.map((b) => getBayEntryPath(b.index));
    this.bayExitPaths = PUMP_BAYS.map((b) => getBayExitPath(b.index));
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
    this.syncAllVisualsFromState(false);

    this.applyCameraFit(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);

    this.unsubscribers.push(
      this.bus.on('station:nameChanged', (name) => {
        if (this.canopyTitleText) this.canopyTitleText.setText(name.toUpperCase());
      }),
      this.bus.on('policy:changed', () => {
        this.updateTotemSign();
      }),
      this.bus.on('upgrade:bought', (ev) => {
        this.syncAllVisualsFromState(true, ev.category === 'facility' ? (ev.id as FacilityId) : undefined);
      }),
      this.bus.on('tanker:dispatch', ({ liters }) => {
        this.startTankerDelivery(liters);
      }),
      this.bus.on('game:started', () => {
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
      for (const unsub of this.unsubscribers) unsub();
      this.unsubscribers = [];
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.applyCameraFit(gameSize.width, gameSize.height);
  }

  private applyCameraFit(viewW: number, viewH: number): void {
    const cam = this.cameras.main;
    if (!cam || viewW <= 0 || viewH <= 0) return;
    const zoom = Math.min(viewW / WORLD_W, viewH / WORLD_H);
    cam.setZoom(zoom);
    cam.centerOn(WORLD_W / 2, WORLD_H / 2);
  }

  private drawWorldBase(): void {
    // Bake extended static ground + asphalt + highway into ONE single GPU texture (zero per-frame geometry cost!)
    const PAD_X = 360;
    const PAD_Y = 220;
    const texW = WORLD_W + PAD_X * 2;
    const texH = WORLD_H + PAD_Y * 2;

    if (!this.textures.exists('world_ground_baked')) {
      const cTex = this.textures.createCanvas('world_ground_baked', texW, texH);
      if (cTex) {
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

        // Manicured dark-emerald landscaping base
        ctx.fillStyle = '#11241c';
        ctx.fillRect(0, 0, texW, texH);
        ctx.fillStyle = '#152c22';
        for (let x = 0; x < texW; x += 64) {
          ctx.fillRect(x, 0, 32, texH);
        }

        // Station concrete perimeter curb
        ctx.fillStyle = '#334155';
        rrect(ox + FORECOURT_BOUNDS.x - 4, oy + 52, FORECOURT_BOUNDS.w + 8, 450, 16);
        ctx.fill();

        // Forecourt asphalt
        ctx.fillStyle = '#212c3c';
        rrect(ox + FORECOURT_BOUNDS.x, oy + FORECOURT_BOUNDS.y, FORECOURT_BOUNDS.w, FORECOURT_BOUNDS.h, 12);
        ctx.fill();

        // Upper facility plaza paving
        ctx.fillStyle = '#1a2433';
        rrect(ox + 20, oy + 54, 760, 146, 12);
        ctx.fill();

        // Pedestrian sidewalk strip
        ctx.fillStyle = '#303e52';
        ctx.fillRect(ox + 22, oy + 188, 756, 22);
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox + 22, oy + 210);
        ctx.lineTo(ox + 778, oy + 210);
        ctx.stroke();

        // Underground fuel tank pad (left side)
        ctx.fillStyle = '#192330';
        rrect(ox + 22, oy + 280, 86, 134, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Underground tank hatches
        for (const hy of [316, 346, 376]) {
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(ox + TANK_HATCH_X, oy + hy, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(ox + TANK_HATCH_X, oy + hy, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Forecourt lane guidance lines
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox + ENTRY_X, oy + LOWER_ROAD_Y);
        ctx.lineTo(ox + 590, oy + LOWER_ROAD_Y);
        ctx.moveTo(ox + TANKER_LANE_X, oy + UPPER_EXIT_Y);
        ctx.lineTo(ox + EXIT_X, oy + UPPER_EXIT_Y);
        ctx.stroke();

        // 4 Pump bay parking boxes + subtle painted bay numbers
        for (const bay of PUMP_BAYS) {
          ctx.fillStyle = 'rgba(40, 53, 72, 0.72)';
          rrect(ox + bay.laneX - 20, oy + bay.stopY - 48, 40, 96, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(245, 184, 65, 0.36)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
          ctx.font = '800 16px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(bay.index + 1), ox + bay.laneX, oy + bay.stopY + 34);
        }

        // Entry & exit curb divider
        ctx.fillStyle = '#142921';
        rrect(ox + 160, oy + 478, 488, 22, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Entry & Exit arrows
        const drawArrow = (ax: number, ay: number, dirY: number, color: string) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(ax, ay + dirY * 10);
          ctx.lineTo(ax - 8, ay - dirY * 6);
          ctx.lineTo(ax + 8, ay - dirY * 6);
          ctx.closePath();
          ctx.fill();
        };
        drawArrow(ox + ENTRY_X, oy + 482, -1, 'rgba(56, 189, 248, 0.78)');
        drawArrow(ox + EXIT_X, oy + 482, 1, 'rgba(34, 197, 94, 0.78)');

        // Dual-lane highway
        ctx.fillStyle = '#161f2d';
        ctx.fillRect(0, oy + HIGHWAY_TOP_Y, texW, HIGHWAY_BOTTOM_Y - HIGHWAY_TOP_Y);
        ctx.fillStyle = 'rgba(71, 85, 105, 0.85)';
        ctx.fillRect(0, oy + HIGHWAY_TOP_Y, texW, 3);
        ctx.fillRect(0, oy + HIGHWAY_BOTTOM_Y - 3, texW, 3);

        // Center gold median dashes
        ctx.fillStyle = 'rgba(245, 184, 65, 0.8)';
        for (let x = 16; x < texW; x += 48) {
          ctx.fillRect(x, oy + HIGHWAY_MEDIAN_Y - 2, 26, 4);
        }

        // Lane dashes
        ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
        for (let x = 20; x < texW; x += 64) {
          ctx.fillRect(x, oy + HIGHWAY_EAST_Y - 1, 20, 2);
          ctx.fillRect(x, oy + HIGHWAY_WEST_Y - 1, 20, 2);
        }

        cTex.refresh();
      }
    }

    this.add.image(WORLD_W / 2, WORLD_H / 2, 'world_ground_baked').setDepth(0);

    // Decorative corner greenery (kept strictly outside all vehicle paths)
    const treeCoords: [number, number][] = [
      [16, 480],
      [212, 488],
      [330, 488],
      [472, 488],
      [590, 488],
      [784, 416],
      [784, 244],
    ];
    for (const [tx, ty] of treeCoords) {
      this.add.image(tx, ty, 'tree_round').setScale(0.54).setDepth(16);
    }
  }

  private createFacilities(): void {
    for (const plot of FACILITY_PLOTS) {
      const sprite = this.add
        .image(plot.x, plot.y, 'fac_locked')
        .setScale(0.5)
        .setDepth(6);

      const glow = this.add
        .image(plot.x, plot.y + 42, 'p_glow')
        .setScale(1.3, 0.7)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(7);

      const levelBadgeBg = this.add
        .rectangle(plot.x, plot.y - 56, 108, 17, 0x0b1426, 0.9)
        .setStrokeStyle(1, 0xf5b841, 0.5)
        .setDepth(8);

      const levelText = this.add
        .text(plot.x, plot.y - 56, plot.label, {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '10px',
          fontStyle: '700',
          color: '#cbd5e1',
        })
        .setOrigin(0.5)
        .setDepth(9);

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
        .setScale(1.45)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(4);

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

    // Architectural Skylight Canopy Frame (drawn above vehicles at depth 24, open center so cars stay 100% readable!)
    const canopyGfx = this.add.graphics().setDepth(24);
    const { x, y, w, h } = CANOPY_RECT;

    // Subtle skylight tint pane
    canopyGfx.fillStyle(0x0f172a, 0.16);
    canopyGfx.fillRoundedRect(x, y, w, h, 12);

    // Sleek overhead crimson-gold fascia frame (top & bottom beams + slim side edges)
    canopyGfx.fillStyle(0xdc2626, 0.96);
    canopyGfx.fillRoundedRect(x - 4, y - 10, w + 8, 22, 8); // Top fascia header
    canopyGfx.fillRoundedRect(x - 4, y + h - 8, w + 8, 12, 5); // Bottom slim edge
    canopyGfx.fillRect(x - 4, y + 6, 8, h - 10);
    canopyGfx.fillRect(x + w - 4, y + 6, 8, h - 10);

    // Metallic gold racing trim along fascia
    canopyGfx.fillStyle(0xf5b841, 1);
    canopyGfx.fillRect(x, y + 8, w, 3.5);
    canopyGfx.fillRect(x, y + h - 9, w, 2.5);

    // Cross skylight ribs aligned over pump islands (never blocking cars!)
    canopyGfx.lineStyle(2, 0x94a3b8, 0.35);
    for (const bay of PUMP_BAYS) {
      canopyGfx.beginPath();
      canopyGfx.moveTo(bay.pumpX, y + 12);
      canopyGfx.lineTo(bay.pumpX, y + h - 9);
      canopyGfx.strokePath();
    }

    // Station Brand Name on Canopy Top Fascia
    this.canopyTitleText = this.add
      .text(x + w / 2, y + 1, this.state.stationName.toUpperCase(), {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: '800',
        color: '#ffffff',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5)
      .setDepth(25);

    // Solar Roof Panels Container (mounted neatly on top canopy edge)
    this.solarGroup = this.add.container(0, 0).setDepth(26);

    // Low Fuel Alert Banner (hidden unless tank runs out)
    this.lowFuelBanner = this.add.container(x + w / 2, y + h / 2).setDepth(35).setVisible(false);
    const lfBg = this.add
      .rectangle(0, 0, 240, 34, 0x7f1d1d, 0.94)
      .setStrokeStyle(2, 0xf5b841, 0.9);
    const lfTxt = this.add
      .text(0, 0, 'YAKIT TÜKENDİ • TANKER ÇAĞIR', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: '800',
        color: '#fef3c7',
      })
      .setOrigin(0.5);
    this.lowFuelBanner.add([lfBg, lfTxt]);
  }

  private createRoadsideSigns(): void {
    // Left Illuminated Price Totem
    const g = this.add.graphics().setDepth(18);
    g.fillStyle(0x0b1426, 0.96);
    g.fillRoundedRect(TOTEM_POS.x - 44, TOTEM_POS.y - 20, 88, 40, 8);
    g.lineStyle(2, 0xdc2626, 1);
    g.strokeRoundedRect(TOTEM_POS.x - 44, TOTEM_POS.y - 20, 88, 40, 8);
    g.fillStyle(0xf5b841, 1);
    g.fillRect(TOTEM_POS.x - 42, TOTEM_POS.y - 20, 84, 5);

    this.totemGlow = this.add
      .image(TOTEM_POS.x, TOTEM_POS.y, 'p_glow')
      .setScale(1.1, 0.7)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.15)
      .setDepth(17);

    this.totemPolicyText = this.add
      .text(TOTEM_POS.x, TOTEM_POS.y - 7, 'DENGELİ', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '9px',
        fontStyle: '800',
        color: '#f5b841',
      })
      .setOrigin(0.5)
      .setDepth(19);

    this.totemPriceText = this.add
      .text(TOTEM_POS.x, TOTEM_POS.y + 8, '₺44,90', {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: '800',
        color: '#38bdf8',
      })
      .setOrigin(0.5)
      .setDepth(19);

    // Right LED Billboard
    this.ledGlow = this.add
      .image(LED_SIGN_POS.x, LED_SIGN_POS.y, 'p_glow')
      .setScale(1.15, 0.75)
      .setTint(0xef4444)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(17);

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
      .setDepth(19);

    const sprite = this.add
      .image(-200, HIGHWAY_EAST_Y, 'tanker_truck')
      .setScale(0.5)
      .setVisible(false)
      .setDepth(21);

    this.tanker = {
      sprite,
      headlight,
      stage: 'idle',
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
    // Dynamic fuel hoses, tanker transfer hose, EV charge arcs
    this.dynamicGfx = this.add.graphics().setDepth(22);

    // Day/Night ambient tint overlay (tightly sized, hidden in daylight to avoid GPU overdraw)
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
    // Seed 3 initial westbound cars so highway looks alive from frame 1
    for (let i = 0; i < 3; i++) {
      this.spawnAmbientCar(-1, 140 + i * 260);
    }
  }

  private spawnAmbientCar(dir: 1 | -1, startX?: number): void {
    const textures = ['car_sedan_0', 'car_sedan_1', 'car_sedan_2', 'car_sedan_3', 'car_suv_0', 'car_suv_1', 'car_minibus_0'];
    const key = textures[Math.floor(Math.random() * textures.length)];
    const y = dir === -1 ? HIGHWAY_WEST_Y : HIGHWAY_EAST_Y;
    const x = startX ?? (dir === -1 ? WORLD_W + 130 : -130);
    const speed = 125 + Math.random() * 70;

    // Prevent overlap with existing ambient cars on the same lane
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
      .setDepth(14);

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
          this.popObject(p.sprite, 0.5);
        }
      } else {
        p.unlocked = shouldBeUnlocked;
        p.sprite.setTexture(shouldBeUnlocked ? 'pump_active' : 'pump_locked');
      }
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
      vis.levelText.setText(lvl > 0 ? `${plot.label} • Sv.${lvl}` : plot.label);
      vis.levelText.setColor(lvl > 0 ? '#f8fafc' : '#64748b');
      vis.levelBadgeBg.setStrokeStyle(1, lvl > 0 ? 0xf5b841 : 0x475569, lvl > 0 ? 0.75 : 0.35);

      if (animateNew && justBoughtFacility === plot.id) {
        this.popObject(vis.sprite, 0.5);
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
      const py = CANOPY_RECT.y - 17;
      for (let i = 0; i < count; i++) {
        const px = startX + i * (panelW + gap);
        g.fillStyle(0x0c4a6e, 1);
        g.fillRoundedRect(px, py, panelW, 11, 2);
        g.lineStyle(1.2, 0x38bdf8, 0.9);
        g.strokeRoundedRect(px, py, panelW, 11, 2);
        // Solar cell dividers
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
    this.canopyTitleText.setText(this.state.stationName.toUpperCase());
    this.updateTotemSign();
    this.updateLedBillboard();
  }

  private updateTotemSign(): void {
    const policy = PRICING_POLICIES[this.state.pricingPolicy];
    this.totemPolicyText.setText(policy.label.toUpperCase());
    this.totemPriceText.setText(formatPriceDecimal(policy.totemPrice));
    const colorMap = { economic: '#22c55e', balanced: '#38bdf8', premium: '#f5b841' };
    this.totemPriceText.setColor(colorMap[this.state.pricingPolicy]);
  }

  private updateLedBillboard(): void {
    const lvl = this.state.staff.ledSign;
    const g = this.ledBillboardGfx;
    g.clear();
    const x = LED_SIGN_POS.x - 42;
    const y = LED_SIGN_POS.y - 20;
    g.fillStyle(lvl > 0 ? 0x160a1c : 0x0f172a, 0.95);
    g.fillRoundedRect(x, y, 84, 40, 8);
    g.lineStyle(2, lvl > 0 ? 0xf5b841 : 0x475569, lvl > 0 ? 1 : 0.6);
    g.strokeRoundedRect(x, y, 84, 40, 8);
    if (lvl > 0) {
      g.fillStyle(0xdc2626, 0.9);
      g.fillRoundedRect(x + 4, y + 4, 76, 32, 5);
      this.ledBillboardText.setText(`7/24 VIP\nLED Sv.${lvl}`);
      this.ledBillboardText.setColor('#fef08a');
    } else {
      this.ledBillboardText.setText('TABELA\nKAPALI');
      this.ledBillboardText.setColor('#64748b');
    }
  }

  private resetEntitiesForBranchChange(): void {
    for (const v of this.vehicles) {
      v.sprite.destroy();
      v.headlight.destroy();
      v.barBg.destroy();
      v.barFill.destroy();
      v.hitZone.destroy();
    }
    this.vehicles = [];

    for (const p of this.pumps) {
      p.broken = false;
      p.repairProgress = 0;
      p.reservedVehicleId = null;
      p.repairBadge.setVisible(false);
      p.repairBarBg.setVisible(false);
      p.repairBarFill.setVisible(false);
    }

    this.tanker.stage = 'idle';
    this.tanker.sprite.setVisible(false);
    this.tanker.headlight.setVisible(false);
    this.state.tankerActive = false;
    this.state.tankerStage = 'idle';
    this.spawnTimer = 1.1;

    this.syncAllVisualsFromState(false);
  }

  private startTankerDelivery(liters: number): void {
    if (this.tanker.stage !== 'idle') return;
    this.tanker.stage = 'arriving';
    this.tanker.path = this.tankerEntryPath;
    this.tanker.dist = 0;
    this.tanker.litersToDeliver = liters;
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

    // 1. If pump is broken -> Repair interaction!
    if (pump.broken) {
      pump.repairProgress = Math.min(1, pump.repairProgress + 0.36);
      soundEngine.playRepairTap();
      this.popObject(pump.repairBadge, 0.55);
      this.burstParticles(pump.sprite.x, pump.sprite.y - 16, 'p_spark', 6);
      if (pump.repairProgress >= 1) {
        this.finishPumpRepair(pump, true);
      }
      return;
    }

    // 2. If a vehicle is actively fueling at this bay -> Turbo Fill + Combo + Tip!
    const car = this.vehicles.find((v) => v.bayIndex === pump.index && v.stage === 'fueling');
    if (car) {
      this.tapFuelingVehicle(car);
    }
  }

  private tapFuelingVehicle(car: CustomerVehicle): void {
    if (!this.state.started || car.stage !== 'fueling') return;
    const combo = registerComboTap(this.state);
    const tip = getTapTipAmount(this.state, car.kind, combo);
    addCash(this.state, tip);

    const boost = getTapFillBoost(this.state);
    car.fuelProgress = Math.min(1, car.fuelProgress + boost);
    car.popScale = 0.14;

    soundEngine.playFuelTap(combo);
    this.burstParticles(car.x, car.y, 'p_spark', combo >= 4 ? 10 : 5);
    this.spawnFloatingText(
      car.x + (Math.random() - 0.5) * 20,
      car.y - 26,
      combo >= 2 ? `+${formatTL(tip)} x${combo}` : `+${formatTL(tip)}`,
      combo >= 4 ? '#fde047' : '#38bdf8'
    );
    this.bus.emit('hud:tick');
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
    soundEngine.playRepairDone();
    this.addTrauma(0.22);
    this.burstParticles(pump.sprite.x, pump.sprite.y, 'p_spark', 14);
    this.spawnFloatingText(
      pump.sprite.x,
      pump.sprite.y - 34,
      playerBonus ? `TAMİR +${formatTL(bonus)}` : `MÜDÜR TAMİR +${formatTL(bonus)}`,
      '#4ade80'
    );
    this.bus.emit('state:changed');
  }

  private spawnCustomerVehicle(initialDist = 0): void {
    // Only pick an unlocked, non-broken, empty bay
    const freeBays = this.pumps.filter((p) => p.unlocked && !p.broken && p.reservedVehicleId === null);
    if (freeBays.length === 0) return;
    if (this.state.fuel < 15) return;

    // Avoid spawning right on top of another entering car near the left entry gate
    const entranceBusy = this.vehicles.some((v) => v.stage === 'entering' && v.dist < 115);
    if (entranceBusy) return;

    const chosenBay = freeBays[Math.floor(Math.random() * freeBays.length)];
    const kind = pickVehicleKind(this.state);
    const spec = VEHICLE_SPECS[kind];
    const fuelNeeded = Math.round(spec.fuelMin + Math.random() * (spec.fuelMax - spec.fuelMin));

    const texKey = this.pickTextureForKind(kind);
    const path = this.bayEntryPaths[chosenBay.index];
    const startDist = Math.max(0, Math.min(path.totalLength * 0.5, initialDist));
    const startPose = samplePathAtDistance(path, startDist);

    const headlight = this.add
      .image(startPose.x, startPose.y, 'headlight_cone')
      .setOrigin(0, 0.5)
      .setScale(0.62, 0.52)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(19);

    const sprite = this.add
      .image(startPose.x, startPose.y, texKey)
      .setScale(0.49)
      .setRotation(startPose.angle)
      .setDepth(20);

    const barBg = this.add
      .rectangle(startPose.x, startPose.y - 34, 46, 7, 0x0b1426, 0.9)
      .setStrokeStyle(1, 0x475569, 0.9)
      .setVisible(false)
      .setDepth(27);

    const barFill = this.add
      .rectangle(startPose.x - 22, startPose.y - 34, 0, 5, kind === 'vip' ? 0xf5b841 : 0x22c55e, 1)
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(27);

    const hitZone = this.add
      .zone(startPose.x, startPose.y, 58, 58)
      .setInteractive({ useHandCursor: true })
      .setDepth(35);

    const id = this.nextVehicleId++;
    chosenBay.reservedVehicleId = id;

    const car: CustomerVehicle = {
      id,
      kind,
      bayIndex: chosenBay.index,
      stage: 'entering',
      path,
      dist: startDist,
      speed: spec.speed,
      waitTimer: 0,
      fuelNeeded,
      fuelProgress: 0,
      sprite,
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
      if (car.stage === 'fueling') {
        this.tapFuelingVehicle(car);
      }
    });

    this.vehicles.push(car);
  }

  private pickTextureForKind(kind: VehicleKind): string {
    if (kind === 'vip') return 'car_vip';
    if (kind === 'minibus') return `car_minibus_${Math.floor(Math.random() * 2)}`;
    if (kind === 'suv') return `car_suv_${Math.floor(Math.random() * 3)}`;
    return `car_sedan_${Math.floor(Math.random() * 4)}`;
  }

  private getNightFactor(): number {
    const h = this.state.dayTimeHours;
    if (h >= 20.5 || h < 5.2) return 1.0;
    if (h >= 17.5 && h < 20.5) return (h - 17.5) / 3.0;
    if (h >= 5.2 && h < 7.8) return 1.0 - (h - 5.2) / 2.6;
    return 0;
  }

  update(_time: number, rawDeltaMs: number): void {
    const dt = Math.min(0.1, rawDeltaMs / 1000);
    const simDt = dt * this.state.settings.gameSpeed;
    this.clockSec += dt;

    const nightFactor = this.getNightFactor();
    const isRain = this.state.activeWeather === 'rain';
    const lightsOn = nightFactor > 0.25 || isRain;

    this.updateAmbientTraffic(simDt, lightsOn);
    this.updateCustomerSpawning(simDt);
    this.updateCustomerVehicles(simDt, lightsOn);
    this.updateTanker(simDt, lightsOn);
    this.updateAttendants(simDt);
    this.updateBreakdowns(simDt);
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
        // Primarily opposite westbound traffic so it never interferes with station entrance
        const dir: 1 | -1 = Math.random() < 0.85 ? -1 : 1;
        // Only spawn eastbound pass-through if no customer/tanker is near highway
        const eastSafe =
          dir === -1 ||
          (!this.vehicles.some((v) => v.y > 495) && !(this.tanker.stage !== 'idle' && this.tanker.y > 495));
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
    // Even on Start Screen, let 1-2 background cars gently visit the station so it feels vividly alive!
    this.lowFuelBanner.setVisible(this.state.started && this.state.fuel < 15 && !this.state.tankerActive);

    this.spawnTimer -= simDt;
    if (this.spawnTimer <= 0) {
      this.spawnCustomerVehicle();
      const base = getSpawnIntervalSec(this.state);
      this.spawnTimer = this.state.started ? base * (0.75 + Math.random() * 0.5) : 3.5;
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
          car.barBg.setVisible(true);
          car.barFill.setVisible(true);
        }
      } else if (car.stage === 'fueling') {
        const hasFuel = this.state.fuel > 0.5 || !this.state.started;
        const hasAttendant = this.attendants.some((a) => a.assignedBay === car.bayIndex);
        if (hasFuel && !pump.broken) {
          const fillRate = getBaseFillRatePerSec(this.state, hasAttendant);
          const deltaProgress = fillRate * simDt;
          car.fuelProgress = Math.min(1, car.fuelProgress + deltaProgress);
          if (this.state.started) {
            this.state.fuel = Math.max(0, this.state.fuel - car.fuelNeeded * deltaProgress);
          }
        }

        // Progress bar update
        car.barBg.setPosition(car.x, car.y - 38);
        car.barFill.setPosition(car.x - 22, car.y - 38);
        car.barFill.width = Math.round(44 * car.fuelProgress);

        if (car.fuelProgress >= 1) {
          // Complete sale & depart!
          car.stage = 'exiting';
          car.path = this.bayExitPaths[car.bayIndex];
          car.dist = 0;
          car.barBg.setVisible(false);
          car.barFill.setVisible(false);
          pump.reservedVehicleId = null;

          if (this.state.started) {
            const revenue = getFuelRevenueForVehicle(this.state, car.kind, car.fuelNeeded);
            addCash(this.state, revenue);
            this.state.stats.carsServed += 1;
            this.state.stats.litersSold += car.fuelNeeded;
            if (car.kind === 'vip') {
              this.state.stats.vipServed += 1;
              this.addTrauma(0.24);
            }
            soundEngine.playCashRegister(car.kind === 'vip');
            this.burstParticles(car.x, car.y - 10, 'p_spark', car.kind === 'vip' ? 14 : 7);
            this.spawnFloatingText(
              car.x,
              car.y - 34,
              car.kind === 'vip' ? `VIP +${formatTL(revenue)}` : `+${formatTL(revenue)}`,
              car.kind === 'vip' ? '#fde047' : '#4ade80'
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
          car.sprite.destroy();
          car.headlight.destroy();
          car.barBg.destroy();
          car.barFill.destroy();
          car.hitZone.destroy();
          this.vehicles.splice(i, 1);
          continue;
        }
      }

      // Smooth squash/stretch pop recovery
      if (car.popScale > 0) {
        car.popScale = Math.max(0, car.popScale - simDt * 0.9);
      }
      const s = 0.49;
      car.sprite.setPosition(car.x, car.y);
      car.sprite.setRotation(car.angle);
      car.sprite.setScale(s * (1 + car.popScale), s * (1 - car.popScale * 0.55));
      car.hitZone.setPosition(car.x, car.y);

      const hx = car.x + Math.cos(car.angle) * 24;
      const hy = car.y + Math.sin(car.angle) * 24;
      car.headlight.setPosition(hx, hy);
      car.headlight.setRotation(car.angle);
      car.headlight.setAlpha(lightsOn ? (car.stage === 'fueling' ? 0.35 : 0.7) : 0);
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
      const chunk = (t.litersToDeliver / t.refillDuration) * simDt;
      this.state.fuel = Math.min(getMaxFuelCapacity(this.state), this.state.fuel + chunk);
      if (Math.random() < 0.25) {
        this.burstParticles(TANK_HATCH_X + 6, TANK_HATCH_Y, 'p_spark', 1);
      }

      if (t.refillElapsed >= t.refillDuration) {
        t.stage = 'leaving';
        t.path = this.tankerExitPath;
        t.dist = 0;
        this.state.tankerStage = 'leaving';
        this.state.stats.tankersCalled += 1;
        this.spawnFloatingText(TANKER_LANE_X, TANKER_STOP_Y - 46, `+${Math.round(t.litersToDeliver)} L DOLDU`, '#38bdf8');
        this.bus.emit('tanker:refillComplete', { liters: t.litersToDeliver });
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
    const busyFuelingBays = new Set<number>(
      this.vehicles.filter((v) => v.stage === 'fueling').map((v) => v.bayIndex)
    );

    // Release attendants whose bay no longer has a fueling vehicle
    const claimedBays = new Set<number>();
    for (const att of this.attendants) {
      if (att.assignedBay !== null && !busyFuelingBays.has(att.assignedBay)) {
        att.assignedBay = null;
      }
      if (att.assignedBay !== null) {
        claimedBays.add(att.assignedBay);
      }
    }

    // Assign idle attendants to unclaimed fueling bays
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

    // Smooth movement toward assigned pump or home spot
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
        const step = Math.min(dist, 92 * simDt);
        att.sprite.x += (dx / dist) * step;
        att.sprite.y += (dy / dist) * step;
        att.sprite.setRotation(Math.atan2(dy, dx));
        att.bobPhase += simDt * 12;
        att.sprite.setScale(0.62 + Math.sin(att.bobPhase) * 0.04);
      } else {
        att.sprite.setScale(0.62);
      }
    }
  }

  private updateBreakdowns(simDt: number): void {
    if (!this.state.started) return;

    // Trigger occasional pump malfunction after player has served a few cars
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

    // Animate broken pumps (smoke puffs + pulsing badge + Manager auto-repair)
    for (const p of this.pumps) {
      if (!p.broken) continue;
      p.brokenSinceSec += simDt;
      p.smokeTimer -= simDt;
      if (p.smokeTimer <= 0) {
        this.burstParticles(p.sprite.x, p.sprite.y - 10, 'p_smoke', 1);
        p.smokeTimer = 0.34;
      }

      const pulse = 0.52 + Math.sin(this.clockSec * 7) * 0.06;
      p.repairBadge.setScale(pulse);
      p.repairBarFill.width = Math.round(40 * p.repairProgress);

      // Station Manager gradually auto-repairs broken pumps
      if (this.state.staff.manager > 0 && p.brokenSinceSec > 3.5) {
        p.repairProgress += (0.12 + this.state.staff.manager * 0.05) * simDt;
        if (p.repairProgress >= 1) {
          this.finishPumpRepair(p, false);
        }
      }
    }
  }

  private updateDynamicOverlayArt(simDt: number, nightFactor: number, isRain: boolean): void {
    const g = this.dynamicGfx;
    g.clear();

    // 1. Active fuel hoses from pump nozzle to fueling cars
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

      g.lineStyle(1.8, car.kind === 'vip' ? 0xf5b841 : 0x38bdf8, 0.9);
      g.beginPath();
      g.moveTo(startX, startY);
      g.lineTo(midX, midY);
      g.lineTo(endX, endY);
      g.strokePath();
    }

    // 2. Tanker fuel transfer hose when refilling
    if (this.tanker.stage === 'refilling') {
      g.lineStyle(6, 0x1e293b, 1);
      g.beginPath();
      g.moveTo(this.tanker.x - 14, this.tanker.y);
      g.lineTo(TANK_HATCH_X, TANK_HATCH_Y);
      g.strokePath();
      const pulseAlpha = 0.6 + Math.sin(this.clockSec * 12) * 0.35;
      g.lineStyle(3, 0xf5b841, pulseAlpha);
      g.beginPath();
      g.moveTo(this.tanker.x - 14, this.tanker.y);
      g.lineTo(TANK_HATCH_X, TANK_HATCH_Y);
      g.strokePath();
    }

    // 3. Car Wash animated rotating brushes & rising foam bubbles
    const cwGfx = this.carWashBrushGfx;
    cwGfx.clear();
    if (this.state.facilities.carWash > 0) {
      const plot = FACILITY_PLOTS[1];
      const spin = Math.sin(this.clockSec * 6) * 5;
      cwGfx.fillStyle(0x38bdf8, 0.55);
      cwGfx.fillCircle(plot.x - 20, plot.y + 2 + spin * 0.3, 12);
      cwGfx.fillCircle(plot.x + 20, plot.y + 2 - spin * 0.3, 12);
      cwGfx.lineStyle(2, 0xe0f2fe, 0.75);
      cwGfx.strokeCircle(plot.x - 20, plot.y + 2 + spin * 0.3, 12);
      cwGfx.strokeCircle(plot.x + 20, plot.y + 2 - spin * 0.3, 12);

      this.foamTimer -= simDt;
      if (this.foamTimer <= 0 && this.state.settings.quality !== 'battery') {
        this.burstParticles(plot.x + (Math.random() - 0.5) * 44, plot.y + 8, 'p_foam', 1);
        this.foamTimer = 0.45;
      }
    }

    // 4. EV Charger animated glowing cyan arc
    if (this.state.facilities.evCharger > 0) {
      const evPlot = FACILITY_PLOTS[3];
      const glowPulse = 0.4 + Math.sin(this.clockSec * 4.5) * 0.35;
      g.lineStyle(2.5, 0x22d3ee, glowPulse);
      g.strokeRoundedRect(evPlot.x - 52, evPlot.y - 26, 46, 58, 5);
      g.strokeRoundedRect(evPlot.x + 6, evPlot.y - 26, 46, 58, 5);
    }

    // 5. Night / Rain emissive lighting halos
    const glowStrength = Math.max(nightFactor, isRain ? 0.35 : 0);
    for (const p of this.pumps) {
      p.downlight.setAlpha(p.unlocked ? glowStrength * 0.65 : 0);
    }
    this.totemGlow.setAlpha(0.15 + glowStrength * 0.55);
    const ledLvl = this.state.staff.ledSign;
    this.ledGlow.setAlpha(ledLvl > 0 ? (0.25 + glowStrength * 0.6) * (0.85 + Math.sin(this.clockSec * 5) * 0.15) : 0);

    for (const vis of this.facilities.values()) {
      vis.glow.setAlpha(vis.unlocked ? glowStrength * 0.58 : 0);
    }
  }

  private updateAtmosphereAndRain(dt: number, nightFactor: number, isRain: boolean): void {
    const h = this.state.dayTimeHours;

    // Sunset golden hue transition vs deep midnight navy
    if (h >= 17.5 && h < 19.6) {
      const t = (h - 17.5) / 2.1;
      this.ambientOverlay.setVisible(true).setFillStyle(0x7c2d12, t * 0.24);
    } else if (nightFactor > 0.01) {
      this.ambientOverlay.setVisible(true).setFillStyle(0x050c20, nightFactor * 0.46);
    } else if (isRain) {
      this.ambientOverlay.setVisible(true).setFillStyle(0x0f1f38, 0.2);
    } else {
      this.ambientOverlay.setVisible(false);
    }

    // Rain particle streaks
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
    const budget = this.state.settings.quality === 'battery' ? 18 : 64;
    for (let i = 0; i < count; i++) {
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

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: '14px',
        fontStyle: '800',
        color,
        stroke: '#070d19',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(36);

    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private popObject(obj: Phaser.GameObjects.Image, baseScale: number): void {
    if (this.state.settings.reduceMotion) return;
    this.tweens.killTweensOf(obj);
    obj.setScale(baseScale * 1.18, baseScale * 0.88);
    this.tweens.add({
      targets: obj,
      scaleX: baseScale,
      scaleY: baseScale,
      duration: 210,
      ease: 'Back.easeOut',
    });
  }

  private addTrauma(amount: number): void {
    if (this.state.settings.reduceMotion) return;
    this.trauma = Math.min(0.65, this.trauma + amount);
  }

  private updateCameraShake(dt: number): void {
    const cam = this.cameras.main;
    if (!cam) return;
    if (this.trauma <= 0.001) {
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
    };
  }
}
