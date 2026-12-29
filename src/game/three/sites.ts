import type { FacilityId } from "../../core/types";

// Road direction is +Z on the east side and -Z on the west side.
export const PUMP_SITES = [
  { x: 10, z: 1 },
  { x: 17, z: 1 },
  { x: -10, z: 1 },
  { x: -17, z: 1 },
  { x: 10, z: 19 },
  { x: 17, z: 19 },
].map((site) => ({
  ...site,
  direction: Math.sign(site.x),
  stop: site.x - 2.1 * Math.sign(site.x),
}));

export const SHOPS: Record<
  FacilityId,
  { x: number; z: number; label: string; width: number; height: number }
> = {
  market: { x: 30, z: -12, label: "MARKET", width: 12, height: 7 },
  highwayCafe: { x: 34, z: 3, label: "KAFE", width: 7, height: 3.6 },
  carWash: { x: -10, z: -18, label: "YIKAMA", width: 5.4, height: 3.8 },
  tireService: { x: -19, z: -20, label: "LASTİK", width: 5.4, height: 3.8 },
  evCharger: { x: -28, z: -22, label: "ŞARJ", width: 5.4, height: 3.8 },
};

export const LANES = [
  ...PUMP_SITES,
  ...PUMP_SITES.map((p) => ({ ...p, stop: p.x + 2.1 * p.direction })),
  { x: -12, z: 19, direction: -1, stop: -9.5 },
];

export const DEPOT_SHIFT = SHOPS.market.z - -7;
export const SERVICE_ROAD = { entry: -11.5, exit: -29 };
export function frontage(id: FacilityId, distance = 3.3, lateral = 0) {
  const { x, z } = SHOPS[id];
  return id === "highwayCafe"
    ? [x - distance, z + lateral]
    : [x + lateral, z + distance];
}
