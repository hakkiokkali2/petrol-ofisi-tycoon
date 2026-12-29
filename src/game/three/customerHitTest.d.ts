import type * as T from "three";
import type { RuntimeGameState } from "../../core/types";
import type { Moves } from "./layout";
import type { CustomerRuntimeRecord } from "./view";

export function copyCustomerSnapshot(
  rec: Partial<CustomerRuntimeRecord> | null | undefined,
): CustomerRuntimeRecord | null;

export function isOccludedByBuilding(
  ray: T.Ray,
  camPos: T.Vector3,
  customerDist: number,
  state: RuntimeGameState | null | undefined,
  moves: Moves | undefined,
  officeHeight?: number,
  opts?: { excludeIds?: Iterable<string> | null },
): boolean;

export function hitTestCustomers(
  ray: T.Ray,
  camPos: T.Vector3,
  customers: readonly CustomerRuntimeRecord[] | null | undefined,
  state: RuntimeGameState | null | undefined,
  moves: Moves | undefined,
  officeHeight?: number,
  opts?: { excludeIds?: Iterable<string> | null },
): CustomerRuntimeRecord | null;
