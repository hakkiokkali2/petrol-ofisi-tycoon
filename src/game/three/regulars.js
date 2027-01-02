import { loyaltyData, completeVisit } from "../../core/regularLoyalty.js";
import { isValidPlate, reservePlate } from "./plates.js";
import { getBodyVariant } from "./bodyVariants.js";

const VALID_BASES = new Set([
  "sedan", "suv", "taxi", "van", "camper", "beetle", "supercar", "rally",
  "limousine", "tir", "ev_sedan", "ev_suv", "supply_truck", "motorcycle",
  "classic_club", "helicopter", "bus", "minibus", "police", "ambulance",
  "courier", "influencer", "vip", "ev", "truck",
]);

// ============================================================================
// Paket 9H.8 — Persistent 3D Regular Customers (Max 24, POT6-compatible)
// - Stores only clean primitive identity fields (never raw 3D scene objects).
// - Re-uses existing compatible visit slots (zero extra traffic/revenue).
// - Reserves regular plates away from random pool & blocks duplicate spawns.
// ============================================================================

export const MAX_REGULARS = 24;

const VALID_PROFILES = new Set([
  "hurried",
  "family",
  "trucker",
  "tourist",
  "business",
  "regular",
  "ev_driver",
  "biker",
]);

function sanitizeName(raw) {
  if (typeof raw !== "string") return "";
  const cleaned = raw.replace(/[\r\n\t<>]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.slice(0, 32);
}

export function normalizeRegulars(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seenIds = new Set();
  const seenPlates = new Set();

  for (let i = 0; i < raw.length && out.length < MAX_REGULARS; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const id =
      typeof item.id === "string" && item.id.trim().length > 0
        ? item.id.trim().slice(0, 40)
        : "";
    if (!id || seenIds.has(id)) continue;

    const name = sanitizeName(item.name);
    if (!name) continue;

    const plate = typeof item.plate === "string" ? item.plate.trim() : "";
    if (!isValidPlate(plate) || seenPlates.has(plate)) continue;

    const base =
      typeof item.base === "string" && VALID_BASES.has(item.base)
        ? item.base
        : "sedan";
    const rawBody =
      typeof item.bodyId === "string" ? getBodyVariant(item.bodyId) : null;
    const bodyId = rawBody && rawBody.base === base ? rawBody.id : null;
    const paint =
      typeof item.paint === "number" &&
      Number.isInteger(item.paint) &&
      item.paint >= 0 &&
      item.paint <= 0xffffff
        ? item.paint
        : 0x357ac5;
    const profile =
      typeof item.profile === "string" && VALID_PROFILES.has(item.profile)
        ? item.profile
        : "regular";
    const visits =
      typeof item.visits === "number" && Number.isFinite(item.visits)
        ? Math.max(1, Math.min(99999, Math.floor(item.visits)))
        : 1;
    const lastDay =
      typeof item.lastDay === "number" && Number.isFinite(item.lastDay)
        ? Math.max(0, Math.min(999999, Math.floor(item.lastDay)))
        : 0;

    seenIds.add(id);
    seenPlates.add(plate);
    out.push({
      id,
      name,
      plate,
      base,
      bodyId,
      paint,
      profile,
      visits,
      lastDay,
      ...loyaltyData(item),
    });
  }
  return out;
}

export function collectRegularPlates(regulars) {
  const set = new Set();
  if (!Array.isArray(regulars)) return set;
  for (let i = 0; i < regulars.length; i++) {
    const p = regulars[i]?.plate;
    if (isValidPlate(p)) set.add(p);
  }
  return set;
}

export function pickRegularForVisit(regulars, base, activeIds, u = 0.5) {
  if (!Array.isArray(regulars) || regulars.length === 0) return null;
  if (typeof base !== "string" || !VALID_BASES.has(base)) return null;
  const clampedU = Number.isFinite(u) ? Math.max(0, Math.min(0.999999, u)) : 0.5;
  // ~22% chance to replace a compatible visit with a returning regular
  if (clampedU >= 0.22) return null;
  const eligible = [];
  for (let i = 0; i < regulars.length; i++) {
    const reg = regulars[i];
    if (!reg || reg.base !== base) continue;
    if (activeIds && activeIds.has(reg.id)) continue;
    eligible.push(reg);
  }
  if (eligible.length === 0) return null;
  // Keep total traffic unchanged. Loyal visitors have more weight within the returning pool.
  const weight = r => 1 + (r.loyalty ?? 0) / 100;
  let cursor = clampedU / 0.22 * eligible.reduce((sum, r) => sum + weight(r), 0);
  for (const r of eligible) {
    cursor -= weight(r);
    if (cursor < 0) return r;
  }
  return eligible.at(-1);
}

export function recordCompletedRegular(regulars, info, dayNumber = 0) {
  const list = Array.isArray(regulars) ? regulars : [];
  if (!info || info.cancelled) return list;
  const safeDay = Math.max(0, Math.floor(Number(dayNumber) || 0));

  if (info.regularId) {
    const existing = list.find((r) => r.id === info.regularId);
    if (existing) {
      existing.visits = Math.min(99999, existing.visits + 1);
      existing.lastDay = safeDay;
      completeVisit(existing, info, safeDay);
      return list;
    }
  }

  if (list.length >= MAX_REGULARS) return list;
  const base =
    typeof info.base === "string" && VALID_BASES.has(info.base)
      ? info.base
      : "sedan";
  if (base === "helicopter" || base === "supply_truck" || base === "police" || base === "ambulance") {
    return list;
  }
  const name = sanitizeName(info.name);
  if (!name) return list;

  const usedPlates = collectRegularPlates(list);
  const plate =
    isValidPlate(info.plate) && !usedPlates.has(info.plate)
      ? info.plate
      : reservePlate(String(info.token || "reg:" + (list.length + 1)), usedPlates);
  const id = `reg:${list.length + 1}:${plate.replace(/\s+/g, "")}`;
  if (list.some((r) => r.id === id || r.plate === plate)) return list;

  const rawBody =
    typeof info.bodyId === "string" ? getBodyVariant(info.bodyId) : null;
  const bodyId = rawBody && rawBody.base === base ? rawBody.id : null;
  const paint =
    typeof info.paint === "number" &&
    Number.isInteger(info.paint) &&
    info.paint >= 0 &&
    info.paint <= 0xffffff
      ? info.paint
      : 0x357ac5;
  const profile =
    typeof info.profile === "string" && VALID_PROFILES.has(info.profile)
      ? info.profile
      : "regular";

  list.push({
    id,
    name,
    plate,
    base,
    bodyId,
    paint,
    profile,
    visits: 1,
    lastDay: safeDay,
  });
  completeVisit(list.at(-1), info, safeDay);
  return list;
}
