import { LANES } from "./sites";
import type { Duty } from "./staff";
import { bayArrivalEta, bayRemainingDistance, connection } from "./staff";
import type { Operations } from "./operations";
import type { ServiceVisit } from "./services";

export function destination(job: Duty, op: Operations, visits: ServiceVisit[]) {
  const { role, slot: i, lane } = job,
    s = op.state,
    t = op.time;
  const patrol = Math.floor(t / 7 + i) % 2;
  const customer = (id: string) =>
    visits.some((v) => v.id === id && v.phase === "service");
  const point = (x: number, z: number, yaw = 0, work = false) => ({
    x,
    z,
    yaw,
    work,
  });
  const desk = () => {
    const row = ["manager", "cashier", "barista", "valet", "detailer"].indexOf(
      role,
    );
    if (role === "manager")
      return point(-32 + i * 0.8, 5.5, 0, !!s.activeEvent);
    return point(25 + i * 0.85, -7.49 + row * 0.86, 0, !!s.activeEvent);
  };
  switch (role) {
    case "attendant": {
      const home = job.island ?? i,
        p = LANES[home],
        targetBay = lane !== undefined ? op.bays[lane] : undefined,
        q = connection(lane ?? home, targetBay?.vehicleModel);
      if (targetBay) {
        if (
          targetBay.phase === "fill" ||
          (targetBay.phase === "arrival" &&
            (bayArrivalEta(targetBay) <= 3.0 ||
              bayRemainingDistance(targetBay) <= 12))
        )
          return point(q.x, q.z, (q.side * Math.PI) / 2, targetBay.phase === "fill");
      }
      const row = Math.floor(i / Math.max(1, s.upgrades.pumps));
      if (row >= 2) return point(21.8, 3 + i * 0.75, -1.57);
      return point(
        p.x + (row ? -0.55 : 0.55) * p.direction,
        p.z + 1.82 * p.direction,
        p.direction > 0 ? Math.PI : 0,
      );
    }
    case "cashier":
      return s.facilities.market
        ? point(
            29 - i * 0.8,
            -8.45,
            customer("market") ? 1.25 : 0,
            customer("market"),
          )
        : desk();
    case "barista":
      return s.facilities.highwayCafe
        ? point(
            30,
            2 - i * 0.73,
            customer("highwayCafe") ? 0.85 : -1.57,
            customer("highwayCafe"),
          )
        : s.facilities.market
          ? point(31 + i * 0.8, -8.1, -1.2, customer("market"))
          : desk();
    case "manager":
      if (s.activeEvent || patrol)
        return point(-25, 3 + i, -1.57, !!s.activeEvent);
      return desk();
    case "technician": {
      if (i === 0 && op.broken >= 0) {
        const p = LANES[op.broken];
        return point(p.x - 0.64, p.z + 1.1, Math.PI, true);
      }
      if (op.spill && i === 0) return point(13.6, 2, 0, true);
      if (s.facilities.tireService && customer("tireService")) {
        return point(-19 - 1.48, -20 + 0.82, Math.PI / 2, true);
      }
      return point(-34, -1 + i * 0.78, -1.57);
    }
    case "security": {
      if (op.thief >= 0 && !i) {
        const p = LANES[op.thief];
        return point(p.x, p.z + 2.35 * p.direction, 0, true);
      }
      return point(23.35 + i * 0.66, patrol ? 7 : -6, patrol ? 0 : Math.PI);
    }
    case "detailer":
      return s.rearFacilities.detailGarage && (i || !s.facilities.carWash)
        ? point(-32 + i, -38, 1.57, true)
        : s.facilities.carWash
          ? point(-12.6, -15 - i * 0.78, 1.6, customer("carWash"))
          : desk();
    case "valet":
      return s.upgrades.parkingLot
        ? point(25 + i, patrol ? 11 : 15, 1.57, true)
        : desk();
    case "warehouseClerk":
      return s.supplyTruckActive
        ? point(22 + i, -24, Math.PI, true)
        : point(23 + i, -20, 0, true);
    default:
      return desk();
  }
}
