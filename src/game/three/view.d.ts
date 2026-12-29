import type { Operations } from "./operations";
import type { Duty } from "./staff";
import type { DeliveryFleet } from "./delivery";
import type { Bay } from "./bay";
import type { ServiceVisit } from "./services";
import type { Layout } from "./layout";
import type { StationNetwork } from "./traffic";
import type { RuntimeGameState, FacilityId } from "../../core/types";
export function createView(
  canvas: HTMLCanvasElement | undefined,
  host: HTMLElement,
  bays: Bay[],
  visits: ServiceVisit[],
  fleet: DeliveryFleet,
  op: Operations,
  onTap: (index: number) => void,
  onShop: (id: FacilityId) => void,
  onPanel: (target: "prices" | "pumps") => void,
): {
  edit(
    fn: (plan: Layout, prebuiltNet?: StationNetwork) => void,
  ): HTMLButtonElement;
  update(
    dt: number,
    dark: number,
    employees: Duty[],
    state: RuntimeGameState,
  ): void;
  frameMs(fps: string): number;
  commitLayout(
    plan: Layout,
    committedNet: StationNetwork,
    structuralChange?: boolean,
  ): void;
  refreshLayout(): void;
  getNetwork(): StationNetwork;
  resetSamples(): void;
  reset(all?: boolean, near?: boolean): void;
  magnify(f: number): void;
  diagnostics(): Record<string, unknown>;
};
