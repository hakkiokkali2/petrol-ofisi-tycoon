import type { RuntimeGameState } from "../../core/types";

export function mountPreviews(
  root: HTMLElement, state: RuntimeGameState, brand: string,
): () => void;
