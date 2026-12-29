export interface CurveLike {
  getLength(): number;
  getPointAt(u: number): { x: number; z: number };
}

export interface VehicleProfile {
  key: string;
  highwaySpeed: number;
  yardSpeed: number;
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

export interface MotionSample {
  x: number;
  z: number;
  yaw: number;
  distance: number;
  u: number;
  speed: number;
  totalTime: number;
  totalLength: number;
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
export function routeDuration(
  curve: CurveLike | undefined,
  modelOrKey?: string,
  mode?: "arrival" | "exit" | "transfer",
): number;
export function compileSpeedProfile(
  curve: CurveLike,
  modelOrKey?: string,
  mode?: "arrival" | "exit" | "transfer",
): {
  totalTime: number;
  length: number;
  profile: VehicleProfile;
  speed: Float32Array;
  times: Float32Array;
};
export function sampleSpeedProfile(
  curve: CurveLike,
  t: number,
  modelOrKey?: string,
  mode?: "arrival" | "exit" | "transfer",
  out?: Partial<MotionSample>,
): MotionSample;
