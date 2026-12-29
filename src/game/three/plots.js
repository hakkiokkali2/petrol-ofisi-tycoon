import { createMarket } from "./market.js";
import { createPump } from "./models/pump.js";
import { createCarWash } from "./models/carWash.js";
import { createTireService } from "./models/tireService.js";
import { createEvCharger } from "./models/evCharger.js";
import { createCafe } from "./models/cafe.js";
import { createDiner } from "./models/diner.js";
import { createMotel } from "./models/motel.js";
import { createDepot } from "./models/depot.js";
import {
  createFuelSilo,
  createDriverRest,
  createDetailGarage,
  createGreenPark,
  createHelipad,
  createParkingLot,
  createAirWater,
} from "./models/sites.js";
import { createDecorationSlot } from "./models/decorations.js";
import * as T from "three";
import { PUMP_SITES, SHOPS } from "./sites";
import { places } from "./operations";
import { slots } from "./layout";

// Every plot, facility, depot, and decoration owns a modular 3D root
// backed by models/shared.js (pool caching, clean dispose, edit tint & lightingHub).
export function buildPlots({ scene }) {
  const pumps = PUMP_SITES.map(({ x, z, direction }, j) => {
    const p = createPump(x, z, {
      label: String(j + 1),
      primarySide: -direction,
    });
    scene.add(p.group);
    return p;
  });
  const pads = pumps.map((p) => p.group);

  const freightPump = createPump(-12, 19, {
    variant: "heavy",
    label: "TIR",
  });
  scene.add(freightPump.group);
  const freight = freightPump.group;

  const shopFactories = {
    market: (x, z) => createMarket(x, z),
    carWash: (x, z) => createCarWash(x, z),
    tireService: (x, z) => createTireService(x, z),
    evCharger: (x, z) => createEvCharger(x, z),
    highwayCafe: (x, z) => createCafe(x, z),
  };

  const plots = {},
    shops = {},
    guests = {};

  for (const [id, { x, z }] of Object.entries(SHOPS)) {
    const ctrl = shopFactories[id](x, z);
    shops[id] = ctrl;
    plots[id] = ctrl.group;
    scene.add(ctrl.group);

    guests[id] = new T.Group();
    guests[id].visible = false;
  }

  // East Wing hospitality buildings
  const diner = createDiner(places.diner[0], places.diner[1]);
  diner.group.visible = false;
  scene.add(diner.group);

  const motel = createMotel(places.motel[0], places.motel[1]);
  motel.group.visible = false;
  scene.add(motel.group);
  const hospitality = { diner, motel };

  // Rear, utility, and helipad sites (all modular, attachable & lightingHub-managed)
  const extraFactories = {
    fuelSilo: createFuelSilo,
    driverRest: createDriverRest,
    detailGarage: createDetailGarage,
    greenPark: createGreenPark,
    helipad: createHelipad,
    parkingLot: createParkingLot,
    airWater: createAirWater,
  };
  const extraSites = {};
  for (const [id, factory] of Object.entries(extraFactories)) {
    const [x, z] = places[id];
    const ctrl = factory(x, z);
    ctrl.group.visible = false;
    scene.add(ctrl.group);
    extraSites[id] = ctrl;
  }

  // Movable & rotatable 3D decoration slots (all 14 slots)
  const decorations = {};
  for (const [slotId, [x, z]] of Object.entries(slots)) {
    const ctrl = createDecorationSlot(slotId, x, z);
    scene.add(ctrl.group);
    decorations[slotId] = ctrl;
  }

  // Modern industrial fuel depot + tanker/supply delivery trucks
  const depot = createDepot(17, -26);
  scene.add(depot.group);
  scene.add(depot.fuel);
  scene.add(depot.supply);
  const trucks = { apron: depot.group, fuel: depot.fuel, supply: depot.supply };

  return {
    freight,
    freightPump,
    pads,
    pumps,
    plots,
    shops,
    hospitality,
    extraSites,
    decorations,
    depot,
    guests,
    trucks,
    market: shops.market,
  };
}
