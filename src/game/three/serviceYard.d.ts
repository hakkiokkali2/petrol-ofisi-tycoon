import type { RuntimeGameState } from "../../core/types";
import type { Shop } from "../../core/serviceOrders";
export function mapYard(
  scene: unknown,
): (
  c: RuntimeGameState["serviceCenter"],
  reduced: boolean,
  quality: string,
  dt?: number,
  speed?: number,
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
