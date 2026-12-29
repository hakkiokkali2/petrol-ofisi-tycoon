export type MotionMode = "arrival" | "exit" | "transfer";

export interface RouteMetadata {
  kind?: "lane" | "shop" | "depot" | "extra" | "parking";
  mode?: MotionMode;
  walk?: boolean;
  hasHighway?: boolean;
  gatePoint?: [number, number] | null;
  servicePoint?: [number, number] | null;
  side?: number;
  approachDist?: number;
  leaveDist?: number;
}

export interface CurveLike {
  getLength(): number;
  getPointAt(u: number): { x: number; z: number };
  routeMeta?: RouteMetadata;
}

export interface VehicleProfile {
  key: string;
  highwaySpeed: number;
  yardSpeed: number;
  gateSpeed: number;
  approachSpeed: number;
  turnSpeed: number;
  minTurnSpeed: number;
  accel: number;
  brake: number;
  lateralAccel: number;
  turnRate: number;
  halfLength: number;
  halfWidth: number;
  followGap: number;
  lookAhead: number;
}

export interface CompiledRouteData {
  length: number;
  count: number;
  ds: number;
  s: Float32Array;
  x: Float32Array;
  z: Float32Array;
  yaw: Float32Array;
  curvature: Float32Array;
  zone: Uint8Array;
  meta: RouteMetadata | null;
  hasHighway: boolean;
  gateS: number;
  gateX: number;
  gateZ: number;
  side: number;
}

export interface MotionSample {
  x: number;
  z: number;
  yaw: number;
  distance: number;
  u: number;
  speed: number;
  zone: number;
  totalTime: number;
  totalLength: number;
}

export interface VehicleJourney {
  id: string;
  model: string;
  phase: string;
  route: CurveLike | null;
  mode: MotionMode;
  elapsed: number;
  duration: number;
  distance: number;
  progress: number;
  profileSpeed: number;
  actualSpeed: number;
  trafficFactor: number;
  layoutRevision: number;
  x: number;
  z: number;
  yaw: number;
}

export const VEHICLE_PROFILES: Record<string, VehicleProfile>;
export function getVehicleProfile(modelOrKey?: string): VehicleProfile;
export function normalizeAngle(a: number): number;
export function lerpAngle(a: number, b: number, t: number): number;
export function dampAngle(
  current: number,
  target: number,
  turnRate: number,
  dt: number,
): number;
export function compileRoute(curve: CurveLike): CompiledRouteData;
export function routeDuration(
  curve: CurveLike | undefined | null,
  modelOrKey?: string,
  mode?: MotionMode,
): number;
export function compileSpeedProfile(
  curve: CurveLike,
  modelOrKey?: string,
  mode?: MotionMode,
): {
  data: CompiledRouteData;
  totalTime: number;
  length: number;
  profile: VehicleProfile;
  mode: MotionMode;
  speed: Float32Array;
  times: Float32Array;
};
export function sampleSpeedProfile(
  curve: CurveLike,
  t: number,
  modelOrKey?: string,
  mode?: MotionMode,
  out?: Partial<MotionSample>,
): MotionSample;
export function nextJourneyId(prefix?: string): string;
export function createJourney(options?: {
  id?: string;
  model?: string;
  phase?: string;
  route?: CurveLike | null;
  mode?: MotionMode;
  layoutRevision?: number;
  fallbackDuration?: number;
}): VehicleJourney;
export function syncJourneyRoute(
  journey: VehicleJourney | undefined,
  route: CurveLike | null | undefined,
  layoutRevision?: number,
  fallbackDuration?: number,
): VehicleJourney | undefined;
export function stepJourney(
  journey: VehicleJourney,
  dt: number,
  trafficFactor?: number,
): boolean;
