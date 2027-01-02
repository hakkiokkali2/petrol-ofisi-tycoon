export function approachPose(site: {x:number;z:number;dir:number;scale:number}, x:number, f:number): number[];
import type { RuntimeGameState } from "../../core/types";
import type { Shop } from "../../core/serviceOrders";
export interface ServiceMergeContext {
  traffic?: {
    serviceMergeBlocked?: (worldX: number, worldZ: number, dir: number) => boolean;
  };
  simTime?: number;
}
export interface ServiceExitState {
  bayX: number;
  site: { x: number; z: number; dir: number; scale: number };
  age: number;
  yieldTime?: number;
  yielding?: boolean;
}
export function mapYard(
  scene: unknown,
): (
  c: RuntimeGameState["serviceCenter"],
  reduced: boolean,
  quality: string,
  dt?: number,
  speed?: number,
  mergeCtx?: ServiceMergeContext | null,
) => void;
export function yardHit(
  c: RuntimeGameState["serviceCenter"],
  hits: (x: number, z: number, w: number, h: number, d: number) => boolean,
): Shop | undefined;
export function mountYard(
  canvas: HTMLCanvasElement,
  s: RuntimeGameState,
  view: { shop: Shop; preview: number },
): () => void;

export function departurePose(site: { x: number; dir: number; scale: number }, bayX: number, seconds: number): [number, number, number];
export function shouldYieldServiceMerge(
  exit: ServiceExitState,
  allExits?: Iterable<ServiceExitState> | null,
  mergeCtx?: ServiceMergeContext | null,
): boolean;
