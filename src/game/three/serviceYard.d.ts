import type { RuntimeGameState } from "../../core/types";
import type { Shop } from "../../core/serviceOrders";
export function mountYard(
  canvas: HTMLCanvasElement,
  s: RuntimeGameState,
  view: { shop: Shop; preview: number },
): () => void;
