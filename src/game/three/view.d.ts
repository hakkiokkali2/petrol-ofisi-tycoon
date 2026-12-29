import type { Operations } from "./operations";
import type { Duty } from "./staff";
import type { DeliveryFleet } from "./delivery";
import type { Bay } from "./bay";
import type { ServiceVisit } from "./services";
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
  edit(fn: (plan: import("./layout").Layout) => void): HTMLButtonElement;
  update(
    dt: number,
    dark: number,
    employees: Duty[],
    state: RuntimeGameState,
  ): void;
  frameMs(fps: string): number;
  refreshLayout(): void;
  getNetwork(): import("./traffic").TrafficContext["net"];
  resetSamples(): void;
  reset(all?: boolean, near?: boolean): void;
  magnify(f: number): void;
  diagnostics(): Record<string, unknown>;
};
