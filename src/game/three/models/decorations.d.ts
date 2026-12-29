import type { BuildingController } from "./shared.js";

export const DECORATION_LABELS: Readonly<Record<string, string>>;
export const DECORATION_BUILDERS: Record<
  string,
  (b: Record<string, (...args: unknown[]) => unknown>) => void
>;

export interface DecorationSlotController extends BuildingController {
  getDecoration(): string | null;
  setDecoration(decorId: string | null | undefined): boolean;
}

export function createDecorationSlot(
  slotId: string,
  originX?: number,
  originZ?: number,
  options?: {
    decorationId?: string | null;
    standalone?: boolean;
    quality?: string;
    brandHex?: string;
    tone?: string;
    pool?: unknown;
  },
): DecorationSlotController;
