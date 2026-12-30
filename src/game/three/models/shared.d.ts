export const GROUND_Y: number;
export const PALETTE: Readonly<Record<string, number>>;

export type QualityTier = "low" | "medium" | "high";

export function normalizeQuality(q?: string): QualityTier;

export class AssetPool {
  geometry<T>(key: string, factory: () => T): T;
  material<T>(key: string, factory: () => T): T;
  unitBox(): unknown;
  unitRoundedBox(): unknown;
  unitCylinder(segments?: number): unknown;
  unitCone(segments?: number): unknown;
  unitBush(): unknown;
  unitPlane(): unknown;
  sharedSolidMaterial(): unknown;
  createInstancedLayer(
    geoKey: string,
    geoFactory: () => unknown,
    material: unknown,
    maxCount: number,
    options?: {
      castShadow?: boolean;
      receiveShadow?: boolean;
      frustumCulled?: boolean;
    },
  ): unknown;
  stats(): { geometries: number; materials: number };
  disposeAll(): void;
}

export function getSharedPool(): AssetPool;
export function disposeObject(root: unknown): void;

export interface BuildingMeta {
  roofY: number;
  height: number;
  [key: string]: unknown;
}

export interface BuildingController {
  id: string;
  group: unknown;
  footprint: { w: number; d: number };
  entry: [number, number];
  servicePoints: [number, number][];
  maxLevel: number;
  standalone: boolean;
  getLevel(): number;
  getArchitecture?(): string;
  setArchitecture?(
    style:
      | string
      | { style: string; parts?: Record<string, string>; signature?: string },
  ): boolean;
  getQuality(): QualityTier;
  getMeta(): BuildingMeta;
  setLevel(level: number): boolean;
  refresh(level?: number): boolean;
  setQuality(quality: string): boolean;
  setBrand(
    theme: { primaryHex?: string; primaryNum?: number },
    tone?: string,
  ): void;
  updateNightLight(
    dusk: number,
    options?: { quality?: string; tone?: string },
  ): void;
  dispose(): void;
}

export interface BuildingConfig {
  id: string;
  tiers: Array<
    (
      builder: Record<string, (...args: unknown[]) => unknown>,
      ctx: {
        level: number;
        quality: QualityTier;
        footprint: { w: number; d: number };
        entry: [number, number];
        servicePoints: [number, number][];
        standalone: boolean;
      },
    ) => { meta?: BuildingMeta } | void
  >;
  footprint?: { w: number; d: number };
  entry?: [number, number];
  servicePoints?: [number, number][];
  origin?: [number, number];
  standalone?: boolean;
  level?: number;
  quality?: string;
  brandHex?: string;
  tone?: string;
  pool?: AssetPool;
}

export function createPartBuilder(quality?: string): Record<string, unknown>;
export function createSignBoard(
  spec: {
    text: string;
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    cw?: number;
    ch?: number;
    ry?: number;
    rx?: number;
    variant?: "brand" | "dark" | "clean";
    fontSize?: number;
  },
  brandHex?: string,
): {
  mesh: unknown;
  mat: unknown;
  tex: unknown;
  paint(primaryHex: string): void;
  dispose(): void;
};
export function createBuilding(config: BuildingConfig): BuildingController;
export function createLightingHub(): {
  register(building: BuildingController): void;
  unregister(building: BuildingController): void;
  updateNightLight(dusk: number, quality?: string, tone?: string): void;
  setBrand(
    theme: { primaryHex?: string; primaryNum?: number },
    tone?: string,
  ): void;
  count(): number;
};
