import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  MAX_HIDPI_TEXTURE_EDGE,
  MAX_RENDER_DPR,
  computeCanvasBackingSize,
  computeHiDpiTextureScale,
  getRenderDpr,
  nextPowerOfTwo,
} from '../src/assets/hiDpiTexture';
import {
  V23_ALL_VEHICLE_KEYS,
  V23_CAR_KEYS,
  V23_HEAVY_KEYS,
  V23_MOTO_KEYS,
  isV23HeavyKey,
  isV23MotoKey,
} from '../src/assets/v23VehiclesTextures';
import {
  PEDESTRIAN_COUNT,
  PEDESTRIAN_KEYS,
  STAFF_ROLE_VARIANT_COUNTS,
  getStaffTextureKey,
  pickPedestrianKeyForVehicle,
} from '../src/assets/v23CharactersTextures';
import {
  ACHIEVEMENTS,
  AD_BUDGET_TIERS,
  BRAND_COLOR_THEMES,
  CAMPAIGN_DEFS,
  CONTRACT_TEMPLATES,
  DAILY_HISTORY_MAX_DAYS,
  DECISION_POOL,
  DECORATION_DEFS,
  DECORATION_IDS,
  DECOR_SLOT_DEFS,
  DECOR_SLOT_IDS,
  DYNAMIC_EVENTS,
  EAST_WING_REQUIRED_OFFICE_LEVEL,
  EAST_WING_UNLOCK_COST,
  FACILITY_ID_LIST,
  FACILITY_PRICE_POLICIES,
  FACILITY_SUB_UPGRADES,
  FACILITY_SUB_UPGRADE_IDS,
  FESTIVAL_THEMES,
  FESTIVAL_THEME_IDS,
  FLAG_STYLES,
  FUEL_MARKET_TIERS,
  FUEL_THEFT_BASE_REWARD,
  FUEL_TYPE_LIST,
  GAME_DAY_DURATION_SEC,
  HAPPY_REACTION_TEXTS,
  HOSPITALITY_FACILITY_DEFS,
  HOSPITALITY_FACILITY_IDS,
  INVESTMENT_UPGRADES,
  LOAN_OFFERS,
  LOYALTY_TIERS,
  MISSIONS,
  OFFICE_LEVEL_DEFS,
  OFFICE_MAX_LEVEL,
  PATCH_NOTES,
  REAR_FACILITY_IDS,
  REAR_FACILITY_UPGRADES,
  REAR_LAND_COST,
  REAR_LAND_REQUIRED_OFFICE,
  SEASON_DEFS,
  SEASON_ORDER,
  SHIFT_MODES,
  STAFF_DAILY_BASE_SALARY,
  STAFF_DEFS,
  STAFF_EXPANSION_CAPS,
  STAFF_MAX_LEVEL,
  STAFF_SALARY_LEVEL_STEP,
  STAFF_TRAINING_BASE_COST,
  STAFF_UPGRADES,
  STATION_EXPANSIONS,
  STATION_UPGRADES,
  SUPPLY_DEFS,
  SUPPLY_IDS,
  TURKISH_CITY_PLATES,
  TURKISH_STAFF_NAMES,
  VEHICLE_CATALOG_DEFS,
  VEHICLE_CATALOG_IDS,
  VEHICLE_SPECS,
  createInitialSaveData,
  createRuntimeState,
  getBrandColorTheme,
  getFacilitySubUpgradesFor,
  getOfficeLevelDef,
  getParkingCapacity,
  isPriorityVehicle,
  isSpecialCustomer,
} from '../src/core/config.ts';
import {
  acceptContract,
  addCash,
  adjustMarketShare,
  adjustStarRating,
  applySupplyDelivery,
  awardFuelTheftCaught,
  buildStatsExportCsv,
  buildStatsExportJson,
  buildStatsSummaryText,
  buyEastWing,
  buyFacilitySubUpgrade,
  buyFacilityUpgrade,
  buyHospitalityUpgrade,
  buyInvestmentUpgrade,
  buyOfficeUpgrade,
  buyOrPlaceDecoration,
  buyRearFacilityUpgrade,
  buyRearLand,
  buyStaffUpgrade,
  buyStationUpgrade,
  canBuyEastWing,
  canBuyHospitalityUpgrade,
  canBuyInvestment,
  canBuyOfficeUpgrade,
  canBuyRearFacilityUpgrade,
  canBuyRearLand,
  canExpandStation,
  canExpandToNextBranch,
  claimAchievement,
  computeFuelTheftReward,
  computeOfflineEarnings,
  consumeSupply,
  expandStation,
  expandToNextBranch,
  finalizeDailyZReport,
  getActiveFestivalTheme,
  getAirWaterFee,
  getAirWaterReputationBonus,
  getAvailableContracts,
  getBaseFillRatePerSec,
  getBreakdownIntervalMultiplier,
  getCarWashPayout,
  getCurrentSeason,
  getCustomerReviews,
  getDecorationStarBonus,
  getDinerOrderPayout,
  getEffectiveStarRating,
  getEvChargePayout,
  getExpansionTrafficMultiplier,
  getFacilityFlowMultiplier,
  getFacilityIncomePerMinute,
  getFacilityRevenueMultiplier,
  getFacilityServiceSpeedMultiplier,
  getFacilitySubUpgradeCost,
  getFinanceSummary,
  getFuelRevenueForVehicle,
  getFuelRetailPrice,
  getFuelUnitWholesaleCost,
  getGlobalProfitMultiplier,
  getHeavyTruckRevenue,
  getHelipadVipPayout,
  getHospitalityUpgradeCost,
  getBulkStaffPromotePlan,
  getMemberLevelBonusPct,
  getMemberLevelMultiplier,
  getStaffMemberDailySalary,
  getStaffPayrollSummary,
  promoteStaffBulk,
  getLoyaltyModifiers,
  getMarketShareModifiers,
  getMaxFacilityLevelAllowed,
  getMaxFuelCapacity,
  getMaxPumpsAllowed,
  getMaxStaffAllowed,
  getMotelCapacity,
  getMotelNightlyRate,
  getOfficeUpgradeCost,
  getPassiveIncomePerSec,
  getParkingFee,
  getParkingMarketBonus,
  getPedestrianShopPayout,
  getRearFacilityCost,
  getRearFacilityServiceReward,
  getRearParkTrafficMultiplier,
  getRepairBonus,
  getRequiredExpansionTierForStaff,
  getRequiredOfficeLevelForExpansion,
  getRequiredOfficeLevelForFacilityLevel,
  getRequiredOfficeLevelForInvestment,
  getRequiredOfficeLevelForPump,
  getRequiredOfficeLevelForRearFacilityLevel,
  getRequiredOfficeLevelForStationUpgrade,
  getRosterRoleSpeedMultiplier,
  getSecurityNightBonus,
  getSpawnIntervalSec,
  getSpillCleanBonus,
  getStaffEfficiencyMultiplier,
  getStaffPromoteCost,
  getStaffTrainingCost,
  getStarRatingModifiers,
  getStationExpansionDef,
  getSupplyOrderQuote,
  getTankerRefillQuote,
  getTapTipAmount,
  getTireServicePayout,
  getTotalActiveFuelingLanes,
  getUpgradeCost,
  getValetTurnoverMultiplier,
  handleSpecialCustomerServed,
  isDecorSlotUnlocked,
  isDualSideFuelingUnlocked,
  isGodMode,
  isHeavyTruckBayUnlocked,
  isNightTime,
  isSupplyEmpty,
  isSupplyFacilityUnlocked,
  launchCampaign,
  maybeSpawnDecision,
  pickFuelVehicleAndType,
  promoteStaffMember,
  recordContractProgress,
  recordDailyMetric,
  recordFacilityTransaction,
  recordIncomeSecondSample,
  recordLoyaltyVisit,
  recordVehicleCatalogVisit,
  registerComboTapWithOverdrive,
  removeDecoration,
  repayLoanEarly,
  resolveDecision,
  selectAutoSupplyOrder,
  selectOrBuyBrandColor,
  setAdBudgetLevel,
  setFacilityPriceTier,
  setPricingPolicy,
  setShiftMode,
  settleMotelDawnCheckouts,
  shouldAutoOrderSupply,
  spendCash,
  stepEconomy,
  stepStaffRoster,
  syncStaffRosterWithCounts,
  takeLoan,
  trainStaffRole,
  tryResolveCrossSellCombo,
  upgradeLoyaltyTier,
} from '../src/core/economy.ts';
import { soundEngine } from '../src/core/audio.ts';
import { EventBus } from '../src/core/eventBus.ts';
import {
  LEGACY_SAVE_CODE_PREFIX,
  LEGACY_V1_PRIMARY_KEY,
  LEGACY_V2_PRIMARY_KEY,
  LEGACY_V3_BACKUP_KEY,
  LEGACY_V3_PRIMARY_KEY,
  LEGACY_V3_SAVE_CODE_PREFIX,
  LEGACY_V4_BACKUP_KEY,
  LEGACY_V4_PRIMARY_KEY,
  LEGACY_V4_SAVE_CODE_PREFIX,
  LEGACY_V5_BACKUP_KEY,
  LEGACY_V5_PRIMARY_KEY,
  LEGACY_V5_SAVE_CODE_PREFIX,
  SAVE_CODE_PREFIX,
  SAVE_PRIMARY_KEY,
  exportSaveCode,
  extractSaveData,
  importSaveCode,
  inferLegacyOfficeLevel,
  loadGameSafe,
  saveGameAtomic,
  selectSaveMode,
  type StorageLike,
} from '../src/core/saveSystem.ts';
import type {
  InvestmentId,
  SaveDataV1,
  SaveDataV2,
  SaveDataV3,
  SaveDataV4,
  SaveDataV5,
  StaffId,
  StationExpansionTier,
} from '../src/core/types.ts';
import {
  AIR_WATER_POS,
  FACILITY_PLOTS,
  PUMP_BAYS,
  getBayEntryFromQueuePathForLayout,
  getBayEntryPath,
  getBayExitPath,
  getCarWashEntryPath,
  getCarWashExitPath,
  getDinerEntryPathForLayout,
  getDinerExitPathForLayout,
  getEvEntryPath,
  getEvEntryPathForLayout,
  getEvExitPath,
  getEvExitPathForLayout,
  getMotelEntryPathForLayout,
  getMotelExitPathForLayout,
  getParkingEntryPathForLayout,
  getParkingExitPathForLayout,
  getParkingFromPointPathForLayout,
  getRearFacilityEntryPathForLayout,
  getRearFacilityExitPathForLayout,
  getStationLayout,
  getSupplyTruckEntryPathForLayout,
  getSupplyTruckExitPathForLayout,
  getTankerEntryPath,
  getTankerEntryPathForLayout,
  getTankerExitPath,
  getTirBayEntryPathForLayout,
  getTirBayExitPathForLayout,
  getTireServiceEntryPath,
  getTireServiceExitPath,
  pointInRect,
  samplePathAtDistance,
} from '../src/game/layout.ts';
import { BIOMES, getBiomeByIndex } from '../src/game/biomes.ts';

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function fnv1aHash(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function makeEnvelope(payload: Record<string, unknown>): string {
  return JSON.stringify({
    checksum: fnv1aHash(JSON.stringify(payload)),
    payload,
  });
}

test('All 4 expansion tiers satisfy geometry, path obstacle clearance, facility spacing, and slot separation invariants', () => {
  const tiers: StationExpansionTier[] = [1, 2, 3, 4];
  const minFacilityGaps: number[] = [];

  for (const tier of tiers) {
    const layout = getStationLayout(tier);
    const expDef = getStationExpansionDef(tier);

    // Sync checks with STATION_EXPANSIONS config
    assert.equal(layout.tier, tier);
    assert.equal(layout.worldW, expDef.worldW, `Tier ${tier} worldW mismatch`);
    assert.equal(layout.worldH, expDef.worldH, `Tier ${tier} worldH mismatch`);
    assert.equal(layout.pumpBays.length, expDef.maxPumps, `Tier ${tier} pump count mismatch`);
    assert.equal(layout.facilityPlots.length, 5, `Tier ${tier} must have 5 facilities`);
    assert.equal(layout.facilityServiceSlots.carWash.length, expDef.carWashSlotCount);
    assert.equal(layout.facilityServiceSlots.tireService.length, expDef.tireSlotCount);
    assert.equal(layout.facilityServiceSlots.evSlots.length, 5, `Tier ${tier} must have 5 side-by-side Rear Land EV bays`);
    assert.ok(layout.facilityServiceSlots.evSlots.length >= expDef.evSlotCount);

    // Road & apron spacing invariants
    assert.ok(
      layout.entryX - layout.tankerLaneX >= 56,
      `Tier ${tier}: entryX (${layout.entryX}) - tankerLaneX (${layout.tankerLaneX}) must be >= 56`
    );
    assert.ok(
      layout.entryX < layout.canopyRect.x,
      `Tier ${tier}: entryX must be left of canopy`
    );
    assert.ok(
      layout.parkingApproachX > layout.canopyRect.x + layout.canopyRect.w + 20,
      `Tier ${tier}: parkingApproachX (${layout.parkingApproachX}) must sit cleanly right of canopy (${layout.canopyRect.x + layout.canopyRect.w})`
    );
    assert.ok(
      layout.exitX - layout.parkingApproachX >= 34,
      `Tier ${tier}: exitX (${layout.exitX}) - parkingApproachX (${layout.parkingApproachX}) must be >= 34 for anti-deadlock dual lanes`
    );
    assert.ok(
      layout.exitX > layout.canopyRect.x + layout.canopyRect.w,
      `Tier ${tier}: exitX must be right of canopy`
    );
    assert.ok(
      layout.serviceApronY >= layout.walkwayY + 24,
      `Tier ${tier}: serviceApronY (${layout.serviceApronY}) must sit >= 24px below walkwayY (${layout.walkwayY}) to clear curb & building sprites`
    );
    assert.ok(
      layout.upperExitY - layout.serviceApronY >= 36,
      `Tier ${tier}: upperExitY (${layout.upperExitY}) - serviceApronY (${layout.serviceApronY}) must be >= 36`
    );
    assert.ok(
      layout.canopyRect.y - layout.upperExitY >= 30,
      `Tier ${tier}: canopyRect.y - upperExitY must be >= 30`
    );
    assert.ok(
      layout.lowerRoadY - (layout.canopyRect.y + layout.canopyRect.h) >= 20,
      `Tier ${tier}: lowerRoadY - canopyBottom must be >= 20`
    );
    assert.ok(
      layout.highwayTopY > layout.lowerRoadY,
      `Tier ${tier}: highwayTopY must be below lowerRoadY`
    );

    // Vertically stacked horizontal pump islands + dual-side A/B lanes
    for (let i = 0; i < layout.pumpBays.length; i++) {
      const bay = layout.pumpBays[i];
      assert.ok(bay.laneTopY < bay.pumpY, `Tier ${tier} bay ${i}: laneTopY must be above pumpY`);
      assert.ok(bay.pumpY < bay.laneBottomY, `Tier ${tier} bay ${i}: pumpY must be above laneBottomY`);
      assert.equal(bay.stopX, bay.pumpX);
      assert.equal(bay.laneX, bay.stopX);
      assert.equal(bay.stopY, bay.laneTopY);
      assert.ok(bay.pumpBounds.w > bay.pumpBounds.h, `Tier ${tier} bay ${i}: horizontal island footprint expected`);
      if (i > 0) {
        const prev = layout.pumpBays[i - 1];
        assert.equal(bay.pumpX, prev.pumpX, `Tier ${tier} pumps must be vertically stacked at same X`);
        assert.ok(
          bay.laneTopY - prev.laneBottomY >= 40,
          `Tier ${tier} adjacent lanes ${i - 1}B & ${i}A too close: ${bay.laneTopY - prev.laneBottomY}`
        );
      }
    }

    // Entry queue slots present (4..5) and non-overlapping
    assert.ok(
      layout.queueEntrySlots.length >= 4 && layout.queueEntrySlots.length <= 5,
      `Tier ${tier} must have 4..5 queueEntrySlots`
    );
    for (let i = 1; i < layout.queueEntrySlots.length; i++) {
      const prev = layout.queueEntrySlots[i - 1];
      const curr = layout.queueEntrySlots[i];
      assert.ok(
        Math.hypot(curr.x - prev.x, curr.y - prev.y) >= 55,
        `Tier ${tier} queue slots ${i - 1} & ${i} too close`
      );
    }

    // TIR bay null on Tier 1-2, present on Tier 3-4
    if (tier <= 2) {
      assert.equal(layout.tirBay, null);
    } else {
      assert.ok(layout.tirBay !== null, `Tier ${tier} must include tirBay`);
      assert.ok(layout.tirBay.laneY > layout.tirBay.dispenserY);
      assert.ok(layout.tirBay.laneY < layout.highwayTopY);
    }

    // Front row reorder (5 slots across plotTopY):
    // Slot 1: Yönetim Ofisi, Slot 2: carWash, Slot 3: tireService, Slot 4: market, Slot 5: highwayCafe
    const carWashPlot = layout.facilityPlots.find((p) => p.id === 'carWash')!;
    const tirePlot = layout.facilityPlots.find((p) => p.id === 'tireService')!;
    const marketPlot = layout.facilityPlots.find((p) => p.id === 'market')!;
    const cafePlot = layout.facilityPlots.find((p) => p.id === 'highwayCafe')!;
    const evPlot = layout.facilityPlots.find((p) => p.id === 'evCharger')!;
    assert.ok(carWashPlot && tirePlot && marketPlot && cafePlot && evPlot, `Tier ${tier}: all 5 facilityPlots must exist`);
    assert.equal(layout.officePlot.label, 'Yönetim Ofisi');
    assert.equal(carWashPlot.label, 'Oto Yıkama');
    assert.equal(tirePlot.label, 'Lastik & Bakım');
    assert.equal(marketPlot.label, '7/24 Market');
    assert.equal(cafePlot.label, 'Otoyol Kafe');
    assert.equal(evPlot.label, 'EV Hızlı Şarj');

    const frontRow = [layout.officePlot, carWashPlot, tirePlot, marketPlot, cafePlot];
    let minGap = Number.POSITIVE_INFINITY;
    for (let i = 0; i < frontRow.length; i++) {
      const plot = frontRow[i];
      assert.ok(plot.bounds.y >= 58, `Tier ${tier} front slot ${i} (${plot.label}) encroaches on top 58px HUD band`);
      assert.ok(plot.bounds.x > 0 && plot.bounds.x + plot.bounds.w < layout.worldW);
      if (i > 0) {
        const prev = frontRow[i - 1];
        const gap = plot.bounds.x - (prev.bounds.x + prev.bounds.w);
        assert.ok(gap >= 20, `Tier ${tier} gap between ${prev.label} and ${plot.label} too small: ${gap}`);
        minGap = Math.min(minGap, gap);
      }
    }
    minFacilityGaps.push(minGap);

    // Expanded Rear Land geometry (above front row, y < plotTopY - 22, 380px tall)
    const plotTopY = layout.officePlot.bounds.y;
    assert.equal(layout.rearLandRect.x, layout.forecourtBounds.x);
    assert.equal(layout.rearLandRect.w, layout.forecourtBounds.w);
    assert.equal(layout.rearLandRect.y, plotTopY - 402);
    assert.equal(layout.rearLandRect.h, 380);
    assert.equal(layout.rearLandRect.y + layout.rearLandRect.h, plotTopY - 22);
    assert.equal(layout.rearRoadY, plotTopY - 38);
    assert.equal(layout.rearMidStripY, plotTopY - 170);
    assert.equal(layout.rearUpperRoadY, plotTopY - 208);
    assert.equal(layout.rearEntryX, layout.forecourtBounds.x + 18);
    assert.equal(layout.rearExitX, layout.forecourtBounds.x + layout.forecourtBounds.w - 18);
    assert.ok(
      layout.rearEntryX + 16 < layout.officePlot.bounds.x,
      `Tier ${tier}: rearEntryX (${layout.rearEntryX}) must sit cleanly left of officePlot (${layout.officePlot.bounds.x})`
    );
    assert.ok(
      layout.rearExitX - 16 > cafePlot.bounds.x + cafePlot.bounds.w,
      `Tier ${tier}: rearExitX (${layout.rearExitX}) must sit cleanly right of highwayCafe (${cafePlot.bounds.x + cafePlot.bounds.w})`
    );
    assert.deepEqual(evPlot.bounds, layout.rearEvRect, `Tier ${tier}: evCharger facilityPlot must match rearEvRect`);
    assert.ok(
      layout.rearSolarRect.x >= layout.rearEvRect.x + layout.rearEvRect.w + 20,
      `Tier ${tier}: rearSolarRect must sit >= 20px right of rearEvRect`
    );
    assert.ok(
      layout.rearSolarRect.y + layout.rearSolarRect.h < layout.rearRoadY - 8,
      `Tier ${tier}: rearSolarRect must stay above rearRoadY`
    );

    // 4 Rear Facility Plots across top row of Rear Land (fuelSilo, driverRest, detailGarage, greenPark), zero overlap
    assert.deepEqual(
      layout.rearFacilityPlots.map((p) => p.id),
      ['fuelSilo', 'driverRest', 'detailGarage', 'greenPark']
    );
    assert.deepEqual(
      layout.rearFacilityPlots.map((p) => p.label),
      ['Yakıt Silosu', 'Şoför Dinlenme', 'VIP Detay Garajı', 'Yeşil Park']
    );
    for (let i = 0; i < layout.rearFacilityPlots.length; i++) {
      const rp = layout.rearFacilityPlots[i];
      assert.equal(rp.bounds.y, plotTopY - 368);
      assert.equal(rp.bounds.h, 112);
      assert.ok(rp.bounds.w >= 154 && rp.bounds.w <= 220, `Tier ${tier} rear plot width ${rp.bounds.w} out of 154..220`);
      assert.ok(rp.bounds.x >= layout.rearLandRect.x + 20);
      assert.ok(rp.bounds.x + rp.bounds.w <= layout.rearLandRect.x + layout.rearLandRect.w - 20);
      assert.ok(
        rp.bounds.y + rp.bounds.h < layout.rearUpperRoadY - 30,
        `Tier ${tier} rear plot ${rp.id} must leave generous apron above rearUpperRoadY`
      );
      assert.ok(
        layout.rearUpperRoadY < layout.rearMidStripY &&
          layout.rearMidStripY < layout.rearEvRect.y &&
          layout.rearMidStripY < layout.rearSolarRect.y,
        `Tier ${tier} rearUpperRoadY & rearMidStripY must cleanly separate upper and lower rows`
      );
      if (i > 0) {
        const prev = layout.rearFacilityPlots[i - 1];
        assert.ok(
          rp.bounds.x - (prev.bounds.x + prev.bounds.w) >= 20,
          `Tier ${tier} rear plots ${prev.id} & ${rp.id} must have >= 20px gap`
        );
      }
    }

    // Zero pairwise rectangle overlap across ALL major buildings, rear plots, pumps, TIR, parking, and props
    const rectsOverlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
      a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const namedBoxes: Array<{ name: string; box: { x: number; y: number; w: number; h: number } }> = [
      { name: 'officePlot', box: layout.officePlot.bounds },
      ...layout.facilityPlots.map((p) => ({ name: `facility:${p.id}`, box: p.bounds })),
      ...layout.rearFacilityPlots.map((p) => ({ name: `rear:${p.id}`, box: p.bounds })),
      { name: 'rearSolarRect', box: layout.rearSolarRect },
      ...layout.pumpBays.map((b) => ({ name: `pump:${b.index}`, box: b.pumpBounds })),
      ...(layout.tirBay ? [{ name: 'tirBay', box: layout.tirBay.bounds }] : []),
      { name: 'parkingAreaRect', box: layout.parkingAreaRect },
      { name: 'totem', box: { x: layout.totemPos.x - 44, y: layout.totemPos.y - 36, w: 88, h: 72 } },
      { name: 'ledSign', box: { x: layout.ledSignPos.x - 36, y: layout.ledSignPos.y - 18, w: 72, h: 36 } },
      { name: 'airWater', box: { x: layout.airWaterPos.x - 16, y: layout.airWaterPos.y - 16, w: 32, h: 32 } },
    ];
    for (let i = 0; i < namedBoxes.length; i++) {
      for (let j = i + 1; j < namedBoxes.length; j++) {
        assert.equal(
          rectsOverlap(namedBoxes[i].box, namedBoxes[j].box),
          false,
          `Tier ${tier}: ${namedBoxes[i].name} overlaps ${namedBoxes[j].name}`
        );
      }
    }

    // Drive-in bay slots (carWash, tireService inside front plots; evSlots inside rearEvRect)
    const checkDriveInSlots = (
      label: string,
      slots: { x: number; y: number }[],
      plot: { x: number; y: number; w: number; h: number; bounds: { x: number; y: number; w: number; h: number } },
      yRatio: number
    ) => {
      const expectedY = Math.round(plot.bounds.y + plot.bounds.h * yRatio);
      for (let i = 0; i < slots.length; i++) {
        assert.equal(slots[i].y, expectedY, `Tier ${tier} ${label} slot ${i} y must equal interior bay Y`);
        assert.equal(
          pointInRect(slots[i].x, slots[i].y, plot.bounds, 0),
          true,
          `Tier ${tier} ${label} slot ${i} must lie inside its facility plot bounds`
        );
        assert.ok(
          slots[i].x >= plot.bounds.x + 18 && slots[i].x <= plot.bounds.x + plot.bounds.w - 18,
          `Tier ${tier} ${label} slot ${i} must keep >= 18px horizontal clearance from plot walls`
        );
        if (i > 0) {
          const dist = Math.hypot(slots[i].x - slots[i - 1].x, slots[i].y - slots[i - 1].y);
          assert.ok(dist >= 36, `Tier ${tier} ${label} slots ${i - 1} & ${i} too close: ${dist}`);
        }
      }
      if (slots.length > 0) {
        const avgX = slots.reduce((sum, s) => sum + s.x, 0) / slots.length;
        assert.equal(avgX, plot.x, `Tier ${tier} ${label} slots must be centered on facility plot`);
      }
    };
    checkDriveInSlots('carWash', layout.facilityServiceSlots.carWash, carWashPlot, 0.58);
    checkDriveInSlots('tireService', layout.facilityServiceSlots.tireService, tirePlot, 0.58);
    checkDriveInSlots('evSlots', layout.facilityServiceSlots.evSlots, evPlot, 0.62);
    assert.equal(layout.facilityServiceSlots.market[0].y, layout.serviceApronY);
    assert.equal(layout.facilityServiceSlots.highwayCafe[0].y, layout.serviceApronY);

    const frontDriveInSlots = [
      ...layout.facilityServiceSlots.carWash,
      ...layout.facilityServiceSlots.tireService,
    ].sort((a, b) => a.x - b.x);
    for (let i = 1; i < frontDriveInSlots.length; i++) {
      const dist = Math.hypot(
        frontDriveInSlots[i].x - frontDriveInSlots[i - 1].x,
        frontDriveInSlots[i].y - frontDriveInSlots[i - 1].y
      );
      assert.ok(dist >= 36, `Tier ${tier} adjacent front drive-in slots ${i - 1} & ${i} too close: ${dist}`);
    }

    // Right-side parking pockets, parkingAreaRect, and 6 well-spaced parkingSlots on ALL 4 tiers
    assert.ok(layout.parkingPockets.length >= 2, `Tier ${tier} should include right-side parking pockets`);
    assert.equal(layout.parkingSlots.length, 6, `Tier ${tier} must provide 6 parkingSlots`);
    assert.ok(
      layout.parkingAreaRect.x > layout.exitX + 20,
      `Tier ${tier} parkingAreaRect must sit cleanly right of exitX`
    );
    assert.ok(
      layout.parkingAreaRect.y + layout.parkingAreaRect.h < layout.highwayTopY - 20,
      `Tier ${tier} parkingAreaRect must stay above highwayTopY`
    );
    for (let i = 0; i < layout.parkingSlots.length; i++) {
      const slot = layout.parkingSlots[i];
      assert.equal(
        pointInRect(slot.x, slot.y, layout.parkingAreaRect, 0),
        true,
        `Tier ${tier} parkingSlot ${i} must lie inside parkingAreaRect`
      );
      if (i > 0) {
        const prev = layout.parkingSlots[i - 1];
        assert.ok(
          Math.hypot(slot.x - prev.x, slot.y - prev.y) >= 44,
          `Tier ${tier} parkingSlots ${i - 1} & ${i} too close`
        );
      }
    }

    // Bottom-left totemPos and bottom-right ledSignPos
    assert.ok(
      layout.totemPos.x < layout.entryX && layout.totemPos.x >= 68,
      `Tier ${tier} totemPos must sit in bottom-left corner with room for ~136px width`
    );
    assert.ok(
      layout.totemPos.y + 47 < layout.highwayTopY && layout.totemPos.y - 47 > layout.tankHatchYs.lpg,
      `Tier ${tier} totemPos must sit above highwayTopY and clear of tankHatchYs`
    );
    assert.ok(
      layout.ledSignPos.x > layout.exitX + 55 && layout.ledSignPos.x + 44 < layout.worldW,
      `Tier ${tier} ledSignPos must sit in bottom-right corner clear of exitX`
    );
    assert.ok(
      layout.ledSignPos.y + 22 < layout.highwayTopY &&
        layout.ledSignPos.y - 22 > layout.parkingAreaRect.y + layout.parkingAreaRect.h,
      `Tier ${tier} ledSignPos must sit above highwayTopY and below parkingAreaRect`
    );

    // Build ALL vehicle (both top & bottom lanes), queue dispatch, TIR bay, tanker, and facility service paths
    const paths: Array<{ name: string; path: ReturnType<typeof getBayEntryPath>; ownFacilityId?: string }> = [
      ...layout.pumpBays.map((b) => ({ name: `t${tier}_entry_bay_${b.index}_top`, path: getBayEntryPath(layout, b.index, 'top') })),
      ...layout.pumpBays.map((b) => ({ name: `t${tier}_entry_bay_${b.index}_bottom`, path: getBayEntryPath(layout, b.index, 'bottom') })),
      ...layout.pumpBays.map((b) => ({ name: `t${tier}_exit_bay_${b.index}_top`, path: getBayExitPath(layout, b.index, 'top') })),
      ...layout.pumpBays.map((b) => ({ name: `t${tier}_exit_bay_${b.index}_bottom`, path: getBayExitPath(layout, b.index, 'bottom') })),
      { name: `t${tier}_queue_dispatch_top`, path: getBayEntryFromQueuePathForLayout(layout, layout.queueEntrySlots[0], 0, 'top') },
      { name: `t${tier}_queue_dispatch_bottom`, path: getBayEntryFromQueuePathForLayout(layout, layout.queueEntrySlots[0], layout.pumpBays.length - 1, 'bottom') },
      ...(layout.tirBay
        ? [
            { name: `t${tier}_tir_entry`, path: getTirBayEntryPathForLayout(layout) },
            { name: `t${tier}_tir_exit`, path: getTirBayExitPathForLayout(layout) },
          ]
        : []),
      { name: `t${tier}_tanker_entry`, path: getTankerEntryPath(layout) },
      { name: `t${tier}_tanker_exit`, path: getTankerExitPath(layout) },
      ...layout.facilityServiceSlots.carWash.map((_, i) => ({
        name: `t${tier}_carwash_entry_${i}`,
        path: getCarWashEntryPath(layout, i),
        ownFacilityId: 'carWash',
      })),
      ...layout.facilityServiceSlots.carWash.map((_, i) => ({
        name: `t${tier}_carwash_exit_${i}`,
        path: getCarWashExitPath(layout, i),
        ownFacilityId: 'carWash',
      })),
      ...layout.facilityServiceSlots.tireService.map((_, i) => ({
        name: `t${tier}_tire_entry_${i}`,
        path: getTireServiceEntryPath(layout, i),
        ownFacilityId: 'tireService',
      })),
      ...layout.facilityServiceSlots.tireService.map((_, i) => ({
        name: `t${tier}_tire_exit_${i}`,
        path: getTireServiceExitPath(layout, i),
        ownFacilityId: 'tireService',
      })),
      ...layout.facilityServiceSlots.evSlots.map((_, i) => ({
        name: `t${tier}_ev_entry_${i}`,
        path: getEvEntryPath(layout, i),
        ownFacilityId: 'evCharger',
      })),
      ...layout.facilityServiceSlots.evSlots.map((_, i) => ({
        name: `t${tier}_ev_exit_${i}`,
        path: getEvExitPath(layout, i),
        ownFacilityId: 'evCharger',
      })),
    ];

    // Bay entry paths end facing East (angle === 0)
    for (const bay of layout.pumpBays) {
      const endTop = samplePathAtDistance(getBayEntryPath(layout, bay.index, 'top'), 99999);
      assert.ok(Math.abs(endTop.angle) < 1e-6, `Tier ${tier} bay ${bay.index} top entry must end facing East`);
      const endBot = samplePathAtDistance(getBayEntryPath(layout, bay.index, 'bottom'), 99999);
      assert.ok(Math.abs(endBot.angle) < 1e-6, `Tier ${tier} bay ${bay.index} bottom entry must end facing East`);
    }

    for (const { name, path, ownFacilityId } of paths) {
      assert.ok(path.totalLength > 100, `${name} should have valid length`);
      const samples = 160;
      for (let i = 0; i <= samples; i++) {
        const dist = (path.totalLength * i) / samples;
        const p = samplePathAtDistance(path, dist);

        // Must never clip officePlot, rearSolarRect, rearFacilityPlots, or any OTHER facility building
        assert.equal(
          pointInRect(p.x, p.y, layout.officePlot.bounds, 8),
          false,
          `${name} clipped officePlot at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
        );
        assert.equal(
          pointInRect(p.x, p.y, layout.rearSolarRect, 8),
          false,
          `${name} clipped rearSolarRect at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
        );
        for (const rplot of layout.rearFacilityPlots) {
          assert.equal(
            pointInRect(p.x, p.y, rplot.bounds, 8),
            false,
            `${name} clipped rear facility ${rplot.id} at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
          );
        }
        for (const plot of layout.facilityPlots) {
          if (ownFacilityId && plot.id === ownFacilityId) continue;
          assert.equal(
            pointInRect(p.x, p.y, plot.bounds, 8),
            false,
            `${name} clipped facility ${plot.id} at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
          );
        }

        // Must never clip any pump island (pad 8 >= 4)
        for (const bay of layout.pumpBays) {
          assert.equal(
            pointInRect(p.x, p.y, bay.pumpBounds, 8),
            false,
            `${name} clipped pump ${bay.index} at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
          );
        }

        // Must never clip TIR dispenser island
        if (layout.tirBay) {
          assert.equal(
            pointInRect(p.x, p.y, layout.tirBay.bounds, 8),
            false,
            `${name} clipped TIR dispenser at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
          );
        }

        // Must never clip decorative parking pockets
        for (const pocket of layout.parkingPockets) {
          assert.equal(
            pointInRect(p.x, p.y, pocket, 4),
            false,
            `${name} clipped parking pocket at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
          );
        }

        // Landscaping trees must never block any path
        for (const tree of layout.landscapingTrees) {
          assert.ok(
            Math.hypot(p.x - tree.x, p.y - tree.y) >= 12,
            `${name} clipped tree at (${tree.x}, ${tree.y}) from (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
          );
        }
      }
    }

    // Verify EV entry/exit routes travel via rearEntryX / rearExitX and rearRoadY cleanly
    for (let slotIdx = 0; slotIdx < layout.facilityServiceSlots.evSlots.length; slotIdx++) {
      const evIn = getEvEntryPathForLayout(layout, slotIdx);
      const evOut = getEvExitPathForLayout(layout, slotIdx);
      let sawRearEntryRamp = false;
      let sawRearRoadIn = false;
      for (let i = 0; i <= 140; i++) {
        const p = samplePathAtDistance(evIn, (evIn.totalLength * i) / 140);
        if (Math.abs(p.x - layout.rearEntryX) < 1 && p.y < layout.officePlot.bounds.y + layout.officePlot.bounds.h && p.y > layout.rearRoadY + 18) {
          sawRearEntryRamp = true;
        }
        if (Math.abs(p.y - layout.rearRoadY) < 1 && p.x > layout.rearEntryX + 18) {
          sawRearRoadIn = true;
        }
      }
      assert.equal(sawRearEntryRamp, true, `Tier ${tier} EV entry slot ${slotIdx} must ascend rearEntryX ramp`);
      assert.equal(sawRearRoadIn, true, `Tier ${tier} EV entry slot ${slotIdx} must travel along rearRoadY`);

      let sawRearExitRamp = false;
      let sawRearRoadOut = false;
      for (let i = 0; i <= 140; i++) {
        const p = samplePathAtDistance(evOut, (evOut.totalLength * i) / 140);
        if (Math.abs(p.y - layout.rearRoadY) < 1 && p.x > layout.rearEvRect.x + layout.rearEvRect.w) {
          sawRearRoadOut = true;
        }
        if (Math.abs(p.x - layout.rearExitX) < 1 && p.y < layout.upperExitY - 18 && p.y > layout.rearRoadY + 18) {
          sawRearExitRamp = true;
        }
      }
      assert.equal(sawRearRoadOut, true, `Tier ${tier} EV exit slot ${slotIdx} must travel east along rearRoadY`);
      assert.equal(sawRearExitRamp, true, `Tier ${tier} EV exit slot ${slotIdx} must descend rearExitX ramp`);
    }

    // Parking entry (UP along parkingApproachX) and exit (DOWN along exitX) paths must never clip obstacles or share vertical lanes
    const lastBay = layout.pumpBays[layout.pumpBays.length - 1];
    for (let slotIdx = 0; slotIdx < layout.parkingSlots.length; slotIdx++) {
      const slot = layout.parkingSlots[slotIdx];
      const pEntry = getParkingEntryPathForLayout(layout, slotIdx);
      const pFromBay = getParkingFromPointPathForLayout(
        layout,
        { x: lastBay.stopX, y: lastBay.laneBottomY },
        slotIdx
      );
      const pExit = getParkingExitPathForLayout(layout, slotIdx);

      // Entry path travels vertically UP along parkingApproachX (angle ~ -PI/2) and never travels vertically along exitX
      let sawUpOnApproach = false;
      for (let i = 0; i <= 120; i++) {
        const p = samplePathAtDistance(pEntry, (pEntry.totalLength * i) / 120);
        if (Math.abs(p.x - layout.parkingApproachX) < 1 && p.angle < -1.2 && p.angle > -2.0) {
          sawUpOnApproach = true;
        }
        assert.equal(
          Math.abs(p.x - layout.exitX) < 1 && Math.abs(Math.sin(p.angle)) > 0.8,
          false,
          `Tier ${tier} parking entry slot ${slotIdx} must not travel vertically along exitX`
        );
      }
      assert.equal(sawUpOnApproach, true, `Tier ${tier} parking entry slot ${slotIdx} must travel UP along parkingApproachX`);

      // Exit path travels vertically DOWN along exitX (angle ~ +PI/2)
      let sawDownOnExit = false;
      for (let i = 0; i <= 120; i++) {
        const p = samplePathAtDistance(pExit, (pExit.totalLength * i) / 120);
        if (Math.abs(p.x - layout.exitX) < 1 && p.angle > 1.2 && p.angle < 2.0) {
          sawDownOnExit = true;
        }
      }
      assert.equal(sawDownOnExit, true, `Tier ${tier} parking exit slot ${slotIdx} must travel DOWN along exitX`);

      // Verify end of entry reaches slot and zero collisions with facilities, pumps, TIR, and trees
      const endEntry = samplePathAtDistance(pEntry, pEntry.totalLength);
      assert.ok(Math.hypot(endEntry.x - slot.x, endEntry.y - slot.y) < 1);
      const endFromBay = samplePathAtDistance(pFromBay, pFromBay.totalLength);
      assert.ok(Math.hypot(endFromBay.x - slot.x, endFromBay.y - slot.y) < 1);

      for (const { label, path } of [
        { label: `t${tier}_park_entry_${slotIdx}`, path: pEntry },
        { label: `t${tier}_park_from_bay_${slotIdx}`, path: pFromBay },
        { label: `t${tier}_park_exit_${slotIdx}`, path: pExit },
      ]) {
        for (let i = 0; i <= 120; i++) {
          const p = samplePathAtDistance(path, (path.totalLength * i) / 120);
          for (const plot of layout.facilityPlots) {
            assert.equal(pointInRect(p.x, p.y, plot.bounds, 8), false, `${label} clipped facility ${plot.id}`);
          }
          for (const bay of layout.pumpBays) {
            assert.equal(pointInRect(p.x, p.y, bay.pumpBounds, 8), false, `${label} clipped pump ${bay.index}`);
          }
          if (layout.tirBay) {
            assert.equal(pointInRect(p.x, p.y, layout.tirBay.bounds, 8), false, `${label} clipped TIR dispenser`);
          }
          for (const tree of layout.landscapingTrees) {
            assert.ok(
              Math.hypot(p.x - tree.x, p.y - tree.y) >= 12,
              `${label} clipped tree at (${tree.x}, ${tree.y}) from (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
            );
          }
        }
      }
    }

    // Landscaping trees must never sit inside officePlot, any facility plot, rear plots, solar farm, or parking pocket
    for (const tree of layout.landscapingTrees) {
      assert.equal(pointInRect(tree.x, tree.y, layout.officePlot.bounds, 2), false, `Tier ${tier} tree inside officePlot`);
      assert.equal(pointInRect(tree.x, tree.y, layout.rearSolarRect, 2), false, `Tier ${tier} tree inside rearSolarRect`);
      for (const rplot of layout.rearFacilityPlots) {
        assert.equal(pointInRect(tree.x, tree.y, rplot.bounds, 2), false, `Tier ${tier} tree inside rear ${rplot.id}`);
      }
      for (const plot of layout.facilityPlots) {
        assert.equal(pointInRect(tree.x, tree.y, plot.bounds, 2), false, `Tier ${tier} tree inside ${plot.id}`);
      }
      for (const pocket of layout.parkingPockets) {
        assert.equal(pointInRect(tree.x, tree.y, pocket, 2), false, `Tier ${tier} tree inside parking pocket`);
      }
    }
  }

  // Facility horizontal gap grows strictly across all 4 tiers: gap(4) > gap(3) > gap(2) > gap(1) >= 20
  assert.ok(minFacilityGaps[0] >= 20, `Tier 1 facility gap expected >= 20, got ${minFacilityGaps[0]}`);
  assert.ok(
    minFacilityGaps[1] > minFacilityGaps[0],
    `Tier 2 gap (${minFacilityGaps[1]}) must exceed Tier 1 (${minFacilityGaps[0]})`
  );
  assert.ok(
    minFacilityGaps[2] > minFacilityGaps[1],
    `Tier 3 gap (${minFacilityGaps[2]}) must exceed Tier 2 (${minFacilityGaps[1]})`
  );
  assert.ok(
    minFacilityGaps[3] > minFacilityGaps[2],
    `Tier 4 gap (${minFacilityGaps[3]}) must exceed Tier 3 (${minFacilityGaps[2]})`
  );

  // Backwards-compatible Tier-1 default exports remain intact
  assert.equal(FACILITY_PLOTS.length, 5);
  assert.equal(PUMP_BAYS.length, 4);
  assert.ok(getBayEntryPath(0).totalLength > 100);
  assert.ok(getBayExitPath(0).totalLength > 100);
  assert.ok(getCarWashEntryPath().totalLength > 100);
  assert.ok(getCarWashExitPath().totalLength > 100);
  assert.ok(getTireServiceEntryPath().totalLength > 100);
  assert.ok(getTireServiceExitPath().totalLength > 100);
  assert.ok(getEvEntryPath(0).totalLength > 100);
  assert.ok(getEvExitPath(1).totalLength > 100);
  assert.ok(getTankerEntryPath().totalLength > 100);
  assert.ok(getTankerExitPath().totalLength > 100);
});

test('Legacy v1 save envelope migrates cleanly through v2 and v3 to v4 format', () => {
  const storage = makeMemoryStorage();
  const frozenV1: SaveDataV1 = {
    version: 1,
    savedAt: 1735000000000,
    stationName: 'Anadolu Yıldız',
    branchIndex: 0,
    cash: 4200,
    fuel: 360,
    pricingPolicy: 'balanced',
    marketTier: 'cheap',
    marketTimerSec: 21,
    dayTimeHours: 14.25,
    activeWeather: 'sunny',
    weatherTimerSec: 50,
    upgrades: {
      pumps: 2,
      turboNozzle: 1,
      fuelQuality: 1,
      tankCapacity: 0,
      solarRoof: 0,
      autoTanker: 0,
    },
    staff: {
      attendant: 1,
      cashier: 0,
      ledSign: 1,
      manager: 0,
    },
    facilities: {
      market: 1,
      carWash: 0,
      tireService: 0,
      evCharger: 0,
      highwayCafe: 0,
    },
    missionIndex: 3,
    claimedAchievements: ['ach_first_car'],
    stats: {
      totalEarned: 8500,
      branchEarned: 8500,
      carsServed: 18,
      vipServed: 2,
      litersSold: 540,
      maxCombo: 4,
      pumpsRepaired: 1,
      tankersCalled: 2,
      playTimeSec: 420,
      incomeHistory: [12, 18, 25],
    },
    settings: {
      soundEnabled: true,
      soundVolume: 0.55,
      quality: 'balanced',
      timeLock: 'auto',
      weatherMode: 'auto',
      gameSpeed: 1,
      reduceMotion: false,
    },
  };

  assert.equal(LEGACY_V1_PRIMARY_KEY, 'petrol_ofisi_tycoon_save_v1');
  storage.setItem(LEGACY_V1_PRIMARY_KEY, makeEnvelope(frozenV1 as unknown as Record<string, unknown>));

  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.migratedFromV1, true);
  assert.equal(loaded.migratedFromLegacy, true);
  assert.equal(loaded.recoveredFromBackup, false);
  assert.equal(loaded.refusedNewerVersion, false);

  assert.equal(loaded.data.version, 6);
  assert.equal(loaded.data.stationExpansion, 1);
  assert.equal(loaded.data.stationName, 'Anadolu Yıldız');
  assert.equal(loaded.data.cash, 4200);
  assert.equal(loaded.data.upgrades.pumps, 2);
  assert.equal(loaded.data.starRating, 3.5);
  assert.equal(loaded.data.staff.technician, 0);
  assert.equal(loaded.data.staff.security, 0);
  assert.equal(loaded.data.staff.detailer, 0);
  assert.equal(loaded.data.staff.barista, 0);
  assert.equal(loaded.data.staffOps.training.technician, 0);
  assert.equal(loaded.data.investments.dualSideFueling, 0);
  assert.equal(loaded.data.investments.heavyTruckBay, 0);
  assert.equal(loaded.data.investments.smartAutomation, 0);
  assert.equal(loaded.data.investments.prestigeCanopy, 0);

  // maxCap = 300 (tankCapacity 0); 360 * 0.6/0.55/0.5 = 216/198/180
  assert.equal(loaded.data.fuels.benzin, 216);
  assert.equal(loaded.data.fuels.dizel, 198);
  assert.equal(loaded.data.fuels.lpg, 180);

  assert.deepEqual(loaded.data.marketTiers, {
    benzin: 'cheap',
    dizel: 'cheap',
    lpg: 'cheap',
  });
  assert.equal(loaded.data.marketHistory.benzin.at(-1), FUEL_MARKET_TIERS.cheap.costMult);
  assert.equal(loaded.data.marketHistory.dizel.at(-1), FUEL_MARKET_TIERS.cheap.costMult);
  assert.equal(loaded.data.marketHistory.lpg.at(-1), FUEL_MARKET_TIERS.cheap.costMult);
  assert.equal(loaded.data.stats.evCharged, 0);
  assert.equal(loaded.data.stats.carsWashed, 0);
  assert.equal(loaded.data.stats.tiresServiced, 0);
  assert.equal(loaded.data.stats.specialServed, 0);
  assert.equal(loaded.data.competitor.marketShare, 52);
  assert.equal(loaded.data.loyalty.tier, 0);
  assert.equal(loaded.data.staffOps.shiftMode, 'standard');
  assert.equal(loaded.data.settings.ambientVolume, 0.45);
  assert.equal(loaded.data.settings.hapticsEnabled, true);
  assert.equal(loaded.data.settings.orientationMode, 'auto');
  assert.equal(loaded.data.settings.themeMode, 'light');
  assert.equal(loaded.data.settings.ftueCompleted, true);
});

test('Save system v6 atomic round-trip, stationExpansion, 8 staff roles, 8 investments, backup recovery, and newer-version (99) refusal', () => {
  assert.equal(SAVE_PRIMARY_KEY, 'petrol_ofisi_tycoon_save_v6');
  const storage = makeMemoryStorage();
  const s1 = createRuntimeState(createInitialSaveData('Anadolu Petrol'), false);
  s1.cash = 1234;
  s1.stationExpansion = 2;
  s1.upgrades.pumps = 5;
  s1.staff.technician = 2;
  s1.staff.barista = 3;
  s1.investments.solarFarm = 2;
  s1.investments.dualSideFueling = 1;
  s1.fuels = { benzin: 140, dizel: 200, lpg: 90 };
  s1.competitor.marketShare = 61.5;
  s1.loyalty.tier = 2;
  s1.loyalty.members = 24;
  s1.staffOps.shiftMode = 'double';
  s1.staffOps.training.attendant = 2;
  s1.staffOps.training.technician = 1;
  s1.settings.themeMode = 'dark';
  assert.equal(saveGameAtomic(extractSaveData(s1), storage), true);

  const s2 = createRuntimeState(createInitialSaveData('Anadolu Petrol'), true);
  s2.cash = 9876;
  s2.stationExpansion = 4;
  s2.upgrades.pumps = 6;
  s2.staff.attendant = 8;
  s2.staff.detailer = 5;
  s2.investments.dualSideFueling = 1;
  s2.investments.heavyTruckBay = 1;
  s2.investments.megaReserve = 2;
  s2.investments.prestigeCanopy = 3;
  s2.fuels = { benzin: 1100, dizel: 950, lpg: 820 };
  s2.competitor.marketShare = 74;
  s2.settings.fontSize = 'large';
  assert.equal(saveGameAtomic(extractSaveData(s2), storage), true);

  // Normal load returns latest v6 save
  const loadedOk = loadGameSafe(storage);
  assert.equal(loadedOk.found, true);
  assert.equal(loadedOk.recoveredFromBackup, false);
  assert.equal(loadedOk.migratedFromV1, false);
  assert.equal(loadedOk.migratedFromLegacy, false);
  assert.equal(loadedOk.refusedNewerVersion, false);
  assert.equal(loadedOk.data.version, 6);
  assert.equal(loadedOk.data.stationExpansion, 4);
  assert.equal(loadedOk.data.cash, 9876);
  assert.equal(loadedOk.data.upgrades.pumps, 6);
  assert.equal(loadedOk.data.staff.attendant, 8);
  assert.equal(loadedOk.data.staff.detailer, 5);
  assert.equal(loadedOk.data.investments.dualSideFueling, 1);
  assert.equal(loadedOk.data.investments.heavyTruckBay, 1);
  assert.equal(loadedOk.data.investments.megaReserve, 2);
  assert.equal(loadedOk.data.investments.prestigeCanopy, 3);
  assert.equal(loadedOk.data.fuels.benzin, 1100);
  assert.equal(loadedOk.data.fuels.lpg, 820);
  assert.equal(loadedOk.data.competitor.marketShare, 74);
  assert.equal(loadedOk.data.settings.fontSize, 'large');

  // Corrupt primary save -> falls back to backup (s1) and self-heals primary
  storage.setItem(SAVE_PRIMARY_KEY, '{"checksum":"bad","payload":{"version":6');
  const recovered = loadGameSafe(storage);
  assert.equal(recovered.found, true);
  assert.equal(recovered.recoveredFromBackup, true);
  assert.equal(recovered.refusedNewerVersion, false);
  assert.equal(recovered.data.stationExpansion, 2);
  assert.equal(recovered.data.cash, 1234);
  assert.equal(recovered.data.upgrades.pumps, 5);
  assert.equal(recovered.data.staff.technician, 2);
  assert.equal(recovered.data.staff.barista, 3);
  assert.equal(recovered.data.investments.solarFarm, 2);
  assert.equal(recovered.data.investments.dualSideFueling, 1);
  assert.equal(recovered.data.fuels.benzin, 140);
  assert.equal(recovered.data.competitor.marketShare, 61.5);
  assert.equal(recovered.data.loyalty.tier, 2);
  assert.equal(recovered.data.loyalty.members, 24);
  assert.equal(recovered.data.staffOps.shiftMode, 'double');
  assert.equal(recovered.data.staffOps.training.attendant, 2);
  assert.equal(recovered.data.staffOps.training.technician, 1);
  assert.equal(recovered.data.settings.themeMode, 'dark');

  const healed = loadGameSafe(storage);
  assert.equal(healed.found, true);
  assert.equal(healed.recoveredFromBackup, false);
  assert.equal(healed.data.cash, 1234);
  assert.equal(healed.data.stationExpansion, 2);

  // Forged valid FNV-1a envelope with version 99 -> refused cleanly
  const sFuture = makeMemoryStorage();
  const futurePayload = { ...extractSaveData(s1), version: 99 };
  sFuture.setItem(SAVE_PRIMARY_KEY, makeEnvelope(futurePayload as unknown as Record<string, unknown>));

  const refused = loadGameSafe(sFuture);
  assert.equal(refused.refusedNewerVersion, true);
  assert.equal(refused.found, false);
  assert.equal(refused.recoveredFromBackup, false);
  assert.equal(refused.data.version, 6);
});

test('3-tank getTankerRefillQuote supports single fuel, all, partial low-cash, and emergency free refill', () => {
  const state = createRuntimeState(createInitialSaveData('Test İstasyon'), false);
  // maxCap = 300 with tankCapacity = 0
  state.marketTiers = { benzin: 'normal', dizel: 'normal', lpg: 'normal' };

  // 1) Single fuel full refill
  state.cash = 5000;
  state.fuels = { benzin: 100, dizel: 120, lpg: 80 };
  const singleQuote = getTankerRefillQuote(state, 'benzin');
  assert.equal(singleQuote.target, 'benzin');
  assert.equal(singleQuote.missingLiters, 200);
  assert.equal(singleQuote.affordableLiters, 200);
  assert.equal(singleQuote.isEmergencyFree, false);
  assert.deepEqual(singleQuote.deliveries, { benzin: 200 });

  // 2) 'all' full refill
  const allQuote = getTankerRefillQuote(state, 'all');
  assert.equal(allQuote.target, 'all');
  assert.equal(allQuote.missingLiters, 200 + 180 + 220);
  assert.equal(allQuote.affordableLiters, 600);
  assert.equal(allQuote.isEmergencyFree, false);
  assert.deepEqual(allQuote.deliveries, { benzin: 200, dizel: 180, lpg: 220 });
  assert.ok(allQuote.actualCost > 0 && allQuote.actualCost === allQuote.fullCost);

  // 3) Partial refill when cash is insufficient for full refill (all & single)
  state.cash = 80;
  const partialAll = getTankerRefillQuote(state, 'all');
  assert.equal(partialAll.isEmergencyFree, false);
  assert.ok(partialAll.affordableLiters >= 30 && partialAll.affordableLiters < partialAll.missingLiters);
  assert.ok(partialAll.actualCost <= 80 && partialAll.actualCost > 0);
  const partialAllSum = Object.values(partialAll.deliveries).reduce((acc, v) => acc + (v ?? 0), 0);
  assert.equal(partialAllSum, partialAll.affordableLiters);

  state.cash = 40;
  const partialSingle = getTankerRefillQuote(state, 'benzin');
  assert.equal(partialSingle.isEmergencyFree, false);
  assert.ok(partialSingle.affordableLiters >= 30 && partialSingle.affordableLiters < 200);
  assert.ok(partialSingle.actualCost <= 40 && partialSingle.actualCost > 0);
  assert.equal(partialSingle.deliveries.benzin, partialSingle.affordableLiters);

  // 4) Emergency free refill when targeted tank < 30 L and player is broke
  state.cash = 0;
  state.fuels = { benzin: 10, dizel: 200, lpg: 200 };
  const emSingle = getTankerRefillQuote(state, 'benzin');
  assert.equal(emSingle.isEmergencyFree, true);
  assert.equal(emSingle.actualCost, 0);
  assert.equal(emSingle.affordableLiters, 100);
  assert.deepEqual(emSingle.deliveries, { benzin: 100 });

  const emAll = getTankerRefillQuote(state, 'all');
  assert.equal(emAll.isEmergencyFree, true);
  assert.equal(emAll.actualCost, 0);
  assert.equal(emAll.affordableLiters, 100);
  assert.deepEqual(emAll.deliveries, { benzin: 100 });

  // Non-critical targeted tank when broke is NOT eligible for emergency free refill
  const nonCritical = getTankerRefillQuote(state, 'dizel');
  assert.equal(nonCritical.isEmergencyFree, false);
  assert.equal(nonCritical.affordableLiters, 0);
  assert.deepEqual(nonCritical.deliveries, {});
});

test('Economy upgrades and expandToNextBranch resets 3 tanks & upgrades while keeping totalEarned & branchIndex', () => {
  const state = createRuntimeState(createInitialSaveData('Test İstasyon'), false);
  state.cash = 2000;

  assert.equal(buyStationUpgrade(state, 'pumps').ok, true);
  assert.equal(buyStationUpgrade(state, 'tankCapacity').ok, true);
  assert.equal(buyStaffUpgrade(state, 'attendant').ok, true);
  assert.equal(buyFacilityUpgrade(state, 'market').ok, true);
  assert.equal(state.upgrades.pumps, 2);
  assert.equal(state.upgrades.tankCapacity, 1);
  assert.equal(state.staff.attendant, 1);
  assert.equal(state.facilities.market, 1);

  state.fuels = { benzin: 40, dizel: 55, lpg: 70 };

  // Branch expansion unlocks at 15000 lifetime earned
  addCash(state, 16000);
  const totalEarnedBefore = state.stats.totalEarned;
  const check = canExpandToNextBranch(state);
  assert.equal(check.canExpand, true);
  assert.equal(check.nextBranch?.city, 'Ankara');

  const exp = expandToNextBranch(state);
  assert.equal(exp.ok, true);
  assert.equal(exp.newBranchIndex, 1);
  assert.equal(state.branchIndex, 1);
  assert.equal(state.stats.totalEarned, totalEarnedBefore);
  assert.equal(state.stats.branchEarned, 0);

  // Upgrades, staff, facilities, and 3 tanks reset to initial values
  const fresh = createInitialSaveData('Test İstasyon');
  assert.deepEqual(state.fuels, fresh.fuels);
  assert.deepEqual(state.upgrades, fresh.upgrades);
  assert.deepEqual(state.staff, fresh.staff);
  assert.deepEqual(state.facilities, fresh.facilities);
  assert.equal(state.cash, Math.round(450 * 1.6));
});

test('adjustStarRating clamps [1.0, 5.0] and getStarRatingModifiers returns expected multipliers', () => {
  const state = createRuntimeState(createInitialSaveData('Yıldız Test'), false);
  assert.equal(state.starRating, 3.5);

  assert.equal(adjustStarRating(state, 10), 5.0);
  assert.equal(state.starRating, 5.0);
  const high = getStarRatingModifiers(state);
  assert.equal(Number(high.profitMult.toFixed(4)), 1.16);
  assert.equal(Number(high.vipMult.toFixed(4)), 1.5);
  assert.equal(Number(high.spawnRateMult.toFixed(4)), 1.24);

  assert.equal(adjustStarRating(state, -10), 1.0);
  assert.equal(state.starRating, 1.0);
  const low = getStarRatingModifiers(state);
  assert.equal(low.profitMult, 0.85);
  assert.equal(low.vipMult, 0.6);
  assert.equal(low.spawnRateMult, 0.8);

  state.starRating = 3.0;
  const mid = getStarRatingModifiers(state);
  assert.equal(mid.profitMult, 1.0);
  assert.equal(mid.vipMult, 1.0);
  assert.equal(mid.spawnRateMult, 1.0);

  // Rounding & non-finite safety
  assert.equal(adjustStarRating(state, 0.126), 3.13);
  assert.equal(adjustStarRating(state, Number.NaN), 3.13);
  assert.equal(adjustStarRating(state, Number.POSITIVE_INFINITY), 3.13);
});

test('getSpillCleanBonus scales positively with pumps and branchMultiplier', () => {
  const state = createRuntimeState(createInitialSaveData('Temizlik Test'), false);

  state.branchIndex = 0; // 1.0x
  state.upgrades.pumps = 1;
  const b0p1 = getSpillCleanBonus(state);
  state.upgrades.pumps = 2;
  const b0p2 = getSpillCleanBonus(state);
  state.upgrades.pumps = 4;
  const b0p4 = getSpillCleanBonus(state);

  assert.equal(b0p1, 75);
  assert.equal(b0p2, 95);
  assert.equal(b0p4, 135);
  assert.ok(b0p1 > 0 && b0p2 > b0p1 && b0p4 > b0p2);

  state.branchIndex = 1; // 1.6x
  const b1p4 = getSpillCleanBonus(state);
  assert.equal(b1p4, Math.round(135 * 1.6));
  assert.ok(b1p4 > b0p4);

  state.branchIndex = 2; // 2.4x
  const b2p4 = getSpillCleanBonus(state);
  assert.equal(b2p4, Math.round(135 * 2.4));
  assert.ok(b2p4 > b1p4);
});

test('maybeSpawnDecision and resolveDecision cover cash=0 safety, tour_bus_deal, vip_detour, invalid guard, counter, and cooldown', () => {
  const state = createRuntimeState(createInitialSaveData('Karar Test'), false);
  const idxOf = (id: string) => DECISION_POOL.findIndex((d) => d.id === id);
  const rngFor = (id: string) => () => (idxOf(id) + 0.1) / DECISION_POOL.length;

  // Guard: resolving with no pending decision fails
  assert.equal(resolveDecision(state, 'accept').ok, false);

  // Guard: spawning while pending returns null
  const spawnedSpot = maybeSpawnDecision(state, rngFor('spot_fuel_offer'));
  assert.ok(spawnedSpot);
  assert.equal(spawnedSpot.id, 'spot_fuel_offer');
  assert.equal(maybeSpawnDecision(state, rngFor('tour_bus_deal')), null);

  // Invalid option guard preserves pending decision and stats
  state.nextDecisionCooldownSec = 9;
  const badOpt = resolveDecision(state, 'nonexistent_option');
  assert.equal(badOpt.ok, false);
  assert.equal(state.pendingDecision?.id, 'spot_fuel_offer');
  assert.equal(state.stats.decisionsMade, 0);
  assert.equal(state.nextDecisionCooldownSec, 9);

  // cash=0 safety on spot_fuel_offer buy fails safely, pass succeeds
  state.cash = 0;
  state.fuels.dizel = 100;
  const cantBuy = resolveDecision(state, 'buy');
  assert.equal(cantBuy.ok, false);
  assert.equal(state.cash, 0);
  assert.equal(state.fuels.dizel, 100);
  assert.equal(state.pendingDecision?.id, 'spot_fuel_offer');
  assert.equal(state.stats.decisionsMade, 0);

  const passed = resolveDecision(state, 'pass', () => 0.4);
  assert.equal(passed.ok, true);
  assert.equal(state.cash, 90);
  assert.equal(state.pendingDecision, null);
  assert.equal(state.stats.decisionsMade, 1);
  assert.equal(state.nextDecisionCooldownSec, 55 + 0.4 * 25);

  // cash=0 safety on night_inspection inspect fails safely, skip succeeds
  maybeSpawnDecision(state, rngFor('night_inspection'));
  state.cash = 0;
  const cantInspect = resolveDecision(state, 'inspect');
  assert.equal(cantInspect.ok, false);
  assert.equal(state.cash, 0);
  assert.equal(state.pendingDecision?.id, 'night_inspection');
  const skipped = resolveDecision(state, 'skip', () => 0.2);
  assert.equal(skipped.ok, true);
  assert.equal(state.cash, 110);
  assert.equal(state.stats.decisionsMade, 2);
  assert.equal(state.nextDecisionCooldownSec, 55 + 0.2 * 25);

  // tour_bus_deal accept returns spawnBuses: 3 and resets cooldown
  maybeSpawnDecision(state, rngFor('tour_bus_deal'));
  const busDeal = resolveDecision(state, 'accept', () => 0.8);
  assert.equal(busDeal.ok, true);
  assert.equal(busDeal.spawnBuses, 3);
  assert.equal(state.pendingDecision, null);
  assert.equal(state.stats.decisionsMade, 3);
  assert.equal(state.nextDecisionCooldownSec, 55 + 0.8 * 25);

  // vip_detour priority triggers golden_hour and boosts starRating
  state.starRating = 3.5;
  state.activeEvent = null;
  maybeSpawnDecision(state, rngFor('vip_detour'));
  const vipDeal = resolveDecision(state, 'priority', () => 0.5);
  assert.equal(vipDeal.ok, true);
  assert.equal(vipDeal.triggeredEvent, 'golden_hour');
  assert.equal(state.activeEvent?.id, 'golden_hour');
  assert.ok((state.activeEvent?.remainingSec ?? 0) > 0);
  assert.equal(state.starRating, 3.7);
  assert.equal(state.pendingDecision, null);
  assert.equal(state.stats.decisionsMade, 4);
  assert.equal(state.nextDecisionCooldownSec, 55 + 0.5 * 25);
});

test('Fleet contracts listing, acceptance guards, and completion payout/buff/counter', () => {
  const state = createRuntimeState(createInitialSaveData('Kontrat Test'), false);
  const baseContracts = getAvailableContracts(state);
  assert.equal(baseContracts.length, 3);
  assert.equal(new Set(baseContracts.map((c) => c.id)).size, 3);

  // Special facility unlocks service_pro in available list and branch multiplier scales rewardCash
  state.branchIndex = 1; // 1.6x
  state.facilities.carWash = 1;
  const specContracts = getAvailableContracts(state);
  assert.equal(specContracts.length, 3);
  assert.ok(specContracts.some((c) => c.id === 'service_pro'));
  const expressTpl = CONTRACT_TEMPLATES.find((t) => t.id === 'express_rush')!;
  const listedExpress = specContracts.find((c) => c.id === 'express_rush')!;
  assert.equal(listedExpress.rewardCash, Math.round(expressTpl.rewardBase * 1.6));

  // Invalid contract ID rejected
  assert.equal(acceptContract(state, 'unknown_contract').ok, false);
  assert.equal(state.activeContract, null);

  // Accept valid contract
  const accepted = acceptContract(state, 'express_rush');
  assert.equal(accepted.ok, true);
  assert.equal(state.activeContract?.id, 'express_rush');
  const expectedReward = Math.round(expressTpl.rewardBase * 1.6);
  assert.equal(state.activeContract?.rewardCash, expectedReward);

  // Cannot accept second contract while one is active
  assert.equal(acceptContract(state, 'bulk_fuel').ok, false);

  // Mismatched metric and non-positive/NaN deltas ignored
  assert.equal(recordContractProgress(state, 'liters', 50).completed, false);
  assert.equal(recordContractProgress(state, 'cars', 0).completed, false);
  assert.equal(recordContractProgress(state, 'cars', Number.NaN).completed, false);
  assert.equal(state.activeContract?.progress, 0);

  // Partial progress
  const p1 = recordContractProgress(state, 'cars', 4);
  assert.equal(p1.completed, false);
  assert.equal(state.activeContract?.progress, 4);

  // Complete contract
  const cashBefore = state.cash;
  const totalBefore = state.stats.totalEarned;
  const done = recordContractProgress(state, 'cars', 3);
  assert.equal(done.completed, true);
  assert.equal(done.reward, expectedReward);
  assert.equal(state.cash, cashBefore + expectedReward);
  assert.equal(state.stats.totalEarned, totalBefore + expectedReward);
  assert.equal(state.contractBuffSec, expressTpl.buffDurationSec);
  assert.equal(state.stats.contractsCompleted, 1);
  assert.equal(state.activeContract, null);
});

test('stepEconomy oscillates 3-fuel marketHistory (capped at 16) and handles decision/contract expiry', () => {
  const state = createRuntimeState(createInitialSaveData('Tick Test'), false);
  state.started = true;
  state.stats.carsServed = 3;

  // Fill marketHistory to cap (16) and force oscillation on next tick
  for (const ft of FUEL_TYPE_LIST) {
    state.marketHistory[ft] = new Array(16).fill(1.0);
  }
  state.marketTimerSec = 0.05;
  state.nextDecisionCooldownSec = 0.05;

  const ev1 = stepEconomy(state, 0.2, () => 0.15);
  assert.ok(ev1.marketChanged.length >= 1);
  for (const ft of FUEL_TYPE_LIST) {
    assert.equal(state.marketHistory[ft].length, 16, `${ft} history must stay capped at 16`);
    const last = state.marketHistory[ft].at(-1)!;
    assert.ok(last >= 0.62 && last <= 1.44, `${ft} sample out of bounds: ${last}`);
  }
  assert.ok(state.marketTimerSec >= 24 && state.marketTimerSec <= 36);
  assert.equal(ev1.decisionSpawned, true);
  assert.ok(state.pendingDecision);

  // Also check growth from shorter array (e.g., 12 -> 13)
  state.marketHistory.benzin = new Array(12).fill(1.0);
  state.marketTimerSec = 0.05;
  stepEconomy(state, 0.2, () => 0.6);
  assert.equal(state.marketHistory.benzin.length, 13);

  // Decision expiry & contract expiry
  state.pendingDecision!.remainingSec = 0.05;
  assert.equal(acceptContract(state, 'express_rush').ok, true);
  state.activeContract!.remainingSec = 0.05;

  const ev2 = stepEconomy(state, 0.2, () => 0.3);
  assert.equal(ev2.decisionExpired, true);
  assert.equal(state.pendingDecision, null);
  assert.equal(state.nextDecisionCooldownSec, 52 + 0.3 * 25);
  assert.equal(ev2.contractExpired, true);
  assert.equal(state.activeContract, null);
});

test('registerComboTapWithOverdrive ramps combo 1..5, charges +25/tap at combo 5, and triggers 10s overdrive at 100', () => {
  const state = createRuntimeState(createInitialSaveData('Overdrive Test'), false);
  state.started = true;

  // Taps 1..4 ramp combo without charging overdrive
  for (let expectedCombo = 1; expectedCombo <= 4; expectedCombo++) {
    const r = registerComboTapWithOverdrive(state);
    assert.equal(r.combo, expectedCombo);
    assert.equal(r.charge, 0);
    assert.equal(r.triggeredOverdrive, false);
    assert.equal(state.overdriveCharge, 0);
    assert.equal(state.overdriveTimerSec, 0);
    assert.equal(state.comboTimerSec, 2.8);
  }

  // Tap 5 reaches combo 5 AND adds first +25 charge
  const t5 = registerComboTapWithOverdrive(state);
  assert.equal(t5.combo, 5);
  assert.equal(t5.charge, 25);
  assert.equal(t5.triggeredOverdrive, false);
  assert.equal(state.stats.maxCombo, 5);

  const t6 = registerComboTapWithOverdrive(state);
  assert.equal(t6.combo, 5);
  assert.equal(t6.charge, 50);
  assert.equal(t6.triggeredOverdrive, false);

  const t7 = registerComboTapWithOverdrive(state);
  assert.equal(t7.combo, 5);
  assert.equal(t7.charge, 75);
  assert.equal(t7.triggeredOverdrive, false);

  // Tap 8 hits 100 charge -> resets charge to 0, activates 10s overdrive
  const t8 = registerComboTapWithOverdrive(state);
  assert.equal(t8.combo, 5);
  assert.equal(t8.charge, 0);
  assert.equal(t8.triggeredOverdrive, true);
  assert.equal(state.overdriveCharge, 0);
  assert.equal(state.overdriveTimerSec, 10);

  // While overdrive is active, extra taps do not accumulate charge or re-trigger
  const t9 = registerComboTapWithOverdrive(state);
  assert.equal(t9.combo, 5);
  assert.equal(t9.charge, 0);
  assert.equal(t9.triggeredOverdrive, false);
  assert.equal(state.overdriveTimerSec, 10);
});

test('Overdrive multiplies fill rate (2.0x), tap tip (1.35x), and global profit (1.35x)', () => {
  const state = createRuntimeState(createInitialSaveData('Çarpan Test'), false);
  state.started = true;
  state.upgrades.turboNozzle = 2;
  state.staff.manager = 1;
  state.staff.cashier = 2;
  state.branchIndex = 1;
  state.starRating = 4.0;
  state.activeEvent = { id: 'vip_convoy', remainingSec: 15, durationSec: 15 };

  // Baseline (overdrive inactive)
  state.overdriveTimerSec = 0;
  const fillBaseNoAtt = getBaseFillRatePerSec(state, false);
  const fillBaseAtt = getBaseFillRatePerSec(state, true);
  const profitBase = getGlobalProfitMultiplier(state);
  const tipBase = getTapTipAmount(state, 'vip', 5);

  // Activate overdrive
  state.overdriveTimerSec = 8.5;
  const fillOdNoAtt = getBaseFillRatePerSec(state, false);
  const fillOdAtt = getBaseFillRatePerSec(state, true);
  const profitOd = getGlobalProfitMultiplier(state);
  const tipOd = getTapTipAmount(state, 'vip', 5);

  assert.equal(fillOdNoAtt, fillBaseNoAtt * 2.0);
  assert.equal(fillOdAtt, fillBaseAtt * 2.0);
  assert.ok(Math.abs(profitOd / profitBase - 1.35) < 1e-12, `expected 1.35x profit, got ${profitOd / profitBase}`);

  // getTapTipAmount rounds to integer; verify exact formula with 1.35x and ratio within rounding tolerance
  const rawBaseTip = 3.5 * 2.6 * 1.0 * 1.0 * 1.6 * (1 + 5 * 0.25) * 3.0;
  assert.equal(tipBase, Math.round(rawBaseTip));
  assert.equal(tipOd, Math.round(rawBaseTip * 1.35));
  assert.ok(Math.abs(tipOd / tipBase - 1.35) < 0.02, `expected ~1.35x tip, got ${tipOd / tipBase}`);
});

test('stepEconomy decays overdriveTimerSec and decays overdriveCharge at 10/sec only when combo & overdrive expire', () => {
  const state = createRuntimeState(createInitialSaveData('Decay Test'), false);
  state.started = true;
  state.settings.gameSpeed = 1;
  state.marketTimerSec = 999;
  state.nextEventCooldownSec = 999;
  state.nextDecisionCooldownSec = 999;

  // 1) Overdrive timer decays cleanly with simDt
  state.overdriveTimerSec = 1.0;
  state.overdriveCharge = 60;
  state.comboTimerSec = 0;
  stepEconomy(state, 0.25);
  assert.ok(Math.abs(state.overdriveTimerSec - 0.75) < 1e-9);
  // While overdriveTimerSec > 0, charge must NOT decay
  assert.equal(state.overdriveCharge, 60);

  // Decay remaining overdriveTimerSec (capped per tick at 0.25s)
  stepEconomy(state, 0.25); // 0.50s left
  stepEconomy(state, 0.25); // 0.25s left
  assert.ok(Math.abs(state.overdriveTimerSec - 0.25) < 1e-9);
  assert.equal(state.overdriveCharge, 60);

  // Expiry tick brings overdriveTimerSec to 0 and immediately applies same-tick charge decay (-2.5)
  stepEconomy(state, 0.25);
  assert.equal(state.overdriveTimerSec, 0);
  assert.ok(Math.abs(state.overdriveCharge - 57.5) < 1e-9);

  // Reset charge to 60 for combo guard & 10/sec decay checks
  state.overdriveCharge = 60;

  // 2) While comboTimerSec > 0, overdriveCharge must NOT decay
  state.comboCount = 5;
  state.comboTimerSec = 1.0;
  stepEconomy(state, 0.2);
  assert.ok(Math.abs(state.comboTimerSec - 0.8) < 1e-9);
  assert.equal(state.overdriveCharge, 60);

  // 3) Once comboTimerSec <= 0 && overdriveTimerSec <= 0, charge decays at 10/sec
  state.comboTimerSec = 0;
  state.comboCount = 0;
  state.overdriveTimerSec = 0;
  stepEconomy(state, 0.2);
  assert.ok(Math.abs(state.overdriveCharge - 58) < 1e-9);
  stepEconomy(state, 0.5);
  assert.ok(Math.abs(state.overdriveCharge - 53) < 1e-9);

  // Clamps cleanly at 0
  state.overdriveCharge = 3;
  stepEconomy(state, 0.5);
  assert.equal(state.overdriveCharge, 0);
});

test('BIOMES contains all 5 unique regions with valid treeKey values and getBiomeByIndex clamps safely', () => {
  const validTreeKeys = new Set(['tree_round', 'tree_cypress', 'tree_palm', 'planter_modern']);
  assert.equal(BIOMES.length, 5);

  const ids = new Set<string>();
  const names = new Set<string>();
  for (let i = 0; i < 5; i++) {
    const b = BIOMES[i];
    assert.equal(b.index, i, `Biome ${i} index mismatch`);
    assert.ok(b.id.trim().length > 0, `Biome ${i} missing id`);
    assert.ok(b.name.trim().length > 0, `Biome ${i} missing name`);
    assert.equal(ids.has(b.id), false, `Duplicate biome id: ${b.id}`);
    assert.equal(names.has(b.name), false, `Duplicate biome name: ${b.name}`);
    ids.add(b.id);
    names.add(b.name);
    assert.ok(validTreeKeys.has(b.treeKey), `Invalid treeKey for ${b.id}: ${b.treeKey}`);
    assert.equal(getBiomeByIndex(i).id, b.id);
  }

  // Antalya coastal biome check
  assert.equal(getBiomeByIndex(3).id, 'antalya');
  assert.equal(getBiomeByIndex(3).treeKey, 'tree_palm');

  // Out-of-range & fractional index clamping
  assert.equal(getBiomeByIndex(-5).id, BIOMES[0].id);
  assert.equal(getBiomeByIndex(-1).id, BIOMES[0].id);
  assert.equal(getBiomeByIndex(5).id, BIOMES[4].id);
  assert.equal(getBiomeByIndex(99).id, BIOMES[4].id);
  assert.equal(getBiomeByIndex(2.9).id, BIOMES[2].id);
});

test('exportSaveCode and importSaveCode preserve UTF-8 Turkish characters round-trip', () => {
  const state = createRuntimeState(createInitialSaveData('Yıldız Göktürk'), true);
  state.cash = 15432;
  state.branchIndex = 3;
  state.stationExpansion = 3;
  state.upgrades.pumps = 6;
  state.fuels = { benzin: 245, dizel: 190, lpg: 165 };
  state.activeContract = {
    id: 'turkish_utf8_test',
    title: 'Şahinbey Göktürk İstasyonu ₺',
    metric: 'cars',
    target: 10,
    progress: 4,
    remainingSec: 65,
    durationSec: 120,
    rewardCash: 950,
    buffDurationSec: 30,
  };

  const exported = exportSaveCode(extractSaveData(state));
  assert.equal(SAVE_CODE_PREFIX, 'POT6:');
  assert.ok(exported.startsWith(SAVE_CODE_PREFIX), `Expected ${SAVE_CODE_PREFIX} prefix`);

  const imported = importSaveCode(exported);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.migratedFromV1, false);
    assert.equal(imported.migratedFromLegacy, false);
    assert.equal(imported.data.version, 6);
    assert.equal(imported.data.stationExpansion, 3);
    assert.equal(imported.data.stationName, 'Yıldız Göktürk');
    assert.equal(imported.data.cash, 15432);
    assert.equal(imported.data.branchIndex, 3);
    assert.equal(imported.data.upgrades.pumps, 6);
    assert.deepEqual(imported.data.fuels, { benzin: 245, dizel: 190, lpg: 165 });
    assert.equal(imported.data.activeContract?.title, 'Şahinbey Göktürk İstasyonu ₺');
    assert.equal(imported.data.activeContract?.progress, 4);
  }

  // Explicitly cover every Turkish special character: ş, ğ, ı, İ, ö, ü, ç, ₺
  const stateChars = createRuntimeState(createInitialSaveData('Çağış Öztürk'), true);
  stateChars.activeContract = {
    id: 'turkish_all_chars',
    title: 'ş ğ ı İ ö ü ç ₺ İstasyonu',
    metric: 'liters',
    target: 200,
    progress: 50,
    remainingSec: 80,
    durationSec: 120,
    rewardCash: 1200,
    buffDurationSec: 45,
  };
  const importedChars = importSaveCode(exportSaveCode(extractSaveData(stateChars)));
  assert.equal(importedChars.ok, true);
  if (importedChars.ok) {
    assert.equal(importedChars.data.stationName, 'Çağış Öztürk');
    assert.equal(importedChars.data.activeContract?.title, 'ş ğ ı İ ö ü ç ₺ İstasyonu');
  }
});

test('importSaveCode accepts whitespace-wrapped POT2 codes and rejects empty or garbage input', () => {
  const state = createRuntimeState(createInitialSaveData('Boşluk Test'), true);
  state.cash = 2750;
  const code = exportSaveCode(extractSaveData(state));

  // Wrap with leading/trailing whitespace and internal line breaks/tabs
  const mid1 = Math.floor(code.length / 3);
  const mid2 = Math.floor((code.length * 2) / 3);
  const wrapped = `  \n\t ${code.slice(0, mid1)}\r\n  ${code.slice(mid1, mid2)}\t\n${code.slice(mid2)}  \n `;
  const resWrapped = importSaveCode(wrapped);
  assert.equal(resWrapped.ok, true);
  if (resWrapped.ok) {
    assert.equal(resWrapped.data.stationName, 'Boşluk Test');
    assert.equal(resWrapped.data.cash, 2750);
  }

  // Empty, whitespace-only, prefix-only, and garbage strings must fail
  for (const bad of ['', '   \n\t  ', 'POT2:', 'POT2:   ', 'POT2:!!!not-base64!!!', 'garbage text', '{}', '[]', '12345']) {
    const r = importSaveCode(bad);
    assert.equal(r.ok, false, `Expected failure for input: ${JSON.stringify(bad)}`);
    if (!r.ok) {
      assert.ok(r.error.trim().length > 0);
    }
  }
});

test('importSaveCode rejects tampered checksums and tampered payloads', () => {
  const state = createRuntimeState(createInitialSaveData('Güvenlik Test'), true);
  state.cash = 500;
  const payload = extractSaveData(state);
  const rawEnvelope = JSON.parse(makeEnvelope(payload as unknown as Record<string, unknown>)) as {
    checksum: string;
    payload: Record<string, unknown>;
  };

  // Tampered checksum in raw JSON envelope
  const badChecksumRaw = JSON.stringify({
    checksum: rawEnvelope.checksum === '00000000' ? '11111111' : '00000000',
    payload: rawEnvelope.payload,
  });
  assert.equal(importSaveCode(badChecksumRaw).ok, false);

  // Tampered payload with original checksum in raw JSON envelope
  const tamperedPayloadRaw = JSON.stringify({
    checksum: rawEnvelope.checksum,
    payload: { ...rawEnvelope.payload, cash: 9999999 },
  });
  assert.equal(importSaveCode(tamperedPayloadRaw).ok, false);

  // Tampered checksum inside valid UTF-8 base64 POT2: code
  const tamperedB64 = Buffer.from(badChecksumRaw, 'utf8').toString('base64');
  assert.equal(importSaveCode(`${SAVE_CODE_PREFIX}${tamperedB64}`).ok, false);
});

test('importSaveCode refuses forged valid FNV-1a envelope with version 99 in Turkish', () => {
  const base = extractSaveData(createRuntimeState(createInitialSaveData('Gelecek Sürüm'), false));
  const futurePayload = { ...base, version: 99 };
  const futureRaw = makeEnvelope(futurePayload as unknown as Record<string, unknown>);
  const futureCode = `${SAVE_CODE_PREFIX}${Buffer.from(futureRaw, 'utf8').toString('base64')}`;

  for (const input of [futureRaw, futureCode]) {
    const res = importSaveCode(input);
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.match(res.error.toLocaleLowerCase('tr-TR'), /yeni/, `Expected Turkish 'yeni' in: ${res.error}`);
      assert.match(res.error.toLocaleLowerCase('tr-TR'), /sürüm/, `Expected Turkish 'sürüm' in: ${res.error}`);
    }
  }
});

test('importSaveCode migrates legacy v1 envelope from raw JSON and POT2 code with migratedFromV1=true', () => {
  const legacyV1: SaveDataV1 = {
    version: 1,
    savedAt: 1735000000000,
    stationName: 'Eski Şube Çağrı',
    branchIndex: 1,
    cash: 6100,
    fuel: 300,
    pricingPolicy: 'premium',
    marketTier: 'expensive',
    marketTimerSec: 18,
    dayTimeHours: 19.5,
    activeWeather: 'rain',
    weatherTimerSec: 40,
    upgrades: {
      pumps: 3,
      turboNozzle: 2,
      fuelQuality: 1,
      tankCapacity: 1,
      solarRoof: 0,
      autoTanker: 0,
    },
    staff: {
      attendant: 2,
      cashier: 1,
      ledSign: 1,
      manager: 0,
    },
    facilities: {
      market: 1,
      carWash: 1,
      tireService: 0,
      evCharger: 0,
      highwayCafe: 0,
    },
    missionIndex: 4,
    claimedAchievements: ['ach_first_car'],
    stats: {
      totalEarned: 19500,
      branchEarned: 4500,
      carsServed: 42,
      vipServed: 5,
      litersSold: 1200,
      maxCombo: 5,
      pumpsRepaired: 2,
      tankersCalled: 4,
      playTimeSec: 900,
      incomeHistory: [30, 45, 50],
    },
    settings: {
      soundEnabled: false,
      soundVolume: 0.4,
      quality: 'high',
      timeLock: 'night',
      weatherMode: 'rain',
      gameSpeed: 1.5,
      reduceMotion: true,
    },
  };

  const rawV1 = makeEnvelope(legacyV1 as unknown as Record<string, unknown>);
  const pot2V1 = `${SAVE_CODE_PREFIX}${Buffer.from(rawV1, 'utf8').toString('base64')}`;

  for (const input of [rawV1, pot2V1]) {
    const res = importSaveCode(input);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.migratedFromV1, true);
      assert.equal(res.migratedFromLegacy, true);
      assert.equal(res.data.version, 6);
      assert.equal(res.data.stationExpansion, 1);
      assert.equal(res.data.stationName, 'Eski Şube Çağrı');
      assert.equal(res.data.branchIndex, 1);
      assert.equal(res.data.cash, 6100);
      assert.equal(res.data.pricingPolicy, 'premium');
      assert.deepEqual(res.data.fuels, { benzin: 180, dizel: 165, lpg: 150 });
      assert.deepEqual(res.data.marketTiers, {
        benzin: 'expensive',
        dizel: 'expensive',
        lpg: 'expensive',
      });
      assert.equal(res.data.settings.orientationMode, 'auto');
      assert.equal(res.data.settings.ambientVolume, 0.45);
      assert.equal(res.data.settings.hapticsEnabled, true);
      assert.equal(res.data.settings.themeMode, 'light');
      assert.equal(res.data.stats.evCharged, 0);
      assert.equal(res.data.stats.specialServed, 0);
    }
  }
});

test('Legacy v2 storage and POT2: code migrate cleanly to v3 with migratedFromLegacy=true and migratedFromV1=false', () => {
  const storage = makeMemoryStorage();
  const frozenV2: SaveDataV2 = {
    version: 2,
    savedAt: 1740000000000,
    stationName: 'Marmara Petrol',
    branchIndex: 0,
    cash: 7350,
    fuels: { benzin: 240, dizel: 180, lpg: 195 },
    pricingPolicy: 'balanced',
    marketTiers: { benzin: 'normal', dizel: 'cheap', lpg: 'expensive' },
    marketHistory: {
      benzin: [1.0, 1.02],
      dizel: [0.7, 0.68],
      lpg: [1.3, 1.36],
    },
    marketTimerSec: 20,
    dayTimeHours: 16.0,
    activeWeather: 'sunny',
    weatherTimerSec: 55,
    starRating: 4.2,
    activeContract: null,
    contractBuffSec: 0,
    upgrades: {
      pumps: 3,
      turboNozzle: 2,
      fuelQuality: 2,
      tankCapacity: 1,
      solarRoof: 1,
      autoTanker: 1,
    },
    staff: { attendant: 2, cashier: 1, ledSign: 2, manager: 1 },
    facilities: { market: 2, carWash: 1, tireService: 0, evCharger: 0, highwayCafe: 0 },
    missionIndex: 6,
    claimedAchievements: ['ach_first_car'],
    stats: {
      totalEarned: 24000,
      branchEarned: 24000,
      carsServed: 62,
      vipServed: 4,
      litersSold: 1900,
      maxCombo: 5,
      pumpsRepaired: 2,
      tankersCalled: 5,
      playTimeSec: 1200,
      incomeHistory: [40, 45, 52],
      evCharged: 0,
      carsWashed: 8,
      tiresServiced: 0,
      spillsCleaned: 3,
      contractsCompleted: 1,
      decisionsMade: 2,
    },
    settings: {
      soundEnabled: true,
      soundVolume: 0.7,
      ambientVolume: 0.35,
      hapticsEnabled: false,
      orientationMode: 'portrait',
      quality: 'balanced',
      timeLock: 'auto',
      weatherMode: 'auto',
      gameSpeed: 1.5,
      reduceMotion: false,
    },
  };

  assert.equal(LEGACY_V2_PRIMARY_KEY, 'petrol_ofisi_tycoon_save_v2');
  const envelopeStr = makeEnvelope(frozenV2 as unknown as Record<string, unknown>);
  storage.setItem(LEGACY_V2_PRIMARY_KEY, envelopeStr);

  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.migratedFromLegacy, true);
  assert.equal(loaded.migratedFromV1, false);
  assert.equal(loaded.data.version, 6);
  assert.equal(loaded.data.stationExpansion, 1);
  assert.equal(loaded.data.stationName, 'Marmara Petrol');
  assert.equal(loaded.data.cash, 7350);
  assert.equal(loaded.data.starRating, 4.2);
  assert.equal(loaded.data.competitor.name, 'Rakip Petrol A.Ş.');
  assert.equal(loaded.data.competitor.marketShare, 52);
  assert.equal(loaded.data.loyalty.tier, 0);
  assert.equal(loaded.data.staffOps.shiftMode, 'standard');
  assert.equal(loaded.data.settings.themeMode, 'light');
  assert.equal(loaded.data.settings.orientationMode, 'portrait');
  assert.equal(loaded.data.settings.ftueCompleted, true);
  assert.equal(loaded.data.stats.specialServed, 0);
  assert.equal(loaded.data.staff.technician, 0);
  assert.equal(loaded.data.investments.megaReserve, 0);

  // POT2: code import migrates to V6 cleanly
  const pot2Code = `${LEGACY_SAVE_CODE_PREFIX}${Buffer.from(envelopeStr, 'utf8').toString('base64')}`;
  const imported = importSaveCode(pot2Code);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.migratedFromLegacy, true);
    assert.equal(imported.migratedFromV1, false);
    assert.equal(imported.data.version, 6);
    assert.equal(imported.data.stationExpansion, 1);
    assert.equal(imported.data.stationName, 'Marmara Petrol');
    assert.equal(imported.data.competitor.marketShare, 52);
  }
});

test('Legacy v3 storage (primary & backup) and POT3: code migrate cleanly to v5 with stationExpansion=1', () => {
  const baseV5 = createInitialSaveData('Ege Otoyol');
  const { stationExpansion: _unusedExp, investments: _unusedInv, ...restV5 } = baseV5;
  void _unusedExp;
  void _unusedInv;
  const frozenV3: SaveDataV3 = {
    ...restV5,
    version: 3,
    cash: 18400,
    starRating: 4.35,
    upgrades: {
      ...restV5.upgrades,
      pumps: 4,
    },
    staff: {
      attendant: 2,
      cashier: 1,
      ledSign: 1,
      manager: 1,
    },
    staffOps: {
      ...restV5.staffOps,
      training: {
        attendant: 1,
        cashier: 1,
        ledSign: 0,
        manager: 0,
      },
    },
  };
  const envelopeStr = makeEnvelope(frozenV3 as unknown as Record<string, unknown>);

  // V3 primary fallback
  assert.equal(LEGACY_V3_PRIMARY_KEY, 'petrol_ofisi_tycoon_save_v3');
  assert.equal(LEGACY_V3_BACKUP_KEY, 'petrol_ofisi_tycoon_save_v3_bak');
  const storagePrimary = makeMemoryStorage();
  storagePrimary.setItem(LEGACY_V3_PRIMARY_KEY, envelopeStr);
  const loadedPrimary = loadGameSafe(storagePrimary);
  assert.equal(loadedPrimary.found, true);
  assert.equal(loadedPrimary.recoveredFromBackup, false);
  assert.equal(loadedPrimary.migratedFromLegacy, true);
  assert.equal(loadedPrimary.migratedFromV1, false);
  assert.equal(loadedPrimary.data.version, 6);
  assert.equal(loadedPrimary.data.stationExpansion, 1);
  assert.equal(loadedPrimary.data.cash, 18400);
  assert.equal(loadedPrimary.data.upgrades.pumps, 4);
  assert.equal(loadedPrimary.data.staff.technician, 0);
  assert.equal(loadedPrimary.data.staffOps.training.barista, 0);
  assert.equal(loadedPrimary.data.investments.solarFarm, 0);

  // V3 backup fallback
  const storageBackup = makeMemoryStorage();
  storageBackup.setItem(LEGACY_V3_BACKUP_KEY, envelopeStr);
  const loadedBackup = loadGameSafe(storageBackup);
  assert.equal(loadedBackup.found, true);
  assert.equal(loadedBackup.recoveredFromBackup, true);
  assert.equal(loadedBackup.migratedFromLegacy, true);
  assert.equal(loadedBackup.data.version, 6);
  assert.equal(loadedBackup.data.stationExpansion, 1);
  assert.equal(loadedBackup.data.stationName, 'Ege Otoyol');

  // POT3: code import migrates to V6 cleanly
  assert.equal(LEGACY_V3_SAVE_CODE_PREFIX, 'POT3:');
  const pot3Code = `${LEGACY_V3_SAVE_CODE_PREFIX}${Buffer.from(envelopeStr, 'utf8').toString('base64')}`;
  const imported = importSaveCode(pot3Code);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.migratedFromLegacy, true);
    assert.equal(imported.migratedFromV1, false);
    assert.equal(imported.data.version, 6);
    assert.equal(imported.data.stationExpansion, 1);
    assert.equal(imported.data.cash, 18400);
  }
});

test('Special customers: specs, priority/special helpers, and handleSpecialCustomerServed rewards', () => {
  const specials = ['taxi', 'courier', 'influencer', 'ambulance', 'police'] as const;
  for (const kind of specials) {
    const spec = VEHICLE_SPECS[kind];
    assert.ok(spec, `Missing spec for ${kind}`);
    assert.ok(spec.fuelMax >= spec.fuelMin && spec.fuelMin > 0);
    assert.equal(isSpecialCustomer(kind), true);
  }
  assert.equal(isSpecialCustomer('sedan'), false);
  assert.equal(isSpecialCustomer('vip'), false);
  assert.equal(isPriorityVehicle('ambulance'), true);
  assert.equal(isPriorityVehicle('police'), true);
  assert.equal(isPriorityVehicle('taxi'), false);
  assert.equal(isPriorityVehicle('influencer'), false);

  const state = createRuntimeState(createInitialSaveData('Özel Müşteri Test'), false);
  state.loyalty.tier = 1;
  state.starRating = 3.5;
  state.competitor.marketShare = 52;

  // Non-special does nothing
  const sedanRes = handleSpecialCustomerServed(state, 'sedan', true);
  assert.equal(sedanRes.isSpecial, false);
  assert.equal(state.stats.specialServed, 0);

  // Taxi
  const cashBeforeTaxi = state.cash;
  const taxiRes = handleSpecialCustomerServed(state, 'taxi', true);
  assert.equal(taxiRes.isSpecial, true);
  assert.ok(taxiRes.bonusCash > 0);
  assert.equal(state.cash, cashBeforeTaxi + taxiRes.bonusCash);
  assert.equal(state.stats.specialServed, 1);
  assert.equal(state.loyalty.members, 1);

  // Courier
  const courierFast = handleSpecialCustomerServed(state, 'courier', true);
  const courierSlow = handleSpecialCustomerServed(state, 'courier', false);
  assert.ok(courierFast.bonusCash > courierSlow.bonusCash);
  assert.equal(state.stats.specialServed, 3);

  // Influencer boosts starRating (+0.22), marketShare (+1.8), influencersServed
  const starBeforeInf = state.starRating;
  const shareBeforeInf = state.competitor.marketShare;
  const infRes = handleSpecialCustomerServed(state, 'influencer', true);
  assert.equal(infRes.starDelta, 0.22);
  assert.equal(infRes.marketShareDelta, 1.8);
  assert.ok(Math.abs(state.starRating - (starBeforeInf + 0.22)) < 0.011);
  assert.ok(Math.abs(state.competitor.marketShare - (shareBeforeInf + 1.8)) < 0.011);
  assert.equal(state.stats.influencersServed, 1);
  assert.equal(state.stats.specialServed, 4);

  // Ambulance fast service (+0.20 star, +1.5 share, emergencyServed)
  const ambRes = handleSpecialCustomerServed(state, 'ambulance', true);
  assert.equal(ambRes.starDelta, 0.2);
  assert.equal(ambRes.marketShareDelta, 1.5);
  assert.equal(state.stats.emergencyServed, 1);

  // Police fast service (+0.15 star, +1.2 share, emergencyServed)
  const polRes = handleSpecialCustomerServed(state, 'police', true);
  assert.equal(polRes.starDelta, 0.15);
  assert.equal(polRes.marketShareDelta, 1.2);
  assert.equal(state.stats.emergencyServed, 2);
  assert.equal(state.stats.specialServed, 6);
});

test('Competitor system: ad budgets, cash=0 safety, campaigns, price war, and market share drift/modifiers', () => {
  const state = createRuntimeState(createInitialSaveData('Rekabet Test'), false);
  state.started = true;
  state.stats.carsServed = 5;
  state.marketTimerSec = 999;
  state.nextEventCooldownSec = 999;
  state.nextDecisionCooldownSec = 999;

  // Market share clamps 15..92 and affects modifiers cleanly
  assert.equal(adjustMarketShare(state, 100), 92);
  const highMods = getMarketShareModifiers(state);
  assert.equal(adjustMarketShare(state, -200), 15);
  const lowMods = getMarketShareModifiers(state);
  assert.ok(highMods.spawnMult > lowMods.spawnMult);
  assert.ok(highMods.revenueMult > lowMods.revenueMult);

  // Ad budget deducts when affordable and never makes cash negative at 0
  state.competitor.marketShare = 52;
  state.cash = 1000;
  assert.equal(setAdBudgetLevel(state, 3).level, 3);
  assert.equal(setAdBudgetLevel(state, 99).level, AD_BUDGET_TIERS.length - 1);
  assert.equal(setAdBudgetLevel(state, 2).level, 2);
  const cashBeforeAd = state.cash;
  stepEconomy(state, 0.2, () => 0.9);
  assert.ok(state.cash < cashBeforeAd);

  state.cash = 0;
  stepEconomy(state, 0.2, () => 0.9);
  assert.equal(state.cash, 0);

  // Campaign launch, active guard, insufficient cash guard, and expiry
  state.cash = 50;
  assert.equal(launchCampaign(state, 'weekend_discount').ok, false);
  state.cash = 2000;
  const launched = launchCampaign(state, 'weekend_discount');
  assert.equal(launched.ok, true);
  assert.equal(state.cash, 2000 - CAMPAIGN_DEFS.weekend_discount.cost);
  assert.equal(launchCampaign(state, 'local_radio').ok, false);

  // Expire campaign
  state.competitor.activeCampaign!.remainingSec = 0.05;
  const endCampaignTick = stepEconomy(state, 0.2, () => 0.9);
  assert.equal(endCampaignTick.campaignEnded, true);
  assert.equal(state.competitor.activeCampaign, null);

  // Rival price war triggers when rivalTimerSec elapses and pulls market share down
  state.competitor.marketShare = 60;
  state.competitor.rivalTimerSec = 0.05;
  setPricingPolicy(state, 'premium');
  setAdBudgetLevel(state, 0);
  const warStart = stepEconomy(state, 0.2, () => 0.1);
  assert.equal(warStart.priceWarStarted, true);
  assert.equal(state.competitor.priceWarActive, true);
  assert.equal(state.competitor.priceWarRemainingSec, 45);

  // Counter campaign halves price war remaining time
  const counterRes = launchCampaign(state, 'price_war_counter');
  assert.equal(counterRes.ok, true);
  assert.ok(state.competitor.priceWarRemainingSec <= 23);

  // Price war ends cleanly
  state.competitor.priceWarRemainingSec = 0.05;
  const warEnd = stepEconomy(state, 0.2, () => 0.9);
  assert.equal(warEnd.priceWarEnded, true);
  assert.equal(state.competitor.priceWarActive, false);
});

test('Loyalty card system: tier upgrades, member/point accrual, and modifiers', () => {
  const state = createRuntimeState(createInitialSaveData('Sadakat Test'), false);
  const baseTip = getTapTipAmount(state, 'sedan', 2);

  // Tier 0: visit adds nothing
  const noLoyalty = recordLoyaltyVisit(state, 30, () => 0.0);
  assert.equal(noLoyalty.pointsAdded, 0);
  assert.equal(noLoyalty.memberAdded, false);

  // Cannot upgrade with insufficient cash
  state.cash = 100;
  assert.equal(upgradeLoyaltyTier(state).ok, false);

  // Upgrade to Tier 1 (Bronz Kart)
  state.cash = 20000;
  const up1 = upgradeLoyaltyTier(state);
  assert.equal(up1.ok, true);
  assert.equal(up1.tier, 1);
  assert.equal(up1.label, LOYALTY_TIERS[1].label);
  assert.ok(state.loyalty.members >= 5);

  const visit = recordLoyaltyVisit(state, 40, () => 0.01);
  assert.ok(visit.pointsAdded > 0);
  assert.equal(visit.memberAdded, true);
  assert.ok(state.loyalty.pointsIssued >= visit.pointsAdded);

  // Upgrade up to max tier 4 (Platin Kulüp), then reject further upgrade
  assert.equal(upgradeLoyaltyTier(state).tier, 2);
  assert.equal(upgradeLoyaltyTier(state).tier, 3);
  assert.equal(upgradeLoyaltyTier(state).tier, 4);
  assert.equal(upgradeLoyaltyTier(state).ok, false);

  const mods = getLoyaltyModifiers(state);
  assert.equal(mods.tier, 4);
  assert.ok(mods.trafficMult > 1.3);
  assert.ok(mods.tipMult > 1.4);
  assert.equal(mods.priceWarShield, 0.65);

  // Higher loyalty boosts tap tip
  assert.ok(getTapTipAmount(state, 'sedan', 2) > baseTip);
});

test('Staff management (v1.2 fatigue-free): shifts, training, and efficiency integration', () => {
  const state = createRuntimeState(createInitialSaveData('Personel Test'), false);
  state.started = true;
  state.staff.attendant = 1;
  state.staff.cashier = 2;
  syncStaffRosterWithCounts(state);
  state.facilities.market = 1;
  state.cash = 10000;
  state.marketTimerSec = 999;
  state.nextEventCooldownSec = 999;
  state.nextDecisionCooldownSec = 999;

  // Baseline efficiency is 1.0
  assert.equal(getStaffEfficiencyMultiplier(state), 1.0);
  const baseFill = getBaseFillRatePerSec(state, true);
  const baseProfit = getGlobalProfitMultiplier(state);
  const basePassive = getPassiveIncomePerSec(state);

  // Extended shift increases efficiency and NEVER accumulates fatigue
  assert.equal(setShiftMode(state, 'extended').ok, true);
  assert.ok(getStaffEfficiencyMultiplier(state) > 1.15);
  for (let i = 0; i < 40; i++) {
    stepEconomy(state, 0.25, () => 0.9);
  }
  assert.equal(state.staffOps.fatigue, 0);
  assert.equal(state.staffOps.restingSec, 0);

  // Legacy fatigue value set manually has ZERO penalty on efficiency, fill rate, profit, or passive income
  setShiftMode(state, 'standard');
  state.staffOps.fatigue = 90;
  state.staffOps.restingSec = 10;
  assert.equal(getStaffEfficiencyMultiplier(state), 1.0);
  assert.equal(getBaseFillRatePerSec(state, true), baseFill);
  assert.equal(getGlobalProfitMultiplier(state), baseProfit);
  assert.equal(getPassiveIncomePerSec(state), basePassive);

  // Step clears legacy fatigue/restingSec and keeps workers working continuously
  stepEconomy(state, 0.25, () => 0.9);
  assert.equal(state.staffOps.fatigue, 0);
  assert.equal(state.staffOps.restingSec, 0);
  assert.ok(state.staffRoster.every((m) => m.status === 'working'));

  // Staff training increases level up to 3, scales cost, and improves efficiency
  state.cash = 25000;
  const c0 = getStaffTrainingCost('attendant', 0);
  const c1 = getStaffTrainingCost('attendant', 1);
  assert.ok(c1 > c0);
  assert.equal(trainStaffRole(state, 'attendant').level, 1);
  assert.equal(trainStaffRole(state, 'attendant').level, 2);
  assert.equal(trainStaffRole(state, 'attendant').level, 3);
  assert.equal(trainStaffRole(state, 'attendant').ok, false);
  assert.ok(getStaffEfficiencyMultiplier(state) > 1.08);
});

test('4-tier station expansion economy: pricing, boosts, pump cap gating, multipliers, achievements, and exports', () => {
  assert.equal(STATION_EXPANSIONS.length, 4);
  assert.deepEqual(
    STATION_EXPANSIONS.map((e) => e.cost),
    [0, 45_000, 185_000, 650_000]
  );

  // Clamping safety on getStationExpansionDef
  assert.equal(getStationExpansionDef(-5).tier, 1);
  assert.equal(getStationExpansionDef(0).tier, 1);
  assert.equal(getStationExpansionDef(99).tier, 4);
  assert.equal(getStationExpansionDef(Number.NaN).tier, 1);

  const state = createRuntimeState(createInitialSaveData('Kompleks Test'), false);
  state.officeLevel = 5;
  state.rearLandUnlocked = true;
  assert.equal(state.stationExpansion, 1);
  assert.equal(getMaxPumpsAllowed(state), 4);
  assert.equal(getExpansionTrafficMultiplier(state), 1.0);

  const baseProfitMult = getGlobalProfitMultiplier(state);
  const baseSpawnSec = getSpawnIntervalSec(state);

  // Tier 1 allows pumps up to 4 and blocks pump 5 even with abundant cash
  state.cash = 1_000_000;
  assert.equal(buyStationUpgrade(state, 'pumps').level, 2);
  assert.equal(buyStationUpgrade(state, 'pumps').level, 3);
  assert.equal(buyStationUpgrade(state, 'pumps').level, 4);
  const blockedPump5 = buyStationUpgrade(state, 'pumps');
  assert.equal(blockedPump5.ok, false);
  assert.equal(state.upgrades.pumps, 4);

  // Insufficient cash blocks Tier 2 expansion and reports progressPct < 100
  state.cash = 22_500;
  const halfCheck = canExpandStation(state);
  assert.equal(halfCheck.canExpand, false);
  assert.equal(halfCheck.isMax, false);
  assert.equal(halfCheck.current.tier, 1);
  assert.equal(halfCheck.next?.tier, 2);
  assert.equal(halfCheck.next?.cost, 45_000);
  assert.equal(halfCheck.progressPct, 50);
  assert.equal(expandStation(state).ok, false);
  assert.equal(state.stationExpansion, 1);

  // Just shy of cost (44_999) stays at 99% and cannot expand
  state.cash = 44_999;
  assert.equal(canExpandStation(state).progressPct, 99);
  assert.equal(expandStation(state).ok, false);

  // Expand Tier 1 -> Tier 2 (45_000): deducts cash, boosts starRating (+0.25) & marketShare (+3.5)
  state.cash = 50_000;
  state.starRating = 3.5;
  state.competitor.marketShare = 52;
  const exp2 = expandStation(state);
  assert.equal(exp2.ok, true);
  assert.equal(exp2.newTier, 2);
  assert.equal(exp2.def?.name, 'Geniş Otoyol İstasyonu');
  assert.equal(state.stationExpansion, 2);
  assert.equal(state.cash, 5_000);
  assert.equal(state.starRating, 3.75);
  assert.equal(state.competitor.marketShare, 55.5);
  assert.equal(getMaxPumpsAllowed(state), 5);
  assert.equal(getExpansionTrafficMultiplier(state), 1.28);

  // Tier 2 unlocks pump 5 and still blocks pump 6
  state.cash = 500_000;
  assert.equal(buyStationUpgrade(state, 'pumps').ok, true);
  assert.equal(state.upgrades.pumps, 5);
  assert.equal(buyStationUpgrade(state, 'pumps').ok, false);
  assert.equal(state.upgrades.pumps, 5);

  // Expand Tier 2 -> Tier 3 (185_000)
  state.cash = 200_000;
  const exp3 = expandStation(state);
  assert.equal(exp3.ok, true);
  assert.equal(exp3.newTier, 3);
  assert.equal(state.cash, 15_000);
  assert.equal(getMaxPumpsAllowed(state), 6);
  assert.equal(getExpansionTrafficMultiplier(state), 1.6);

  // Tier 3 unlocks pump 6 and caps at 6
  state.cash = 100_000;
  assert.equal(buyStationUpgrade(state, 'pumps').ok, true);
  assert.equal(state.upgrades.pumps, 6);
  assert.equal(buyStationUpgrade(state, 'pumps').ok, false);

  // Expand Tier 3 -> Tier 4 (650_000)
  state.cash = 700_000;
  const exp4 = expandStation(state);
  assert.equal(exp4.ok, true);
  assert.equal(exp4.newTier, 4);
  assert.equal(state.cash, 50_000);
  assert.equal(getMaxPumpsAllowed(state), 6);
  assert.equal(getExpansionTrafficMultiplier(state), 2.0);

  // Max tier check & rejection
  const maxCheck = canExpandStation(state);
  assert.equal(maxCheck.canExpand, false);
  assert.equal(maxCheck.isMax, true);
  assert.equal(maxCheck.next, null);
  assert.equal(maxCheck.progressPct, 100);
  assert.equal(expandStation(state).ok, false);

  // Profit multiplier & traffic speed increase cleanly across tiers (isolate expansion effect)
  const freshT1 = createRuntimeState(createInitialSaveData('Çarpan Karşılaştırma'), false);
  const freshT4 = createRuntimeState(createInitialSaveData('Çarpan Karşılaştırma'), false);
  freshT4.stationExpansion = 4;
  assert.ok(Math.abs(getGlobalProfitMultiplier(freshT4) / getGlobalProfitMultiplier(freshT1) - 1.5) < 1e-12);
  assert.ok(getSpawnIntervalSec(freshT4) < getSpawnIntervalSec(freshT1));
  assert.ok(getGlobalProfitMultiplier(state) > baseProfitMult);
  assert.ok(getSpawnIntervalSec(state) < baseSpawnSec);

  // Expansion achievements exist & check properly
  const ach2 = ACHIEVEMENTS.find((a) => a.id === 'ach_expand_2');
  const ach4 = ACHIEVEMENTS.find((a) => a.id === 'ach_expand_4');
  assert.ok(ach2 && ach2.reward === 3500);
  assert.ok(ach4 && ach4.reward === 25000);
  assert.equal(ach2.check(freshT1), false);
  assert.equal(ach4.check(freshT1), false);
  assert.equal(ach2.check(freshT4), true);
  assert.equal(ach4.check(freshT4), true);
});

test('Single-station missions/achievements, stats export helpers, and zero-emoji invariant in src/core/ and layout.ts', () => {
  // Single-station mission & achievement replacements
  assert.equal(MISSIONS.some((m) => m.id === 'm_branch_2'), false);
  assert.equal(MISSIONS.some((m) => m.id === 'm_market_leader'), true);
  assert.equal(ACHIEVEMENTS.some((a) => a.id === 'ach_branch'), false);
  assert.equal(ACHIEVEMENTS.some((a) => a.id === 'ach_market_leader'), true);
  assert.equal(ACHIEVEMENTS.some((a) => a.id === 'ach_loyalty_club'), true);
  assert.equal(ACHIEVEMENTS.some((a) => a.id === 'ach_emergency_hero'), true);
  assert.equal(ACHIEVEMENTS.some((a) => a.id === 'ach_trained_crew'), true);
  assert.equal(ACHIEVEMENTS.some((a) => a.id === 'ach_expand_2'), true);
  assert.equal(ACHIEVEMENTS.some((a) => a.id === 'ach_expand_4'), true);

  // Stats export JSON, CSV, and Turkish summary include stationExpansion & name
  const state = createRuntimeState(createInitialSaveData('Boğaziçi Petrol'), true);
  state.stationExpansion = 3;
  state.cash = 4850;
  state.stats.totalEarned = 31200;
  state.stats.carsServed = 88;
  state.stats.specialServed = 11;
  state.stats.emergencyServed = 4;
  state.stats.litersSold = 2450;
  state.stats.playTimeSec = 745;
  state.competitor.marketShare = 68.4;
  state.loyalty.tier = 2;
  state.loyalty.members = 35;

  const jsonText = buildStatsExportJson(state);
  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
  assert.equal(parsed.stationName, 'Boğaziçi Petrol');
  assert.equal(parsed.stationExpansion, 3);
  assert.equal(parsed.stationExpansionName, 'Bölge Dinlenme Tesisi');
  assert.equal(parsed.marketShare, 68.4);
  assert.equal(parsed.loyaltyMembers, 35);
  assert.equal(parsed.specialServed, 11);

  const csvText = buildStatsExportCsv(state);
  assert.ok(csvText.startsWith('Metrik,Değer\n'));
  assert.ok(csvText.includes('Boğaziçi Petrol'));
  assert.ok(csvText.includes('Bölge Dinlenme Tesisi'));
  assert.ok(csvText.includes('Gümüş Kart'));

  const summary = buildStatsSummaryText(state);
  assert.ok(summary.includes('Boğaziçi Petrol'));
  assert.ok(summary.includes('Bölge Dinlenme Tesisi'));
  assert.ok(summary.includes('₺'));
  assert.ok(summary.includes('%68.4'));
  assert.ok(summary.includes('Gümüş Kart'));

  // Zero Unicode emojis across all src/core/*.ts files and src/game/layout.ts
  const emojiRegex = /\p{Extended_Pictographic}/u;
  const coreDir = fileURLToPath(new URL('../src/core', import.meta.url));
  for (const file of readdirSync(coreDir)) {
    if (!file.endsWith('.ts')) continue;
    const content = readFileSync(join(coreDir, file), 'utf8');
    assert.equal(emojiRegex.test(content), false, `Found Unicode emoji in src/core/${file}`);
  }
  const layoutContent = readFileSync(new URL('../src/game/layout.ts', import.meta.url), 'utf8');
  assert.equal(emojiRegex.test(layoutContent), false, 'Found Unicode emoji in src/game/layout.ts');
});

test('v5.0 4 new staff roles, expansion-scaled staff caps, and staff economy hooks', () => {
  const allRoles: StaffId[] = [
    'attendant',
    'cashier',
    'ledSign',
    'manager',
    'technician',
    'security',
    'detailer',
    'barista',
    'valet',
    'warehouseClerk',
  ];
  assert.equal(STAFF_UPGRADES.length, 10);
  for (const id of allRoles) {
    assert.ok(STAFF_UPGRADES.some((u) => u.id === id), `Missing STAFF_UPGRADES entry for ${id}`);
    assert.equal(STAFF_EXPANSION_CAPS[id].length, 4);
  }
  assert.equal(STAFF_UPGRADES.find((u) => u.id === 'attendant')?.maxLevel, 8);

  // Required tier lookups
  assert.equal(getRequiredExpansionTierForStaff('attendant', 4), 1);
  assert.equal(getRequiredExpansionTierForStaff('attendant', 5), 2);
  assert.equal(getRequiredExpansionTierForStaff('attendant', 6), 3);
  assert.equal(getRequiredExpansionTierForStaff('attendant', 7), 4);
  assert.equal(getRequiredExpansionTierForStaff('attendant', 8), 4);
  assert.equal(getRequiredExpansionTierForStaff('attendant', 9), null);
  assert.equal(getRequiredExpansionTierForStaff('technician', 2), 1);
  assert.equal(getRequiredExpansionTierForStaff('technician', 3), 2);
  assert.equal(getRequiredExpansionTierForStaff('technician', 5), 4);
  assert.equal(getRequiredExpansionTierForStaff('manager', 5), 4);

  const state = createRuntimeState(createInitialSaveData('Kadro Test'), false);
  state.cash = 10_000_000;

  // Tier 1 caps: technician capped at 2, attendant capped at 4
  assert.equal(getMaxStaffAllowed(state, 'technician'), 2);
  assert.equal(getMaxStaffAllowed(state, 'attendant'), 4);
  assert.equal(buyStaffUpgrade(state, 'technician').level, 1);
  assert.equal(buyStaffUpgrade(state, 'technician').level, 2);
  assert.equal(buyStaffUpgrade(state, 'technician').ok, false);
  assert.equal(state.staff.technician, 2);

  for (let i = 1; i <= 4; i++) {
    assert.equal(buyStaffUpgrade(state, 'attendant').level, i);
  }
  assert.equal(buyStaffUpgrade(state, 'attendant').ok, false);

  // Expanding to Tier 2 (with Office Sv.2 -> 1.25x staffCapMult) unlocks 3rd technician and 5th-6th attendant
  state.officeLevel = 2;
  assert.equal(expandStation(state).ok, true);
  assert.equal(state.stationExpansion, 2);
  assert.equal(getMaxStaffAllowed(state, 'technician'), 3);
  assert.equal(getMaxStaffAllowed(state, 'attendant'), 6);
  assert.equal(buyStaffUpgrade(state, 'technician').level, 3);
  assert.equal(buyStaffUpgrade(state, 'technician').ok, false);
  assert.equal(buyStaffUpgrade(state, 'attendant').level, 5);
  assert.equal(buyStaffUpgrade(state, 'attendant').level, 6);
  assert.equal(buyStaffUpgrade(state, 'attendant').ok, false);

  // Expanding to Tier 4 (with Office Sv.5) unlocks up to 8 attendants & 6 technicians
  state.officeLevel = 5;
  state.rearLandUnlocked = true;
  assert.equal(expandStation(state).ok, true);
  assert.equal(expandStation(state).ok, true);
  assert.equal(state.stationExpansion, 4);
  assert.equal(getMaxStaffAllowed(state, 'attendant'), 8);
  assert.equal(buyStaffUpgrade(state, 'attendant').level, 7);
  assert.equal(buyStaffUpgrade(state, 'attendant').level, 8);
  assert.equal(buyStaffUpgrade(state, 'attendant').ok, false);

  // Training works for all 4 new roles
  for (const role of ['technician', 'security', 'detailer', 'barista'] as const) {
    assert.equal(trainStaffRole(state, role).level, 1);
    assert.equal(state.staffOps.training[role], 1);
  }

  // Economy hooks for each new staff role
  const eco = createRuntimeState(createInitialSaveData('Ekonomi Kadro'), false);
  eco.facilities.carWash = 1;
  eco.facilities.tireService = 1;
  eco.facilities.evCharger = 1;
  eco.facilities.market = 1;
  eco.facilities.highwayCafe = 1;

  const baseRepair = getRepairBonus(eco);
  const baseSpill = getSpillCleanBonus(eco);
  const baseBreakdown = getBreakdownIntervalMultiplier(eco);
  eco.staff.technician = 2;
  assert.ok(getRepairBonus(eco) > baseRepair);
  assert.ok(getSpillCleanBonus(eco) > baseSpill);
  assert.equal(getBreakdownIntervalMultiplier(eco), 1.36);
  assert.ok(getBreakdownIntervalMultiplier(eco) > baseBreakdown);

  const baseWash = getCarWashPayout(eco);
  const baseTire = getTireServicePayout(eco);
  const baseEv = getEvChargePayout(eco);
  assert.equal(getFacilityServiceSpeedMultiplier(eco), 1.0);
  eco.staff.detailer = 2;
  assert.equal(getFacilityServiceSpeedMultiplier(eco), 1.2);
  assert.ok(getCarWashPayout(eco) > baseWash);
  assert.ok(getTireServicePayout(eco) > baseTire);
  assert.ok(getEvChargePayout(eco) > baseEv);

  const baseMarketShop = getPedestrianShopPayout(eco, 'market');
  const baseCafeShop = getPedestrianShopPayout(eco, 'highwayCafe');
  const basePassive = getPassiveIncomePerSec(eco);
  eco.staff.barista = 2;
  assert.ok(getPedestrianShopPayout(eco, 'market') > baseMarketShop);
  assert.ok(getPedestrianShopPayout(eco, 'highwayCafe') > baseCafeShop);
  assert.ok(getPassiveIncomePerSec(eco) > basePassive);

  // Security night vs day patience, VIP weight, and star rating gain
  eco.staff.security = 2;
  eco.dayTimeHours = 22.5;
  const secNight = getSecurityNightBonus(eco);
  assert.equal(secNight.isNight, true);
  assert.equal(secNight.vipWeightMult, 1.24);
  assert.equal(secNight.starGainMult, 1.16);
  eco.dayTimeHours = 13.0;
  const secDay = getSecurityNightBonus(eco);
  assert.equal(secDay.isNight, false);
  assert.ok(secNight.patienceMult > secDay.patienceMult);

  eco.starRating = 3.0;
  adjustStarRating(eco, 0.25); // 0.25 * 1.16 = 0.29 -> 3.29
  assert.equal(eco.starRating, 3.29);
});

test('v5.0 6 investments: cost scaling, purchase guards, and economy effects', () => {
  const expectedIds: InvestmentId[] = [
    'smartAutomation',
    'vipLounge',
    'megaReserve',
    'solarFarm',
    'corporateFleet',
    'prestigeCanopy',
  ];
  assert.equal(INVESTMENT_UPGRADES.length, 8);
  assert.equal(INVESTMENT_UPGRADES[0].id, 'dualSideFueling');
  assert.equal(INVESTMENT_UPGRADES[1].id, 'heavyTruckBay');
  for (const id of expectedIds) {
    const def = INVESTMENT_UPGRADES.find((u) => u.id === id);
    assert.ok(def, `Missing INVESTMENT_UPGRADES entry for ${id}`);
    assert.ok(getUpgradeCost(def, 1) > getUpgradeCost(def, 0));
  }

  const state = createRuntimeState(createInitialSaveData('Yatırım Test'), false);
  state.officeLevel = 5;
  state.rearLandUnlocked = true;
  state.facilities.evCharger = 2;
  state.fuels = { benzin: 100, dizel: 100, lpg: 100 };

  // Insufficient cash guard
  state.cash = 10_000;
  const tooPoor = buyInvestmentUpgrade(state, 'smartAutomation');
  assert.equal(tooPoor.ok, false);
  assert.equal(tooPoor.cost, 25_000);
  assert.equal(state.investments.smartAutomation, 0);

  // Abundance of cash for testing all 6 investments
  state.cash = 50_000_000;

  // 1. smartAutomation: boosts fill rate & tap tip
  const baseFill = getBaseFillRatePerSec(state, false);
  const baseTip = getTapTipAmount(state, 'vip', 3);
  const buyAuto = buyInvestmentUpgrade(state, 'smartAutomation');
  assert.equal(buyAuto.ok, true);
  assert.equal(buyAuto.level, 1);
  assert.equal(buyAuto.cost, 25_000);
  assert.ok(Math.abs(getBaseFillRatePerSec(state, false) / baseFill - 1.16) < 1e-9);
  assert.ok(getTapTipAmount(state, 'vip', 3) > baseTip);

  // 2. vipLounge: boosts star rating gain & VIP/influencer selection
  state.starRating = 3.0;
  assert.equal(buyInvestmentUpgrade(state, 'vipLounge').ok, true);
  adjustStarRating(state, 0.2); // 0.2 * 1.15 = 0.23 -> 3.23
  assert.equal(state.starRating, 3.23);
  // Deterministic VIP check at low rng threshold that shifts with vipLounge
  const noLoungeState = createRuntimeState(createInitialSaveData('No Lounge'), false);
  const withLoungeState = createRuntimeState(createInitialSaveData('With Lounge'), false);
  withLoungeState.investments.vipLounge = 4;
  let vipCountNo = 0;
  let vipCountYes = 0;
  for (let i = 0; i < 100; i++) {
    const r = (i + 0.5) / 100;
    const kNo = pickFuelVehicleAndType(noLoungeState, () => r).kind;
    const kYes = pickFuelVehicleAndType(withLoungeState, () => r).kind;
    if (kNo === 'vip' || kNo === 'influencer') vipCountNo += 1;
    if (kYes === 'vip' || kYes === 'influencer') vipCountYes += 1;
  }
  assert.ok(vipCountYes > vipCountNo, `Expected more VIP/influencer with vipLounge (${vipCountYes} vs ${vipCountNo})`);

  // 3. megaReserve: +600 L/lvl capacity, -8%/lvl tanker wholesale cost, +300 L top-up
  const baseCap = getMaxFuelCapacity(state);
  const baseWholesale = getFuelUnitWholesaleCost(state, 'benzin');
  assert.equal(buyInvestmentUpgrade(state, 'megaReserve').ok, true);
  assert.equal(getMaxFuelCapacity(state), baseCap + 600);
  assert.equal(state.fuels.benzin, 400); // 100 + 300 top-up
  assert.ok(Math.abs(getFuelUnitWholesaleCost(state, 'benzin') / baseWholesale - 0.92) < 1e-9);
  const tankerQuote = getTankerRefillQuote(state, 'benzin');
  assert.equal(tankerQuote.missingLiters, getMaxFuelCapacity(state) - state.fuels.benzin);

  // 4. solarFarm: +120/sn passive base & +25% EV payout
  const passiveBeforeSolar = getPassiveIncomePerSec(state);
  const evBeforeSolar = getEvChargePayout(state);
  assert.equal(buyInvestmentUpgrade(state, 'solarFarm').ok, true);
  assert.ok(getPassiveIncomePerSec(state) > passiveBeforeSolar + 100);
  assert.ok(getEvChargePayout(state) > evBeforeSolar);

  // 5. corporateFleet: faster traffic spawn & +18% fuel revenue
  const spawnBeforeFleet = getSpawnIntervalSec(state);
  const revBeforeFleet = getFuelRevenueForVehicle(state, 'sedan', 'benzin', 30);
  assert.equal(buyInvestmentUpgrade(state, 'corporateFleet').ok, true);
  assert.ok(getSpawnIntervalSec(state) < spawnBeforeFleet);
  assert.ok(getFuelRevenueForVehicle(state, 'sedan', 'benzin', 30) > revBeforeFleet);

  // 6. prestigeCanopy: +20% global profit multiplier & caps at level 3
  const profitBeforePrestige = getGlobalProfitMultiplier(state);
  assert.equal(buyInvestmentUpgrade(state, 'prestigeCanopy').level, 1);
  assert.ok(Math.abs(getGlobalProfitMultiplier(state) / profitBeforePrestige - 1.2) < 1e-9);
  assert.equal(buyInvestmentUpgrade(state, 'prestigeCanopy').level, 2);
  assert.equal(buyInvestmentUpgrade(state, 'prestigeCanopy').level, 3);
  assert.equal(buyInvestmentUpgrade(state, 'prestigeCanopy').ok, false);
});

test('Legacy v4/v5 storage (primary & backup), POT4:/POT5: migration to v6, and POT6: round-trip', () => {
  const baseV6 = createInitialSaveData('Boğaz Otoyol');
  const { investments: _unusedInv, ...restV6 } = baseV6;
  void _unusedInv;
  const frozenV4: SaveDataV4 = {
    ...restV6,
    version: 4,
    stationExpansion: 3,
    cash: 42500,
    upgrades: {
      ...restV6.upgrades,
      pumps: 6,
    },
    staff: {
      attendant: 4,
      cashier: 3,
      ledSign: 2,
      manager: 2,
    },
    staffOps: {
      ...restV6.staffOps,
      training: {
        attendant: 2,
        cashier: 1,
        ledSign: 1,
        manager: 1,
      },
    },
  };
  const envelopeStr = makeEnvelope(frozenV4 as unknown as Record<string, unknown>);

  // V4 primary storage fallback -> migrates cleanly to v6
  assert.equal(LEGACY_V4_PRIMARY_KEY, 'petrol_ofisi_tycoon_save_v4');
  assert.equal(LEGACY_V4_BACKUP_KEY, 'petrol_ofisi_tycoon_save_v4_bak');
  const storagePrimary = makeMemoryStorage();
  storagePrimary.setItem(LEGACY_V4_PRIMARY_KEY, envelopeStr);
  const loadedPrimary = loadGameSafe(storagePrimary);
  assert.equal(loadedPrimary.found, true);
  assert.equal(loadedPrimary.recoveredFromBackup, false);
  assert.equal(loadedPrimary.migratedFromLegacy, true);
  assert.equal(loadedPrimary.migratedFromV1, false);
  assert.equal(loadedPrimary.data.version, 6);
  assert.equal(loadedPrimary.data.stationExpansion, 3);
  assert.equal(loadedPrimary.data.cash, 42500);
  assert.equal(loadedPrimary.data.staff.attendant, 4);
  assert.equal(loadedPrimary.data.staff.technician, 0);
  assert.equal(loadedPrimary.data.staff.security, 0);
  assert.equal(loadedPrimary.data.staff.detailer, 0);
  assert.equal(loadedPrimary.data.staff.barista, 0);
  assert.equal(loadedPrimary.data.staffOps.training.attendant, 2);
  assert.equal(loadedPrimary.data.staffOps.training.detailer, 0);
  assert.deepEqual(loadedPrimary.data.investments, {
    dualSideFueling: 0,
    heavyTruckBay: 0,
    smartAutomation: 0,
    vipLounge: 0,
    megaReserve: 0,
    solarFarm: 0,
    corporateFleet: 0,
    prestigeCanopy: 0,
  });

  // V4 backup storage fallback
  const storageBackup = makeMemoryStorage();
  storageBackup.setItem(LEGACY_V4_BACKUP_KEY, envelopeStr);
  const loadedBackup = loadGameSafe(storageBackup);
  assert.equal(loadedBackup.found, true);
  assert.equal(loadedBackup.recoveredFromBackup, true);
  assert.equal(loadedBackup.migratedFromLegacy, true);
  assert.equal(loadedBackup.data.version, 6);
  assert.equal(loadedBackup.data.stationExpansion, 3);

  // POT4: code import migrates to v6 cleanly
  assert.equal(LEGACY_V4_SAVE_CODE_PREFIX, 'POT4:');
  const pot4Code = `${LEGACY_V4_SAVE_CODE_PREFIX}${Buffer.from(envelopeStr, 'utf8').toString('base64')}`;
  const importedV4 = importSaveCode(pot4Code);
  assert.equal(importedV4.ok, true);
  if (importedV4.ok) {
    assert.equal(importedV4.migratedFromLegacy, true);
    assert.equal(importedV4.migratedFromV1, false);
    assert.equal(importedV4.data.version, 6);
    assert.equal(importedV4.data.stationExpansion, 3);
    assert.equal(importedV4.data.cash, 42500);
    assert.equal(importedV4.data.staff.barista, 0);
    assert.equal(importedV4.data.investments.prestigeCanopy, 0);
    assert.equal(importedV4.data.investments.dualSideFueling, 0);
    assert.equal(importedV4.data.investments.heavyTruckBay, 0);
  }

  // Legacy V5 storage (primary & backup) + POT5: code migrate cleanly to v6
  assert.equal(LEGACY_V5_PRIMARY_KEY, 'petrol_ofisi_tycoon_save_v5');
  assert.equal(LEGACY_V5_BACKUP_KEY, 'petrol_ofisi_tycoon_save_v5_bak');
  assert.equal(LEGACY_V5_SAVE_CODE_PREFIX, 'POT5:');
  const frozenV5: SaveDataV5 = {
    ...restV6,
    version: 5,
    stationExpansion: 4,
    cash: 920_000,
    investments: {
      smartAutomation: 3,
      vipLounge: 2,
      megaReserve: 2,
      solarFarm: 3,
      corporateFleet: 2,
      prestigeCanopy: 1,
    },
  };
  const v5EnvelopeStr = makeEnvelope(frozenV5 as unknown as Record<string, unknown>);
  const storageV5Primary = makeMemoryStorage();
  storageV5Primary.setItem(LEGACY_V5_PRIMARY_KEY, v5EnvelopeStr);
  const loadedV5 = loadGameSafe(storageV5Primary);
  assert.equal(loadedV5.found, true);
  assert.equal(loadedV5.recoveredFromBackup, false);
  assert.equal(loadedV5.migratedFromLegacy, true);
  assert.equal(loadedV5.data.version, 6);
  assert.equal(loadedV5.data.cash, 920_000);
  assert.equal(loadedV5.data.investments.smartAutomation, 3);
  assert.equal(loadedV5.data.investments.dualSideFueling, 0);
  assert.equal(loadedV5.data.investments.heavyTruckBay, 0);

  const storageV5Backup = makeMemoryStorage();
  storageV5Backup.setItem(LEGACY_V5_BACKUP_KEY, v5EnvelopeStr);
  const loadedV5Bak = loadGameSafe(storageV5Backup);
  assert.equal(loadedV5Bak.found, true);
  assert.equal(loadedV5Bak.recoveredFromBackup, true);
  assert.equal(loadedV5Bak.migratedFromLegacy, true);
  assert.equal(loadedV5Bak.data.version, 6);

  const pot5Code = `${LEGACY_V5_SAVE_CODE_PREFIX}${Buffer.from(v5EnvelopeStr, 'utf8').toString('base64')}`;
  const importedV5 = importSaveCode(pot5Code);
  assert.equal(importedV5.ok, true);
  if (importedV5.ok) {
    assert.equal(importedV5.migratedFromLegacy, true);
    assert.equal(importedV5.migratedFromV1, false);
    assert.equal(importedV5.data.version, 6);
    assert.equal(importedV5.data.investments.smartAutomation, 3);
    assert.equal(importedV5.data.investments.dualSideFueling, 0);
    assert.equal(importedV5.data.investments.heavyTruckBay, 0);
  }

  // POT6: round-trip preserves 8 staff roles, 8 trainings, 8 investments & megaReserve fuel capacity
  const stateV6 = createRuntimeState(createInitialSaveData('Altın Kompleks'), true);
  stateV6.stationExpansion = 4;
  stateV6.staff = {
    attendant: 8,
    cashier: 6,
    ledSign: 5,
    manager: 5,
    technician: 6,
    security: 4,
    detailer: 5,
    barista: 6,
    valet: 3,
    warehouseClerk: 0,
  };
  stateV6.upgrades.parkingLot = 4;
  stateV6.staffOps.training.security = 3;
  stateV6.staffOps.training.barista = 2;
  stateV6.staffOps.training.valet = 2;
  stateV6.investments = {
    dualSideFueling: 1,
    heavyTruckBay: 1,
    smartAutomation: 3,
    vipLounge: 2,
    megaReserve: 3,
    solarFarm: 4,
    corporateFleet: 2,
    prestigeCanopy: 3,
  };
  stateV6.fuels = { benzin: 1850, dizel: 1620, lpg: 1400 };
  const pot6Code = exportSaveCode(extractSaveData(stateV6));
  assert.ok(pot6Code.startsWith('POT6:'));
  const importedV6 = importSaveCode(pot6Code);
  assert.equal(importedV6.ok, true);
  if (importedV6.ok) {
    assert.equal(importedV6.migratedFromLegacy, false);
    assert.equal(importedV6.data.version, 6);
    assert.equal(importedV6.data.upgrades.parkingLot, 4);
    assert.deepEqual(importedV6.data.staff, stateV6.staff);
    assert.equal(importedV6.data.staffOps.training.security, 3);
    assert.equal(importedV6.data.staffOps.training.barista, 2);
    assert.equal(importedV6.data.staffOps.training.valet, 2);
    assert.deepEqual(importedV6.data.investments, stateV6.investments);
    assert.deepEqual(importedV6.data.fuels, { benzin: 1850, dizel: 1620, lpg: 1400 });
  }
});

test('v6.0 dualSideFueling (₺750.000) & heavyTruckBay (₺1.500.000, Tier 3+): gating, lanes, traffic boost, and TIR revenue', () => {
  const state = createRuntimeState(createInitialSaveData('Çift Şerit Test'), false);
  state.officeLevel = 5;
  state.rearLandUnlocked = true;
  state.upgrades.pumps = 4;

  // Initial state: single-side only, 4 active lanes
  assert.equal(isDualSideFuelingUnlocked(state), false);
  assert.equal(isHeavyTruckBayUnlocked(state), false);
  assert.equal(getTotalActiveFuelingLanes(state), 4);

  // dualSideFueling cost guard
  state.cash = 749_999;
  const dualCheckFail = canBuyInvestment(state, 'dualSideFueling');
  assert.equal(dualCheckFail.ok, false);
  assert.equal(dualCheckFail.cost, 750_000);
  assert.equal(buyInvestmentUpgrade(state, 'dualSideFueling').ok, false);

  // Buy dualSideFueling -> doubles active lanes & boosts traffic by 1.45x
  const spawnBeforeDual = getSpawnIntervalSec(state);
  state.cash = 750_000;
  assert.equal(canBuyInvestment(state, 'dualSideFueling').ok, true);
  const dualBought = buyInvestmentUpgrade(state, 'dualSideFueling');
  assert.equal(dualBought.ok, true);
  assert.equal(dualBought.level, 1);
  assert.equal(dualBought.cost, 750_000);
  assert.equal(state.cash, 0);
  assert.equal(isDualSideFuelingUnlocked(state), true);
  assert.equal(getTotalActiveFuelingLanes(state), 8);
  assert.ok(getSpawnIntervalSec(state) < spawnBeforeDual);
  // Capped at level 1
  state.cash = 5_000_000;
  assert.equal(buyInvestmentUpgrade(state, 'dualSideFueling').ok, false);

  // heavyTruckBay blocked at Tier 1 and Tier 2 even with abundant cash
  state.stationExpansion = 1;
  const tirTier1 = canBuyInvestment(state, 'heavyTruckBay');
  assert.equal(tirTier1.ok, false);
  assert.equal(tirTier1.cost, 1_500_000);
  assert.equal(tirTier1.requiredTier, 3);
  const buyTirTier1 = buyInvestmentUpgrade(state, 'heavyTruckBay');
  assert.equal(buyTirTier1.ok, false);
  assert.equal(buyTirTier1.requiredTier, 3);

  state.stationExpansion = 2;
  assert.equal(canBuyInvestment(state, 'heavyTruckBay').requiredTier, 3);
  assert.equal(buyInvestmentUpgrade(state, 'heavyTruckBay').ok, false);

  // Allowed at Tier 3+
  state.stationExpansion = 3;
  state.upgrades.pumps = 6;
  assert.equal(getTotalActiveFuelingLanes(state), 12);
  assert.equal(canBuyInvestment(state, 'heavyTruckBay').ok, true);
  const tirBought = buyInvestmentUpgrade(state, 'heavyTruckBay');
  assert.equal(tirBought.ok, true);
  assert.equal(tirBought.level, 1);
  assert.equal(tirBought.cost, 1_500_000);
  assert.equal(isHeavyTruckBayUnlocked(state), true);
  assert.equal(getTotalActiveFuelingLanes(state), 13);

  // Heavy truck revenue formula: liters * retail dizel * 1.45 * globalProfitMultiplier
  const liters = 220;
  const expectedTirRev = Math.round(
    liters * getFuelRetailPrice(state, 'dizel') * 1.45 * getGlobalProfitMultiplier(state)
  );
  assert.equal(getHeavyTruckRevenue(state, liters), expectedTirRev);
  assert.equal(getHeavyTruckRevenue(state, 0), 0);
  assert.ok(getHeavyTruckRevenue(state, 260) > getHeavyTruckRevenue(state, 180));
});

test('v8.0 Otopark (parkingLot) + Vale (valet): capacity, fees, Market/Cafe bonus, ledSign copy, and backward-compatible save defaults', () => {
  // Definitions & copy
  const parkingDef = STATION_UPGRADES.find((u) => u.id === 'parkingLot');
  assert.ok(parkingDef, 'STATION_UPGRADES must contain parkingLot');
  assert.equal(parkingDef.name, 'Otopark');
  assert.equal(parkingDef.maxLevel, 5);
  assert.equal(parkingDef.baseCost, 18_000);

  const valetDef = STAFF_UPGRADES.find((u) => u.id === 'valet');
  assert.ok(valetDef, 'STAFF_UPGRADES must contain valet');
  assert.equal(valetDef.name, 'Vale');
  assert.deepEqual([...STAFF_EXPANSION_CAPS.valet], [1, 2, 3, 4]);
  assert.ok(STAFF_TRAINING_BASE_COST.valet > 0);

  const ledSignDef = STAFF_UPGRADES.find((u) => u.id === 'ledSign');
  assert.ok(ledSignDef?.name.includes('Konforlu Petrol Ofisi'));

  // Capacity curve: 0 -> 0, 1..5 -> 2..6
  assert.equal(getParkingCapacity(0), 0);
  assert.equal(getParkingCapacity(1), 2);
  assert.equal(getParkingCapacity(2), 3);
  assert.equal(getParkingCapacity(3), 4);
  assert.equal(getParkingCapacity(4), 5);
  assert.equal(getParkingCapacity(5), 6);
  assert.equal(getParkingCapacity(9), 6);

  const state = createRuntimeState(createInitialSaveData('Otopark Test'), false);
  state.facilities.market = 2;
  state.facilities.highwayCafe = 2;

  // Before building parkingLot: fee = 0, market bonus = 1.0
  assert.equal(getParkingFee(state), 0);
  assert.equal(getParkingMarketBonus(state), 1.0);
  const basePassive = getPassiveIncomePerSec(state);
  const baseMarketPed = getPedestrianShopPayout(state, 'market');
  const baseCafePed = getPedestrianShopPayout(state, 'highwayCafe');

  // Buy parkingLot level 1
  state.cash = 1_000_000;
  const buyLot = buyStationUpgrade(state, 'parkingLot');
  assert.equal(buyLot.ok, true);
  assert.equal(state.upgrades.parkingLot, 1);

  const feeLvl1 = getParkingFee(state);
  assert.ok(feeLvl1 > 0);
  assert.equal(getParkingMarketBonus(state), 1.1);
  assert.equal(getParkingMarketBonus(state, 5), 1.15);
  assert.ok(getPassiveIncomePerSec(state) > basePassive);
  assert.ok(getPedestrianShopPayout(state, 'market', 2) > baseMarketPed);
  assert.ok(getPedestrianShopPayout(state, 'highwayCafe', 2) > baseCafePed);

  // Upgrade to max level 5 & test cap at +25%
  for (let i = 0; i < 4; i++) {
    assert.equal(buyStationUpgrade(state, 'parkingLot').ok, true);
  }
  assert.equal(state.upgrades.parkingLot, 5);
  assert.equal(buyStationUpgrade(state, 'parkingLot').ok, false);
  assert.equal(getParkingMarketBonus(state, 6), 1.25);
  const feeLvl5 = getParkingFee(state);
  assert.ok(feeLvl5 > feeLvl1);

  // Hire & train valet (Tier 1 cap = 1)
  assert.equal(getMaxStaffAllowed(state, 'valet'), 1);
  const baseTurnover = getValetTurnoverMultiplier(state);
  assert.equal(buyStaffUpgrade(state, 'valet').ok, true);
  assert.equal(buyStaffUpgrade(state, 'valet').ok, false); // capped at tier 1
  const feeWithValet = getParkingFee(state);
  assert.ok(feeWithValet > feeLvl5);
  assert.ok(getValetTurnoverMultiplier(state) > baseTurnover);

  assert.equal(trainStaffRole(state, 'valet').ok, true);
  assert.ok(getParkingFee(state) > feeWithValet);

  // Expansion raises valet cap and scales parking fee
  state.stationExpansion = 4;
  assert.equal(getMaxStaffAllowed(state, 'valet'), 4);
  assert.ok(getParkingFee(state) > feeWithValet);

  // Backward compatibility: pre-v8 save missing parkingLot & valet normalizes safely to 0
  const preV8Save = extractSaveData(createRuntimeState(createInitialSaveData('Eski Kayıt'), false));
  const rawLegacy = JSON.parse(JSON.stringify(preV8Save)) as Record<string, unknown>;
  delete (rawLegacy.upgrades as Record<string, unknown>).parkingLot;
  delete (rawLegacy.staff as Record<string, unknown>).valet;
  delete ((rawLegacy.staffOps as Record<string, unknown>).training as Record<string, unknown>).valet;
  const serializedPayload = JSON.stringify(rawLegacy);
  let hash = 0x811c9dc5;
  for (let i = 0; i < serializedPayload.length; i++) {
    hash ^= serializedPayload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const envelopeJson = JSON.stringify({
    checksum: (hash >>> 0).toString(16).padStart(8, '0'),
    payload: rawLegacy,
  });
  const imported = importSaveCode(envelopeJson);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.data.upgrades.parkingLot, 0);
    assert.equal(imported.data.staff.valet, 0);
    assert.equal(imported.data.staffOps.training.valet, 0);
  }
});

test('v11.0 Hava & Su İstasyonu (airWater): fee, reputation bonus, rating lift, save migration/round-trip, and 4-tier layout clearance', () => {
  // Definition checks
  const def = STATION_UPGRADES.find((u) => u.id === 'airWater');
  assert.ok(def, 'STATION_UPGRADES must contain airWater');
  assert.equal(def.name, 'Hava & Su İstasyonu');
  assert.equal(def.baseCost, 12_000);
  assert.equal(def.costMultiplier, 2.35);
  assert.equal(def.maxLevel, 3);

  const state = createRuntimeState(createInitialSaveData('Hava Su Test'), false);
  assert.equal(state.upgrades.airWater, 0);
  assert.equal(getAirWaterFee(state), 0);
  assert.equal(getAirWaterReputationBonus(state), 0);

  state.starRating = 3.5;
  const baseEffective = getEffectiveStarRating(state);
  const baseMods = getStarRatingModifiers(state);
  assert.equal(baseEffective, 3.5);

  // Upgrade levels 1..3: symbolic fees (₺5, ₺10, ₺15) and reputation bonus (+0.18, +0.36, +0.54)
  state.cash = 500_000;
  const expectedFees = [5, 10, 15];
  const expectedBonuses = [0.18, 0.36, 0.54];
  for (let i = 0; i < 3; i++) {
    const res = buyStationUpgrade(state, 'airWater');
    assert.equal(res.ok, true);
    assert.equal(state.upgrades.airWater, i + 1);
    assert.equal(getAirWaterFee(state), expectedFees[i]);
    assert.equal(getAirWaterReputationBonus(state), expectedBonuses[i]);
  }
  // Capped at maxLevel 3
  assert.equal(buyStationUpgrade(state, 'airWater').ok, false);

  // Reputation bonus lifts effective star rating and rating modifiers
  assert.equal(getEffectiveStarRating(state), 4.04);
  const boostedMods = getStarRatingModifiers(state);
  assert.ok(boostedMods.profitMult > baseMods.profitMult);
  assert.ok(boostedMods.vipMult > baseMods.vipMult);
  assert.ok(boostedMods.spawnRateMult > baseMods.spawnRateMult);

  // Round-trip save preserves airWater
  const storage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(state), storage), true);
  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.data.upgrades.airWater, 3);

  // Backward compatibility: pre-v11 save missing upgrades.airWater defaults cleanly to 0
  const preV11 = extractSaveData(createRuntimeState(createInitialSaveData('Eski Kayıt'), false));
  const rawLegacy = JSON.parse(JSON.stringify(preV11)) as Record<string, unknown>;
  delete (rawLegacy.upgrades as Record<string, unknown>).airWater;
  const imported = importSaveCode(makeEnvelope(rawLegacy));
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.data.upgrades.airWater, 0);
  }

  // Layout clearance across all 4 tiers
  const tiers: StationExpansionTier[] = [1, 2, 3, 4];
  assert.deepEqual(AIR_WATER_POS, getStationLayout(1).airWaterPos);
  for (const tier of tiers) {
    const L = getStationLayout(tier);
    const marketPlot = L.facilityPlots.find((p) => p.id === 'market')!;
    const cafePlot = L.facilityPlots.find((p) => p.id === 'highwayCafe')!;

    // Positioned in upper-left between Market/serviceApronY and tankHatchYs.benzin, left of entryX
    assert.ok(L.airWaterPos.x < L.entryX, `Tier ${tier}: airWaterPos.x must be left of entryX`);
    assert.ok(
      L.airWaterPos.y > L.serviceApronY && L.airWaterPos.y < L.tankHatchYs.benzin,
      `Tier ${tier}: airWaterPos.y must lie between serviceApronY and tankHatchYs.benzin`
    );
    assert.ok(
      L.airWaterPos.y > L.upperExitY + 30,
      `Tier ${tier}: airWaterPos.y must stay clear below upperExitY`
    );
    assert.equal(
      pointInRect(L.airWaterPos.x, L.airWaterPos.y, marketPlot.bounds, 16),
      false,
      `Tier ${tier}: airWaterPos must not overlap market plot`
    );
    assert.ok(
      L.tankHatchYs.benzin - L.airWaterPos.y >= 40,
      `Tier ${tier}: airWaterPos must stay clear above benzin tank hatch`
    );
    for (const q of L.queueEntrySlots) {
      assert.ok(
        Math.hypot(L.airWaterPos.x - q.x, L.airWaterPos.y - q.y) >= 48,
        `Tier ${tier}: airWaterPos must not overlap queueEntrySlots`
      );
      assert.ok(
        Math.hypot(L.airWaterServiceSlot.x - q.x, L.airWaterServiceSlot.y - q.y) >= 44,
        `Tier ${tier}: airWaterServiceSlot must not overlap queueEntrySlots`
      );
    }

    // Market & Cafe front apron parking slots centered at (plot.x, serviceApronY) and clear of adjacent slots
    assert.deepEqual(L.facilityServiceSlots.market[0], { x: marketPlot.x, y: L.serviceApronY });
    assert.deepEqual(L.facilityServiceSlots.highwayCafe[0], { x: cafePlot.x, y: L.serviceApronY });
    assert.ok(
      Math.abs(marketPlot.x - L.facilityServiceSlots.carWash[0].x) >= 80,
      `Tier ${tier}: market front slot must stay clear of carWash slot`
    );
    assert.ok(
      cafePlot.x - marketPlot.x >= 80,
      `Tier ${tier}: cafe front slot must stay clear of market slot`
    );
    const lastEv = L.facilityServiceSlots.evSlots[L.facilityServiceSlots.evSlots.length - 1];
    assert.ok(
      cafePlot.x - lastEv.x >= 80,
      `Tier ${tier}: cafe front slot must stay clear of evSlots`
    );
  }
});

test('v12.0 Tanker entry path clears bottom-left totem footprint and pump bays across all 4 tiers', () => {
  const tiers: StationExpansionTier[] = [1, 2, 3, 4];
  for (const tier of tiers) {
    const L = getStationLayout(tier);
    const tankerPath = getTankerEntryPathForLayout(L);
    assert.ok(tankerPath.totalLength > 100, `Tier ${tier}: tanker entry path must be valid`);

    // Must arrive at (tankerLaneX, tankerStopY)
    const end = samplePathAtDistance(tankerPath, tankerPath.totalLength);
    assert.ok(
      Math.hypot(end.x - L.tankerLaneX, end.y - L.tankerStopY) < 1,
      `Tier ${tier}: tanker entry must end at (${L.tankerLaneX}, ${L.tankerStopY}), got (${end.x.toFixed(1)}, ${end.y.toFixed(1)})`
    );

    const samples = 240;
    for (let i = 0; i <= samples; i++) {
      const p = samplePathAtDistance(tankerPath, (tankerPath.totalLength * i) / samples);
      const hitsTotem =
        Math.abs(p.x - L.totemPos.x) < 52 && Math.abs(p.y - L.totemPos.y) < 42;
      assert.equal(
        hitsTotem,
        false,
        `Tier ${tier}: tanker entry point (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) intersects totemPos (${L.totemPos.x}, ${L.totemPos.y})`
      );

      for (const bay of L.pumpBays) {
        assert.equal(
          pointInRect(p.x, p.y, bay.pumpBounds, 8),
          false,
          `Tier ${tier}: tanker entry clipped pump ${bay.index}`
        );
      }
      if (L.tirBay) {
        assert.equal(
          pointInRect(p.x, p.y, L.tirBay.bounds, 8),
          false,
          `Tier ${tier}: tanker entry clipped TIR bay`
        );
      }
    }
  }
});

test('v12.0 Brand color customization: themes, selectOrBuyBrandColor, save round-trip, and backward compatibility', () => {
  // Theme definitions
  assert.equal(BRAND_COLOR_THEMES.crimson.cost, 0);
  assert.equal(BRAND_COLOR_THEMES.navy.cost, 25_000);
  assert.equal(BRAND_COLOR_THEMES.emerald.cost, 45_000);
  assert.equal(BRAND_COLOR_THEMES.amber.cost, 75_000);
  assert.equal(getBrandColorTheme('navy').primaryHex, '#1e3a8a');
  assert.equal(getBrandColorTheme('emerald').accentNum, 0x10b981);
  assert.equal(getBrandColorTheme('amber').lightHex, '#d97706');

  // Defaults
  const state = createRuntimeState(createInitialSaveData('Renk Testi'), false);
  assert.equal(state.brandColor, 'crimson');
  assert.deepEqual(state.unlockedBrandColors, ['crimson']);

  // Already unlocked crimson selects without purchasing
  const reselectCrimson = selectOrBuyBrandColor(state, 'crimson');
  assert.deepEqual(reselectCrimson, { ok: true, purchased: false });
  assert.equal(state.brandColor, 'crimson');

  // Insufficient cash blocks purchase
  state.cash = 10_000;
  const failNavy = selectOrBuyBrandColor(state, 'navy');
  assert.deepEqual(failNavy, { ok: false, purchased: false });
  assert.equal(state.brandColor, 'crimson');
  assert.deepEqual(state.unlockedBrandColors, ['crimson']);
  assert.equal(state.cash, 10_000);

  // Sufficient cash purchases & activates navy
  state.cash = 100_000;
  const buyNavy = selectOrBuyBrandColor(state, 'navy');
  assert.deepEqual(buyNavy, { ok: true, purchased: true });
  assert.equal(state.cash, 75_000);
  assert.equal(state.brandColor, 'navy');
  assert.deepEqual(state.unlockedBrandColors, ['crimson', 'navy']);

  // Switching back and forth does not charge again
  assert.deepEqual(selectOrBuyBrandColor(state, 'crimson'), { ok: true, purchased: false });
  assert.equal(state.brandColor, 'crimson');
  assert.deepEqual(selectOrBuyBrandColor(state, 'navy'), { ok: true, purchased: false });
  assert.equal(state.brandColor, 'navy');
  assert.equal(state.cash, 75_000);

  // Buy amber (₺75.000)
  const buyAmber = selectOrBuyBrandColor(state, 'amber');
  assert.deepEqual(buyAmber, { ok: true, purchased: true });
  assert.equal(state.cash, 0);
  assert.equal(state.brandColor, 'amber');
  assert.deepEqual(state.unlockedBrandColors, ['crimson', 'navy', 'amber']);

  // Save atomic round-trip preserves brandColor and unlockedBrandColors
  const storage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(state), storage), true);
  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.data.brandColor, 'amber');
  assert.deepEqual(loaded.data.unlockedBrandColors, ['crimson', 'navy', 'amber']);

  // Save code export/import round-trip
  const code = exportSaveCode(extractSaveData(state));
  const importedCode = importSaveCode(code);
  assert.equal(importedCode.ok, true);
  if (importedCode.ok) {
    assert.equal(importedCode.data.brandColor, 'amber');
    assert.deepEqual(importedCode.data.unlockedBrandColors, ['crimson', 'navy', 'amber']);
  }

  // Backward compatibility: pre-v12 save missing brandColor & unlockedBrandColors defaults cleanly
  const preV12 = extractSaveData(createRuntimeState(createInitialSaveData('Eski V11'), false));
  const rawLegacy = JSON.parse(JSON.stringify(preV12)) as Record<string, unknown>;
  delete rawLegacy.brandColor;
  delete rawLegacy.unlockedBrandColors;
  const importedLegacy = importSaveCode(makeEnvelope(rawLegacy));
  assert.equal(importedLegacy.ok, true);
  if (importedLegacy.ok) {
    assert.equal(importedLegacy.data.brandColor, 'crimson');
    assert.deepEqual(importedLegacy.data.unlockedBrandColors, ['crimson']);
  }

  // Corrupted unlockedBrandColors missing 'crimson' always restores 'crimson'
  const rawMissingCrimson = JSON.parse(JSON.stringify(preV12)) as Record<string, unknown>;
  rawMissingCrimson.brandColor = 'emerald';
  rawMissingCrimson.unlockedBrandColors = ['emerald', 'invalid_color'];
  const importedMissingCrimson = importSaveCode(makeEnvelope(rawMissingCrimson));
  assert.equal(importedMissingCrimson.ok, true);
  if (importedMissingCrimson.ok) {
    assert.equal(importedMissingCrimson.data.brandColor, 'emerald');
    assert.deepEqual(importedMissingCrimson.data.unlockedBrandColors, ['crimson', 'emerald']);
  }
});

test('v14.0 Comprehensive Shop System: all 15 sub-upgrades, parent guards, night heater bonus, and income boost', () => {
  assert.equal(FACILITY_ID_LIST.length, 5);
  assert.equal(FACILITY_SUB_UPGRADE_IDS.length, 15);
  assert.equal(FACILITY_SUB_UPGRADES.length, 15);

  for (const fid of FACILITY_ID_LIST) {
    const subs = getFacilitySubUpgradesFor(fid);
    assert.equal(subs.length, 3, `${fid} must have exactly 3 sub-upgrades`);
    for (const def of subs) {
      assert.equal(def.maxLevel, 3);
      assert.ok(def.baseCost > 0);
      assert.ok(def.effectText(0).length > 0);
      assert.ok(def.effectText(2).length > 0);
    }
  }

  const state = createRuntimeState(createInitialSaveData('Dükkan Testi'), false);
  state.cash = 10_000_000;
  state.dayTimeHours = 13.0; // daytime

  // Guard: cannot purchase ANY sub-upgrade when parent facility is locked (level 0)
  for (const subId of FACILITY_SUB_UPGRADE_IDS) {
    const blocked = buyFacilitySubUpgrade(state, subId);
    assert.equal(blocked.ok, false, `Sub-upgrade ${subId} must be blocked when parent facility is closed`);
    assert.equal(blocked.level, 0);
    assert.equal(state.facilitySubUpgrades[subId], 0);
  }
  assert.equal(state.cash, 10_000_000);

  // Live income per minute is 0 when facilities are locked
  for (const fid of FACILITY_ID_LIST) {
    assert.equal(getFacilityIncomePerMinute(state, fid), 0);
  }

  // Open all 5 facilities to level 1
  for (const fid of FACILITY_ID_LIST) {
    state.facilities[fid] = 1;
  }

  const basePassive = getPassiveIncomePerSec(state);
  const baseMarketPayout = getPedestrianShopPayout(state, 'market');
  const baseCarWashPayout = getCarWashPayout(state);
  const baseTirePayout = getTireServicePayout(state);
  const baseEvPayout = getEvChargePayout(state);
  const baseCafePayout = getPedestrianShopPayout(state, 'highwayCafe');
  const baseMarketIncomeMin = getFacilityIncomePerMinute(state, 'market');
  assert.ok(baseMarketIncomeMin > 0);

  // Buy all 15 sub-upgrades from 0 -> 3 and verify escalating costs & level cap
  for (const def of FACILITY_SUB_UPGRADES) {
    const cost0 = getFacilitySubUpgradeCost(def.id, 0);
    const cost1 = getFacilitySubUpgradeCost(def.id, 1);
    const cost2 = getFacilitySubUpgradeCost(def.id, 2);
    assert.equal(cost0, def.baseCost);
    assert.ok(cost1 > cost0);
    assert.ok(cost2 > cost1);

    const cashBefore = state.cash;
    const r1 = buyFacilitySubUpgrade(state, def.id);
    assert.deepEqual(r1, { ok: true, level: 1, cost: cost0 });
    const r2 = buyFacilitySubUpgrade(state, def.id);
    assert.deepEqual(r2, { ok: true, level: 2, cost: cost1 });
    const r3 = buyFacilitySubUpgrade(state, def.id);
    assert.deepEqual(r3, { ok: true, level: 3, cost: cost2 });
    assert.equal(state.cash, cashBefore - (cost0 + cost1 + cost2));

    // Capped at level 3
    const r4 = buyFacilitySubUpgrade(state, def.id);
    assert.deepEqual(r4, { ok: false, level: 3, cost: 0 });
  }

  // Verify insufficient cash guard on a fresh state
  const poorState = createRuntimeState(createInitialSaveData('Bütçe Test'), false);
  poorState.facilities.market = 1;
  poorState.cash = 100;
  const failPoor = buyFacilitySubUpgrade(poorState, 'market_sandwich');
  assert.equal(failPoor.ok, false);
  assert.equal(failPoor.cost, 450);
  assert.equal(poorState.facilitySubUpgrades.market_sandwich, 0);

  // Revenue multipliers & flow multipliers reflect maxed sub-upgrades
  // market: 3*(0.16 + 0.20 + 0.14) = +1.50 -> 2.5x revenue; flow: 1 + 3*0.10 = 1.3x
  assert.equal(getFacilityRevenueMultiplier(state, 'market'), 2.5);
  assert.equal(getFacilityFlowMultiplier(state, 'market'), 1.3);
  // carWash: 3*(0.18 + 0.22 + 0.28) = +2.04 -> 3.04x
  assert.equal(getFacilityRevenueMultiplier(state, 'carWash'), 3.04);
  assert.equal(getFacilityFlowMultiplier(state, 'carWash'), 1.0);
  // tireService: 3*(0.16 + 0.24 + 0.28) = +2.04 -> 3.04x; flow: 1 + 3*0.08 = 1.24x
  assert.equal(getFacilityRevenueMultiplier(state, 'tireService'), 3.04);
  assert.equal(getFacilityFlowMultiplier(state, 'tireService'), 1.24);
  // evCharger: 3*(0.20 + 0.18 + 0.26) = +1.92 -> 2.92x; flow: 1 + 3*0.12 = 1.36x
  assert.equal(getFacilityRevenueMultiplier(state, 'evCharger'), 2.92);
  assert.equal(getFacilityFlowMultiplier(state, 'evCharger'), 1.36);
  // highwayCafe daytime: 3*(0.20 + 0.26 + 0.15) = +1.83 -> 2.83x; flow: 1 + 3*0.10 = 1.3x
  assert.equal(isNightTime(state), false);
  assert.equal(getFacilityRevenueMultiplier(state, 'highwayCafe'), 2.83);
  assert.equal(getFacilityFlowMultiplier(state, 'highwayCafe'), 1.3);

  // Nighttime heater bonus: +0.20 * 3 = +0.60 -> 2.83 + 0.60 = 3.43x!
  state.dayTimeHours = 22.0;
  assert.equal(isNightTime(state), true);
  assert.equal(getFacilityRevenueMultiplier(state, 'highwayCafe'), 3.43);
  const cafeNightPayout = getPedestrianShopPayout(state, 'highwayCafe');
  state.dayTimeHours = 13.0;
  const cafeDayPayout = getPedestrianShopPayout(state, 'highwayCafe');
  assert.ok(cafeNightPayout > cafeDayPayout);

  // Payouts & passive income & live estimate all increased significantly
  assert.ok(getPassiveIncomePerSec(state) > basePassive * 2);
  assert.ok(getPedestrianShopPayout(state, 'market') > baseMarketPayout * 2);
  assert.ok(getCarWashPayout(state) > baseCarWashPayout * 2.5);
  assert.ok(getTireServicePayout(state) > baseTirePayout * 2.5);
  assert.ok(getEvChargePayout(state) > baseEvPayout * 2.5);
  assert.ok(cafeDayPayout > baseCafePayout * 2.5);
  assert.ok(getFacilityIncomePerMinute(state, 'market') > baseMarketIncomeMin * 2.5);
});

test('v14.0 Per-shop pricing (budget/normal/premium): flow, revenue, star effect, and policy independence', () => {
  assert.equal(FACILITY_PRICE_POLICIES.budget.flowMult, 1.3);
  assert.equal(FACILITY_PRICE_POLICIES.budget.revenueMult, 0.85);
  assert.equal(FACILITY_PRICE_POLICIES.budget.starMult, 1.1);
  assert.equal(FACILITY_PRICE_POLICIES.normal.flowMult, 1.0);
  assert.equal(FACILITY_PRICE_POLICIES.normal.revenueMult, 1.0);
  assert.equal(FACILITY_PRICE_POLICIES.premium.flowMult, 0.8);
  assert.equal(FACILITY_PRICE_POLICIES.premium.revenueMult, 1.35);
  assert.equal(FACILITY_PRICE_POLICIES.premium.starMult, 0.94);

  const state = createRuntimeState(createInitialSaveData('Fiyat Testi'), false);
  state.facilities.market = 2;
  state.facilities.carWash = 2;

  const normalMarketRev = getPedestrianShopPayout(state, 'market');
  const normalWashRev = getCarWashPayout(state);

  assert.equal(setFacilityPriceTier(state, 'market', 'budget'), true);
  assert.equal(setFacilityPriceTier(state, 'carWash', 'premium'), true);
  assert.equal(state.facilityPricing.market, 'budget');
  assert.equal(state.facilityPricing.carWash, 'premium');
  assert.equal(state.facilityPricing.highwayCafe, 'normal');

  // Market budget: higher flow (1.3x), lower revenue (0.85x)
  assert.equal(getFacilityFlowMultiplier(state, 'market'), 1.3);
  assert.equal(getFacilityRevenueMultiplier(state, 'market'), 0.85);
  assert.ok(getPedestrianShopPayout(state, 'market') < normalMarketRev);

  // CarWash premium: lower flow (0.8x), higher revenue (1.35x)
  assert.equal(getFacilityFlowMultiplier(state, 'carWash'), 0.8);
  assert.equal(getFacilityRevenueMultiplier(state, 'carWash'), 1.35);
  assert.ok(getCarWashPayout(state) > normalWashRev);

  // Budget shop gently boosts star rating on transactions
  state.starRating = 3.5;
  recordFacilityTransaction(state, 'market', 60);
  assert.ok(state.starRating > 3.5);
  assert.equal(state.facilityStats.market.customers, 1);
  assert.equal(state.facilityStats.market.revenue, 60);
  assert.equal(state.facilityStats.market.combos, 0);

  // Invalid inputs safely rejected
  assert.equal(setFacilityPriceTier(state, 'invalid' as unknown as 'market', 'budget'), false);
  assert.equal(setFacilityPriceTier(state, 'market', 'ultra' as unknown as 'budget'), false);
});

test('v14.0 Cross-sell combos (carWash -> cafe 25%, evCharger -> market/cafe 35%) and facilityStats tracking', () => {
  const state = createRuntimeState(createInitialSaveData('Kombo Testi'), false);
  state.cash = 0;

  // Target closed -> returns null
  assert.equal(tryResolveCrossSellCombo(state, 'carWash', 0.05), null);
  assert.equal(tryResolveCrossSellCombo(state, 'evCharger', 0.05), null);

  // Open highwayCafe -> carWash combo triggers at roll < 0.25, misses at roll >= 0.25
  state.facilities.highwayCafe = 2;
  const missWash = tryResolveCrossSellCombo(state, 'carWash', 0.25);
  assert.deepEqual(missWash, { triggered: false, targetFacility: 'highwayCafe', amount: 0 });
  assert.equal(state.cash, 0);
  assert.equal(state.facilityStats.highwayCafe.combos, 0);

  const expectedCafeCombo = Math.round(getPedestrianShopPayout(state, 'highwayCafe') * 1.15);
  const hitWash = tryResolveCrossSellCombo(state, 'carWash', 0.24);
  assert.deepEqual(hitWash, {
    triggered: true,
    targetFacility: 'highwayCafe',
    amount: expectedCafeCombo,
  });
  assert.equal(state.cash, expectedCafeCombo);
  assert.equal(state.facilityStats.highwayCafe.revenue, expectedCafeCombo);
  assert.equal(state.facilityStats.highwayCafe.customers, 1);
  assert.equal(state.facilityStats.highwayCafe.combos, 1);

  // EV charger with only highwayCafe open -> targets highwayCafe at roll < 0.35
  const missEv = tryResolveCrossSellCombo(state, 'evCharger', 0.35);
  assert.equal(missEv?.triggered, false);
  const hitEvCafeOnly = tryResolveCrossSellCombo(state, 'evCharger', 0.34);
  assert.equal(hitEvCafeOnly?.triggered, true);
  assert.equal(hitEvCafeOnly?.targetFacility, 'highwayCafe');
  assert.equal(state.facilityStats.highwayCafe.combos, 2);

  // Open market too -> EV charger splits deterministically between market and highwayCafe
  state.facilities.market = 2;
  const expectedMarketCombo = Math.round(getPedestrianShopPayout(state, 'market') * 1.15);
  const hitEvMarket = tryResolveCrossSellCombo(state, 'evCharger', 0.1);
  assert.deepEqual(hitEvMarket, {
    triggered: true,
    targetFacility: 'market',
    amount: expectedMarketCombo,
  });
  assert.equal(state.facilityStats.market.revenue, expectedMarketCombo);
  assert.equal(state.facilityStats.market.customers, 1);
  assert.equal(state.facilityStats.market.combos, 1);

  const hitEvCafe = tryResolveCrossSellCombo(state, 'evCharger', 0.25);
  assert.equal(hitEvCafe?.triggered, true);
  assert.equal(hitEvCafe?.targetFacility, 'highwayCafe');
  assert.equal(state.facilityStats.highwayCafe.combos, 3);
});

test('v14.0 Save system backward compatibility (pre-v14 saves) + round-trip persistence + EventBus shop events', () => {
  const state = createRuntimeState(createInitialSaveData('V14 Kayıt Testi'), false);
  state.cash = 500_000;
  state.facilities.market = 2;
  state.facilities.highwayCafe = 2;
  assert.equal(buyFacilitySubUpgrade(state, 'market_sandwich').ok, true);
  assert.equal(buyFacilitySubUpgrade(state, 'market_sandwich').ok, true);
  assert.equal(buyFacilitySubUpgrade(state, 'cafe_patioHeater').ok, true);
  assert.equal(setFacilityPriceTier(state, 'market', 'budget'), true);
  assert.equal(setFacilityPriceTier(state, 'highwayCafe', 'premium'), true);
  recordFacilityTransaction(state, 'market', 145.5, false);
  recordFacilityTransaction(state, 'highwayCafe', 320, true);

  // Atomic storage round-trip
  const storage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(state), storage), true);
  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.data.facilitySubUpgrades.market_sandwich, 2);
  assert.equal(loaded.data.facilitySubUpgrades.cafe_patioHeater, 1);
  assert.equal(loaded.data.facilitySubUpgrades.ev_ultraDc, 0);
  assert.equal(loaded.data.facilityPricing.market, 'budget');
  assert.equal(loaded.data.facilityPricing.highwayCafe, 'premium');
  assert.equal(loaded.data.facilityPricing.carWash, 'normal');
  assert.deepEqual(loaded.data.facilityStats.market, { revenue: 145.5, customers: 1, combos: 0 });
  assert.deepEqual(loaded.data.facilityStats.highwayCafe, { revenue: 320, customers: 1, combos: 1 });

  // POT6 code export/import round-trip
  const code = exportSaveCode(extractSaveData(state));
  const importedCode = importSaveCode(code);
  assert.equal(importedCode.ok, true);
  if (importedCode.ok) {
    assert.deepEqual(importedCode.data.facilitySubUpgrades, loaded.data.facilitySubUpgrades);
    assert.deepEqual(importedCode.data.facilityPricing, loaded.data.facilityPricing);
    assert.deepEqual(importedCode.data.facilityStats, loaded.data.facilityStats);
  }

  // Backward compatibility: pre-v14 v6 save missing all 3 new fields defaults cleanly
  const preV14 = extractSaveData(createRuntimeState(createInitialSaveData('Eski V13'), false));
  const rawLegacy = JSON.parse(JSON.stringify(preV14)) as Record<string, unknown>;
  delete rawLegacy.facilitySubUpgrades;
  delete rawLegacy.facilityPricing;
  delete rawLegacy.facilityStats;
  const importedLegacy = importSaveCode(makeEnvelope(rawLegacy));
  assert.equal(importedLegacy.ok, true);
  if (importedLegacy.ok) {
    for (const subId of FACILITY_SUB_UPGRADE_IDS) {
      assert.equal(importedLegacy.data.facilitySubUpgrades[subId], 0);
    }
    for (const fid of FACILITY_ID_LIST) {
      assert.equal(importedLegacy.data.facilityPricing[fid], 'normal');
      assert.deepEqual(importedLegacy.data.facilityStats[fid], { revenue: 0, customers: 0, combos: 0 });
    }
  }

  // Clamping of out-of-range/corrupted v14 fields
  const rawCorrupt = JSON.parse(JSON.stringify(preV14)) as Record<string, unknown>;
  rawCorrupt.facilitySubUpgrades = { market_sandwich: 99, cafe_patioHeater: -5 };
  rawCorrupt.facilityPricing = { market: 'invalid_tier', carWash: 'premium' };
  rawCorrupt.facilityStats = { market: { revenue: -20, customers: 4.9, combos: -1 } };
  const importedCorrupt = importSaveCode(makeEnvelope(rawCorrupt));
  assert.equal(importedCorrupt.ok, true);
  if (importedCorrupt.ok) {
    assert.equal(importedCorrupt.data.facilitySubUpgrades.market_sandwich, 3);
    assert.equal(importedCorrupt.data.facilitySubUpgrades.cafe_patioHeater, 0);
    assert.equal(importedCorrupt.data.facilityPricing.market, 'normal');
    assert.equal(importedCorrupt.data.facilityPricing.carWash, 'premium');
    assert.deepEqual(importedCorrupt.data.facilityStats.market, { revenue: 0, customers: 4, combos: 0 });
  }

  // EventBus v14 events
  const bus = new EventBus();
  let focusedShop: string | undefined;
  let subBoughtCount = 0;
  let priceChangedTier = '';
  bus.on('scene:focusUpgrade', (p) => {
    focusedShop = p.openShopId;
  });
  bus.on('facility:subUpgradeBought', () => {
    subBoughtCount += 1;
  });
  bus.on('facility:priceChanged', (p) => {
    priceChangedTier = p.tier;
  });
  bus.emit('scene:focusUpgrade', { tab: 'facilities', selector: '#shop-market', openShopId: 'market' });
  bus.emit('facility:subUpgradeBought', { facilityId: 'market', subId: 'market_sandwich', level: 1 });
  bus.emit('facility:priceChanged', { facilityId: 'market', tier: 'premium' });
  assert.equal(focusedShop, 'market');
  assert.equal(subBoughtCount, 1);
  assert.equal(priceChangedTier, 'premium');
});

test('v15.0 Drive-in facility bays: carWash, tireService, and evSlots sit inside facilityPlot.bounds across all 4 tiers with nose-up entry & south exit', () => {
  const tiers: StationExpansionTier[] = [1, 2, 3, 4];

  for (const tier of tiers) {
    const layout = getStationLayout(tier);
    const carWashPlot = layout.facilityPlots.find((p) => p.id === 'carWash')!;
    const tirePlot = layout.facilityPlots.find((p) => p.id === 'tireService')!;
    const evPlot = layout.facilityPlots.find((p) => p.id === 'evCharger')!;
    const marketPlot = layout.facilityPlots.find((p) => p.id === 'market')!;
    const cafePlot = layout.facilityPlots.find((p) => p.id === 'highwayCafe')!;

    // Pedestrian shops remain outside at serviceApronY
    for (const s of layout.facilityServiceSlots.market) {
      assert.equal(s.y, layout.serviceApronY);
      assert.equal(pointInRect(s.x, s.y, marketPlot.bounds, 0), false);
    }
    for (const s of layout.facilityServiceSlots.highwayCafe) {
      assert.equal(s.y, layout.serviceApronY);
      assert.equal(pointInRect(s.x, s.y, cafePlot.bounds, 0), false);
    }

    const groups = [
      {
        id: 'carWash',
        plot: carWashPlot,
        slots: layout.facilityServiceSlots.carWash,
        entryAt: (i: number) => getCarWashEntryPath(layout, i),
        exitAt: (i: number) => getCarWashExitPath(layout, i),
      },
      {
        id: 'tireService',
        plot: tirePlot,
        slots: layout.facilityServiceSlots.tireService,
        entryAt: (i: number) => getTireServiceEntryPath(layout, i),
        exitAt: (i: number) => getTireServiceExitPath(layout, i),
      },
      {
        id: 'evCharger',
        plot: evPlot,
        slots: layout.facilityServiceSlots.evSlots,
        entryAt: (i: number) => getEvEntryPath(layout, i),
        exitAt: (i: number) => getEvExitPath(layout, i),
      },
    ];

    for (const g of groups) {
      for (let i = 0; i < g.slots.length; i++) {
        const slot = g.slots[i];
        assert.equal(
          pointInRect(slot.x, slot.y, g.plot.bounds, 0),
          true,
          `Tier ${tier} ${g.id}[${i}] must sit inside its facilityPlot.bounds`
        );
        assert.ok(
          slot.y > g.plot.bounds.y && slot.y < g.plot.bounds.y + g.plot.bounds.h,
          `Tier ${tier} ${g.id}[${i}] y (${slot.y}) must be strictly inside plot vertical bounds`
        );
        assert.ok(
          slot.x >= g.plot.bounds.x + 18 && slot.x <= g.plot.bounds.x + g.plot.bounds.w - 18,
          `Tier ${tier} ${g.id}[${i}] x (${slot.x}) must be strictly inside plot width with >= 18px wall margin`
        );

        const entry = g.entryAt(i);
        const exit = g.exitAt(i);

        // Entry finishes at (slot.x, slot.y) facing straight North (-PI/2)
        const entryEnd = samplePathAtDistance(entry, entry.totalLength);
        assert.ok(Math.hypot(entryEnd.x - slot.x, entryEnd.y - slot.y) < 1);
        assert.ok(
          Math.abs(entryEnd.angle - -Math.PI / 2) < 1e-4,
          `Tier ${tier} ${g.id}[${i}] entry must arrive nose-up (-PI/2), got ${entryEnd.angle}`
        );

        // Exit starts at (slot.x, slot.y) moving straight South (+PI/2) and leaves east on highwayEastY
        const exitStart = samplePathAtDistance(exit, 1);
        assert.ok(
          Math.abs(exitStart.angle - Math.PI / 2) < 1e-4,
          `Tier ${tier} ${g.id}[${i}] exit must depart straight south (+PI/2), got ${exitStart.angle}`
        );
        const exitEnd = samplePathAtDistance(exit, exit.totalLength);
        assert.ok(Math.abs(exitEnd.y - layout.highwayEastY) < 1);
        assert.ok(exitEnd.x > layout.worldW);

        // Both paths clear totem footprint
        for (const pth of [entry, exit]) {
          for (let s = 0; s <= 120; s++) {
            const p = samplePathAtDistance(pth, (pth.totalLength * s) / 120);
            const hitsTotem = Math.abs(p.x - layout.totemPos.x) < 52 && Math.abs(p.y - layout.totemPos.y) < 42;
            assert.equal(hitsTotem, false, `Tier ${tier} ${g.id}[${i}] path hit totem`);
          }
        }
      }
    }
  }
});

test('v15.0 nightLightTone setting: warm default, round-trip persistence, and legacy/pre-v15 save backward compatibility', () => {
  const initial = createInitialSaveData('Gece İstasyonu');
  assert.equal(initial.settings.nightLightTone, 'warm');

  const runtime = createRuntimeState(initial, false);
  assert.equal(runtime.settings.nightLightTone, 'warm');

  // Round-trip 'cool' through atomic save/load and POT6 export/import
  runtime.settings.nightLightTone = 'cool';
  const storage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(runtime), storage), true);
  const loadedCool = loadGameSafe(storage);
  assert.equal(loadedCool.found, true);
  assert.equal(loadedCool.data.settings.nightLightTone, 'cool');

  const pot6Code = exportSaveCode(extractSaveData(runtime));
  const importedCool = importSaveCode(pot6Code);
  assert.equal(importedCool.ok, true);
  if (importedCool.ok) {
    assert.equal(importedCool.data.settings.nightLightTone, 'cool');
  }

  // Round-trip back to 'warm'
  runtime.settings.nightLightTone = 'warm';
  assert.equal(saveGameAtomic(extractSaveData(runtime), storage), true);
  assert.equal(loadGameSafe(storage).data.settings.nightLightTone, 'warm');

  // Pre-v15 v6 save missing settings.nightLightTone normalizes cleanly to 'warm' in importSaveCode, saveGameAtomic, and createRuntimeState
  const preV15 = JSON.parse(JSON.stringify(extractSaveData(runtime))) as Record<string, unknown>;
  delete (preV15.settings as Record<string, unknown>).nightLightTone;
  const importedPreV15 = importSaveCode(makeEnvelope(preV15));
  assert.equal(importedPreV15.ok, true);
  if (importedPreV15.ok) {
    assert.equal(importedPreV15.data.settings.nightLightTone, 'warm');
  }

  const storagePreV15 = makeMemoryStorage();
  assert.equal(saveGameAtomic(preV15 as unknown as ReturnType<typeof createInitialSaveData>, storagePreV15), true);
  const loadedPreV15 = loadGameSafe(storagePreV15);
  assert.equal(loadedPreV15.found, true);
  assert.equal(loadedPreV15.data.settings.nightLightTone, 'warm');

  const rtFromPreV15 = createRuntimeState(preV15 as unknown as ReturnType<typeof createInitialSaveData>, true);
  assert.equal(rtFromPreV15.settings.nightLightTone, 'warm');

  // Invalid nightLightTone value falls back to 'warm'
  const invalidTone = JSON.parse(JSON.stringify(extractSaveData(runtime))) as Record<string, unknown>;
  (invalidTone.settings as Record<string, unknown>).nightLightTone = 'neon_purple';
  const importedInvalid = importSaveCode(makeEnvelope(invalidTone));
  assert.equal(importedInvalid.ok, true);
  if (importedInvalid.ok) {
    assert.equal(importedInvalid.data.settings.nightLightTone, 'warm');
  }

  // Legacy v1 save migrates cleanly with nightLightTone === 'warm'
  const legacyV1: SaveDataV1 = {
    version: 1,
    savedAt: 1735000000000,
    stationName: 'Eski V1',
    branchIndex: 0,
    cash: 500,
    fuel: 200,
    pricingPolicy: 'balanced',
    marketTier: 'normal',
    marketTimerSec: 20,
    dayTimeHours: 12,
    activeWeather: 'sunny',
    weatherTimerSec: 40,
    upgrades: {
      pumps: 1,
      turboNozzle: 0,
      fuelQuality: 0,
      tankCapacity: 0,
      solarRoof: 0,
      autoTanker: 0,
    },
    staff: { attendant: 0, cashier: 0, ledSign: 0, manager: 0 },
    facilities: { market: 0, carWash: 0, tireService: 0, evCharger: 0, highwayCafe: 0 },
    missionIndex: 0,
    claimedAchievements: [],
    stats: {
      totalEarned: 0,
      branchEarned: 0,
      carsServed: 0,
      vipServed: 0,
      litersSold: 0,
      maxCombo: 1,
      pumpsRepaired: 0,
      tankersCalled: 0,
      playTimeSec: 0,
      incomeHistory: [],
    },
    settings: {
      soundEnabled: true,
      soundVolume: 0.6,
      quality: 'high',
      timeLock: 'auto',
      weatherMode: 'auto',
      gameSpeed: 1,
      reduceMotion: false,
    },
  };
  const v1Imported = importSaveCode(makeEnvelope(legacyV1 as unknown as Record<string, unknown>));
  assert.equal(v1Imported.ok, true);
  if (v1Imported.ok) {
    assert.equal(v1Imported.data.settings.nightLightTone, 'warm');
  }
});

test('v17.0 Management Office (Town Hall) Sv.1..Sv.5 gating for expansions, pumps, autoTanker, facilities, rearLand, and investments', () => {
  assert.equal(OFFICE_MAX_LEVEL, 5);
  assert.equal(OFFICE_LEVEL_DEFS.length, 5);
  assert.deepEqual(
    OFFICE_LEVEL_DEFS.map((d) => d.cost),
    [0, 28_000, 145_000, 680_000, 2_400_000]
  );
  assert.equal(getOfficeLevelDef(0).level, 1);
  assert.equal(getOfficeLevelDef(99).level, 5);
  assert.equal(getOfficeUpgradeCost(1), 28_000);
  assert.equal(getOfficeUpgradeCost(5), 0);

  // Required office level helpers
  assert.equal(getRequiredOfficeLevelForExpansion(1), 1);
  assert.equal(getRequiredOfficeLevelForExpansion(2), 2);
  assert.equal(getRequiredOfficeLevelForExpansion(3), 3);
  assert.equal(getRequiredOfficeLevelForExpansion(4), 4);
  assert.equal(getRequiredOfficeLevelForPump(2), 1);
  assert.equal(getRequiredOfficeLevelForPump(3), 2);
  assert.equal(getRequiredOfficeLevelForPump(4), 3);
  assert.equal(getRequiredOfficeLevelForPump(5), 4);
  assert.equal(getRequiredOfficeLevelForPump(6), 5);
  assert.equal(getRequiredOfficeLevelForFacilityLevel(2), 1);
  assert.equal(getRequiredOfficeLevelForFacilityLevel(3), 2);
  assert.equal(getRequiredOfficeLevelForFacilityLevel(5), 3);
  assert.equal(getRequiredOfficeLevelForFacilityLevel(6), 4);
  assert.equal(getRequiredOfficeLevelForFacilityLevel(8), 5);
  assert.equal(getRequiredOfficeLevelForStationUpgrade('autoTanker', 1), 2);
  assert.equal(getRequiredOfficeLevelForRearFacilityLevel(3), 3);
  assert.equal(getRequiredOfficeLevelForRearFacilityLevel(4), 4);
  assert.equal(getRequiredOfficeLevelForRearFacilityLevel(5), 5);
  assert.equal(getRequiredOfficeLevelForInvestment('smartAutomation'), 3);
  assert.equal(getRequiredOfficeLevelForInvestment('dualSideFueling'), 4);
  assert.equal(getRequiredOfficeLevelForInvestment('heavyTruckBay'), 4);
  assert.equal(getRequiredOfficeLevelForInvestment('solarFarm'), 5);
  assert.equal(getRequiredOfficeLevelForInvestment('prestigeCanopy'), 5);

  const state = createRuntimeState(createInitialSaveData('Ofis Test'), false);
  state.cash = 50_000_000;
  assert.equal(state.officeLevel, 1);
  assert.equal(getMaxPumpsAllowed(state), 2);
  assert.equal(getMaxFacilityLevelAllowed(state), 2);

  // Office Sv.1 allows pump 2 and market Sv.1-2, blocks Tier 2, pump 3, autoTanker, market Sv.3, rearLand, investments
  assert.equal(buyStationUpgrade(state, 'pumps').ok, true);
  assert.equal(state.upgrades.pumps, 2);
  const blockedPump3 = buyStationUpgrade(state, 'pumps');
  assert.equal(blockedPump3.ok, false);
  assert.equal(blockedPump3.requiredOfficeLevel, 2);

  const blockedAutoTanker = buyStationUpgrade(state, 'autoTanker');
  assert.equal(blockedAutoTanker.ok, false);
  assert.equal(blockedAutoTanker.requiredOfficeLevel, 2);

  const exp2Blocked = canExpandStation(state);
  assert.equal(exp2Blocked.canExpand, false);
  assert.equal(exp2Blocked.officeLocked, true);
  assert.equal(exp2Blocked.requiredOfficeLevel, 2);
  assert.equal(expandStation(state).requiredOfficeLevel, 2);

  assert.equal(buyFacilityUpgrade(state, 'market').level, 1);
  assert.equal(buyFacilityUpgrade(state, 'market').level, 2);
  const marketBlocked3 = buyFacilityUpgrade(state, 'market');
  assert.equal(marketBlocked3.ok, false);
  assert.equal(marketBlocked3.requiredOfficeLevel, 2);

  assert.equal(canBuyRearLand(state).ok, false);
  assert.equal(canBuyInvestment(state, 'smartAutomation').requiredOfficeLevel, 3);
  assert.equal(canBuyInvestment(state, 'dualSideFueling').requiredOfficeLevel, 4);
  assert.equal(canBuyInvestment(state, 'solarFarm').requiredOfficeLevel, 5);

  // Upgrade Office Sv.1 -> Sv.2: unlocks Tier 2, pump 3, autoTanker, market Sv.3-4, boosts star & share
  const starBefore = state.starRating;
  const shareBefore = state.competitor.marketShare;
  assert.equal(canBuyOfficeUpgrade(state).ok, true);
  const up2 = buyOfficeUpgrade(state);
  assert.equal(up2.ok, true);
  assert.equal(up2.level, 2);
  assert.equal(up2.cost, 28_000);
  assert.ok(state.starRating > starBefore);
  assert.ok(state.competitor.marketShare > shareBefore);
  assert.equal(expandStation(state).ok, true);
  assert.equal(state.stationExpansion, 2);
  assert.equal(buyStationUpgrade(state, 'pumps').level, 3);
  assert.equal(buyStationUpgrade(state, 'pumps').requiredOfficeLevel, 3);
  assert.equal(buyStationUpgrade(state, 'autoTanker').level, 1);
  assert.equal(buyFacilityUpgrade(state, 'market').level, 3);
  assert.equal(buyFacilityUpgrade(state, 'market').level, 4);
  assert.equal(buyFacilityUpgrade(state, 'market').requiredOfficeLevel, 3);

  // Upgrade Office Sv.2 -> Sv.3: unlocks Tier 3, pump 4, market Sv.5, rearLand, smartAutomation
  assert.equal(buyOfficeUpgrade(state).level, 3);
  assert.equal(expandStation(state).ok, true);
  assert.equal(state.stationExpansion, 3);
  assert.equal(buyStationUpgrade(state, 'pumps').level, 4);
  assert.equal(buyFacilityUpgrade(state, 'market').level, 5);
  assert.equal(buyFacilityUpgrade(state, 'market').requiredOfficeLevel, 4);
  assert.equal(canBuyRearLand(state).ok, true);
  assert.equal(buyInvestmentUpgrade(state, 'smartAutomation').ok, true);
  assert.equal(buyInvestmentUpgrade(state, 'dualSideFueling').requiredOfficeLevel, 4);

  // Upgrade Office Sv.3 -> Sv.4: unlocks Tier 4, pump 5, market Sv.6-7, dualSideFueling, heavyTruckBay
  assert.equal(buyOfficeUpgrade(state).level, 4);
  assert.equal(expandStation(state).ok, true);
  assert.equal(state.stationExpansion, 4);
  assert.equal(buyStationUpgrade(state, 'pumps').level, 5);
  assert.equal(buyStationUpgrade(state, 'pumps').requiredOfficeLevel, 5);
  assert.equal(buyFacilityUpgrade(state, 'market').level, 6);
  assert.equal(buyFacilityUpgrade(state, 'market').level, 7);
  assert.equal(buyFacilityUpgrade(state, 'market').requiredOfficeLevel, 5);
  assert.equal(buyInvestmentUpgrade(state, 'dualSideFueling').ok, true);
  assert.equal(buyInvestmentUpgrade(state, 'heavyTruckBay').ok, true);
  assert.equal(buyInvestmentUpgrade(state, 'solarFarm').requiredOfficeLevel, 5);

  // Upgrade Office Sv.4 -> Sv.5: unlocks pump 6, market Sv.8, solarFarm, prestigeCanopy, then caps at Sv.5
  assert.equal(buyOfficeUpgrade(state).level, 5);
  assert.equal(buyStationUpgrade(state, 'pumps').level, 6);
  assert.equal(buyFacilityUpgrade(state, 'market').level, 8);
  assert.equal(buyInvestmentUpgrade(state, 'solarFarm').ok, true);
  assert.equal(buyInvestmentUpgrade(state, 'prestigeCanopy').ok, true);
  const maxCheck = canBuyOfficeUpgrade(state);
  assert.equal(maxCheck.ok, false);
  assert.equal(maxCheck.isMax, true);
  assert.equal(buyOfficeUpgrade(state).ok, false);
});

test('v17.0 Rear Land (₺2.500.000, Ofis Sv.3+), EV Rear Land gate, and all 4 Rear Facilities economy effects', () => {
  assert.equal(REAR_LAND_COST, 2_500_000);
  assert.equal(REAR_LAND_REQUIRED_OFFICE, 3);
  assert.deepEqual([...REAR_FACILITY_IDS], ['fuelSilo', 'driverRest', 'detailGarage', 'greenPark']);
  assert.equal(REAR_FACILITY_UPGRADES.length, 4);

  const state = createRuntimeState(createInitialSaveData('Arka Arazi Test'), false);
  state.cash = 10_000_000;
  state.officeLevel = 2;
  state.stationExpansion = 3;
  state.investments.heavyTruckBay = 1;
  state.fuels = { benzin: 100, dizel: 100, lpg: 100 };

  // Rear Land blocked at Office Sv.2
  assert.equal(canBuyRearLand(state).ok, false);
  assert.equal(buyRearLand(state).ok, false);

  // EV charger and rear facilities blocked before Rear Land unlock
  const evLocked = buyFacilityUpgrade(state, 'evCharger');
  assert.equal(evLocked.ok, false);
  assert.equal(evLocked.requiresRearLand, true);
  assert.equal(canBuyRearFacilityUpgrade(state, 'fuelSilo').ok, false);
  assert.equal(buyRearFacilityUpgrade(state, 'fuelSilo').ok, false);

  // Office Sv.3 with insufficient cash still blocked
  state.officeLevel = 3;
  state.cash = 2_499_999;
  assert.equal(canBuyRearLand(state).ok, false);

  // Unlock Rear Land at Sv.3 with ₺2.500.000
  state.cash = 2_500_000;
  const starBefore = state.starRating;
  const shareBefore = state.competitor.marketShare;
  assert.equal(buyRearLand(state).ok, true);
  assert.equal(state.rearLandUnlocked, true);
  assert.equal(state.cash, 0);
  assert.ok(state.starRating > starBefore);
  assert.ok(state.competitor.marketShare > shareBefore);
  // Cannot buy Rear Land twice
  state.cash = 50_000_000;
  assert.equal(buyRearLand(state).ok, false);

  // EV charger now unlocks
  assert.equal(buyFacilityUpgrade(state, 'evCharger').ok, true);
  assert.equal(state.facilities.evCharger, 1);

  // 1. fuelSilo: +450 L/lvl capacity, +150 L top-up, -4%/lvl wholesale cost
  const capBefore = getMaxFuelCapacity(state);
  const wholesaleBefore = getFuelUnitWholesaleCost(state, 'benzin');
  const siloCost0 = getRearFacilityCost('fuelSilo', 0);
  const buySilo = buyRearFacilityUpgrade(state, 'fuelSilo');
  assert.equal(buySilo.ok, true);
  assert.equal(buySilo.cost, siloCost0);
  assert.equal(buySilo.level, 1);
  assert.equal(getMaxFuelCapacity(state), capBefore + 450);
  assert.equal(state.fuels.benzin, 250);
  assert.ok(Math.abs(getFuelUnitWholesaleCost(state, 'benzin') / wholesaleBefore - 0.96) < 1e-9);

  // Rear facilities cap at Sv.3 while Office is Sv.3; Sv.4 needs Office Sv.4, Sv.5 needs Office Sv.5
  assert.equal(buyRearFacilityUpgrade(state, 'fuelSilo').level, 2);
  assert.equal(buyRearFacilityUpgrade(state, 'fuelSilo').level, 3);
  const siloBlocked4 = buyRearFacilityUpgrade(state, 'fuelSilo');
  assert.equal(siloBlocked4.ok, false);
  assert.equal(siloBlocked4.requiredOfficeLevel, 4);
  state.officeLevel = 4;
  assert.equal(buyRearFacilityUpgrade(state, 'fuelSilo').level, 4);
  assert.equal(buyRearFacilityUpgrade(state, 'fuelSilo').requiredOfficeLevel, 5);
  state.officeLevel = 5;
  assert.equal(buyRearFacilityUpgrade(state, 'fuelSilo').level, 5);
  assert.equal(buyRearFacilityUpgrade(state, 'fuelSilo').ok, false);

  // 2. driverRest: passive income, truck/bus & heavy TIR boost, effective star boost
  state.starRating = 3.5;
  const passiveBeforeRest = getPassiveIncomePerSec(state);
  const truckRevBefore = getFuelRevenueForVehicle(state, 'truck', 'dizel', 90);
  const heavyRevBefore = getHeavyTruckRevenue(state, 200);
  const effStarBeforeRest = getEffectiveStarRating(state);
  assert.equal(buyRearFacilityUpgrade(state, 'driverRest').ok, true);
  assert.ok(getPassiveIncomePerSec(state) > passiveBeforeRest + 200);
  assert.ok(getFuelRevenueForVehicle(state, 'truck', 'dizel', 90) > truckRevBefore);
  assert.ok(getHeavyTruckRevenue(state, 200) > heavyRevBefore);
  assert.ok(getEffectiveStarRating(state) > effStarBeforeRest);

  // 3. detailGarage: passive income & VIP fuel revenue boost
  const passiveBeforeDetail = getPassiveIncomePerSec(state);
  const vipRevBefore = getFuelRevenueForVehicle(state, 'vip', 'benzin', 30);
  assert.equal(buyRearFacilityUpgrade(state, 'detailGarage').ok, true);
  assert.ok(getPassiveIncomePerSec(state) > passiveBeforeDetail + 300);
  assert.ok(getFuelRevenueForVehicle(state, 'vip', 'benzin', 30) > vipRevBefore);

  // 4. greenPark: effective star boost & rearParkTrafficMultiplier (+8%/lvl) speeds spawn
  const effStarBeforePark = getEffectiveStarRating(state);
  const spawnBeforePark = getSpawnIntervalSec(state);
  assert.equal(getRearParkTrafficMultiplier(state), 1.0);
  assert.equal(buyRearFacilityUpgrade(state, 'greenPark').ok, true);
  assert.equal(getRearParkTrafficMultiplier(state), 1.08);
  assert.ok(getEffectiveStarRating(state) > effStarBeforePark);
  assert.ok(getSpawnIntervalSec(state) < spawnBeforePark);
});

test('v17.0 Finance Summary, Investment Loans (takeLoan, stepEconomy auto-deduction, repayLoanEarly), Reviews, and Patch Notes', () => {
  assert.equal(LOAN_OFFERS.length, 3);
  const state = createRuntimeState(createInitialSaveData('Finans Test'), true);
  state.started = true;
  state.officeLevel = 5;
  state.rearLandUnlocked = true;
  state.facilities.market = 2;
  state.upgrades.parkingLot = 2;
  state.rearFacilities.driverRest = 1;
  state.staff.attendant = 2;
  state.staffOps.shiftMode = 'extended';
  state.competitor.adBudgetLevel = 2;

  const baseFinance = getFinanceSummary(state);
  assert.ok(baseFinance.fuelIncomePerMin > 0);
  assert.ok(baseFinance.shopIncomePerMin > 0);
  assert.ok(baseFinance.parkingIncomePerMin > 0);
  assert.ok(baseFinance.rearIncomePerMin > 0);
  assert.equal(
    baseFinance.grossIncomePerMin,
    baseFinance.fuelIncomePerMin +
      baseFinance.shopIncomePerMin +
      baseFinance.parkingIncomePerMin +
      baseFinance.rearIncomePerMin
  );
  assert.ok(baseFinance.staffWagePerMin > 0);
  assert.ok(baseFinance.adSpendPerMin > 0);
  assert.equal(baseFinance.loanPaymentPerMin, 0);
  assert.equal(
    baseFinance.netProfitPerMin,
    baseFinance.grossIncomePerMin - baseFinance.totalExpensePerMin
  );

  // Invalid loan offer rejected
  assert.equal(takeLoan(state, 'nonexistent_loan').ok, false);
  assert.equal(repayLoanEarly(state).ok, false);

  // Take starter_loan (₺150.000 principal, ₺168.000 totalRepay, ₺28.000/dk)
  const cashBeforeLoan = state.cash;
  const taken = takeLoan(state, 'starter_loan');
  assert.equal(taken.ok, true);
  assert.equal(state.cash, cashBeforeLoan + 150_000);
  assert.equal(state.loan.active, true);
  assert.equal(state.loan.remaining, 168_000);
  assert.equal(state.loan.paymentPerMin, 28_000);
  // Concurrent second loan rejected
  assert.equal(takeLoan(state, 'growth_loan').ok, false);

  const financeWithLoan = getFinanceSummary(state);
  assert.equal(financeWithLoan.loanPaymentPerMin, 28_000);
  assert.equal(financeWithLoan.totalExpensePerMin, baseFinance.totalExpensePerMin + 28_000);

  // stepEconomy smoothly deducts loan payment over time
  const remBeforeTick = state.loan.remaining;
  stepEconomy(state, 0.25, () => 0.9);
  assert.ok(state.loan.remaining < remBeforeTick, 'stepEconomy should reduce loan remaining');

  // Auto-payoff when remaining drops <= 0.5
  state.cash = 10_000;
  state.loan.remaining = 20;
  let paidOff = false;
  for (let i = 0; i < 4; i++) {
    const ev = stepEconomy(state, 0.25, () => 0.9);
    if (ev.loanPaidOff) paidOff = true;
  }
  assert.equal(paidOff, true);
  assert.equal(state.loan.active, false);
  assert.equal(state.loan.remaining, 0);

  // Early repayment: blocked if cash < remaining, succeeds when cash >= remaining
  state.cash = 1000;
  assert.equal(takeLoan(state, 'starter_loan').ok, true);
  state.cash = 50_000;
  assert.equal(repayLoanEarly(state).ok, false);
  state.cash = 200_000;
  const early = repayLoanEarly(state);
  assert.equal(early.ok, true);
  assert.equal(early.paid, 168_000);
  assert.equal(state.cash, 32_000);
  assert.equal(state.loan.active, false);

  // Customer Reviews react dynamically to pricing, fuel stock, facilities, rear facilities, and office
  const revState = createRuntimeState(createInitialSaveData('Yorum Test'), true);
  revState.pricingPolicy = 'economic';
  revState.fuels.benzin = 10;
  const reviewsLow = getCustomerReviews(revState);
  assert.equal(reviewsLow.length, 5);
  assert.ok(reviewsLow.some((r) => r.id === 'rev_pricing_eco'));
  assert.ok(reviewsLow.some((r) => r.id === 'rev_fuel_low'));
  assert.ok(reviewsLow.some((r) => r.id === 'rev_no_shop'));
  assert.ok(reviewsLow.some((r) => r.id === 'rev_no_parking'));

  revState.pricingPolicy = 'premium';
  revState.upgrades.fuelQuality = 4;
  revState.fuels = { benzin: 300, dizel: 300, lpg: 300 };
  revState.rearFacilities.fuelSilo = 1;
  revState.rearFacilities.greenPark = 1;
  revState.facilities.highwayCafe = 1;
  revState.officeLevel = 4;
  const reviewsHigh = getCustomerReviews(revState);
  assert.equal(reviewsHigh.length, 5);
  assert.ok(reviewsHigh.some((r) => r.id === 'rev_pricing_prem' && r.stars === 4));
  assert.ok(reviewsHigh.some((r) => r.id === 'rev_fuel_silo'));
  assert.ok(reviewsHigh.some((r) => r.id === 'rev_cafe'));
  assert.ok(reviewsHigh.some((r) => r.id === 'rev_greenpark'));
  assert.ok(reviewsHigh.some((r) => r.id === 'rev_office_hq'));

  // PATCH_NOTES contains v17.0 with zero Unicode emojis
  const emojiRegex = /\p{Extended_Pictographic}/u;
  const v17Note = PATCH_NOTES.find((p) => p.version === 'v17.0');
  assert.ok(v17Note, 'PATCH_NOTES must include v17.0');
  assert.ok(v17Note.items.length >= 4);
  for (const note of PATCH_NOTES) {
    assert.equal(emojiRegex.test(note.title), false);
    for (const item of note.items) {
      assert.equal(emojiRegex.test(item), false);
    }
  }
});

test('v17.0 Legacy save migration (inferLegacyOfficeLevel, EV -> rearLandUnlocked) and POT6 v17 round-trip', () => {
  // inferLegacyOfficeLevel rules
  assert.equal(inferLegacyOfficeLevel({}), 1);
  assert.equal(inferLegacyOfficeLevel({ upgrades: { pumps: 3 } }), 2);
  assert.equal(inferLegacyOfficeLevel({ upgrades: { autoTanker: 1 } }), 2);
  assert.equal(inferLegacyOfficeLevel({ stationExpansion: 3 }), 3);
  assert.equal(inferLegacyOfficeLevel({ facilities: { evCharger: 1 } }), 3);
  assert.equal(inferLegacyOfficeLevel({ investments: { smartAutomation: 1 } }), 3);
  assert.equal(inferLegacyOfficeLevel({ investments: { dualSideFueling: 1 } }), 4);
  assert.equal(inferLegacyOfficeLevel({ upgrades: { pumps: 6 } }), 5);
  assert.equal(inferLegacyOfficeLevel({ investments: { solarFarm: 1 } }), 5);
  assert.equal(inferLegacyOfficeLevel({ rearFacilities: { fuelSilo: 4 } }), 4);
  assert.equal(inferLegacyOfficeLevel({ rearFacilities: { greenPark: 5 } }), 5);

  // Legacy v5 save with evCharger >= 1 auto-unlocks rearLandUnlocked and infers officeLevel >= 3
  const base = createInitialSaveData('Eski EV İstasyonu');
  const {
    investments: _inv,
    officeLevel: _office,
    rearLandUnlocked: _rearUnlock,
    rearFacilities: _rearFac,
    loan: _loan,
    ...restBase
  } = base;
  void _inv;
  void _office;
  void _rearUnlock;
  void _rearFac;
  void _loan;
  const legacyV5WithEv: SaveDataV5 = {
    ...restBase,
    version: 5,
    stationExpansion: 2,
    facilities: { ...base.facilities, evCharger: 2 },
    investments: {
      smartAutomation: 0,
      vipLounge: 0,
      megaReserve: 0,
      solarFarm: 0,
      corporateFleet: 0,
      prestigeCanopy: 0,
    },
  };
  const v5Env = makeEnvelope(legacyV5WithEv as unknown as Record<string, unknown>);
  const v5Code = `${LEGACY_V5_SAVE_CODE_PREFIX}${Buffer.from(v5Env, 'utf8').toString('base64')}`;
  const importedV5 = importSaveCode(v5Code);
  assert.equal(importedV5.ok, true);
  if (importedV5.ok) {
    assert.equal(importedV5.data.rearLandUnlocked, true);
    assert.ok(importedV5.data.officeLevel >= 3);
  }

  // Pre-v17 v6 save missing officeLevel/rearLandUnlocked/rearFacilities/loan migrates cleanly
  const preV17 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
  delete preV17.officeLevel;
  delete preV17.rearLandUnlocked;
  delete preV17.rearFacilities;
  delete preV17.loan;
  (preV17.facilities as Record<string, number>).evCharger = 1;
  (preV17.investments as Record<string, number>).dualSideFueling = 1;
  const importedPreV17 = importSaveCode(makeEnvelope(preV17));
  assert.equal(importedPreV17.ok, true);
  if (importedPreV17.ok) {
    assert.equal(importedPreV17.data.officeLevel, 4);
    assert.equal(importedPreV17.data.rearLandUnlocked, true);
    assert.deepEqual(importedPreV17.data.rearFacilities, {
      fuelSilo: 0,
      driverRest: 0,
      detailGarage: 0,
      greenPark: 0,
    });
    assert.equal(importedPreV17.data.loan.active, false);
  }

  // POT6 & atomic storage round-trip preserves v17 officeLevel, rearLandUnlocked, rearFacilities, and active loan
  const rt = createRuntimeState(createInitialSaveData('v17 Kompleks'), true);
  rt.officeLevel = 4;
  rt.rearLandUnlocked = true;
  rt.rearFacilities = { fuelSilo: 3, driverRest: 2, detailGarage: 1, greenPark: 4 };
  assert.equal(takeLoan(rt, 'growth_loan').ok, true);
  rt.loan.remaining = 612_500;
  rt.fuels = { benzin: 1400, dizel: 1300, lpg: 1200 };

  const storage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(rt), storage), true);
  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.data.officeLevel, 4);
  assert.equal(loaded.data.rearLandUnlocked, true);
  assert.deepEqual(loaded.data.rearFacilities, { fuelSilo: 3, driverRest: 2, detailGarage: 1, greenPark: 4 });
  assert.equal(loaded.data.loan.active, true);
  assert.equal(loaded.data.loan.offerId, 'growth_loan');
  assert.equal(loaded.data.loan.remaining, 612_500);
  assert.equal(loaded.data.fuels.benzin, 1400);

  const pot6 = exportSaveCode(extractSaveData(rt));
  const importedPot6 = importSaveCode(pot6);
  assert.equal(importedPot6.ok, true);
  if (importedPot6.ok) {
    assert.equal(importedPot6.data.officeLevel, 4);
    assert.equal(importedPot6.data.rearLandUnlocked, true);
    assert.deepEqual(importedPot6.data.rearFacilities, { fuelSilo: 3, driverRest: 2, detailGarage: 1, greenPark: 4 });
    assert.equal(importedPot6.data.loan.active, true);
    assert.equal(importedPot6.data.loan.remaining, 612_500);
  }
});

test('v18.0 God Mode: bypasses cash & locks, keeps cash finite, respects maxLevel, tops off fuel & skips expenses', () => {
  const rt = createRuntimeState(createInitialSaveData('God Mode Test'), true);
  rt.started = true;
  rt.cash = 100;
  rt.officeLevel = 1;
  rt.stationExpansion = 1;
  rt.rearLandUnlocked = false;
  assert.equal(isGodMode(rt), false);
  assert.equal(canBuyRearLand(rt).ok, false);
  assert.equal(canBuyInvestment(rt, 'heavyTruckBay').ok, false);
  assert.equal(canExpandStation(rt).canExpand, false);

  // Enable God Mode
  rt.settings.godMode = true;
  assert.equal(isGodMode(rt), true);

  // spendCash does not deduct in God Mode
  spendCash(rt, 999_999);
  assert.equal(rt.cash, 100);
  assert.equal(Number.isFinite(rt.cash), true);

  // Buy expensive locked items without deducting cash
  assert.equal(canBuyOfficeUpgrade(rt).ok, true);
  assert.equal(buyOfficeUpgrade(rt).ok, true);
  assert.equal(rt.officeLevel, 2);
  assert.equal(rt.cash, 100);

  // Reset officeLevel to 1 to verify lock bypass on expansion, rear land, rear facilities, heavyTruckBay, evCharger
  rt.officeLevel = 1;
  assert.equal(canExpandStation(rt).canExpand, true);
  assert.equal(expandStation(rt).ok, true);
  assert.equal(rt.stationExpansion, 2);
  assert.equal(buyInvestmentUpgrade(rt, 'heavyTruckBay').ok, true);
  assert.equal(rt.investments.heavyTruckBay, 1);
  assert.equal(buyRearFacilityUpgrade(rt, 'detailGarage').ok, true);
  assert.equal(rt.rearFacilities.detailGarage, 1);
  assert.equal(buyRearLand(rt).ok, true);
  assert.equal(rt.rearLandUnlocked, true);
  assert.equal(buyFacilityUpgrade(rt, 'evCharger').ok, true);
  assert.equal(rt.facilities.evCharger, 1);
  assert.equal(buyStationUpgrade(rt, 'pumps').ok, true);
  assert.equal(buyStaffUpgrade(rt, 'attendant').ok, true);
  assert.equal(selectOrBuyBrandColor(rt, 'amber').ok, true);
  assert.equal(buyFacilitySubUpgrade(rt, 'market_sandwich').ok, true);
  assert.equal(launchCampaign(rt, 'local_radio').ok, true);
  assert.equal(upgradeLoyaltyTier(rt).ok, true);
  assert.equal(trainStaffRole(rt, 'attendant').ok, true);
  assert.equal(rt.cash, 100);
  assert.equal(Number.isFinite(rt.cash), true);

  // Max level is still respected in God Mode
  rt.rearFacilities.detailGarage = 5;
  assert.equal(canBuyRearFacilityUpgrade(rt, 'detailGarage').ok, false);
  assert.equal(buyRearFacilityUpgrade(rt, 'detailGarage').ok, false);
  rt.officeLevel = OFFICE_MAX_LEVEL;
  assert.equal(canBuyOfficeUpgrade(rt).isMax, true);
  assert.equal(canBuyOfficeUpgrade(rt).ok, false);

  // stepEconomy tops off fuel tanks, skips loan & wage drain, and keeps cash finite
  rt.fuels = { benzin: 10, dizel: 20, lpg: 30 };
  rt.staff.attendant = 2;
  rt.staffOps.shiftMode = 'double';
  rt.competitor.adBudgetLevel = 4;
  rt.loan = {
    active: true,
    offerId: 'growth_loan',
    principal: 750_000,
    totalRepay: 855_000,
    remaining: 500_000,
    paymentPerMin: 114_000,
  };
  const cashBeforeTick = rt.cash;
  stepEconomy(rt, 0.25);
  const cap = getMaxFuelCapacity(rt);
  assert.equal(rt.fuels.benzin, cap);
  assert.equal(rt.fuels.dizel, cap);
  assert.equal(rt.fuels.lpg, cap);
  assert.equal(rt.loan.remaining, 500_000);
  assert.ok(rt.cash >= cashBeforeTick);
  assert.equal(Number.isFinite(rt.cash), true);

  // Tanker quote in God Mode has actualCost === 0
  rt.fuels.benzin = 0;
  const gmQuote = getTankerRefillQuote(rt, 'benzin');
  assert.equal(gmQuote.actualCost, 0);
  assert.ok(gmQuote.affordableLiters > 0);

  // Toggling God Mode off restores normal cash deduction and gate checks
  rt.settings.godMode = false;
  rt.cash = 50;
  rt.rearLandUnlocked = false;
  rt.officeLevel = 1;
  assert.equal(canBuyRearLand(rt).ok, false);
  assert.equal(buyStationUpgrade(rt, 'turboNozzle').ok, false);
  assert.equal(rt.cash, 50);
  spendCash(rt, 20);
  assert.equal(rt.cash, 30);
});

test('v18.0 Seasons, giftOnlyOnUnlock, flagStyle, save round-trip, and backward migration', () => {
  const initial = createInitialSaveData('Mevsim Test');
  assert.equal(initial.settings.godMode, false);
  assert.equal(initial.settings.giftOnlyOnUnlock, false);
  assert.equal(initial.settings.flagStyle, 'classic');
  assert.equal(initial.dayCount, 0);
  assert.equal(initial.stats.theftCaught, 0);
  assert.deepEqual(SEASON_ORDER, ['spring', 'summer', 'autumn', 'winter']);
  assert.equal(SEASON_DEFS.winter.snow, true);
  assert.equal(SEASON_DEFS.summer.snow, false);
  assert.equal(FLAG_STYLES.length, 4);

  const rt = createRuntimeState(initial, true);
  rt.started = true;
  rt.facilities.market = 2;
  rt.facilities.highwayCafe = 2;

  // Seasons cycle every 2 game days
  rt.dayCount = 0;
  assert.equal(getCurrentSeason(rt).id, 'spring');
  const springSpawn = getSpawnIntervalSec(rt);
  const springCafe = getPedestrianShopPayout(rt, 'highwayCafe');

  rt.dayCount = 2;
  assert.equal(getCurrentSeason(rt).id, 'summer');
  const summerSpawn = getSpawnIntervalSec(rt);
  const summerCafe = getPedestrianShopPayout(rt, 'highwayCafe');
  assert.ok(summerSpawn < springSpawn, 'Summer trafficMult (1.15) should yield faster spawn than spring (1.04)');
  assert.ok(summerCafe > springCafe, 'Summer cafeMarketMult (1.20) should yield higher payout than spring (1.05)');

  rt.dayCount = 4;
  assert.equal(getCurrentSeason(rt).id, 'autumn');
  rt.dayCount = 6;
  assert.equal(getCurrentSeason(rt).id, 'winter');
  assert.equal(getCurrentSeason(rt).snow, true);
  rt.dayCount = 8;
  assert.equal(getCurrentSeason(rt).id, 'spring');

  // stepEconomy increments dayCount on midnight wrap and reports seasonChanged
  rt.dayCount = 1;
  rt.dayTimeHours = 23.99;
  rt.settings.timeLock = 'auto';
  const tick = stepEconomy(rt, 0.25);
  assert.equal(rt.dayCount, 2);
  assert.equal(tick.seasonChanged, 'summer');

  // POT6 & atomic storage round-trip for v18.0 fields
  rt.settings.giftOnlyOnUnlock = true;
  rt.settings.flagStyle = 'diamond';
  rt.settings.godMode = true;
  rt.dayCount = 7;
  rt.stats.theftCaught = 5;

  const storage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(rt), storage), true);
  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.data.settings.giftOnlyOnUnlock, true);
  assert.equal(loaded.data.settings.flagStyle, 'diamond');
  assert.equal(loaded.data.settings.godMode, true);
  assert.equal(loaded.data.dayCount, 7);
  assert.equal(loaded.data.stats.theftCaught, 5);

  const pot6 = exportSaveCode(extractSaveData(rt));
  const imported = importSaveCode(pot6);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.data.settings.giftOnlyOnUnlock, true);
    assert.equal(imported.data.settings.flagStyle, 'diamond');
    assert.equal(imported.data.settings.godMode, true);
    assert.equal(imported.data.dayCount, 7);
    assert.equal(imported.data.stats.theftCaught, 5);
  }

  // Backward-compatible migration: pre-v18 save missing new fields & invalid flagStyle falls back to 'classic'
  const preV18 = JSON.parse(JSON.stringify(initial)) as Record<string, unknown>;
  delete preV18.dayCount;
  delete (preV18.stats as Record<string, unknown>).theftCaught;
  delete (preV18.settings as Record<string, unknown>).godMode;
  delete (preV18.settings as Record<string, unknown>).giftOnlyOnUnlock;
  (preV18.settings as Record<string, unknown>).flagStyle = 'invalid_flag';
  const importedPre = importSaveCode(makeEnvelope(preV18));
  assert.equal(importedPre.ok, true);
  if (importedPre.ok) {
    assert.equal(importedPre.data.dayCount, 0);
    assert.equal(importedPre.data.stats.theftCaught, 0);
    assert.equal(importedPre.data.settings.godMode, false);
    assert.equal(importedPre.data.settings.giftOnlyOnUnlock, false);
    assert.equal(importedPre.data.settings.flagStyle, 'classic');
  }
});

test('v18.0 Expanded Rear Land paths, fuel theft rewards, rear service bonuses, PATCH_NOTES v18.0 & EventBus', () => {
  const tiers: StationExpansionTier[] = [1, 2, 3, 4];
  for (const tier of tiers) {
    const layout = getStationLayout(tier);
    assert.ok(layout.rearLandRect.h >= 370, `Tier ${tier} rearLandRect.h must be >= 370`);
    assert.ok(layout.rearUpperRoadY < layout.rearMidStripY);
    assert.ok(layout.rearMidStripY < layout.rearEvRect.y);

    for (const id of REAR_FACILITY_IDS) {
      const slot = layout.rearFacilityServiceSlots[id];
      const plot = layout.rearFacilityPlots.find((p) => p.id === id)!;
      assert.ok(slot, `Tier ${tier} missing rearFacilityServiceSlot for ${id}`);
      assert.equal(slot.x, plot.x);
      assert.equal(pointInRect(slot.x, slot.y, plot.bounds, 0), true);

      const entry = getRearFacilityEntryPathForLayout(layout, id);
      const exit = getRearFacilityExitPathForLayout(layout, id);
      assert.ok(entry.totalLength > 200);
      assert.ok(exit.totalLength > 200);
      const entryEnd = samplePathAtDistance(entry, entry.totalLength);
      assert.ok(Math.hypot(entryEnd.x - slot.x, entryEnd.y - slot.y) < 1);
      const exitEnd = samplePathAtDistance(exit, exit.totalLength);
      assert.ok(Math.abs(exitEnd.x - (layout.worldW + 90)) < 1);

      // Verify paths never clip EV rect, Solar rect, officePlot, or front facilities
      for (const path of [entry, exit]) {
        for (let i = 0; i <= 100; i++) {
          const p = samplePathAtDistance(path, (path.totalLength * i) / 100);
          assert.equal(pointInRect(p.x, p.y, layout.rearEvRect, 6), false);
          assert.equal(pointInRect(p.x, p.y, layout.rearSolarRect, 6), false);
          assert.equal(pointInRect(p.x, p.y, layout.officePlot.bounds, 6), false);
        }
      }
    }
  }

  // Fuel theft reward & award
  const rt = createRuntimeState(createInitialSaveData('Güvenlik Test'), true);
  assert.equal(computeFuelTheftReward(rt), FUEL_THEFT_BASE_REWARD + 1 * 120 + 1 * 85);
  const beforeCash = rt.cash;
  const reward = awardFuelTheftCaught(rt);
  assert.equal(reward, computeFuelTheftReward(rt));
  assert.equal(rt.cash, beforeCash + reward);
  assert.equal(rt.stats.theftCaught, 1);

  // Rear facility live service reward helper
  assert.equal(getRearFacilityServiceReward(rt, 'detailGarage'), 0);
  rt.rearFacilities = { fuelSilo: 1, driverRest: 2, detailGarage: 3, greenPark: 1 };
  assert.ok(getRearFacilityServiceReward(rt, 'detailGarage') > getRearFacilityServiceReward(rt, 'driverRest'));
  assert.ok(getRearFacilityServiceReward(rt, 'driverRest') > getRearFacilityServiceReward(rt, 'fuelSilo'));
  assert.ok(getRearFacilityServiceReward(rt, 'greenPark') > 0);

  // PATCH_NOTES v18.0 exists and contains zero emojis
  const v18Note = PATCH_NOTES.find((p) => p.version === 'v18.0');
  assert.ok(v18Note, 'PATCH_NOTES must contain v18.0');
  const emojiRegex = /\p{Extended_Pictographic}/u;
  assert.equal(emojiRegex.test(v18Note.title), false);
  for (const item of v18Note.items) {
    assert.equal(emojiRegex.test(item), false);
  }

  // EventBus v18.0 events
  const bus = new EventBus();
  const seen: string[] = [];
  bus.on('security:theftCaught', (p) => seen.push(`theft:${p.amount}:${p.autoCaught}`));
  bus.on('season:changed', (p) => seen.push(`season:${p.season}:${p.label}`));
  bus.on('flag:changed', (p) => seen.push(`flag:${p.flagStyle}`));
  bus.on('godMode:changed', (p) => seen.push(`god:${p.enabled}`));
  bus.emit('security:theftCaught', { amount: 385, autoCaught: true });
  bus.emit('season:changed', { season: 'winter', label: 'Kış' });
  bus.emit('flag:changed', { flagStyle: 'star' });
  bus.emit('godMode:changed', { enabled: true });
  assert.deepEqual(seen, [
    'theft:385:true',
    'season:winter:Kış',
    'flag:star',
    'god:true',
  ]);
});

test('v19.0 East Wing & Hospitality Plaza: gating, upgrades, motel dawn checkout, diner/helipad payouts, finance, and God Mode', () => {
  assert.equal(EAST_WING_UNLOCK_COST, 6_500_000);
  assert.equal(EAST_WING_REQUIRED_OFFICE_LEVEL, 4);
  assert.deepEqual([...HOSPITALITY_FACILITY_IDS], ['motel', 'diner', 'helipad']);
  assert.equal(HOSPITALITY_FACILITY_DEFS.motel.baseCost, 850_000);
  assert.equal(HOSPITALITY_FACILITY_DEFS.diner.baseCost, 720_000);
  assert.equal(HOSPITALITY_FACILITY_DEFS.helipad.baseCost, 2_400_000);

  const rt = createRuntimeState(createInitialSaveData('Doğu Kanadı Test'), true);
  rt.started = true;
  rt.cash = 10_000_000;
  rt.officeLevel = 3;
  rt.rearLandUnlocked = false;

  // Blocked without rearLandUnlocked
  assert.equal(canBuyEastWing(rt).ok, false);
  assert.equal(buyEastWing(rt).ok, false);

  // Blocked without officeLevel >= 4
  rt.rearLandUnlocked = true;
  assert.equal(canBuyEastWing(rt).ok, false);

  // Blocked without sufficient cash
  rt.officeLevel = 4;
  rt.cash = EAST_WING_UNLOCK_COST - 1;
  assert.equal(canBuyEastWing(rt).ok, false);

  // Unlock East Wing cleanly
  rt.cash = 20_000_000;
  const unlock = buyEastWing(rt);
  assert.equal(unlock.ok, true);
  assert.equal(rt.eastWingUnlocked, true);
  assert.equal(rt.cash, 20_000_000 - EAST_WING_UNLOCK_COST);
  assert.equal(canBuyEastWing(rt).ok, false);

  // Motel & Diner allowed at Office Sv.4, Helipad requires Office Sv.5
  assert.equal(canBuyHospitalityUpgrade(rt, 'motel').ok, true);
  assert.equal(canBuyHospitalityUpgrade(rt, 'diner').ok, true);
  const heliCheck = canBuyHospitalityUpgrade(rt, 'helipad');
  assert.equal(heliCheck.ok, false);
  assert.equal(heliCheck.requiredOfficeLevel, 5);

  // Cost scaling & upgrade levels
  const motelCost0 = getHospitalityUpgradeCost('motel', 0);
  const motelCost1 = getHospitalityUpgradeCost('motel', 1);
  assert.equal(motelCost0, 850_000);
  assert.ok(motelCost1 > motelCost0);

  assert.equal(getMotelCapacity(rt), 0);
  assert.equal(buyHospitalityUpgrade(rt, 'motel').level, 1);
  assert.equal(getMotelCapacity(rt), 2);
  assert.equal(buyHospitalityUpgrade(rt, 'motel').level, 2);
  assert.equal(getMotelCapacity(rt), 4);
  assert.equal(buyHospitalityUpgrade(rt, 'diner').level, 1);
  assert.ok(getDinerOrderPayout(rt) > 0);

  // Unlock Office Sv.5 and buy Helipad
  rt.officeLevel = 5;
  assert.equal(buyHospitalityUpgrade(rt, 'helipad').level, 1);
  assert.ok(getHelipadVipPayout(rt) > 0);

  // Finance summary includes hospitality income
  const fin = getFinanceSummary(rt);
  assert.ok(fin.hospitalityIncomePerMin > 0);
  assert.equal(
    fin.grossIncomePerMin,
    fin.fuelIncomePerMin +
      fin.shopIncomePerMin +
      fin.parkingIncomePerMin +
      fin.rearIncomePerMin +
      fin.hospitalityIncomePerMin
  );

  // Motel dawn checkout: direct call and automatic once-per-day stepEconomy trigger
  const rate = getMotelNightlyRate(rt);
  assert.ok(rate > 0);
  rt.motelGuestsCheckedIn = 3;
  const cashBeforeDirect = rt.cash;
  const direct = settleMotelDawnCheckouts(rt);
  assert.equal(direct.guests, 3);
  assert.equal(direct.revenue, 3 * rate);
  assert.equal(rt.cash, cashBeforeDirect + direct.revenue);
  assert.equal(rt.motelGuestsCheckedIn, 0);

  // stepEconomy crossing 06:30 fires dawn checkout exactly once per day
  rt.motelGuestsCheckedIn = 2;
  rt.dayCount = 1;
  rt.lastDawnCheckoutDay = 0;
  rt.dayTimeHours = 6.49;
  rt.settings.timeLock = 'auto';
  const dawnTick = stepEconomy(rt, 0.25);
  assert.ok(dawnTick.motelDawnCheckout);
  assert.equal(dawnTick.motelDawnCheckout.guests, 2);
  assert.ok(dawnTick.motelDawnCheckout.revenue > 0);
  assert.equal(rt.motelGuestsCheckedIn, 0);

  // Same day does not re-trigger even if guests check in again at 06:35
  rt.motelGuestsCheckedIn = 2;
  const secondTick = stepEconomy(rt, 0.25);
  assert.equal(secondTick.motelDawnCheckout, null);

  // God Mode bypasses East Wing & office gates and cash deduction, still respects maxLevel
  const gm = createRuntimeState(createInitialSaveData('GM Doğu'), true);
  gm.settings.godMode = true;
  gm.cash = 50;
  gm.officeLevel = 1;
  gm.rearLandUnlocked = false;
  assert.equal(buyEastWing(gm).ok, true);
  assert.equal(buyHospitalityUpgrade(gm, 'helipad').level, 1);
  assert.equal(buyHospitalityUpgrade(gm, 'helipad').level, 2);
  assert.equal(buyHospitalityUpgrade(gm, 'helipad').level, 3);
  assert.equal(buyHospitalityUpgrade(gm, 'helipad').ok, false);
  assert.equal(gm.cash, 50);
});

test('v19.0 Live Supply Chain: consumeSupply, isSupplyEmpty, warehouseClerk discount, applySupplyDelivery, auto-order & God Mode lock', () => {
  assert.deepEqual([...SUPPLY_IDS], ['marketStock', 'cafeStock', 'dinerStock']);
  assert.equal(SUPPLY_DEFS.marketStock.wholesaleCostPer100, 480);
  assert.equal(SUPPLY_DEFS.cafeStock.wholesaleCostPer100, 560);
  assert.equal(SUPPLY_DEFS.dinerStock.wholesaleCostPer100, 720);
  assert.equal(STAFF_DEFS.warehouseClerk.baseCost, 950);
  assert.equal(STAFF_DEFS.warehouseClerk.costMultiplier, 1.72);
  assert.equal(STAFF_DEFS.warehouseClerk.maxLevel, 4);
  assert.equal(STAFF_DEFS.warehouseClerk.wagePerMin, 75);

  const rt = createRuntimeState(createInitialSaveData('Tedarik Test'), true);
  rt.started = true;
  assert.deepEqual(rt.supplies, { marketStock: 100, cafeStock: 100, dinerStock: 100 });
  assert.equal(isSupplyEmpty(rt, 'marketStock'), false);

  // Consume supply down to 0
  assert.equal(consumeSupply(rt, 'marketStock', 60), true);
  assert.equal(rt.supplies.marketStock, 40);
  assert.equal(consumeSupply(rt, 'marketStock', 40), true);
  assert.equal(rt.supplies.marketStock, 0);
  assert.equal(isSupplyEmpty(rt, 'marketStock'), true);
  assert.equal(consumeSupply(rt, 'marketStock', 10), false);

  // Quote without clerk vs with warehouseClerk Lv.2 (12% discount)
  const q0 = getSupplyOrderQuote(rt, 'marketStock');
  assert.equal(q0.missing, 100);
  assert.equal(q0.discountPct, 0);
  assert.equal(q0.cost, 480);
  assert.equal(q0.deliveries.marketStock, 100);

  rt.staff.warehouseClerk = 2;
  const q2 = getSupplyOrderQuote(rt, 'marketStock');
  assert.equal(q2.discountPct, 12);
  assert.equal(q2.cost, Math.round(480 * 0.88));

  // Auto-order triggers only for unlocked shops below 25% when truck is inactive
  rt.cash = 5000;
  rt.facilities.market = 0;
  assert.equal(shouldAutoOrderSupply(rt), null);
  rt.facilities.market = 1;
  assert.equal(shouldAutoOrderSupply(rt), 'marketStock');

  // If 2 unlocked shops are < 25%, returns 'all'
  rt.facilities.highwayCafe = 1;
  rt.supplies.cafeStock = 15;
  assert.equal(shouldAutoOrderSupply(rt), 'all');
  const tickAuto = stepEconomy(rt, 0.25);
  assert.equal(tickAuto.autoSupplyOrder, 'all');

  // Active supply truck pauses auto-order
  rt.supplyTruckActive = true;
  assert.equal(shouldAutoOrderSupply(rt), null);
  rt.supplyTruckActive = false;

  // applySupplyDelivery refills cleanly and clamps at 100
  const allQuote = getSupplyOrderQuote(rt, 'all');
  applySupplyDelivery(rt, allQuote.deliveries);
  assert.equal(rt.supplies.marketStock, 100);
  assert.equal(rt.supplies.cafeStock, 100);
  assert.equal(shouldAutoOrderSupply(rt), null);

  // God Mode locks supplies at 100, consumeSupply always returns true, quote cost is 0
  rt.settings.godMode = true;
  rt.supplies.marketStock = 10;
  assert.equal(isSupplyEmpty(rt, 'marketStock'), false);
  assert.equal(getSupplyOrderQuote(rt, 'marketStock').cost, 0);
  assert.equal(consumeSupply(rt, 'marketStock', 50), true);
  assert.equal(rt.supplies.marketStock, 100);
  rt.supplies.cafeStock = 5;
  stepEconomy(rt, 0.25);
  assert.equal(rt.supplies.cafeStock, 100);
});

test('v19.0 Named Staff Roster: auto-sync, promotion Sv.1..Sv.5, speed multiplier, energy & 07:00/19:00 shift swaps', () => {
  assert.equal(TURKISH_STAFF_NAMES.length, 24);
  const rt = createRuntimeState(createInitialSaveData('Kadro v19'), true);
  rt.started = true;
  rt.cash = 100_000;
  rt.officeLevel = 4;

  // Hiring staff automatically populates staffRoster with unique Turkish names
  assert.equal(buyStaffUpgrade(rt, 'attendant').ok, true);
  assert.equal(buyStaffUpgrade(rt, 'attendant').ok, true);
  assert.equal(buyStaffUpgrade(rt, 'detailer').ok, true);
  assert.equal(rt.staffRoster.length, 3);
  const attendants = rt.staffRoster.filter((m) => m.role === 'attendant');
  assert.equal(attendants.length, 2);
  assert.notEqual(attendants[0].name, attendants[1].name);
  assert.equal(getRosterRoleSpeedMultiplier(rt, 'attendant'), 1.0);

  // Promoting boosts level 1 -> 5 and increases speed multiplier & fill rate
  const fillBefore = getBaseFillRatePerSec(rt, true);
  const costL1 = getStaffPromoteCost(attendants[0]);
  assert.ok(costL1 > 0);
  const p1 = promoteStaffMember(rt, attendants[0].id);
  assert.equal(p1.ok, true);
  assert.equal(attendants[0].level, 2);
  // Avg of [1.10, 1.00] = 1.05
  assert.equal(getRosterRoleSpeedMultiplier(rt, 'attendant'), 1.05);
  assert.ok(getBaseFillRatePerSec(rt, true) > fillBefore);

  // Promote to max level 5, then reject further promotion
  assert.equal(promoteStaffMember(rt, attendants[0].id).ok, true);
  assert.equal(promoteStaffMember(rt, attendants[0].id).ok, true);
  assert.equal(promoteStaffMember(rt, attendants[0].id).ok, true);
  assert.equal(attendants[0].level, 5);
  assert.equal(promoteStaffMember(rt, attendants[0].id).ok, false);

  // syncStaffRosterWithCounts preserves promoted members when adding more
  rt.staff.attendant = 3;
  syncStaffRosterWithCounts(rt);
  assert.equal(rt.staffRoster.filter((m) => m.role === 'attendant').length, 3);
  assert.equal(rt.staffRoster.find((m) => m.id === attendants[0].id)?.level, 5);

  // Long continuous work never puts staff into resting status and keeps gaining XP
  const liveAttendants = rt.staffRoster.filter((m) => m.role === 'attendant');
  liveAttendants[1].status = 'working';
  rt.dayTimeHours = 12.0;
  rt.lastShiftPeriod = 'day';
  stepStaffRoster(rt, 30.0);
  assert.equal(liveAttendants[1].status, 'working');
  assert.ok(liveAttendants[1].xp > 0);

  // Shift swap at 19:00 and 07:00
  rt.dayTimeHours = 19.05;
  const swapNight = stepStaffRoster(rt, 0.25);
  assert.equal(swapNight.shiftSwapped, true);
  assert.equal(liveAttendants[0].shift, 'night');
  assert.equal(liveAttendants[0].status, 'swap');

  rt.dayTimeHours = 7.05;
  const swapDay = stepStaffRoster(rt, 0.25);
  assert.equal(swapDay.shiftSwapped, true);
  assert.equal(liveAttendants[0].shift, 'day');
});

test('v19.0 16-Vehicle Catalog, Daily Z-Report, Dynamic Events, PATCH_NOTES v19.0, Audio, EventBus & POT6 round-trip', () => {
  // 16 Vehicle Catalog definitions
  assert.equal(VEHICLE_CATALOG_IDS.length, 16);
  for (const id of VEHICLE_CATALOG_IDS) {
    const def = VEHICLE_CATALOG_DEFS[id];
    assert.ok(def, `Missing catalog def for ${id}`);
    assert.ok(def.discoveryReward >= 150 && def.discoveryReward <= 5000);
  }

  const rt = createRuntimeState(createInitialSaveData('Galeri & Rapor'), true);
  rt.started = true;
  rt.dayCount = 2;

  // First visit unlocks & awards one-time reward; second visit only increments count
  const cashBefore = rt.cash;
  const first = recordVehicleCatalogVisit(rt, 'helicopter');
  assert.equal(first.newlyUnlocked, true);
  assert.equal(first.reward, 5000);
  assert.equal(rt.cash, cashBefore + 5000);
  assert.equal(rt.vehicleCatalog.helicopter.unlocked, true);
  assert.equal(rt.vehicleCatalog.helicopter.count, 1);
  assert.equal(rt.vehicleCatalog.helicopter.firstSeenDay, 2);

  const second = recordVehicleCatalogVisit(rt, 'helicopter');
  assert.equal(second.newlyUnlocked, false);
  assert.equal(second.reward, 0);
  assert.equal(rt.cash, cashBefore + 5000);
  assert.equal(rt.vehicleCatalog.helicopter.count, 2);

  // Daily Z-Report metrics & midnight wrap generation
  recordDailyMetric(rt, {
    carsServed: 14,
    evCharged: 3,
    litersSold: 420,
    tip: 185,
    facilityName: 'Otoyol Kafe & Teras',
    facilityRevenue: 3200,
  });
  spendCash(rt, 1200);
  rt.dayTimeHours = 23.99;
  rt.settings.timeLock = 'auto';
  const wrapTick = stepEconomy(rt, 0.25);
  assert.ok(wrapTick.dailyReportGenerated, 'Midnight wrap should generate DailyZReport');
  const rep = wrapTick.dailyReportGenerated;
  assert.equal(rep.dayNumber, 3);
  assert.equal(rep.carsServed, 14);
  assert.equal(rep.evCharged, 3);
  assert.equal(rep.litersSold, 420);
  assert.equal(rep.highestTip, 185);
  assert.equal(rep.topFacilityName, 'Otoyol Kafe & Teras');
  assert.equal(rep.topFacilityRevenue, 3200);
  assert.equal(rep.newVehiclesUnlocked, 1);
  assert.equal(rep.netProfit, rep.revenueTotal - rep.expenseTotal);
  assert.deepEqual(rt.lastDailyReport, rep);
  // Daily tracker resets cleanly after wrap
  assert.equal(rt.dailyTracker.carsServed, 0);
  assert.equal(rt.dailyTracker.newVehiclesUnlocked, 0);

  // Direct finalizeDailyZReport works cleanly too
  const emptyReport = finalizeDailyZReport(rt);
  assert.equal(emptyReport.carsServed, 0);
  assert.equal(emptyReport.topFacilityName, 'Akaryakıt Pompaları');

  // New dynamic events: classic_meetup (+45% profit) & biker_convoy (+50% shop/diner income)
  assert.ok(DYNAMIC_EVENTS.classic_meetup);
  assert.ok(DYNAMIC_EVENTS.biker_convoy);
  const baseProfit = getGlobalProfitMultiplier(rt);
  const baseShopMult = getFacilityRevenueMultiplier(rt, 'highwayCafe');
  rt.activeEvent = { id: 'classic_meetup', remainingSec: 20, durationSec: 34 };
  assert.ok(Math.abs(getGlobalProfitMultiplier(rt) / baseProfit - 1.45) < 0.01);
  rt.activeEvent = { id: 'biker_convoy', remainingSec: 20, durationSec: 30 };
  assert.ok(Math.abs(getFacilityRevenueMultiplier(rt, 'highwayCafe') / baseShopMult - 1.5) < 0.01);

  // PATCH_NOTES latest is v23.0 while v22.3, v22.0, v21.0 and v19.0 entries remain intact with zero Unicode emojis
  assert.equal(PATCH_NOTES[0].version, 'v23.0');
  assert.equal(PATCH_NOTES[0].items.length, 5);
  const v223Note = PATCH_NOTES.find((n) => n.version === 'v22.3');
  assert.ok(v223Note, 'v22.3 patch note should exist');
  assert.equal(v223Note.items.length, 5);
  const v22Note = PATCH_NOTES.find((n) => n.version === 'v22.0');
  assert.ok(v22Note, 'v22.0 patch note should exist');
  assert.equal(v22Note.items.length, 5);
  const v21Note = PATCH_NOTES.find((n) => n.version === 'v21.0');
  assert.ok(v21Note, 'v21.0 patch note should exist');
  assert.ok(v21Note.items.length >= 5);
  const v19Note = PATCH_NOTES.find((n) => n.version === 'v19.0');
  assert.ok(v19Note, 'v19.0 patch note should exist');
  assert.equal(v19Note.items.length, 6);
  const emojiRegex = /\p{Extended_Pictographic}/u;
  for (const note of [PATCH_NOTES[0], v223Note, v22Note, v21Note, v19Note]) {
    assert.equal(emojiRegex.test(note.title), false);
    for (const item of note.items) {
      assert.equal(emojiRegex.test(item), false);
    }
  }

  // Audio v19.0 methods exist & execute safely in headless Node
  assert.equal(typeof soundEngine.playHelicopterRotor, 'function');
  assert.equal(typeof soundEngine.playCashRegisterChime, 'function');
  assert.equal(typeof soundEngine.playCatalogUnlock, 'function');
  assert.equal(typeof soundEngine.playTruckUnload, 'function');
  soundEngine.playHelicopterRotor();
  soundEngine.playCashRegisterChime();
  soundEngine.playCatalogUnlock();
  soundEngine.playTruckUnload();

  // EventBus v19.0 events
  const bus = new EventBus();
  const eventsSeen: string[] = [];
  bus.on('eastWing:unlocked', () => eventsSeen.push('eastWing'));
  bus.on('hospitality:bought', (p) => eventsSeen.push(`hosp:${p.id}:${p.level}`));
  bus.on('supply:dispatch', (p) => eventsSeen.push(`dispatch:${p.target}:${p.auto}`));
  bus.on('supply:delivered', (p) => eventsSeen.push(`delivered:${p.target}`));
  bus.on('staff:promoted', (p) => eventsSeen.push(`promote:${p.memberId}:${p.level}`));
  bus.on('catalog:unlocked', (p) => eventsSeen.push(`cat:${p.id}:${p.reward}`));
  bus.on('day:zReport', (p) => eventsSeen.push(`z:${p.dayNumber}`));
  bus.on('motel:dawnCheckout', (p) => eventsSeen.push(`motel:${p.guests}:${p.revenue}`));
  bus.on('scene:giftReveal', (p) => eventsSeen.push(`gift:${p.kind}`));
  bus.emit('eastWing:unlocked');
  bus.emit('hospitality:bought', { id: 'motel', level: 1 });
  bus.emit('supply:dispatch', { target: 'marketStock', deliveries: { marketStock: 80 }, cost: 384, auto: true });
  bus.emit('supply:delivered', { target: 'marketStock' });
  bus.emit('staff:promoted', { memberId: 'staff_attendant_1', name: 'Ahmet Y.', role: 'attendant', level: 2 });
  bus.emit('catalog:unlocked', { id: 'helicopter', name: 'VIP Özel Helikopter', reward: 5000 });
  bus.emit('day:zReport', rep);
  bus.emit('motel:dawnCheckout', { guests: 3, revenue: 4200 });
  bus.emit('scene:giftReveal', { kind: 'hospitality', id: 'motel' });
  assert.deepEqual(eventsSeen, [
    'eastWing',
    'hosp:motel:1',
    'dispatch:marketStock:true',
    'delivered:marketStock',
    'promote:staff_attendant_1:2',
    'cat:helicopter:5000',
    'z:3',
    'motel:3:4200',
    'gift:hospitality',
  ]);

  // POT6 round-trip & backward compatibility for pre-v19 save with staff counts and empty staffRoster
  rt.eastWingUnlocked = true;
  rt.hospitality = { motel: 3, diner: 2, helipad: 1 };
  rt.supplies = { marketStock: 62, cafeStock: 44, dinerStock: 81 };
  rt.staff.attendant = 2;
  rt.staff.warehouseClerk = 2;
  syncStaffRosterWithCounts(rt);
  rt.staffRoster[0].level = 4;
  rt.settings.showDailyReport = false;
  rt.lastDailyReport = rep;

  const storage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(rt), storage), true);
  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.equal(loaded.data.eastWingUnlocked, true);
  assert.deepEqual(loaded.data.hospitality, { motel: 3, diner: 2, helipad: 1 });
  assert.deepEqual(loaded.data.supplies, { marketStock: 62, cafeStock: 44, dinerStock: 81 });
  assert.equal(loaded.data.staff.warehouseClerk, 2);
  assert.equal(loaded.data.staffRoster?.length, 4);
  assert.equal(loaded.data.staffRoster?.[0].level, 4);
  assert.equal(loaded.data.vehicleCatalog?.helicopter.unlocked, true);
  assert.equal(loaded.data.vehicleCatalog?.helicopter.count, 2);
  assert.equal(loaded.data.lastDailyReport?.dayNumber, 3);
  assert.equal(loaded.data.settings.showDailyReport, false);

  const pot6 = exportSaveCode(extractSaveData(rt));
  const importedPot6 = importSaveCode(pot6);
  assert.equal(importedPot6.ok, true);
  if (importedPot6.ok) {
    assert.equal(importedPot6.data.eastWingUnlocked, true);
    assert.deepEqual(importedPot6.data.hospitality, { motel: 3, diner: 2, helipad: 1 });
    assert.equal(importedPot6.data.staff.warehouseClerk, 2);
    assert.equal(importedPot6.data.staffRoster?.length, 4);
  }

  // Pre-v19 save missing v19 fields auto-populates defaults and syncs staffRoster from staff counts
  const preV19 = JSON.parse(JSON.stringify(createInitialSaveData('Pre-v19'))) as Record<string, unknown>;
  (preV19.staff as Record<string, number>).attendant = 2;
  (preV19.staff as Record<string, number>).cashier = 1;
  delete (preV19.staff as Record<string, unknown>).warehouseClerk;
  delete preV19.eastWingUnlocked;
  delete preV19.hospitality;
  delete preV19.supplies;
  delete preV19.staffRoster;
  delete preV19.vehicleCatalog;
  delete preV19.lastDailyReport;
  delete (preV19.settings as Record<string, unknown>).showDailyReport;
  const importedPre = importSaveCode(makeEnvelope(preV19));
  assert.equal(importedPre.ok, true);
  if (importedPre.ok) {
    assert.equal(importedPre.data.eastWingUnlocked, false);
    assert.deepEqual(importedPre.data.hospitality, { motel: 0, diner: 0, helipad: 0 });
    assert.deepEqual(importedPre.data.supplies, { marketStock: 100, cafeStock: 100, dinerStock: 100 });
    assert.equal(importedPre.data.staff.warehouseClerk, 0);
    assert.equal(importedPre.data.settings.showDailyReport, true);
    assert.equal(importedPre.data.staffRoster?.length, 3);
    assert.equal(importedPre.data.lastDailyReport, null);
    assert.equal(Object.keys(importedPre.data.vehicleCatalog ?? {}).length, 16);
  }
});

test('v19.0 Hospitality Plaza, Supply Ramp & Staff Lounge layout across all 4 tiers', () => {
  const tiers: StationExpansionTier[] = [1, 2, 3, 4];
  const rectsOverlap = (
    a: { x: number; y: number; w: number; h: number },
    b: { x: number; y: number; w: number; h: number }
  ) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  for (const tier of tiers) {
    const layout = getStationLayout(tier);

    // Plaza sits cleanly directly above rearLandRect with h >= 250
    assert.equal(layout.plazaRect.x, layout.forecourtBounds.x, `Tier ${tier}: plazaRect.x mismatch`);
    assert.equal(layout.plazaRect.w, layout.forecourtBounds.w, `Tier ${tier}: plazaRect.w mismatch`);
    assert.ok(layout.plazaRect.h >= 250, `Tier ${tier}: plazaRect.h (${layout.plazaRect.h}) must be >= 250`);
    assert.equal(
      layout.plazaRect.y + layout.plazaRect.h,
      layout.rearLandRect.y,
      `Tier ${tier}: plazaRect must sit directly above rearLandRect`
    );
    assert.equal(layout.plazaRoadY, layout.rearLandRect.y - 44, `Tier ${tier}: plazaRoadY mismatch`);

    // 3 Hospitality plots: motel, diner, helipad
    assert.deepEqual(
      layout.hospitalityPlots.map((p) => p.id),
      ['motel', 'diner', 'helipad']
    );
    assert.deepEqual(
      layout.hospitalityPlots.map((p) => p.label),
      ['Mini Otel', 'Drive-Thru Lokanta', 'VIP Helikopter Pisti']
    );

    for (let i = 0; i < layout.hospitalityPlots.length; i++) {
      const plot = layout.hospitalityPlots[i];
      // Strictly inside plazaRect
      assert.ok(
        plot.bounds.x > layout.plazaRect.x &&
          plot.bounds.x + plot.bounds.w < layout.plazaRect.x + layout.plazaRect.w &&
          plot.bounds.y > layout.plazaRect.y &&
          plot.bounds.y + plot.bounds.h < layout.plazaRect.y + layout.plazaRect.h,
        `Tier ${tier}: hospitality plot ${plot.id} must lie strictly inside plazaRect`
      );
      // 40px driveway apron down to plazaRoadY
      assert.ok(
        layout.plazaRoadY - (plot.bounds.y + plot.bounds.h) >= 40,
        `Tier ${tier}: hospitality plot ${plot.id} must leave >= 40px apron to plazaRoadY`
      );
      // Non-overlapping pairwise
      for (let j = i + 1; j < layout.hospitalityPlots.length; j++) {
        assert.equal(
          rectsOverlap(plot.bounds, layout.hospitalityPlots[j].bounds),
          false,
          `Tier ${tier}: ${plot.id} overlaps ${layout.hospitalityPlots[j].id}`
        );
      }
      if (i > 0) {
        const prev = layout.hospitalityPlots[i - 1];
        assert.ok(
          plot.bounds.x - (prev.bounds.x + prev.bounds.w) >= 24,
          `Tier ${tier}: gap between ${prev.id} and ${plot.id} too small`
        );
      }
      // Clear of rearEntryX and rearExitX vertical ramps
      assert.ok(plot.bounds.x - layout.rearEntryX >= 24, `Tier ${tier}: ${plot.id} too close to rearEntryX`);
      assert.ok(
        layout.rearExitX - (plot.bounds.x + plot.bounds.w) >= 24,
        `Tier ${tier}: ${plot.id} too close to rearExitX`
      );
    }

    const motel = layout.hospitalityPlots.find((p) => p.id === 'motel')!;
    const diner = layout.hospitalityPlots.find((p) => p.id === 'diner')!;
    const helipad = layout.hospitalityPlots.find((p) => p.id === 'helipad')!;

    // motelParkingSlots (3 evenly spaced slots inside motel & plazaRect)
    assert.equal(layout.motelParkingSlots.length, 3, `Tier ${tier}: expected 3 motelParkingSlots`);
    for (let i = 0; i < layout.motelParkingSlots.length; i++) {
      const slot = layout.motelParkingSlots[i];
      assert.equal(slot.y, motel.bounds.y + motel.bounds.h - 14);
      assert.equal(pointInRect(slot.x, slot.y, motel.bounds, 0), true);
      assert.equal(pointInRect(slot.x, slot.y, layout.plazaRect, 0), true);
      if (i > 0) {
        assert.ok(slot.x - layout.motelParkingSlots[i - 1].x >= 50);
      }
    }
    assert.equal(
      layout.motelParkingSlots[1].x - layout.motelParkingSlots[0].x,
      layout.motelParkingSlots[2].x - layout.motelParkingSlots[1].x,
      `Tier ${tier}: motelParkingSlots must be evenly spaced`
    );

    // dinerQueueSlots (3 ordered right-to-left slots inside diner & plazaRect)
    assert.equal(layout.dinerQueueSlots.length, 3, `Tier ${tier}: expected 3 dinerQueueSlots`);
    for (let i = 0; i < layout.dinerQueueSlots.length; i++) {
      const slot = layout.dinerQueueSlots[i];
      assert.equal(slot.y, diner.bounds.y + diner.bounds.h - 12);
      assert.equal(pointInRect(slot.x, slot.y, diner.bounds, 0), true);
      assert.equal(pointInRect(slot.x, slot.y, layout.plazaRect, 0), true);
    }
    assert.ok(
      layout.dinerQueueSlots[0].x > layout.dinerQueueSlots[1].x &&
        layout.dinerQueueSlots[1].x > layout.dinerQueueSlots[2].x,
      `Tier ${tier}: dinerQueueSlots must run [2] entry left -> [1] mid -> [0] pickup right`
    );

    // helipadCenter matches exact center of helipad plot
    assert.deepEqual(layout.helipadCenter, { x: helipad.x, y: helipad.y });
    assert.equal(pointInRect(layout.helipadCenter.x, layout.helipadCenter.y, helipad.bounds, 0), true);

    // supplyRampPos, supplyTruckStopPos, and staffLoungePos clearance >= 18px from all major structures
    const clearanceTargets: Array<{ name: string; box: { x: number; y: number; w: number; h: number } }> = [
      { name: 'canopyRect', box: layout.canopyRect },
      { name: 'parkingAreaRect', box: layout.parkingAreaRect },
      { name: 'officePlot', box: layout.officePlot.bounds },
      ...layout.facilityPlots.map((p) => ({ name: `facility:${p.id}`, box: p.bounds })),
      { name: 'totem', box: { x: layout.totemPos.x - 44, y: layout.totemPos.y - 36, w: 88, h: 72 } },
      { name: 'airWater', box: { x: layout.airWaterPos.x - 16, y: layout.airWaterPos.y - 16, w: 32, h: 32 } },
      { name: 'tankHatch', box: { x: layout.tankHatchX - 12, y: layout.tankHatchYs.benzin - 12, w: 24, h: 84 } },
    ];
    for (const pt of [
      { name: 'supplyRampPos', pos: layout.supplyRampPos },
      { name: 'supplyTruckStopPos', pos: layout.supplyTruckStopPos },
      { name: 'staffLoungePos', pos: layout.staffLoungePos },
    ]) {
      assert.equal(
        pointInRect(pt.pos.x, pt.pos.y, layout.forecourtBounds, 0),
        true,
        `Tier ${tier}: ${pt.name} must lie inside forecourtBounds`
      );
      for (const target of clearanceTargets) {
        assert.equal(
          pointInRect(pt.pos.x, pt.pos.y, target.box, 18),
          false,
          `Tier ${tier}: ${pt.name} (${pt.pos.x}, ${pt.pos.y}) violates 18px clearance from ${target.name}`
        );
      }
    }
    assert.ok(
      Math.hypot(
        layout.supplyRampPos.x - layout.staffLoungePos.x,
        layout.supplyRampPos.y - layout.staffLoungePos.y
      ) >= 200,
      `Tier ${tier}: supplyRampPos and staffLoungePos must be well separated`
    );

    // All new entry/exit paths return valid sampled paths (totalLength > 100) and avoid all obstacles
    const newPaths: Array<{
      name: string;
      path: ReturnType<typeof getMotelEntryPathForLayout>;
      ownHospitalityId?: 'motel' | 'diner' | 'helipad';
    }> = [
      ...layout.motelParkingSlots.map((_, idx) => ({
        name: `t${tier}_motel_entry_${idx}`,
        path: getMotelEntryPathForLayout(layout, idx),
        ownHospitalityId: 'motel' as const,
      })),
      ...layout.motelParkingSlots.map((_, idx) => ({
        name: `t${tier}_motel_exit_${idx}`,
        path: getMotelExitPathForLayout(layout, idx),
        ownHospitalityId: 'motel' as const,
      })),
      ...layout.dinerQueueSlots.map((_, idx) => ({
        name: `t${tier}_diner_entry_${idx}`,
        path: getDinerEntryPathForLayout(layout, idx),
        ownHospitalityId: 'diner' as const,
      })),
      {
        name: `t${tier}_diner_exit`,
        path: getDinerExitPathForLayout(layout),
        ownHospitalityId: 'diner' as const,
      },
      {
        name: `t${tier}_supply_entry`,
        path: getSupplyTruckEntryPathForLayout(layout),
      },
      {
        name: `t${tier}_supply_exit`,
        path: getSupplyTruckExitPathForLayout(layout),
      },
    ];

    const totemObstacle = { x: layout.totemPos.x - 36, y: layout.totemPos.y - 30, w: 72, h: 60 };
    for (const { name, path, ownHospitalityId } of newPaths) {
      assert.ok(path.totalLength > 100, `${name} must have totalLength > 100 (got ${path.totalLength})`);
      const samples = 160;
      for (let i = 0; i <= samples; i++) {
        const p = samplePathAtDistance(path, (path.totalLength * i) / samples);
        assert.equal(pointInRect(p.x, p.y, layout.officePlot.bounds, 8), false, `${name} clipped officePlot`);
        assert.equal(pointInRect(p.x, p.y, layout.rearSolarRect, 8), false, `${name} clipped rearSolarRect`);
        assert.equal(pointInRect(p.x, p.y, totemObstacle, 6), false, `${name} clipped totem`);
        for (const plot of layout.facilityPlots) {
          assert.equal(pointInRect(p.x, p.y, plot.bounds, 8), false, `${name} clipped facility ${plot.id}`);
        }
        for (const rplot of layout.rearFacilityPlots) {
          assert.equal(pointInRect(p.x, p.y, rplot.bounds, 8), false, `${name} clipped rear ${rplot.id}`);
        }
        for (const hplot of layout.hospitalityPlots) {
          if (ownHospitalityId && hplot.id === ownHospitalityId) continue;
          assert.equal(pointInRect(p.x, p.y, hplot.bounds, 8), false, `${name} clipped hospitality ${hplot.id}`);
        }
        for (const bay of layout.pumpBays) {
          assert.equal(pointInRect(p.x, p.y, bay.pumpBounds, 8), false, `${name} clipped pump ${bay.index}`);
        }
        if (layout.tirBay) {
          assert.equal(pointInRect(p.x, p.y, layout.tirBay.bounds, 8), false, `${name} clipped tirBay`);
        }
        for (const pocket of layout.parkingPockets) {
          assert.equal(pointInRect(p.x, p.y, pocket, 4), false, `${name} clipped parking pocket`);
        }
        for (const tree of layout.landscapingTrees) {
          assert.ok(
            Math.hypot(p.x - tree.x, p.y - tree.y) >= 12,
            `${name} clipped tree at (${tree.x}, ${tree.y})`
          );
        }
      }
    }

    // Verify supply truck entry stops cleanly at supplyTruckStopPos and never crosses canopyRect
    const supplyIn = getSupplyTruckEntryPathForLayout(layout);
    const supplyInEnd = samplePathAtDistance(supplyIn, supplyIn.totalLength);
    assert.ok(
      Math.hypot(
        supplyInEnd.x - layout.supplyTruckStopPos.x,
        supplyInEnd.y - layout.supplyTruckStopPos.y
      ) < 0.5,
      `Tier ${tier}: supply truck entry must end at supplyTruckStopPos`
    );
    for (let i = 0; i <= 120; i++) {
      const p = samplePathAtDistance(supplyIn, (supplyIn.totalLength * i) / 120);
      assert.equal(
        pointInRect(p.x, p.y, layout.canopyRect, 6),
        false,
        `Tier ${tier}: supply truck entry must not cross canopyRect`
      );
    }
    const supplyOut = getSupplyTruckExitPathForLayout(layout);
    const supplyOutEnd = samplePathAtDistance(supplyOut, supplyOut.totalLength);
    assert.ok(supplyOutEnd.x > layout.worldW, `Tier ${tier}: supply truck exit must exit right`);
  }
});

test('v22.0 12 Decorations, 14 Slots, zone gating, star bonus cap (0.90), removeDecoration & God Mode bypass', () => {
  // 12 Decoration definitions & 14 Slot definitions (6 forecourt, 4 rearLand, 4 plaza)
  assert.equal(DECORATION_IDS.length, 12);
  assert.equal(DECOR_SLOT_IDS.length, 14);
  const emojiRegex = /\p{Extended_Pictographic}/u;
  for (const id of DECORATION_IDS) {
    const def = DECORATION_DEFS[id];
    assert.ok(def, `Missing decoration def for ${id}`);
    assert.ok(def.cost >= 6_500 && def.cost <= 55_000);
    assert.ok(def.starBonus >= 0.03 && def.starBonus <= 0.12);
    assert.equal(emojiRegex.test(def.name), false);
    assert.equal(emojiRegex.test(def.description), false);
  }
  assert.equal(DECORATION_DEFS.flower_bed.cost, 6_500);
  assert.equal(DECORATION_DEFS.flower_bed.starBonus, 0.03);
  assert.equal(DECORATION_DEFS.flower_bed.hasNightGlow, false);
  assert.equal(DECORATION_DEFS.stone_fountain.cost, 18_000);
  assert.equal(DECORATION_DEFS.stone_fountain.starBonus, 0.06);
  assert.equal(DECORATION_DEFS.stone_fountain.hasNightGlow, true);
  assert.equal(DECORATION_DEFS.horse_statue.cost, 55_000);
  assert.equal(DECORATION_DEFS.horse_statue.starBonus, 0.12);
  assert.equal(DECORATION_DEFS.horse_statue.hasNightGlow, true);

  const forecourtSlots = DECOR_SLOT_IDS.filter((id) => DECOR_SLOT_DEFS[id].zone === 'forecourt');
  const rearSlots = DECOR_SLOT_IDS.filter((id) => DECOR_SLOT_DEFS[id].zone === 'rearLand');
  const plazaSlots = DECOR_SLOT_IDS.filter((id) => DECOR_SLOT_DEFS[id].zone === 'plaza');
  assert.equal(forecourtSlots.length, 6);
  assert.equal(rearSlots.length, 4);
  assert.equal(plazaSlots.length, 4);
  for (const sid of DECOR_SLOT_IDS) {
    assert.equal(emojiRegex.test(DECOR_SLOT_DEFS[sid].label), false);
  }

  const rt = createRuntimeState(createInitialSaveData('Dekor v22'), true);
  rt.started = true;
  rt.starRating = 3.5;
  rt.cash = 100_000;

  // Zone gating: forecourt unlocked initially; rearLand & plaza locked
  assert.equal(isDecorSlotUnlocked(rt, 'forecourt_sw_1'), true);
  assert.equal(isDecorSlotUnlocked(rt, 'rear_west_1'), false);
  assert.equal(isDecorSlotUnlocked(rt, 'plaza_west'), false);

  const lockedRear = buyOrPlaceDecoration(rt, 'rear_west_1', 'flower_bed');
  assert.equal(lockedRear.ok, false);
  const lockedPlaza = buyOrPlaceDecoration(rt, 'plaza_west', 'flower_bed');
  assert.equal(lockedPlaza.ok, false);

  // Buying & placing into forecourt slot deducts cash, records ownedDecorations, lifts effective star rating
  const ratingBefore = getEffectiveStarRating(rt);
  const cashBefore = rt.cash;
  const firstPlace = buyOrPlaceDecoration(rt, 'forecourt_sw_1', 'stone_fountain');
  assert.equal(firstPlace.ok, true);
  assert.equal(firstPlace.cost, 18_000);
  assert.equal(firstPlace.alreadyOwned, false);
  assert.equal(rt.cash, cashBefore - 18_000);
  assert.equal(rt.decorations.forecourt_sw_1, 'stone_fountain');
  assert.ok(rt.ownedDecorations.includes('stone_fountain'));
  assert.equal(getDecorationStarBonus(rt), 0.06);
  assert.equal(getEffectiveStarRating(rt), Math.round((ratingBefore + 0.06) * 100) / 100);

  // Placing same item into the exact same slot is rejected cleanly with 0 cost
  const dupSameSlot = buyOrPlaceDecoration(rt, 'forecourt_sw_1', 'stone_fountain');
  assert.equal(dupSameSlot.ok, false);
  assert.equal(dupSameSlot.cost, 0);

  // Placing already-owned item into another slot marks alreadyOwned=true and charges cost
  const secondPlace = buyOrPlaceDecoration(rt, 'forecourt_se_1', 'stone_fountain');
  assert.equal(secondPlace.ok, true);
  assert.equal(secondPlace.alreadyOwned, true);
  assert.equal(secondPlace.cost, 18_000);
  assert.equal(getDecorationStarBonus(rt), 0.12);

  // Insufficient cash blocks placement
  rt.cash = 1_000;
  const broke = buyOrPlaceDecoration(rt, 'forecourt_mid_w', 'horse_statue');
  assert.equal(broke.ok, false);
  assert.equal(rt.decorations.forecourt_mid_w, undefined);

  // removeDecoration clears slot & updates star bonus
  assert.equal(removeDecoration(rt, 'forecourt_se_1'), true);
  assert.equal(removeDecoration(rt, 'forecourt_se_1'), false);
  assert.equal(getDecorationStarBonus(rt), 0.06);

  // Unlock rearLand & eastWing and verify star bonus cap at 0.90 across all 14 slots
  rt.rearLandUnlocked = true;
  rt.eastWingUnlocked = true;
  assert.equal(isDecorSlotUnlocked(rt, 'rear_west_1'), true);
  assert.equal(isDecorSlotUnlocked(rt, 'plaza_west'), true);
  rt.cash = 2_000_000;
  for (const sid of DECOR_SLOT_IDS) {
    buyOrPlaceDecoration(rt, sid, 'horse_statue');
  }
  assert.equal(getDecorationStarBonus(rt), 0.9);
  assert.equal(getEffectiveStarRating(rt), 4.4); // 3.5 + 0.90

  // God Mode bypasses zone locks and charges 0 cash
  const godRt = createRuntimeState(createInitialSaveData('God Decor'), true);
  godRt.cash = 0;
  godRt.rearLandUnlocked = false;
  godRt.eastWingUnlocked = false;
  godRt.settings.godMode = true;
  assert.equal(isDecorSlotUnlocked(godRt, 'rear_west_1'), true);
  assert.equal(isDecorSlotUnlocked(godRt, 'plaza_east'), true);
  const godRes = buyOrPlaceDecoration(godRt, 'plaza_east', 'clock_tower');
  assert.equal(godRes.ok, true);
  assert.equal(godRes.cost, 0);
  assert.equal(godRt.cash, 0);
  assert.equal(godRt.decorations.plaza_east, 'clock_tower');
});

test('v22.0 Festival Themes, Plates, Happy Reactions, EventBus & POT6 save round-trip/backward compatibility', () => {
  // Festival themes, plates, and happy reactions config integrity (zero emojis)
  const emojiRegex = /\p{Extended_Pictographic}/u;
  assert.equal(FESTIVAL_THEME_IDS.length, 5);
  assert.equal(FESTIVAL_THEMES.length, 5);
  for (const theme of FESTIVAL_THEMES) {
    assert.equal(emojiRegex.test(theme.label), false);
    assert.equal(emojiRegex.test(theme.desc), false);
  }
  assert.equal(TURKISH_CITY_PLATES.length, 12);
  assert.ok(TURKISH_CITY_PLATES.includes('34 İST'));
  assert.ok(TURKISH_CITY_PLATES.includes('06 ANK'));
  assert.equal(HAPPY_REACTION_TEXTS.length, 6);
  for (const txt of [...TURKISH_CITY_PLATES, ...HAPPY_REACTION_TEXTS]) {
    assert.equal(emojiRegex.test(txt), false);
  }

  // getActiveFestivalTheme auto resolution across all 4 seasons + manual overrides
  const rt = createRuntimeState(createInitialSaveData('Festival v22'), true);
  assert.equal(rt.settings.festivalTheme, 'auto');
  // dayCount 0 -> spring
  rt.dayCount = 0;
  assert.equal(getCurrentSeason(rt).id, 'spring');
  assert.equal(getActiveFestivalTheme(rt), 'spring_fest');
  // dayCount 2 -> summer
  rt.dayCount = 2;
  assert.equal(getCurrentSeason(rt).id, 'summer');
  assert.equal(getActiveFestivalTheme(rt), 'none');
  // dayCount 4 -> autumn
  rt.dayCount = 4;
  assert.equal(getCurrentSeason(rt).id, 'autumn');
  assert.equal(getActiveFestivalTheme(rt), 'none');
  // dayCount 6 -> winter
  rt.dayCount = 6;
  assert.equal(getCurrentSeason(rt).id, 'winter');
  assert.equal(getActiveFestivalTheme(rt), 'new_year');

  // Manual overrides
  rt.settings.festivalTheme = 'republic_fest';
  assert.equal(getActiveFestivalTheme(rt), 'republic_fest');
  rt.settings.festivalTheme = 'none';
  assert.equal(getActiveFestivalTheme(rt), 'none');
  rt.settings.festivalTheme = 'new_year';
  rt.dayCount = 2; // summer
  assert.equal(getActiveFestivalTheme(rt), 'new_year');

  // EventBus v22.0 events
  const bus = new EventBus();
  const seen: string[] = [];
  bus.on('decor:changed', (p) => seen.push(`decor:${p.slotId ?? 'all'}:${p.decorId ?? 'none'}`));
  bus.on('festival:changed', (p) => seen.push(`fest:${p.theme}`));
  bus.on('scene:focusUpgrade', (p) => seen.push(`focus:${p.openDecorSlot ?? 'none'}`));
  bus.emit('decor:changed', { slotId: 'forecourt_sw_1', decorId: 'stone_fountain' });
  bus.emit('festival:changed', { theme: 'republic_fest' });
  bus.emit('scene:focusUpgrade', { tab: 'facilities', selector: '#decor', openDecorSlot: 'plaza_west' });
  assert.deepEqual(seen, [
    'decor:forecourt_sw_1:stone_fountain',
    'fest:republic_fest',
    'focus:plaza_west',
  ]);

  // POT6 save & storage round-trip for decorations, ownedDecorations, and festivalTheme
  rt.cash = 300_000;
  rt.rearLandUnlocked = true;
  buyOrPlaceDecoration(rt, 'forecourt_sw_1', 'koi_pond');
  buyOrPlaceDecoration(rt, 'rear_west_1', 'gazebo_pergola');
  rt.settings.festivalTheme = 'republic_fest';

  const storage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(rt), storage), true);
  const loaded = loadGameSafe(storage);
  assert.equal(loaded.found, true);
  assert.deepEqual(loaded.data.decorations, {
    forecourt_sw_1: 'koi_pond',
    rear_west_1: 'gazebo_pergola',
  });
  assert.ok(loaded.data.ownedDecorations?.includes('koi_pond'));
  assert.ok(loaded.data.ownedDecorations?.includes('gazebo_pergola'));
  assert.equal(loaded.data.settings.festivalTheme, 'republic_fest');

  const pot6 = exportSaveCode(extractSaveData(rt));
  const imported = importSaveCode(pot6);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.deepEqual(imported.data.decorations, {
      forecourt_sw_1: 'koi_pond',
      rear_west_1: 'gazebo_pergola',
    });
    assert.equal(imported.data.settings.festivalTheme, 'republic_fest');
  }

  // Backward compatibility: pre-v22 save missing decorations, ownedDecorations & festivalTheme (or invalid value)
  const preV22 = JSON.parse(JSON.stringify(createInitialSaveData('Pre-v22'))) as Record<string, unknown>;
  delete preV22.decorations;
  delete preV22.ownedDecorations;
  (preV22.settings as Record<string, unknown>).festivalTheme = 'invalid_theme';
  const importedPre = importSaveCode(makeEnvelope(preV22));
  assert.equal(importedPre.ok, true);
  if (importedPre.ok) {
    assert.deepEqual(importedPre.data.decorations, {});
    assert.deepEqual(importedPre.data.ownedDecorations, []);
    assert.equal(importedPre.data.settings.festivalTheme, 'auto');
  }
});

test('v22.0 14 decorSlots & 2 wayfindingSigns layout bounds, separation & obstacle clearance across all 4 tiers', () => {
  const tiers: StationExpansionTier[] = [1, 2, 3, 4];

  for (const tier of tiers) {
    const layout = getStationLayout(tier);

    // Exactly 14 decorSlots matching DECOR_SLOT_IDS and 2 wayfindingSigns (entrance + plaza)
    assert.equal(layout.decorSlots.length, 14, `Tier ${tier}: expected 14 decorSlots`);
    assert.deepEqual(
      layout.decorSlots.map((s) => s.id),
      [...DECOR_SLOT_IDS],
      `Tier ${tier}: decorSlots IDs must match DECOR_SLOT_IDS`
    );
    assert.equal(layout.wayfindingSigns.length, 2, `Tier ${tier}: expected 2 wayfindingSigns`);
    assert.deepEqual(
      layout.wayfindingSigns.map((s) => s.kind),
      ['entrance', 'plaza'],
      `Tier ${tier}: wayfindingSigns must contain entrance and plaza`
    );

    const totemBox = { x: layout.totemPos.x - 44, y: layout.totemPos.y - 36, w: 88, h: 72 };
    const ledBox = { x: layout.ledSignPos.x - 36, y: layout.ledSignPos.y - 18, w: 72, h: 36 };
    const airWaterBox = { x: layout.airWaterPos.x - 16, y: layout.airWaterPos.y - 16, w: 32, h: 32 };

    // Verify bounds, pairwise separation (>= 24px), and obstacle clearance for all 14 decorSlots
    for (let i = 0; i < layout.decorSlots.length; i++) {
      const slot = layout.decorSlots[i];
      assert.ok(slot.x > 0 && slot.x < layout.worldW, `Tier ${tier} slot ${slot.id} x out of worldW`);
      assert.ok(slot.y < layout.highwayTopY, `Tier ${tier} slot ${slot.id} encroaches highway`);

      if (slot.zone === 'forecourt') {
        assert.ok(
          slot.y > 0 && slot.y < layout.highwayTopY,
          `Tier ${tier} forecourt slot ${slot.id} must lie inside 0..highwayTopY`
        );
      } else if (slot.zone === 'rearLand') {
        assert.equal(
          pointInRect(slot.x, slot.y, layout.rearLandRect, 0),
          true,
          `Tier ${tier} rear slot ${slot.id} must lie inside rearLandRect`
        );
      } else {
        assert.equal(
          pointInRect(slot.x, slot.y, layout.plazaRect, 0),
          true,
          `Tier ${tier} plaza slot ${slot.id} must lie inside plazaRect`
        );
      }

      // Must NOT sit inside canopyRect, pumpBays, tirBay, buildings, pockets, or signage
      assert.equal(pointInRect(slot.x, slot.y, layout.canopyRect, 0), false, `Tier ${tier} ${slot.id} inside canopyRect`);
      assert.equal(pointInRect(slot.x, slot.y, layout.officePlot.bounds, 0), false, `Tier ${tier} ${slot.id} inside officePlot`);
      assert.equal(pointInRect(slot.x, slot.y, layout.rearSolarRect, 0), false, `Tier ${tier} ${slot.id} inside rearSolarRect`);
      assert.equal(pointInRect(slot.x, slot.y, totemBox, 0), false, `Tier ${tier} ${slot.id} inside totem`);
      assert.equal(pointInRect(slot.x, slot.y, ledBox, 0), false, `Tier ${tier} ${slot.id} inside ledSign`);
      assert.equal(pointInRect(slot.x, slot.y, airWaterBox, 0), false, `Tier ${tier} ${slot.id} inside airWater`);
      for (const bay of layout.pumpBays) {
        assert.equal(pointInRect(slot.x, slot.y, bay.pumpBounds, 4), false, `Tier ${tier} ${slot.id} inside pump ${bay.index}`);
      }
      if (layout.tirBay) {
        assert.equal(pointInRect(slot.x, slot.y, layout.tirBay.bounds, 4), false, `Tier ${tier} ${slot.id} inside tirBay`);
      }
      for (const plot of layout.facilityPlots) {
        assert.equal(pointInRect(slot.x, slot.y, plot.bounds, 0), false, `Tier ${tier} ${slot.id} inside facility ${plot.id}`);
      }
      for (const rplot of layout.rearFacilityPlots) {
        assert.equal(pointInRect(slot.x, slot.y, rplot.bounds, 0), false, `Tier ${tier} ${slot.id} inside rear ${rplot.id}`);
      }
      for (const hplot of layout.hospitalityPlots) {
        assert.equal(pointInRect(slot.x, slot.y, hplot.bounds, 0), false, `Tier ${tier} ${slot.id} inside hospitality ${hplot.id}`);
      }
      for (const pocket of layout.parkingPockets) {
        assert.equal(pointInRect(slot.x, slot.y, pocket, 0), false, `Tier ${tier} ${slot.id} inside parking pocket`);
      }

      for (let j = i + 1; j < layout.decorSlots.length; j++) {
        const other = layout.decorSlots[j];
        const dist = Math.hypot(slot.x - other.x, slot.y - other.y);
        assert.ok(
          dist >= 24,
          `Tier ${tier}: decorSlots ${slot.id} & ${other.id} too close (${dist.toFixed(1)}px)`
        );
      }
    }

    // Verify wayfindingSigns stay within bounds and clear of major structures
    for (const sign of layout.wayfindingSigns) {
      assert.ok(sign.x > 0 && sign.x < layout.worldW, `Tier ${tier} sign ${sign.kind} x out of bounds`);
      assert.ok(sign.y < layout.highwayTopY, `Tier ${tier} sign ${sign.kind} encroaches highway`);
      assert.equal(pointInRect(sign.x, sign.y, layout.canopyRect, 4), false);
      assert.equal(pointInRect(sign.x, sign.y, totemBox, 4), false);
      for (const rplot of layout.rearFacilityPlots) {
        assert.equal(pointInRect(sign.x, sign.y, rplot.bounds, 4), false);
      }
      for (const hplot of layout.hospitalityPlots) {
        assert.equal(pointInRect(sign.x, sign.y, hplot.bounds, 4), false);
      }
    }
  }
});

test('HiDPI canvas backing size & procedural texture supersampling scale selection + GPU clamping', () => {
  // Headless Node environment safely defaults DPR to 1
  assert.equal(getRenderDpr(), 1);
  assert.equal(MAX_RENDER_DPR, 3);
  assert.equal(MAX_HIDPI_TEXTURE_EDGE, 4096);

  // Desktop 1x, Retina 2x, Mobile 3x, and >3x DPR clamping
  const desktop1x = computeCanvasBackingSize(1280, 720, 1);
  assert.equal(desktop1x.width, 1280);
  assert.equal(desktop1x.height, 720);
  assert.equal(desktop1x.effectiveDpr, 1);

  const retina2x = computeCanvasBackingSize(1440, 900, 2);
  assert.equal(retina2x.width, 2880);
  assert.equal(retina2x.height, 1800);
  assert.equal(retina2x.effectiveDpr, 2);

  const mobile3x = computeCanvasBackingSize(390, 844, 3);
  assert.equal(mobile3x.width, 1170);
  assert.equal(mobile3x.height, 2532);
  assert.equal(mobile3x.effectiveDpr, 3);

  const capped4x = computeCanvasBackingSize(390, 844, 4);
  assert.equal(capped4x.width, 1170);
  assert.equal(capped4x.height, 2532);
  assert.equal(capped4x.effectiveDpr, 3);

  // Huge 4K viewport clamps effectiveDpr so backing buffer never exceeds maxEdge (4096)
  const ultrawide = computeCanvasBackingSize(2560, 1440, 2, 4096);
  assert.ok(ultrawide.width <= 4096 && ultrawide.height <= 4096);
  assert.equal(ultrawide.width, 4096);

  // Power-of-two helper for WebGL1 mipmap compatibility
  assert.equal(nextPowerOfTwo(1), 1);
  assert.equal(nextPowerOfTwo(128), 128);
  assert.equal(nextPowerOfTwo(256), 256);
  assert.equal(nextPowerOfTwo(340 * 2), 1024);
  assert.equal(nextPowerOfTwo(296 * 2), 1024);
  assert.equal(nextPowerOfTwo(2000 * 2), 4096);

  // Small/medium sprites (vehicles, pumps, totems) get 3x on HiDPI (>=2x) and 2x on 1x;
  // exact 128x128 decors get 2x -> exact 256x256 POT with zero wasted padding
  assert.equal(computeHiDpiTextureScale(128, 128, 3), 2);
  assert.equal(computeHiDpiTextureScale(220, 160, 2), 3);
  assert.equal(computeHiDpiTextureScale(116, 68, 3), 3);
  assert.equal(computeHiDpiTextureScale(116, 68, 1), 2);

  // Building facades (340x296, 280x200, 420x140) get 2x supersampling
  assert.equal(computeHiDpiTextureScale(340, 296, 3), 2);
  assert.equal(computeHiDpiTextureScale(280, 200, 2), 2);
  assert.equal(computeHiDpiTextureScale(420, 140, 1), 2);

  // Huge world ground texture (2000x1500) gets 2x (4096 POT) on 4096+ GPUs, and safely drops to 1x on 2048 GPUs
  assert.equal(computeHiDpiTextureScale(2000, 1500, 2, 4096), 2);
  assert.equal(computeHiDpiTextureScale(2000, 1500, 2, 2048), 1);

  // Explicit maxScale override is honored
  assert.equal(computeHiDpiTextureScale(220, 160, 3, 4096, 2), 2);
});

test('v23.0 15 new vehicles (cars, motos, heavy dump trucks), 12 matched NPCs, and 6 uniformed human staff roles', () => {
  // 7 passenger/commercial + 4 motorcycles + 4 heavy excavation/emergency trucks = 15 unique keys
  assert.equal(V23_CAR_KEYS.length, 7);
  assert.equal(V23_MOTO_KEYS.length, 4);
  assert.equal(V23_HEAVY_KEYS.length, 4);
  assert.equal(V23_ALL_VEHICLE_KEYS.length, 15);
  assert.equal(new Set(V23_ALL_VEHICLE_KEYS).size, 15);

  for (const k of V23_MOTO_KEYS) {
    assert.equal(isV23MotoKey(k), true);
    assert.equal(isV23HeavyKey(k), false);
  }
  for (const k of V23_HEAVY_KEYS) {
    assert.equal(isV23HeavyKey(k), true);
    assert.equal(isV23MotoKey(k), false);
  }
  assert.equal(isV23MotoKey('car_sedan_0'), false);
  assert.equal(isV23HeavyKey('veh_pickup'), false);

  // 12 distinct human NPCs
  assert.equal(PEDESTRIAN_COUNT, 12);
  assert.equal(PEDESTRIAN_KEYS.length, 12);
  assert.equal(new Set(PEDESTRIAN_KEYS).size, 12);

  // Vehicle-to-NPC matching
  assert.equal(pickPedestrianKeyForVehicle('heavy_dump_truck', 'truck', 0.2), 'pedestrian_4');
  assert.equal(pickPedestrianKeyForVehicle('heavy_concrete_mixer', 'truck', 0.5), 'pedestrian_4');
  assert.equal(pickPedestrianKeyForVehicle('moto_cruiser', 'sedan', 0.5), 'pedestrian_5');
  assert.equal(pickPedestrianKeyForVehicle('moto_scooter', 'courier', 0.5), 'pedestrian_8');
  assert.equal(pickPedestrianKeyForVehicle('veh_limousine', 'vip', 0.2), 'pedestrian_6');
  assert.equal(pickPedestrianKeyForVehicle(undefined, 'helicopter', 0.8), 'pedestrian_7');
  assert.equal(pickPedestrianKeyForVehicle('veh_camper', 'minibus', 0.2), 'pedestrian_3');

  // Balanced fallback covers all 12 pedestrian keys
  const seen = new Set<string>();
  for (let i = 0; i < 12; i++) {
    seen.add(pickPedestrianKeyForVehicle(undefined, undefined, (i + 0.5) / 12));
  }
  assert.equal(seen.size, 12);

  // 6 uniformed staff roles with human variations and Sv.4+ senior variants
  assert.equal(STAFF_ROLE_VARIANT_COUNTS.attendant, 3);
  assert.equal(STAFF_ROLE_VARIANT_COUNTS.technician, 2);
  assert.equal(STAFF_ROLE_VARIANT_COUNTS.security, 2);
  assert.equal(STAFF_ROLE_VARIANT_COUNTS.detailer, 2);
  assert.equal(STAFF_ROLE_VARIANT_COUNTS.barista, 2);
  assert.equal(STAFF_ROLE_VARIANT_COUNTS.warehouseClerk, 2);

  assert.equal(getStaffTextureKey('attendant', 0, 1), 'staff_attendant_0');
  assert.equal(getStaffTextureKey('attendant', 2, 3), 'staff_attendant_2');
  assert.equal(getStaffTextureKey('attendant', 3, 4), 'staff_attendant_senior_0');
  assert.equal(getStaffTextureKey('technician', 1, 2), 'staff_technician_1');
  assert.equal(getStaffTextureKey('technician', 0, 5), 'staff_technician_senior_0');
  assert.equal(getStaffTextureKey('security', 0, 1), 'staff_security_0');
  assert.equal(getStaffTextureKey('security', 1, 4), 'staff_security_senior_1');
  assert.equal(getStaffTextureKey('detailer', 0, 1), 'staff_detailer_0');
  assert.equal(getStaffTextureKey('barista', 1, 4), 'staff_barista_senior_1');
  assert.equal(getStaffTextureKey('warehouseClerk', 0, 1), 'staff_warehouse_0');
  assert.equal(getStaffTextureKey('warehouseClerk', 1, 5), 'staff_warehouse_senior_1');
});

test('Paket 9E.7-A Auto-Supply: bulk quote excludes unowned/pending, falls back to lowest affordable critical facility, never creates double/negative orders', () => {
  const s = createRuntimeState(createInitialSaveData('Oto Tedarik 9E7A'), true);
  s.started = true;
  s.staff.warehouseClerk = 1; // 6% discount
  s.facilities.market = 1;
  s.facilities.highwayCafe = 1;
  s.eastWingUnlocked = false;
  s.hospitality.diner = 0;

  // Unowned/locked diner has critically low stock (5%), must NEVER inflate 'all' quote or be ordered.
  s.supplies.marketStock = 10;
  s.supplies.cafeStock = 20;
  s.supplies.dinerStock = 5;

  assert.equal(isSupplyFacilityUnlocked(s, 'marketStock'), true);
  assert.equal(isSupplyFacilityUnlocked(s, 'cafeStock'), true);
  assert.equal(isSupplyFacilityUnlocked(s, 'dinerStock'), false);

  const marketQuote = getSupplyOrderQuote(s, 'marketStock');
  const cafeQuote = getSupplyOrderQuote(s, 'cafeStock');
  const allQuote = getSupplyOrderQuote(s, 'all');
  assert.equal(allQuote.deliveries.dinerStock, undefined, 'unowned diner must not appear in bulk quote');
  assert.ok(allQuote.cost <= marketQuote.cost + cafeQuote.cost + 1, 'unowned diner must not inflate bulk quote');

  // 1) Cash covers bulk 'all' -> picks 'all'
  s.cash = allQuote.cost + 20;
  assert.equal(selectAutoSupplyOrder(s), 'all');
  assert.equal(shouldAutoOrderSupply(s), 'all');

  // 2) Cash below bulk 'all' but covers lowest-stock critical facility (marketStock at 10%) -> falls back to marketStock
  s.cash = marketQuote.cost;
  assert.ok(s.cash < allQuote.cost);
  assert.equal(selectAutoSupplyOrder(s), 'marketStock');
  assert.equal(shouldAutoOrderSupply(s), 'marketStock');

  // 3) If lowest-stock facility is more expensive than cash, falls back to next affordable critical facility
  s.supplies.marketStock = 20; // missing 80 -> cheaper
  s.supplies.cafeStock = 5; // missing 95 -> more expensive (cafe base 560 > market 480)
  const cheaperMarket = getSupplyOrderQuote(s, 'marketStock');
  const pricierCafe = getSupplyOrderQuote(s, 'cafeStock');
  assert.ok(cheaperMarket.cost < pricierCafe.cost);
  s.cash = cheaperMarket.cost;
  assert.equal(selectAutoSupplyOrder(s), 'marketStock', 'should pick next affordable critical facility in ascending stock order');

  // 4) Cash covers neither critical facility -> returns null (no order, no negative cash, re-evaluates once cash grows)
  s.cash = Math.max(0, cheaperMarket.cost - 10);
  assert.equal(selectAutoSupplyOrder(s), null);
  assert.equal(shouldAutoOrderSupply(s), null);
  s.cash = cheaperMarket.cost;
  assert.equal(selectAutoSupplyOrder(s), 'marketStock');

  // 5) Pending/prepaid delivery excludes that facility from critical & bulk quote
  s.cash = 5000;
  s.supplies.marketStock = 10;
  s.supplies.cafeStock = 12;
  s.prepaidSupplies = { marketStock: 90 };
  const quoteWithPrepaid = getSupplyOrderQuote(s, 'all');
  assert.equal(quoteWithPrepaid.deliveries.marketStock, undefined);
  assert.equal(selectAutoSupplyOrder(s), 'cafeStock');
  s.prepaidSupplies = undefined;

  // 6) Active truck / truckBusy / God Mode / no warehouseClerk blocks auto order
  s.supplyTruckActive = true;
  assert.equal(selectAutoSupplyOrder(s), null);
  s.supplyTruckActive = false;
  assert.equal(selectAutoSupplyOrder(s, { truckBusy: true }), null);
  s.settings.godMode = true;
  assert.equal(selectAutoSupplyOrder(s), null);
  s.settings.godMode = false;
  s.staff.warehouseClerk = 0;
  assert.equal(selectAutoSupplyOrder(s), null);

  // 7) EventBus.hasListeners prevents blind dispatch without listener
  const bus = new EventBus();
  assert.equal(bus.hasListeners('supply:dispatch'), false);
  const off = bus.on('supply:dispatch', () => {});
  assert.equal(bus.hasListeners('supply:dispatch'), true);
  off();
  assert.equal(bus.hasListeners('supply:dispatch'), false);
});

test('Paket 9E.7-A expandToNextBranch cleans all transient branch state while preserving persistent player progress', () => {
  const s = createRuntimeState(createInitialSaveData('Sube Gecis 9E7A'), true);
  s.started = true;
  addCash(s, 20_000);
  s.claimedAchievements = ['first_car', 'branch_goal'];
  s.settings.quality = 'balanced';
  s.ownedDecorations = ['stone_fountain'];
  s.unlockedBrandColors = ['crimson', 'cobalt'];
  s.loyalty.tier = 2;
  s.loyalty.members = 45;

  // Dirty transient branch state
  s.prepaidFuel = { benzin: 200, dizel: 150 };
  s.prepaidSupplies = { marketStock: 80, cafeStock: 60 };
  s.recentRevenueBucket = 4200;
  s.currentIncomePerSec = 980;
  s.stats.incomeHistory = [900, 950, 1000, 1100, 1200];
  s.tankerActive = true;
  s.tankerStage = 'refilling';
  s.tankerFuelTarget = 'dizel';
  s.supplyTruckActive = true;
  s.pendingDecision = {
    id: 'tour_bus_deal',
    title: 'Tur Otobüsü',
    description: 'Test',
    remainingSec: 25,
    durationSec: 30,
    options: [],
  };
  s.staff.attendant = 3;
  syncStaffRosterWithCounts(s);
  s.staffOps.shiftMode = 'double';
  s.staffOps.fatigue = 74;
  s.staffOps.restingSec = 9;
  s.competitor.adBudgetLevel = 3;
  s.competitor.activeCampaign = {
    id: 'weekend_discount',
    title: 'Kampanya',
    remainingSec: 40,
    durationSec: 60,
    discountMult: 0.9,
    trafficMult: 1.25,
    shareGainPerMin: 5,
  };

  s.architecture = normalizeArchitecture({
    version: 1, style: "aegean", overrides: { board: "classic" },
    presets: [{ name: "Ada", style: "classic" }],
  });
  const totalEarnedBefore = s.stats.totalEarned;
  const res = expandToNextBranch(s);
  assert.equal(s.architecture.style, "aegean");
  assert.deepEqual(s.architecture.overrides, {});
  assert.equal(s.architecture.presets[0].name, "Ada");
  assert.equal(res.ok, true);
  assert.equal(res.newBranchIndex, 1);

  // Transient fields must all be cleanly reset
  assert.equal(s.prepaidFuel, undefined);
  assert.equal(s.prepaidSupplies, undefined);
  assert.equal(s.recentRevenueBucket, 0);
  assert.equal(s.currentIncomePerSec, 0);
  assert.equal(s.tankerActive, false);
  assert.equal(s.tankerStage, 'idle');
  assert.equal(s.tankerFuelTarget, 'all');
  assert.equal(s.supplyTruckActive, false);
  assert.equal(s.pendingDecision, null);
  assert.equal(s.staffOps.shiftMode, 'standard');
  assert.equal(s.staffOps.fatigue, 0);
  assert.equal(s.staffOps.restingSec, 0);
  assert.deepEqual(s.staffRoster, []);
  assert.equal(s.competitor.adBudgetLevel, 0);
  assert.equal(s.competitor.activeCampaign, null);

  // Income sampling right after expansion must NOT resurrect old branch income speed
  recordIncomeSecondSample(s);
  assert.equal(s.currentIncomePerSec, 0);

  // Persistent progress & settings must remain intact
  assert.equal(s.stats.totalEarned, totalEarnedBefore);
  assert.deepEqual(s.claimedAchievements, ['first_car', 'branch_goal']);
  assert.equal(s.settings.quality, 'balanced');
  assert.deepEqual(s.ownedDecorations, ['stone_fountain']);
  assert.deepEqual(s.unlockedBrandColors, ['crimson', 'cobalt']);
  assert.equal(s.loyalty.tier, 2);
  assert.equal(s.loyalty.members, 45);
});

test('Paket 9E.7-A SaveSystem: 11-scenario sanitization, clampFinite null/NaN/Infinity safety, and strict zero preservation (POT6)', () => {
  // 1) Old valid POT6 save round-trip without resetting valid fields
  const validSave = createInitialSaveData('Eski POT6');
  validSave.cash = 12_345;
  validSave.upgrades.pumps = 3;
  validSave.facilities.market = 2;
  const pot6Code = exportSaveCode(validSave);
  assert.ok(pot6Code.startsWith('POT6:'));
  const impValid = importSaveCode(pot6Code);
  assert.equal(impValid.ok, true);
  if (impValid.ok) {
    assert.equal(impValid.data.version, 6);
    assert.equal(impValid.data.cash, 12_345);
    assert.equal(impValid.data.upgrades.pumps, 3);
    assert.equal(impValid.data.facilities.market, 2);
  }

  // 2) Missing fields in old POT6 save hydrate cleanly without throwing
  const minimalPot6 = exportSaveCode({
    version: 6,
    stationName: 'Eksik Alanli',
    cash: 777,
  } as any);
  const impMinimal = importSaveCode(minimalPot6);
  assert.equal(impMinimal.ok, true);
  if (impMinimal.ok) {
    assert.equal(impMinimal.data.stationName, 'Eksik Alanli');
    assert.equal(impMinimal.data.cash, 777);
    assert.equal(impMinimal.data.upgrades.pumps, 1);
    assert.deepEqual(impMinimal.data.supplies, { marketStock: 100, cafeStock: 100, dinerStock: 100 });
    // 8) Missing layout3d loads cleanly as undefined
    assert.equal(impMinimal.data.layout3d, undefined);
  }

  // 3) null / undefined / boolean / blank string / object values fall back to defaults instead of coercing to 0
  const nullishPayload: any = createInitialSaveData('Null Koruma');
  nullishPayload.cash = null;
  nullishPayload.fuels = { benzin: null, dizel: undefined, lpg: '' };
  nullishPayload.supplies = { marketStock: null, cafeStock: false, dinerStock: '   ' };
  nullishPayload.starRating = true;
  nullishPayload.dayTimeHours = null;
  nullishPayload.upgrades.pumps = null;
  const impNullish = importSaveCode(exportSaveCode(nullishPayload));
  assert.equal(impNullish.ok, true);
  if (impNullish.ok) {
    const def = createInitialSaveData();
    assert.equal(impNullish.data.cash, def.cash, 'null cash must fall back to default, not 0');
    assert.equal(impNullish.data.fuels.benzin, def.fuels.benzin);
    assert.equal(impNullish.data.fuels.dizel, def.fuels.dizel);
    assert.equal(impNullish.data.fuels.lpg, def.fuels.lpg);
    assert.equal(impNullish.data.supplies.marketStock, 100);
    assert.equal(impNullish.data.supplies.cafeStock, 100);
    assert.equal(impNullish.data.supplies.dinerStock, 100);
    assert.equal(impNullish.data.starRating, def.starRating);
    assert.equal(impNullish.data.dayTimeHours, def.dayTimeHours);
    assert.equal(impNullish.data.upgrades.pumps, 1);
  }

  // Strict zero preservation: valid 0 values must NEVER be replaced with defaults
  const zeroState = createRuntimeState(createInitialSaveData('Sifir Koruma'), true);
  zeroState.cash = 0;
  zeroState.fuels = { benzin: 0, dizel: 0, lpg: 0 };
  zeroState.supplies = { marketStock: 0, cafeStock: 0, dinerStock: 0 };
  zeroState.staff.attendant = 1;
  zeroState.staff.cashier = 0;
  zeroState.staffRoster = [
    {
      id: 'staff_attendant_1',
      role: 'attendant',
      name: 'Ali',
      level: 1,
      xp: 0,
      energy: 0,
      status: 'working',
      shift: 'day',
    },
  ];
  zeroState.dayCount = 0;
  const zeroStorage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(zeroState), zeroStorage), true);
  const zeroLoaded = loadGameSafe(zeroStorage);
  assert.equal(zeroLoaded.found, true);
  assert.equal(zeroLoaded.data.cash, 0, '0 TL cash must stay 0');
  assert.deepEqual(zeroLoaded.data.fuels, { benzin: 0, dizel: 0, lpg: 0 });
  assert.deepEqual(zeroLoaded.data.supplies, { marketStock: 0, cafeStock: 0, dinerStock: 0 });
  assert.equal(zeroLoaded.data.staff.cashier, 0);
  assert.equal(zeroLoaded.data.staffRoster?.[0].energy, 0, '0 staff energy must stay 0 in classic saves');
  assert.equal(zeroLoaded.data.dayCount, 0);

  // 4, 5, 6, 7) NaN/Infinity runtime values, negative stock & invalid capacity, invalid staff energy/duplicate IDs, invalid building levels
  const corruptRt = createRuntimeState(createInitialSaveData('Bozuk Veri'), true);
  corruptRt.cash = Number.NaN;
  corruptRt.upgrades.tankCapacity = -5;
  corruptRt.upgrades.pumps = 99;
  corruptRt.facilities.market = -3;
  corruptRt.facilities.highwayCafe = 99;
  corruptRt.hospitality.diner = 50;
  corruptRt.officeLevel = 99;
  corruptRt.stationExpansion = 99 as any;
  corruptRt.investments.megaReserve = 99;
  corruptRt.rearFacilities.fuelSilo = -4;
  corruptRt.fuels = { benzin: -50, dizel: Number.POSITIVE_INFINITY, lpg: 999_999 };
  corruptRt.supplies = { marketStock: -30, cafeStock: Number.NaN, dinerStock: 250 };
  corruptRt.staff.attendant = 3;
  corruptRt.staffRoster = [
    { id: 'dup_1', role: 'attendant', name: 'Ege', level: 99, xp: -10, energy: -40, status: 'working', shift: 'day' },
    { id: 'dup_1', role: 'attendant', name: 'Kopya', level: 2, xp: 50, energy: 250, status: 'working', shift: 'day' },
    { id: 'ok_2', role: 'attendant', name: 'Can', level: 0, xp: Number.NaN, energy: Number.NaN, status: 'working', shift: 'day' },
  ];

  const sanitized = extractSaveData(corruptRt);
  assert.equal(sanitized.cash, 350);
  assert.equal(sanitized.upgrades.tankCapacity, 0);
  assert.equal(sanitized.upgrades.pumps, 6);
  assert.equal(sanitized.facilities.market, 0);
  assert.equal(sanitized.facilities.highwayCafe, 8);
  assert.equal(sanitized.hospitality.diner, 5);
  assert.equal(sanitized.officeLevel, 5);
  assert.equal(sanitized.stationExpansion, 4);
  assert.equal(sanitized.investments.megaReserve, 4);
  assert.equal(sanitized.rearFacilities.fuelSilo, 0);
  const expectedCap = 300 + 4 * 600; // tankCapacity=0, megaReserve=4, fuelSilo=0
  assert.equal(sanitized.fuels.benzin, 0);
  assert.equal(sanitized.fuels.dizel, 250);
  assert.equal(sanitized.fuels.lpg, expectedCap);
  assert.deepEqual(sanitized.supplies, { marketStock: 0, cafeStock: 100, dinerStock: 100 });
  assert.equal(sanitized.staffRoster.length, 3);
  assert.equal(new Set(sanitized.staffRoster.map((m) => m.id)).size, 3, 'duplicate roster IDs must be eliminated');
  assert.equal(sanitized.staffRoster.find((m) => m.id === 'dup_1')?.energy, 0);
  assert.equal(sanitized.staffRoster.find((m) => m.id === 'dup_1')?.level, 5);
  assert.equal(sanitized.staffRoster.find((m) => m.id === 'ok_2')?.energy, 100);
  assert.equal(sanitized.staffRoster.find((m) => m.id === 'ok_2')?.level, 1);

  // 9) Save & reload mid-delivery: prepaid loads projected safely without mutating live state or leaving ghost trucks
  const deliveryRt = createRuntimeState(createInitialSaveData('Teslimat Kaydi'), true);
  deliveryRt.fuels = { benzin: 120, dizel: 280, lpg: 100 };
  deliveryRt.supplies = { marketStock: 30, cafeStock: 85, dinerStock: 100 };
  deliveryRt.tankerActive = true;
  deliveryRt.supplyTruckActive = true;
  deliveryRt.prepaidFuel = { benzin: 100, dizel: 200 }; // dizel clamps at 300 cap
  deliveryRt.prepaidSupplies = { marketStock: 60, cafeStock: 50 }; // cafeStock clamps at 100
  const tankersBefore = deliveryRt.stats.tankersCalled;
  const delivStorage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(deliveryRt), delivStorage), true);
  // Live runtime state untouched by snapshot projection
  assert.equal(deliveryRt.fuels.benzin, 120);
  assert.equal(deliveryRt.supplies.marketStock, 30);
  const delivLoaded = loadGameSafe(delivStorage);
  assert.equal(delivLoaded.found, true);
  assert.equal(delivLoaded.data.fuels.benzin, 220);
  assert.equal(delivLoaded.data.fuels.dizel, 300);
  assert.equal(delivLoaded.data.supplies.marketStock, 90);
  assert.equal(delivLoaded.data.supplies.cafeStock, 100);
  assert.equal(delivLoaded.data.stats.tankersCalled, tankersBefore + 1);
  const resumedDeliv = createRuntimeState(delivLoaded.data, true);
  assert.equal(resumedDeliv.tankerActive, false);
  assert.equal(resumedDeliv.supplyTruckActive, false);
  assert.equal(resumedDeliv.prepaidFuel, undefined);
  assert.equal(resumedDeliv.prepaidSupplies, undefined);

  // Corrupted prepaidFuel (NaN/negative) must NOT corrupt valid fuels or increment tankersCalled
  deliveryRt.prepaidFuel = { benzin: Number.NaN, dizel: -40 };
  deliveryRt.prepaidSupplies = { marketStock: Number.NaN };
  const badPrepaidSave = extractSaveData(deliveryRt);
  assert.equal(badPrepaidSave.fuels.benzin, 120);
  assert.equal(badPrepaidSave.fuels.dizel, 280);
  assert.equal(badPrepaidSave.supplies.marketStock, 30);
  assert.equal(badPrepaidSave.stats.tankersCalled, tankersBefore);

  // 10) Classic save with fatigue, restingSec, energy and resting member preserves classic fields
  const legacyBreakSave = extractSaveData(createRuntimeState(createInitialSaveData('Mola Kaydi'), true, 'classic'));
  legacyBreakSave.staff.attendant = 1;
  legacyBreakSave.staffOps.fatigue = 64.5;
  legacyBreakSave.staffOps.restingSec = 8.5;
  legacyBreakSave.staffRoster = [
    {
      id: 'staff_attendant_1',
      role: 'attendant',
      name: 'Deniz',
      level: 3,
      xp: 45,
      energy: 32,
      status: 'resting',
      shift: 'day',
    },
  ];
  const breakStorage = makeMemoryStorage();
  assert.equal(saveGameAtomic(legacyBreakSave, breakStorage), true);
  const breakLoaded = loadGameSafe(breakStorage);
  assert.equal(breakLoaded.found, true);
  assert.equal(breakLoaded.data.staffOps.restingSec, 8.5);
  assert.equal(breakLoaded.data.staffOps.fatigue, 64.5);
  assert.equal(breakLoaded.data.staffRoster?.[0].status, 'resting');
  assert.equal(breakLoaded.data.staffRoster?.[0].energy, 32);
  assert.equal(breakLoaded.data.staffRoster?.[0].level, 3);
  assert.equal(breakLoaded.data.staffRoster?.[0].name, 'Deniz');

  // 11) Save & reload with moved/rotated facilities preserves layout3d moves cleanly
  const movedRt = createRuntimeState(createInitialSaveData('Tasinmis Tesis'), true);
  movedRt.facilities.market = 2;
  movedRt.layout3d = {
    current: {
      moves: {
        market: [-18, -10, 1],
        depot: [19, -24, 2],
      },
      paint: { '11,11': 'concrete' },
    },
    templates: [],
  };
  const movedStorage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(movedRt), movedStorage), true);
  const movedLoaded = loadGameSafe(movedStorage);
  assert.equal(movedLoaded.found, true);
  assert.deepEqual(movedLoaded.data.layout3d?.current.moves.market, [-18, -10, 1]);
  assert.deepEqual(movedLoaded.data.layout3d?.current.moves.depot, [19, -24, 2]);
  assert.equal(movedLoaded.data.layout3d?.current.paint['11,11'], 'concrete');
});

test('Paket 9E.7-A Finance & Economy consistency: solar/staff passive parity, zero double-count, day wrap isolation, gameSpeed & paused guard', () => {
  // 1) getFinanceSummary reflects cashier, barista (with training & efficiency), solarRoof, and solarFarm identically to getPassiveIncomePerSec * 60
  const base = createRuntimeState(createInitialSaveData('Finans 9E7A'), true);
  base.started = true;
  const f0 = getFinanceSummary(base);
  assert.equal(f0.shopIncomePerMin, 0);

  base.upgrades.solarRoof = 2;
  base.investments.solarFarm = 1;
  base.staff.cashier = 2;
  base.staff.barista = 1;
  base.staffOps.training.cashier = 2;
  base.staffOps.training.barista = 1;
  const expectedPassivePerMin = Math.round(getPassiveIncomePerSec(base) * 60);
  const f1 = getFinanceSummary(base);
  assert.equal(f1.shopIncomePerMin, expectedPassivePerMin, 'shopIncomePerMin must match exact staff+solar passive income without double-counting');
  assert.equal(
    f1.grossIncomePerMin,
    f1.fuelIncomePerMin + f1.shopIncomePerMin + f1.parkingIncomePerMin + f1.rearIncomePerMin + f1.hospitalityIncomePerMin
  );

  // Branch multiplier scales both getPassiveIncomePerSec and getFinanceSummary consistently
  base.branchIndex = 2;
  const fBranch = getFinanceSummary(base);
  assert.equal(fBranch.shopIncomePerMin, Math.round(getPassiveIncomePerSec(base) * 60));
  assert.ok(fBranch.shopIncomePerMin > f1.shopIncomePerMin);

  // 2) Unstarted / paused game must NOT advance dayCount, season, weatherTimerSec, cash, or playTimeSec
  const paused = createRuntimeState(createInitialSaveData('Duraklatilmis'), true);
  paused.started = false;
  paused.dayCount = 1;
  paused.dayTimeHours = 23.99;
  paused.settings.timeLock = 'auto';
  paused.weatherTimerSec = 0.05;
  paused.upgrades.solarRoof = 3;
  const cashBeforePause = paused.cash;
  const evPaused = stepEconomy(paused, 0.25, () => 0.1);
  assert.equal(paused.dayCount, 1, 'unstarted game must not advance dayCount');
  assert.equal(paused.dayTimeHours, 23.99, 'unstarted game must not advance dayTimeHours');
  assert.equal(evPaused.seasonChanged, null);
  assert.equal(evPaused.dailyReportGenerated, null);
  assert.equal(paused.cash, cashBeforePause);
  assert.equal(paused.stats.playTimeSec, 0);

  // 3) gameSpeed (1x vs 1.5x) scales passive income and staff wages accurately with zero double-deduction
  const makeSpeedState = (speed: 1 | 1.5) => {
    const st = createRuntimeState(createInitialSaveData('Hiz Test'), true);
    st.started = true;
    st.cash = 10_000;
    st.upgrades.solarRoof = 3; // passive income
    st.staff.attendant = 2;
    st.staffOps.shiftMode = 'extended'; // has wagePerSec > 0
    st.settings.gameSpeed = speed;
    return st;
  };
  const s1 = makeSpeedState(1);
  const s15 = makeSpeedState(1.5);
  const passive1 = getPassiveIncomePerSec(s1);
  stepEconomy(s1, 0.2, () => 0.9);
  stepEconomy(s15, 0.2, () => 0.9);
  const rev1 = s1.dailyTracker.revenueTotal;
  const rev15 = s15.dailyTracker.revenueTotal;
  const exp1 = s1.dailyTracker.expenseTotal;
  const exp15 = s15.dailyTracker.expenseTotal;
  assert.ok(Math.abs(rev1 - passive1 * 0.2) < 1e-6);
  assert.ok(Math.abs(rev15 - rev1 * 1.5) < 1e-6, '1.5x speed should scale passive revenue by 1.5x');
  assert.ok(exp1 > 0 && Math.abs(exp15 - exp1 * 1.5) < 1e-6, '1.5x speed should scale shift wage by 1.5x once');

  // 4) Day wrap finalizes Z-Report and resets dailyTracker cleanly (no carry-over from previous day)
  const dayRt = createRuntimeState(createInitialSaveData('Gun Degisimi'), true);
  dayRt.started = true;
  dayRt.dayCount = 0;
  dayRt.dayTimeHours = 23.99;
  dayRt.settings.timeLock = 'auto';
  dayRt.upgrades.solarRoof = 2;
  addCash(dayRt, 5000);
  spendCash(dayRt, 1000);
  const wrapEv = stepEconomy(dayRt, 0.25, () => 0.9);
  assert.ok(wrapEv.dailyReportGenerated);
  assert.equal(wrapEv.dailyReportGenerated.revenueTotal, 5000);
  assert.equal(wrapEv.dailyReportGenerated.expenseTotal, 1000);
  assert.equal(wrapEv.dailyReportGenerated.netProfit, 4000);
  // New day's dailyTracker must contain ONLY the new day's tick passive income, NOT old 5000/1000
  assert.ok(dayRt.dailyTracker.revenueTotal < 100, 'previous day revenue must not carry over after midnight wrap');
  assert.equal(dayRt.dailyTracker.expenseTotal, 0, 'previous day expense must not carry over after midnight wrap');

  // 5) God Mode heavyTruckBay investment unlocks bay consistently in isHeavyTruckBayUnlocked & getFinanceSummary
  const gm = createRuntimeState(createInitialSaveData('GM TIR'), true);
  gm.started = true;
  gm.settings.godMode = true;
  gm.stationExpansion = 1;
  assert.equal(buyInvestmentUpgrade(gm, 'heavyTruckBay').ok, true);
  assert.equal(isHeavyTruckBayUnlocked(gm), true);
});

test('Paket 9E.7-B (v1.2) Legacy resting/fatigue fields in runtime state normalize to working with zero efficiency penalty', () => {
  const s = createRuntimeState(createInitialSaveData('Rotasyon 9E7B'), true);
  s.started = true;
  s.cash = 10_000;
  s.staff.attendant = 2;
  s.staff.warehouseClerk = 1;
  syncStaffRosterWithCounts(s);

  s.staffOps.fatigue = 82;
  s.staffOps.restingSec = 7;
  for (const m of s.staffRoster) {
    (m as unknown as Record<string, unknown>).status = 'resting';
  }

  assert.equal(getStaffEfficiencyMultiplier(s), 1.0);
  stepEconomy(s, 0.25, () => 0.9);
  assert.equal(s.staffOps.fatigue, 0);
  assert.equal(s.staffOps.restingSec, 0);
  for (const m of s.staffRoster) {
    assert.equal(m.status, 'working', 'staff must immediately stay working with zero fatigue rest');
  }
});

import { policies, normalizePolicy } from '../src/core/stationPolicy.ts';
test('9F reserve protects automatic orders and fallback priority respects affordability',()=>{
  const s=createRuntimeState(createInitialSaveData('9F'),true);
  s.staff.warehouseClerk=1;
  s.facilities.market=s.facilities.highwayCafe=1;
  s.supplies.marketStock=5;
  s.supplies.cafeStock=20;
  const bulk=getSupplyOrderQuote(s,'all').cost;
  const single=Math.max(getSupplyOrderQuote(s,'marketStock').cost,getSupplyOrderQuote(s,'cafeStock').cost);
  s.cash=bulk+500;
  policies.set(s,normalizePolicy({reserve:s.cash}));
  assert.equal(selectAutoSupplyOrder(s),null);
  policies.set(s,normalizePolicy({reserve:s.cash-single,priority:'cafeStock'}));
  assert.equal(selectAutoSupplyOrder(s),'cafeStock');
  assert.equal(getSupplyOrderQuote(s,'all').cost,bulk);
  assert.equal(s.cash,bulk+500);
  policies.delete(s);
  assert.equal(selectAutoSupplyOrder(s),'all');
});

import {
  CATEGORY_PARTS,
  STYLE_DECOR_SUGGESTIONS,
  SURFACE_TONE_META,
  surfaceToneIds,
  isArchitectureTarget,
  packBuildingArchKey,
  cloneArchitecture,
  normalizeArchitecture,
  normalizeStationName,
  styleFor,
  partStyleFor,
  resolveBuildingArchitecture,
  compatiblePartsFor,
  applyStyleToAll,
  applyStyleToTargets,
  resetStructureArchitecture,
  resetAllArchitecture,
  countCustomStructures,
  describeStructureSelection,
  designEqual,
  architectureEqual,
  getPresetAtSlot,
  savePresetToSlot,
  renamePresetAtSlot,
  deletePresetAtSlot,
  applyPresetToDesign,
  type Style,
} from "../src/core/architecture.ts";
test("9I.1 architecture is optional, bounded, isolated and POT6 safe",()=>{
  const base=createInitialSaveData("Ege");
  const s=createRuntimeState(base,true);
  assert.equal(styleFor(s.architecture,"market"),"classic");
  s.architecture=normalizeArchitecture({version:1,style:"aegean",emblem:"road",overrides:{board:"classic",market:"broken",other:"aegean"},presets:Array(9).fill({name:" Sahil ",style:"aegean"})});
  const save=extractSaveData(s);
  const result=importSaveCode(exportSaveCode(save));
  assert.ok(result.ok);
  const loaded=createRuntimeState(result.data,true);
  assert.equal(loaded.architecture?.emblem,"road");
  assert.equal(normalizeArchitecture({version:1,emblem:"unknown"}).emblem,undefined);
  assert.equal(styleFor(loaded.architecture,"pump0"),"aegean");
  assert.equal(styleFor(loaded.architecture,"board"),"classic");
  assert.deepEqual(loaded.architecture?.overrides,{board:"classic"});
  assert.equal(loaded.architecture?.presets.length,3);
  loaded.architecture!.presets[0].name="Değişti";
  assert.equal(save.architecture?.presets[0].name,"Sahil");
  assert.equal(normalizeArchitecture({version:999,style:"aegean"}).style,"classic");
});

test("9I.2-A four families, part overrides, level compatibility, POT6 & branch rollover", () => {
  const base = createInitialSaveData("Anadolu");
  const s = createRuntimeState(base, true);
  // Legacy POT6 without architecture defaults safely to classic
  assert.equal(s.architecture?.style, "classic");
  assert.equal(styleFor(s.architecture, "office"), "classic");
  assert.equal(styleFor(s.architecture, "freight"), "classic");

  // 4-style validation + partial corruption isolation (invalid override/part must not wipe valid ones)
  s.architecture = normalizeArchitecture({
    version: 1,
    style: "aegean",
    emblem: "mountain",
    overrides: {
      pump0: "urban",
      pump1: "invalid_style",
      freight: "anatolia",
      market: "anatolia",
      office: "urban",
      unknownSite: "aegean",
    },
    partOverrides: {
      market: { facade: "urban", awning: "broken", fakePart: "anatolia", plinth: "aegean" },
      office: { cladding: "anatolia", windows: "aegean" },
      board: { crown: "urban", logoFrame: "anatolia" },
    },
    presets: [{ name: "Karışık", style: "urban", overrides: { market: "anatolia" } }],
  });

  // Resolution priority: compatible part override > structure override > global style > classic
  assert.equal(styleFor(s.architecture, "pump0"), "urban");
  assert.equal(styleFor(s.architecture, "pump1"), "aegean"); // invalid override dropped, falls back to global
  assert.equal(styleFor(s.architecture, "freight"), "anatolia");
  assert.equal(styleFor(s.architecture, "market"), "anatolia");
  assert.equal(styleFor(s.architecture, "board"), "aegean");

  // Market part overrides
  const mkt = resolveBuildingArchitecture(s.architecture, "market", 4);
  assert.equal(mkt.style, "anatolia");
  assert.equal(mkt.parts.facade, "urban");
  assert.equal(mkt.parts.plinth, "aegean");
  assert.equal(mkt.parts.awning, "anatolia"); // corrupted part fell back to structure style
  assert.equal(mkt.parts.entrance, "anatolia");

  // Office level compatibility: cladding requires level >= 2
  assert.equal(compatiblePartsFor("office", 1).some((p) => p.key === "cladding"), false);
  assert.equal(compatiblePartsFor("office", 2).some((p) => p.key === "cladding"), true);
  assert.equal(partStyleFor(s.architecture, "office", "cladding", 1), "urban"); // incompatible at L1 -> falls back to office style
  assert.equal(partStyleFor(s.architecture, "office", "cladding", 2), "anatolia"); // compatible at L2+
  assert.equal(partStyleFor(s.architecture, "office", "windows", 1), "aegean");

  // Custom structure counting, reset single structure & apply-to-all
  assert.equal(countCustomStructures(s.architecture), 5); // pump0, freight, market, office, board (part override)
  const resetMarket = resetStructureArchitecture(s.architecture, "market");
  assert.equal(styleFor(resetMarket, "market"), "aegean");
  assert.equal(partStyleFor(resetMarket, "market", "facade", 4), "aegean");
  assert.equal(styleFor(resetMarket, "office"), "urban"); // untouched
  assert.equal(architectureEqual(s.architecture, resetMarket), false);

  const allUrban = applyStyleToAll(s.architecture, "urban");
  assert.equal(allUrban.style, "urban");
  assert.deepEqual(allUrban.overrides, {});
  assert.equal(allUrban.partOverrides, undefined);
  assert.equal(countCustomStructures(allUrban), 0);

  // POT6 export/import round-trip preserves 4 styles and part overrides
  const save = extractSaveData(s);
  const imported = importSaveCode(exportSaveCode(save));
  assert.ok(imported.ok);
  const loaded = createRuntimeState(imported.data, true);
  assert.equal(architectureEqual(loaded.architecture, s.architecture), true);
  assert.equal(partStyleFor(loaded.architecture, "board", "logoFrame", 1), "anatolia");

  // Branch rollover keeps global style & presets, clears local overrides AND partOverrides
  loaded.started = true;
  addCash(loaded, 50_000);
  const branchRes = expandToNextBranch(loaded);
  assert.equal(branchRes.ok, true);
  assert.equal(loaded.architecture?.style, "aegean");
  assert.deepEqual(loaded.architecture?.overrides, {});
  assert.equal(loaded.architecture?.partOverrides, undefined);
  assert.equal(loaded.architecture?.presets[0]?.name, "Karışık");
});

test("9I.2.1-B describeStructureSelection distinguishes all 5 states and separates main style from custom parts", () => {
  let arch = normalizeArchitecture({ version: 1, style: "aegean", overrides: {} });
  // 1. Station style
  assert.deepEqual(describeStructureSelection(arch, "market", () => 6), {
    mode: "station",
    baseStyle: "aegean",
    sharedOverrideStyle: null,
    allFollowStationStyle: true,
    hasStyleOverride: false,
    customPartCount: 0,
    hasAnyCustomization: false,
  });

  // 2. Custom main style only
  arch = normalizeArchitecture({ version: 1, style: "aegean", overrides: { market: "anatolia" } });
  assert.equal(describeStructureSelection(arch, "market", () => 6).mode, "custom-style");
  assert.equal(describeStructureSelection(arch, "market", () => 6).allFollowStationStyle, false);

  // 3. Custom main style + 2 custom parts
  arch = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: { market: "anatolia" },
    partOverrides: { market: { entrance: "urban", facade: "classic" } },
  });
  const both = describeStructureSelection(arch, "market", () => 6);
  assert.equal(both.mode, "custom-both");
  assert.equal(both.baseStyle, "anatolia");
  assert.equal(both.customPartCount, 2);

  // 4. Inherit main style from station -> removes ONLY override, keeps 2 custom parts, state becomes custom-parts
  delete arch.overrides.market;
  const partsOnly = describeStructureSelection(arch, "market", () => 6);
  assert.equal(partsOnly.mode, "custom-parts");
  assert.equal(partsOnly.baseStyle, "aegean");
  assert.equal(partsOnly.allFollowStationStyle, true);
  assert.equal(partsOnly.customPartCount, 2);
  assert.equal(partsOnly.hasAnyCustomization, true);

  // 5. Full reset of market clears BOTH override and custom parts while keeping other structures
  arch.overrides.office = "urban";
  const reset = resetStructureArchitecture(arch, "market");
  assert.equal(describeStructureSelection(reset, "market", () => 6).mode, "station");
  assert.equal(describeStructureSelection(reset, "office", () => 3).mode, "custom-style");

  // 6. Batch pumps mixed state detection
  const batchArch = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: { pump0: "urban" },
    partOverrides: { pump1: { cap: "anatolia" } },
  });
  const mixed = describeStructureSelection(batchArch, ["pump0", "pump1", "pump2"]);
  assert.equal(mixed.mode, "mixed");
  assert.equal(mixed.baseStyle, null);
  assert.equal(mixed.sharedOverrideStyle, null);
  assert.equal(mixed.allFollowStationStyle, false);
  assert.equal(mixed.hasAnyCustomization, true);

  // 7. Office L1 ignores incompatible cladding in customPartCount, L2 counts it
  const offArch = normalizeArchitecture({
    version: 1,
    style: "classic",
    overrides: {},
    partOverrides: { office: { cladding: "anatolia" } },
  });
  assert.equal(describeStructureSelection(offArch, "office", () => 1).customPartCount, 0);
  assert.equal(describeStructureSelection(offArch, "office", () => 2).customPartCount, 1);
});

test("9I.2.1-C applyStyleToTargets & scoped resetAllArchitecture preserve hidden/unowned structure overrides and presets", () => {
  const initial = normalizeArchitecture({
    version: 1,
    style: "aegean",
    emblem: "drop",
    overrides: {
      market: "anatolia",
      office: "urban",
      pump0: "aegean",
      pump1: "anatolia", // hidden/conflict
      freight: "urban", // hidden/unowned
    },
    partOverrides: {
      market: { facade: "urban" },
      pump1: { cap: "urban" },
      freight: { cladding: "anatolia" },
    },
    presets: [{ name: "Özel Kayıt", style: "urban", overrides: { market: "anatolia" } }],
  });

  const activeTargets = ["market", "office", "pump0"] as const;
  assert.equal(countCustomStructures(initial, activeTargets), 3);

  const applied = applyStyleToTargets(initial, "classic", activeTargets);
  assert.equal(applied.style, "classic");
  // Active 3 targets cleared (both overrides and partOverrides)
  assert.equal(applied.overrides.market, undefined);
  assert.equal(applied.overrides.office, undefined);
  assert.equal(applied.overrides.pump0, undefined);
  assert.equal(applied.partOverrides?.market, undefined);
  // Hidden 2 targets preserved intact!
  assert.equal(applied.overrides.pump1, "anatolia");
  assert.equal(applied.overrides.freight, "urban");
  assert.equal(applied.partOverrides?.pump1?.cap, "urban");
  assert.equal(applied.partOverrides?.freight?.cladding, "anatolia");
  // Emblem & presets untouched
  assert.equal(applied.emblem, "drop");
  assert.equal(applied.presets[0]?.name, "Özel Kayıt");
  // Original snapshot untouched (pure function for Undo/Redo)
  assert.equal(initial.overrides.market, "anatolia");
  assert.equal(initial.partOverrides?.market?.facade, "urban");

  // Scoped resetAllArchitecture also preserves hidden structures
  const resetScoped = resetAllArchitecture(initial, activeTargets);
  assert.equal(resetScoped.style, "classic");
  assert.equal(resetScoped.overrides.pump1, "anatolia");
  assert.equal(resetScoped.overrides.freight, "urban");
});

test("9I.3-B highwayCafe architecture normalization, SMI key safety, POT6 round-trip, branch expansion and reset", () => {
  // Verify every registered category fits safely within packBuildingArchKey 5-part 27-bit positive SMI budget
  for (const [cat, defs] of Object.entries(CATEGORY_PARTS)) {
    assert.ok(defs.length <= 5, `${cat} has ${defs.length} parts (max 5 for 27-bit SMI packing)`);
  }
  assert.equal(isArchitectureTarget("highwayCafe"), true);
  assert.equal(compatiblePartsFor("highwayCafe", 1).length, 3);
  assert.equal(compatiblePartsFor("highwayCafe", 8).length, 3);

  // Precedence: partOverride -> structure override -> global -> classic
  const arch = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: { highwayCafe: "anatolia", unknownFacility: "urban" } as unknown as Record<string, Style>,
    partOverrides: {
      highwayCafe: { awning: "urban", fakePart: "aegean" },
      badId: { facade: "urban" },
    } as unknown as Record<string, Record<string, Style>>,
    presets: [{ name: "Ege Kafe", style: "aegean", overrides: { highwayCafe: "anatolia" } }],
  });
  assert.equal(arch.overrides.highwayCafe, "anatolia");
  assert.equal((arch.overrides as Record<string, unknown>).unknownFacility, undefined);
  assert.equal(arch.partOverrides?.highwayCafe?.awning, "urban");
  assert.equal(arch.partOverrides?.highwayCafe?.fakePart, undefined);
  assert.equal((arch.partOverrides as Record<string, unknown>)?.badId, undefined);
  assert.equal(arch.presets[0]?.overrides.highwayCafe, "anatolia");

  const resolved = resolveBuildingArchitecture(arch, "highwayCafe", 4);
  assert.equal(resolved.style, "anatolia");
  assert.equal(resolved.parts.awning, "urban");
  assert.equal(resolved.parts.facade, "anatolia");
  assert.equal(resolved.parts.signFrame, "anatolia");

  // Lossless packBuildingArchKey distinguishes every individual cafe part without overflow
  const kBase = packBuildingArchKey(arch, "highwayCafe", 4, "high", true);
  assert.ok(kBase > 0 && kBase <= 0x7fffffff);
  const archMod = cloneArchitecture(arch);
  archMod.partOverrides!.highwayCafe!.signFrame = "aegean";
  const kSign = packBuildingArchKey(archMod, "highwayCafe", 4, "high", true);
  assert.notEqual(kSign, kBase);

  // POT6 export / import round-trip preserves highwayCafe overrides & parts
  const save = createInitialSaveData("Kafe Mimari Test");
  save.facilities.highwayCafe = 4;
  save.architecture = arch;
  const code = exportSaveCode(save);
  const imported = importSaveCode(code);
  assert.equal(imported.ok, true);
  assert.equal(imported.data?.architecture?.overrides.highwayCafe, "anatolia");
  assert.equal(imported.data?.architecture?.partOverrides?.highwayCafe?.awning, "urban");

  // Branch expansion preserves global style and clears local highwayCafe overrides
  const st = createRuntimeState(save, true);
  st.cash = 1_000_000;
  st.stats.totalEarned = 1_000_000;
  st.upgrades.pumps = 6;
  st.stationExpansion = 4;
  expandToNextBranch(st);
  assert.equal(st.architecture.style, "aegean");
  assert.equal(st.architecture.overrides.highwayCafe, undefined);
  assert.equal(st.architecture.partOverrides?.highwayCafe, undefined);
});

test("9I.3-C diner and motel parts, balcony minLevel=3 gating, POT6 round-trip and SMI key safety", () => {
  assert.equal(isArchitectureTarget("diner"), true);
  assert.equal(isArchitectureTarget("motel"), true);
  assert.equal(compatiblePartsFor("diner", 1).length, 4);
  assert.equal(compatiblePartsFor("diner", 5).length, 4);

  // Motel has 1 floor (no balcony) on L1-2, 2-3 floors (with balcony) on L3-5
  assert.equal(compatiblePartsFor("motel", 1).some((p) => p.key === "balcony"), false);
  assert.equal(compatiblePartsFor("motel", 2).some((p) => p.key === "balcony"), false);
  assert.equal(compatiblePartsFor("motel", 3).some((p) => p.key === "balcony"), true);
  assert.equal(compatiblePartsFor("motel", 5).some((p) => p.key === "balcony"), true);

  const arch = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: { diner: "anatolia", motel: "urban" },
    partOverrides: {
      diner: { entrance: "aegean", signFrame: "urban" },
      motel: { balcony: "anatolia", windows: "aegean" },
    },
  });
  // At Motel L2 balcony override is ignored; at L3 it activates
  assert.equal(partStyleFor(arch, "motel", "balcony", 2), "urban");
  assert.equal(partStyleFor(arch, "motel", "balcony", 3), "anatolia");
  assert.equal(describeStructureSelection(arch, "motel", () => 2).customPartCount, 1);
  assert.equal(describeStructureSelection(arch, "motel", () => 3).customPartCount, 2);

  // Lossless SMI key checks
  const kDiner = packBuildingArchKey(arch, "diner", 4, "high", true);
  const kMotel2 = packBuildingArchKey(arch, "motel", 2, "high", true);
  const kMotel3 = packBuildingArchKey(arch, "motel", 3, "high", true);
  assert.ok(kDiner > 0 && kDiner <= 0x7fffffff);
  assert.ok(kMotel2 > 0 && kMotel3 > 0 && kMotel2 !== kMotel3);

  // POT6 round-trip
  const save = createInitialSaveData("Lokanta & Motel");
  save.eastWingUnlocked = true;
  save.hospitality.diner = 4;
  save.hospitality.motel = 3;
  save.architecture = arch;
  const imp = importSaveCode(exportSaveCode(save));
  assert.equal(imp.ok, true);
  assert.equal(imp.data?.architecture?.overrides.diner, "anatolia");
  assert.equal(imp.data?.architecture?.overrides.motel, "urban");
  assert.equal(imp.data?.architecture?.partOverrides?.motel?.balcony, "anatolia");
});

test("9I.3-E all 24 targets (10 core + 14 facilities) satisfy SMI budget, POT6 round-trip, scoped Apply-to-All & branch reset", () => {
  const new14 = [
    "highwayCafe",
    "diner",
    "motel",
    "carWash",
    "tireService",
    "evCharger",
    "depot",
    "fuelSilo",
    "driverRest",
    "detailGarage",
    "greenPark",
    "helipad",
    "parkingLot",
    "airWater",
  ] as const;

  for (const id of new14) {
    assert.equal(isArchitectureTarget(id), true, `target registered: ${id}`);
    const parts = compatiblePartsFor(id, 5);
    assert.ok(parts.length >= 1 && parts.length <= 5, `${id} has ${parts.length} parts within SMI budget`);
  }

  // Every category in CATEGORY_PARTS fits in 27-bit SMI
  for (const [cat, defs] of Object.entries(CATEGORY_PARTS)) {
    assert.ok(defs.length <= 5, `${cat} <= 5 parts`);
  }

  // Build full mixed-facility architecture across all 14 new facilities
  const overrides: Record<string, Style> = {};
  const partOverrides: Record<string, Record<string, Style>> = {};
  const cycle: Style[] = ["aegean", "urban", "anatolia", "classic"];
  new14.forEach((id, i) => {
    overrides[id] = cycle[i % 4];
    const p = compatiblePartsFor(id, 5)[0];
    partOverrides[id] = { [p.key]: cycle[(i + 1) % 4] };
  });
  const fullArch = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides,
    partOverrides,
  });

  // Pack key is strictly positive 31-bit SMI for every target & distinguishes part change
  for (const id of new14) {
    const k1 = packBuildingArchKey(fullArch, id, 5, "high", true);
    assert.ok(k1 > 0 && k1 <= 0x7fffffff, `valid positive SMI for ${id}`);
    const mod = cloneArchitecture(fullArch);
    const p0 = compatiblePartsFor(id, 5)[0].key;
    mod.partOverrides![id]![p0] = mod.partOverrides![id]![p0] === "urban" ? "anatolia" : "urban";
    assert.notEqual(packBuildingArchKey(mod, id, 5, "high", true), k1, `key detects part change on ${id}`);
  }

  // Scoped applyStyleToTargets touches ONLY active targets and preserves hidden utility facilities
  const activeSubset = ["market", "office", "highwayCafe", "carWash"] as const;
  const scoped = applyStyleToTargets(fullArch, "classic", activeSubset);
  assert.equal(scoped.overrides.highwayCafe, undefined);
  assert.equal(scoped.overrides.carWash, undefined);
  assert.equal(scoped.overrides.helipad, fullArch.overrides.helipad);
  assert.equal(scoped.overrides.parkingLot, fullArch.overrides.parkingLot);
  assert.equal(scoped.overrides.airWater, fullArch.overrides.airWater);
  assert.equal(scoped.partOverrides?.fuelSilo?.band, fullArch.partOverrides?.fuelSilo?.band);

  // POT6 export/import round-trip preserves all 14 facilities
  const save = createInitialSaveData("14 Tesis Mimari");
  save.architecture = fullArch;
  const imp = importSaveCode(exportSaveCode(save));
  assert.equal(imp.ok, true);
  assert.equal(architectureEqual(imp.data?.architecture, fullArch), true);
});

test("9I.4-A architectureEqual detects preset-only changes, fixed 3 slots preserve indices, and POT6 legacy compatibility holds", () => {
  const a = normalizeArchitecture({
    version: 1,
    style: "aegean",
    overrides: { market: "anatolia" },
    curbTone: "warmSand",
    walkwayTone: "lightStone",
    presets: [
      { name: "Ege Sahili", style: "aegean", overrides: {} },
      { name: "İstanbul Premium", style: "urban", overrides: { office: "urban" }, brandColor: "navy", nightLightTone: "cool" },
      { name: "Anadolu Dinlenme", style: "anatolia", overrides: { diner: "anatolia" }, curbTone: "warmSand", walkwayTone: "warmSand" },
    ],
  });
  // Legacy sequential presets map to fixed slots 0, 1, 2
  assert.equal(getPresetAtSlot(a, 0)?.name, "Ege Sahili");
  assert.equal(getPresetAtSlot(a, 1)?.name, "İstanbul Premium");
  assert.equal(getPresetAtSlot(a, 2)?.name, "Anadolu Dinlenme");

  // Renaming ONLY preset 0 triggers architectureEqual=false while designEqual=true (no 3D rebuild needed!)
  const renamed = renamePresetAtSlot(a, 0, "Ege Yazlık");
  assert.equal(architectureEqual(a, renamed), false);
  assert.equal(designEqual(a, renamed), true);
  assert.equal(getPresetAtSlot(renamed, 0)?.name, "Ege Yazlık");

  // Deleting middle slot (slot 1) MUST keep slot 2 at index 2 (never shifts!)
  const afterDel = deletePresetAtSlot(renamed, 1);
  assert.equal(getPresetAtSlot(afterDel, 0)?.name, "Ege Yazlık");
  assert.equal(getPresetAtSlot(afterDel, 1), null);
  assert.equal(getPresetAtSlot(afterDel, 2)?.name, "Anadolu Dinlenme");

  // Saving into slot 1 isolates copy from later draft mutations and rejects non-cosmetic fields
  const savedSlot1 = savePresetToSlot(afterDel, 1, "Özel Kent", {
    style: "urban",
    emblem: "road",
    curbTone: "graphite",
    walkwayTone: "lightStone",
    overrides: { market: "urban" },
    brandColor: "emerald",
    nightLightTone: "cool",
  });
  assert.equal(getPresetAtSlot(savedSlot1, 1)?.name, "Özel Kent");
  assert.equal(getPresetAtSlot(savedSlot1, 1)?.brandColor, "emerald");
  assert.equal(getPresetAtSlot(savedSlot1, 2)?.name, "Anadolu Dinlenme");

  // Applying a preset updates active targets while preserving hidden targets' overrides & presets
  const withHidden = cloneArchitecture(savedSlot1);
  withHidden.overrides.helipad = "anatolia"; // hidden target
  const preset1 = getPresetAtSlot(withHidden, 1)!;
  const loaded = applyPresetToDesign(withHidden, preset1, ["market", "office", "pump0"]);
  assert.equal(loaded.style, "urban");
  assert.equal(loaded.emblem, "road");
  assert.equal(loaded.curbTone, "graphite");
  assert.equal(loaded.walkwayTone, "lightStone");
  assert.equal(loaded.overrides.market, "urban");
  assert.equal(loaded.overrides.helipad, "anatolia", "hidden structure override preserved when loading preset");
  assert.equal(getPresetAtSlot(loaded, 2)?.name, "Anadolu Dinlenme", "presets remain intact");

  // Duplicate slot IDs & corrupted tone/brand only drop the corrupted field
  const dirty = normalizeArchitecture({
    version: 1,
    style: "aegean",
    curbTone: "neon-invalid" as unknown as "standard",
    walkwayTone: "warmSand",
    overrides: {},
    presets: [
      { name: "İlk", slot: 0, style: "aegean", overrides: {}, brandColor: "bad" as unknown as "crimson" },
      { name: "Yinelenen", slot: 0, style: "urban", overrides: {} },
      { name: "Üçüncü", slot: 2, style: "anatolia", overrides: {}, nightLightTone: "cool" },
    ],
  });
  assert.equal(dirty.curbTone, undefined);
  assert.equal(dirty.walkwayTone, "warmSand");
  assert.equal(getPresetAtSlot(dirty, 0)?.name, "İlk");
  assert.equal(getPresetAtSlot(dirty, 0)?.brandColor, undefined);
  assert.equal(getPresetAtSlot(dirty, 1), null);
  assert.equal(getPresetAtSlot(dirty, 2)?.name, "Üçüncü");
  assert.equal(getPresetAtSlot(dirty, 2)?.nightLightTone, "cool");

  // normalizeStationName matches Settings rules (2..24 chars, Turkish safe)
  assert.equal(normalizeStationName("  Çanakkale Boğazı Petrol İstasyonu  "), "Çanakkale Boğazı Petrol");
  assert.equal(normalizeStationName("A"), null);
  assert.equal(normalizeStationName("  "), null);

  // POT6 export/import round-trip preserves curbTone, walkwayTone, fixed slots & brandColor/nightLightTone
  const save = createInitialSaveData("Galeri POT6");
  save.architecture = savedSlot1;
  const imp = importSaveCode(exportSaveCode(save));
  assert.equal(imp.ok, true);
  assert.equal(architectureEqual(imp.data?.architecture, savedSlot1), true);
  assert.equal(getPresetAtSlot(imp.data?.architecture, 2)?.name, "Anadolu Dinlenme");

  // Branch expansion preserves gallery & general tones/emblem, clears local overrides
  const st = createRuntimeState(save, true);
  st.cash = 1_000_000;
  st.stats.totalEarned = 1_000_000;
  st.upgrades.pumps = 6;
  st.stationExpansion = 4;
  expandToNextBranch(st);
  assert.equal(st.architecture.curbTone, "warmSand");
  assert.equal(st.architecture.walkwayTone, "lightStone");
  assert.equal(st.architecture.overrides.market, undefined);
  assert.equal(getPresetAtSlot(st.architecture, 2)?.name, "Anadolu Dinlenme");
});

test("9I.4-C environment surface tones and style decoration suggestions use real 12-item catalog without economy side effects", () => {
  const realIds = new Set<string>(DECORATION_IDS);
  const covered = new Set<string>();
  for (const sid of ["classic", "aegean", "urban", "anatolia"] as const) {
    const list = STYLE_DECOR_SUGGESTIONS[sid];
    assert.equal(list.length, 4, `${sid} should suggest 4 decorations`);
    for (const id of list) {
      assert.ok(realIds.has(id), `${sid} suggestion "${id}" must exist in DECORATION_IDS`);
      covered.add(id);
    }
  }
  assert.equal(covered.size, 12, "all 12 real decorations must be covered across the 4 styles");

  // All 4 surface tone IDs have distinct natural material hex palettes
  for (const tid of surfaceToneIds) {
    const m = SURFACE_TONE_META[tid];
    assert.ok(m.label.length > 0 && m.curbHex > 0 && m.plazaHex > 0 && m.apronHex > 0);
  }

  // Changing curbTone / walkwayTone never alters decoration bonus, cash, or slot locks
  const s = createRuntimeState(createInitialSaveData("Çevre Ekonomi"), true);
  const cashBefore = s.cash;
  const starBefore = getDecorationStarBonus(s);
  s.architecture = normalizeArchitecture({
    version: 1,
    style: "aegean",
    curbTone: "warmSand",
    walkwayTone: "lightStone",
    overrides: {},
    presets: [],
  });
  assert.equal(s.cash, cashBefore);
  assert.equal(getDecorationStarBonus(s), starBefore);
});

test('3D parallel parcels require front first and keep ownership through POT6', async () => {
  const {buyWestParcel, buyRearLand} = await import('../src/core/economy');
  const {extractSaveData, importSaveCode, exportSaveCode, selectSaveMode} = await import('../src/core/saveSystem');
  const s = createRuntimeState(createInitialSaveData('Sıra'), false);
  s.westLayout = 'parallel';
  s.westSouthUnlocked = false;
  s.cash = 120000;
  assert.equal(buyWestParcel(s, 'south'), false);
  assert.equal(buyRearLand(s).ok, false);
  assert.equal(s.cash, 120000);
  s.cash = 29999;
  assert.equal(buyWestParcel(s,'north'), false);
  s.cash = 120000;
  assert.ok(buyWestParcel(s,'north'));
  assert.equal(buyWestParcel(s,'north'), false);
  assert.equal(s.cash, 90000);
  selectSaveMode('3d');
  try {
    const old = extractSaveData(s);
    old.settings.showDailyReport = false;
    const data = importSaveCode(exportSaveCode(old)).data!;
    assert.equal(data.settings.showDailyReport, true);
    const loaded = createRuntimeState(data,true);
    assert.equal(loaded.westLayout,'parallel');
    loaded.cash = 89999;
    assert.equal(buyWestParcel(loaded,'south'), false);
    loaded.cash = 90000;
    assert.ok(buyWestParcel(loaded,'south'));
    assert.equal(loaded.cash,0);
    assert.equal(buyWestParcel(loaded,'south'), false);
  } finally { selectSaveMode('classic'); }
});

test('Classic purchase remains accessible after importing a parallel 3D save', async () => {
  const {buyRearLand} = await import('../src/core/economy');
  const {extractSaveData, importSaveCode, exportSaveCode} = await import('../src/core/saveSystem');
  const {REAR_LAND_COST, REAR_LAND_REQUIRED_OFFICE} = await import('../src/core/config');
  const s = createRuntimeState(createInitialSaveData('Aktarım'), false);
  s.westLayout = 'parallel';
  s.westSouthUnlocked = false;
  const code = exportSaveCode(extractSaveData(s));
  const imported = createRuntimeState(importSaveCode(code).data!, true);
  imported.cash = REAR_LAND_COST;
  imported.officeLevel = REAR_LAND_REQUIRED_OFFICE;
  assert.equal(buyRearLand(imported).ok, false);
  assert.ok(buyRearLand(imported, 'classic').ok);
  assert.equal(imported.cash, 0);
  assert.equal(imported.rearLandUnlocked, true);
});

// =========================================================================
// 3D BETA v1.2 — PERSONEL GELİŞTİRME, GÜNLÜK MAAŞ VE KAYIT TESTLERİ
// =========================================================================

test('v1.2 Staff progression: single & bulk promotion, level-5 cap, cost parity, atomic guards, and stale-signature protection', () => {
  const state = createRuntimeState(createInitialSaveData('Terfi Test'), false);
  state.cash = 1_000_000;
  state.officeLevel = 5;
  state.stationExpansion = 4;
  state.staff.attendant = 3;
  state.staff.cashier = 2;
  syncStaffRosterWithCounts(state);

  const attendants = state.staffRoster.filter((m) => m.role === 'attendant');
  const cashiers = state.staffRoster.filter((m) => m.role === 'cashier');
  assert.equal(attendants.length, 3);
  assert.equal(cashiers.length, 2);

  // Level bonus percentages: Lv.1=0%, Lv.2=+10%, Lv.3=+20%, Lv.4=+30%, Lv.5=+40%
  assert.equal(getMemberLevelBonusPct(1), 0);
  assert.equal(getMemberLevelBonusPct(2), 10);
  assert.equal(getMemberLevelBonusPct(3), 20);
  assert.equal(getMemberLevelBonusPct(4), 30);
  assert.equal(getMemberLevelBonusPct(5), 40);
  assert.equal(getMemberLevelMultiplier(1), 1.0);
  assert.equal(getMemberLevelMultiplier(5), 1.4);

  // Single promotion up to max level 5, then blocked
  const first = attendants[0];
  for (let next = 2; next <= STAFF_MAX_LEVEL; next++) {
    const costBefore = getStaffPromoteCost(first);
    const cashBefore = state.cash;
    const res = promoteStaffMember(state, first.id);
    assert.equal(res.ok, true);
    assert.equal(res.member?.level, next);
    assert.equal(res.cost, costBefore);
    assert.equal(state.cash, cashBefore - costBefore);
  }
  assert.equal(first.level, 5);
  assert.equal(getStaffPromoteCost(first), 0);
  const blocked = promoteStaffMember(state, first.id);
  assert.equal(blocked.ok, false);
  assert.equal(first.level, 5);

  // Insufficient cash blocks single promotion with zero mutation
  const second = attendants[1];
  const need = getStaffPromoteCost(second);
  state.cash = need - 1;
  const failSingle = promoteStaffMember(state, second.id);
  assert.equal(failSingle.ok, false);
  assert.equal(second.level, 1);
  assert.equal(state.cash, need - 1);

  // Average team level multiplier example: Sv.1 + Sv.5 = 1.20; Sv.2 + Sv.5 = 1.25
  const avgState = createRuntimeState(createInitialSaveData('Ortalama'), false);
  avgState.staff.attendant = 2;
  syncStaffRosterWithCounts(avgState);
  avgState.staffRoster[0].level = 1;
  avgState.staffRoster[1].level = 5;
  assert.ok(Math.abs(getRosterRoleSpeedMultiplier(avgState, 'attendant') - 1.2) < 1e-9);
  avgState.staffRoster[0].level = 2;
  assert.ok(Math.abs(getRosterRoleSpeedMultiplier(avgState, 'attendant') - 1.25) < 1e-9);

  // Role-scoped bulk promotion plan & execution excludes Lv.5 members
  state.cash = 500_000;
  const rolePlan = getBulkStaffPromotePlan(state, 'attendant');
  assert.equal(rolePlan.totalCount, 3);
  assert.equal(rolePlan.eligibleCount, 2);
  assert.equal(rolePlan.maxedCount, 1);
  const expectedRoleCost = getStaffPromoteCost(attendants[1]) + getStaffPromoteCost(attendants[2]);
  assert.equal(rolePlan.totalCost, expectedRoleCost);
  assert.equal(rolePlan.canAfford, true);
  assert.ok(rolePlan.dailySalaryDelta > 0);

  // Insufficient cash on bulk promote causes ZERO partial mutation
  state.cash = expectedRoleCost - 1;
  const failBulk = promoteStaffBulk(state, 'attendant');
  assert.equal(failBulk.ok, false);
  assert.equal(attendants[1].level, 1);
  assert.equal(attendants[2].level, 1);
  assert.equal(state.cash, expectedRoleCost - 1);

  // Successful role bulk promotion raises eligible attendants by exactly +1 and leaves cashiers untouched
  state.cash = 500_000;
  const roleBulkRes = promoteStaffBulk(state, 'attendant', rolePlan.snapshotSignature);
  assert.equal(roleBulkRes.ok, true);
  assert.equal(roleBulkRes.upgradedCount, 2);
  assert.equal(roleBulkRes.cost, expectedRoleCost);
  assert.equal(state.cash, 500_000 - expectedRoleCost);
  assert.equal(attendants[0].level, 5);
  assert.equal(attendants[1].level, 2);
  assert.equal(attendants[2].level, 2);
  assert.equal(cashiers[0].level, 1);
  assert.equal(cashiers[1].level, 1);

  // Re-submitting the SAME signature (double-click / stale preview) must be rejected with zero charge
  const cashAfterRoleBulk = state.cash;
  const duplicateRes = promoteStaffBulk(state, 'attendant', rolePlan.snapshotSignature);
  assert.equal(duplicateRes.ok, false);
  assert.equal(state.cash, cashAfterRoleBulk);
  assert.equal(attendants[1].level, 2);

  // All-staff bulk promotion raises all non-maxed members by +1 and matches sum of individual costs
  const allPlan = getBulkStaffPromotePlan(state, 'all');
  assert.equal(allPlan.totalCount, 5);
  assert.equal(allPlan.eligibleCount, 4);
  assert.equal(allPlan.maxedCount, 1);
  const manualSum = state.staffRoster.reduce((acc, m) => acc + (m.level < 5 ? getStaffPromoteCost(m) : 0), 0);
  assert.equal(allPlan.totalCost, manualSum);
  const cashBeforeAll = state.cash;
  const allRes = promoteStaffBulk(state, 'all', allPlan.snapshotSignature);
  assert.equal(allRes.ok, true);
  assert.equal(allRes.upgradedCount, 4);
  assert.equal(allRes.cost, manualSum);
  assert.equal(state.cash, cashBeforeAll - manualSum);
  assert.equal(attendants[0].level, 5);
  assert.equal(attendants[1].level, 3);
  assert.equal(attendants[2].level, 3);
  assert.equal(cashiers[0].level, 2);
  assert.equal(cashiers[1].level, 2);

  // God Mode bulk promotion costs 0 TL
  state.settings.godMode = true;
  const godCash = state.cash;
  const godPlan = getBulkStaffPromotePlan(state, 'all');
  assert.equal(godPlan.effectiveCost, 0);
  const godRes = promoteStaffBulk(state, 'all', godPlan.snapshotSignature);
  assert.equal(godRes.ok, true);
  assert.equal(godRes.cost, 0);
  assert.equal(state.cash, godCash);
});

test('v1.2 All 10 staff roles have real, measurable individual level-5 advantages without fatigue decay', () => {
  const mkPair = (role: StaffId) => {
    const lv1 = createRuntimeState(createInitialSaveData('Lv1'), false);
    const lv5 = createRuntimeState(createInitialSaveData('Lv5'), false);
    for (const st of [lv1, lv5]) {
      st.started = true;
      st.officeLevel = 5;
      st.stationExpansion = 4;
      st.facilities.market = 2;
      st.facilities.highwayCafe = 2;
      st.facilities.carWash = 2;
      st.facilities.tireService = 2;
      st.facilities.evCharger = 2;
      st.upgrades.parkingLot = 2;
      st.hospitality.diner = 1;
      st.supplies = { marketStock: 20, cafeStock: 20, dinerStock: 20 };
      st.staff[role] = 2;
      syncStaffRosterWithCounts(st);
    }
    for (const m of lv5.staffRoster) {
      if (m.role === role) m.level = 5;
    }
    return { lv1, lv5 };
  };

  // 1. attendant -> fill rate
  {
    const { lv1, lv5 } = mkPair('attendant');
    assert.ok(getBaseFillRatePerSec(lv5, true) > getBaseFillRatePerSec(lv1, true));
  }
  // 2. cashier -> global profit & passive income
  {
    const { lv1, lv5 } = mkPair('cashier');
    assert.ok(getGlobalProfitMultiplier(lv5) > getGlobalProfitMultiplier(lv1));
    assert.ok(getPassiveIncomePerSec(lv5) > getPassiveIncomePerSec(lv1));
  }
  // 3. ledSign -> faster customer spawn interval
  {
    const { lv1, lv5 } = mkPair('ledSign');
    assert.ok(getSpawnIntervalSec(lv5) < getSpawnIntervalSec(lv1));
  }
  // 4. manager -> global profit & offline earnings
  {
    const { lv1, lv5 } = mkPair('manager');
    assert.ok(getGlobalProfitMultiplier(lv5) > getGlobalProfitMultiplier(lv1));
    assert.ok(computeOfflineEarnings(lv5, 600) > computeOfflineEarnings(lv1, 600));
  }
  // 5. technician -> breakdown interval, repair bonus, spill bonus
  {
    const { lv1, lv5 } = mkPair('technician');
    assert.ok(getBreakdownIntervalMultiplier(lv5) > getBreakdownIntervalMultiplier(lv1));
    assert.ok(getRepairBonus(lv5) > getRepairBonus(lv1));
    assert.ok(getSpillCleanBonus(lv5) > getSpillCleanBonus(lv1));
  }
  // 6. security -> night patience/VIP/star gain within safe upper caps
  {
    const { lv1, lv5 } = mkPair('security');
    lv1.dayTimeHours = 23.0;
    lv5.dayTimeHours = 23.0;
    const s1 = getSecurityNightBonus(lv1);
    const s5 = getSecurityNightBonus(lv5);
    assert.ok(s5.patienceMult > s1.patienceMult && s5.patienceMult <= 1.85);
    assert.ok(s5.vipWeightMult > s1.vipWeightMult && s5.vipWeightMult <= 2.1);
    assert.ok(s5.starGainMult > s1.starGainMult && s5.starGainMult <= 1.65);
  }
  // 7. detailer -> service speed & wash/tire/EV payout
  {
    const { lv1, lv5 } = mkPair('detailer');
    assert.ok(getFacilityServiceSpeedMultiplier(lv5) > getFacilityServiceSpeedMultiplier(lv1));
    assert.ok(getCarWashPayout(lv5) > getCarWashPayout(lv1));
    assert.ok(getTireServicePayout(lv5) > getTireServicePayout(lv1));
    assert.ok(getEvChargePayout(lv5) > getEvChargePayout(lv1));
  }
  // 8. barista -> cafe/market/diner payout & passive income
  {
    const { lv1, lv5 } = mkPair('barista');
    assert.ok(getPedestrianShopPayout(lv5, 'highwayCafe') > getPedestrianShopPayout(lv1, 'highwayCafe'));
    assert.ok(getPedestrianShopPayout(lv5, 'market') > getPedestrianShopPayout(lv1, 'market'));
    assert.ok(getDinerOrderPayout(lv5) > getDinerOrderPayout(lv1));
    assert.ok(getPassiveIncomePerSec(lv5) > getPassiveIncomePerSec(lv1));
  }
  // 9. valet -> turnover & parking fee
  {
    const { lv1, lv5 } = mkPair('valet');
    assert.ok(getValetTurnoverMultiplier(lv5) > getValetTurnoverMultiplier(lv1));
    assert.ok(getParkingFee(lv5) > getParkingFee(lv1));
  }
  // 10. warehouseClerk -> supply discount (capped at 45%)
  {
    const { lv1, lv5 } = mkPair('warehouseClerk');
    const q1 = getSupplyOrderQuote(lv1, 'marketStock');
    const q5 = getSupplyOrderQuote(lv5, 'marketStock');
    assert.ok(q5.discountPct > q1.discountPct);
    assert.ok(q5.discountPct <= 45);
    assert.ok(q5.cost < q1.cost);
  }

  // Fatigue never degrades staff efficiency even after 1000 sim seconds of continuous work
  const longRun = createRuntimeState(createInitialSaveData('Yorgunluk Yok'), false);
  longRun.started = true;
  longRun.cash = 1_000_000;
  longRun.staff.attendant = 3;
  syncStaffRosterWithCounts(longRun);
  const effStart = getStaffEfficiencyMultiplier(longRun);
  for (let i = 0; i < 4000; i++) {
    stepEconomy(longRun, 0.25, () => 0.5);
  }
  assert.equal(getStaffEfficiencyMultiplier(longRun), effStart);
  assert.equal(longRun.staffOps.fatigue, 0);
  assert.equal(longRun.staffOps.restingSec, 0);
  assert.ok(longRun.staffRoster.every((m) => m.status === 'working' || m.status === 'swap'));
});

test('v1.2 Daily staff salary system: exact formulas, full/half day, mid-day hire/promote, pause, speed, shifts, low-cash, day wrap, save/reload, step parity', () => {
  // Exact salary formula: baseSalary * (1 + (level - 1) * 0.05)
  assert.equal(STAFF_DAILY_BASE_SALARY.attendant, 150);
  assert.equal(STAFF_SALARY_LEVEL_STEP, 0.05);
  assert.equal(getStaffMemberDailySalary('attendant', 1), 150);
  assert.equal(getStaffMemberDailySalary('attendant', 2), 157.5);
  assert.equal(getStaffMemberDailySalary('attendant', 3), 165);
  assert.equal(getStaffMemberDailySalary('attendant', 4), 172.5);
  assert.equal(getStaffMemberDailySalary('attendant', 5), 180);
  assert.equal(getStaffMemberDailySalary('manager', 1), 500);
  assert.equal(getStaffMemberDailySalary('manager', 5), 600);

  // 1) Zero staff -> 0 salary deducted
  const sZero = createRuntimeState(createInitialSaveData('Sifir Kadro'), true);
  sZero.started = true;
  sZero.cash = 10_000;
  for (let i = 0; i < GAME_DAY_DURATION_SEC * 4; i++) {
    stepEconomy(sZero, 0.25, () => 0.5);
  }
  assert.equal(sZero.cash, 10_000);
  assert.equal(sZero.dailyTracker.staffSalaryExpense, 0);

  // 2) Single attendant Lv.5 (180 TL/day) for full day (180s) vs half day (90s)
  const makeSalaryState = (startCash: number) => {
    const st = createRuntimeState(createInitialSaveData('Maas Test'), true);
    st.started = true;
    st.cash = startCash;
    st.dayTimeHours = 6.0;
    st.staff.attendant = 1;
    syncStaffRosterWithCounts(st);
    st.staffRoster[0].level = 5; // 180 TL/day -> 1 TL/simSec
    return st;
  };
  const sHalf = makeSalaryState(10_000);
  for (let i = 0; i < 360; i++) stepEconomy(sHalf, 0.25, () => 0.5); // 90s = half day
  assert.ok(Math.abs(10_000 - sHalf.cash - 90) < 1e-6);
  assert.ok(Math.abs(sHalf.dailyTracker.staffSalaryExpense - 90) < 1e-6);

  const sFull = makeSalaryState(10_000);
  for (let i = 0; i < 720; i++) stepEconomy(sFull, 0.25, () => 0.5); // 180s = full day (crosses midnight once)
  assert.ok(Math.abs(10_000 - sFull.cash - 180) < 1e-6);
  // Zero double-charge across day wrap: lastDailyReport (rounded) + new dailyTracker == 180 (±0.5 rounding)
  const totalTracked = (sFull.lastDailyReport?.staffSalaryExpense ?? 0) + sFull.dailyTracker.staffSalaryExpense;
  assert.ok(Math.abs(totalTracked - 180) <= 0.5);

  // 3) Step size consistency: 0.05s vs 0.25s over 180s must pay identical 180 TL
  const sFine = makeSalaryState(10_000);
  for (let i = 0; i < 3600; i++) stepEconomy(sFine, 0.05, () => 0.5);
  assert.ok(Math.abs(sFine.cash - sFull.cash) < 1e-4);

  // 4) Mid-day hire & mid-day promotion scale proportionally
  const sMid = createRuntimeState(createInitialSaveData('Gun Ortasi'), true);
  sMid.started = true;
  sMid.cash = 50_000;
  sMid.dayTimeHours = 0.0;
  sMid.staff.attendant = 1; // 150 TL/day -> 75 TL for first half day
  syncStaffRosterWithCounts(sMid);
  for (let i = 0; i < 360; i++) stepEconomy(sMid, 0.25, () => 0.5); // 90s
  assert.ok(Math.abs(50_000 - sMid.cash - 75) < 1e-5);
  // Mid-day promote to Lv.5 (180 TL/day) + hire security Lv.1 (225 TL/day) -> 405 TL/day -> 202.5 TL for second half
  sMid.staffRoster[0].level = 5;
  sMid.staff.security = 1;
  syncStaffRosterWithCounts(sMid);
  for (let i = 0; i < 360; i++) stepEconomy(sMid, 0.25, () => 0.5); // 90s
  assert.ok(Math.abs(50_000 - sMid.cash - (75 + 202.5)) < 1e-4);

  // 5) Paused game charges 0 TL; 1.5x speed charges 1.5x; visual timeLock does not break salary
  const sPaused = makeSalaryState(10_000);
  sPaused.started = false;
  for (let i = 0; i < 40; i++) stepEconomy(sPaused, 0.25, () => 0.5);
  assert.equal(sPaused.cash, 10_000);

  const sFast = makeSalaryState(10_000);
  sFast.settings.gameSpeed = 1.5;
  sFast.settings.timeLock = 'night';
  for (let i = 0; i < 240; i++) stepEconomy(sFast, 0.25, () => 0.5); // 60 real sec * 1.5 = 90 sim sec -> 90 TL
  assert.ok(Math.abs(10_000 - sFast.cash - 90) < 1e-5);

  // 6) Shift modes: standard (0%), double (+15% premium), extended (+25% premium), no double charge
  const sShift = makeSalaryState(10_000);
  sShift.dayTimeHours = 1.0;
  setShiftMode(sShift, 'double');
  assert.equal(SHIFT_MODES.double.salaryMult, 1.15);
  const payrollDouble = getStaffPayrollSummary(sShift);
  assert.equal(payrollDouble.baseDailySalary, 180);
  assert.ok(Math.abs(payrollDouble.shiftPremiumDaily - 27) < 1e-9);
  assert.ok(Math.abs(payrollDouble.totalDailySalary - 207) < 1e-9);
  for (let i = 0; i < 360; i++) stepEconomy(sShift, 0.25, () => 0.5); // 90s -> 90 base + 13.5 premium = 103.5 TL
  assert.ok(Math.abs(10_000 - sShift.cash - 103.5) < 1e-4);
  assert.ok(Math.abs(sShift.dailyTracker.staffSalaryExpense - 90) < 1e-4);
  assert.ok(Math.abs(sShift.dailyTracker.shiftPremiumExpense - 13.5) < 1e-4);

  setShiftMode(sShift, 'extended');
  assert.equal(SHIFT_MODES.extended.salaryMult, 1.25);
  const payrollExt = getStaffPayrollSummary(sShift);
  assert.ok(Math.abs(payrollExt.shiftPremiumDaily - 45) < 1e-9);

  // 7) Low cash clamps cleanly at 0 (never negative)
  const sLow = makeSalaryState(5);
  for (let i = 0; i < 80; i++) stepEconomy(sLow, 0.25, () => 0.5);
  assert.equal(sLow.cash, 0);
  assert.ok(sLow.dailyTracker.staffSalaryExpense <= 5.001);

  // 8) God Mode deducts 0 TL
  const sGod = makeSalaryState(10_000);
  sGod.settings.godMode = true;
  for (let i = 0; i < 120; i++) stepEconomy(sGod, 0.25, () => 0.5);
  assert.equal(sGod.cash, 10_000);

  // 9) Save & reload does not re-charge already-paid salary; branch expansion resets salary tracking cleanly
  const cashBeforeSave = sHalf.cash;
  const code = exportSaveCode(extractSaveData(sHalf));
  const imported = importSaveCode(code);
  assert.equal(imported.ok, true);
  const reloaded = createRuntimeState(imported.data!, true);
  assert.ok(Math.abs(reloaded.cash - cashBeforeSave) < 1e-4);
  assert.equal(reloaded.staffRoster[0].level, 5);

  reloaded.cash = 1_000_000;
  reloaded.stats.totalEarned = 1_000_000;
  reloaded.upgrades.pumps = 6;
  reloaded.stationExpansion = 4;
  expandToNextBranch(reloaded);
  assert.equal(reloaded.staff.attendant, 0);
  assert.equal(getStaffPayrollSummary(reloaded).totalDailySalary, 0);
});

test('v1.2 Daily history cap (max 7), categorized revenue/expense Z-report, legacy save compatibility, and achievement timestamps', () => {
  const state = createRuntimeState(createInitialSaveData('Gecmis Test'), true);
  state.started = true;
  state.cash = 100_000;

  // Simulate 10 completed days and verify dailyHistory is capped at 7 most recent days
  for (let d = 1; d <= 10; d++) {
    state.dayCount = d;
    addCash(state, 1000 * d, 'fuel');
    addCash(state, 200 * d, 'market');
    addCash(state, 150 * d, 'cafe');
    addCash(state, 100 * d, 'vehicleService');
    spendCash(state, 150, 'staffSalary');
    spendCash(state, 30, 'shiftPremium');
    spendCash(state, 50, 'ad');
    recordDailyMetric(state, { carsServed: 5 + d, litersSold: 100 * d, fuelType: d % 2 === 0 ? 'dizel' : 'benzin' });
    const rep = finalizeDailyZReport(state);
    assert.equal(rep.dayNumber, d);
    assert.equal(rep.fuelRevenue, 1000 * d);
    assert.equal(rep.marketRevenue, 200 * d);
    assert.equal(rep.cafeRevenue, 150 * d);
    assert.equal(rep.vehicleServiceRevenue, 100 * d);
    assert.equal(rep.staffSalaryExpense, 150);
    assert.equal(rep.shiftPremiumExpense, 30);
    assert.equal(rep.adExpense, 50);
    assert.equal(rep.expenseTotal, 230);
    assert.equal(rep.revenueTotal, 1450 * d);
    assert.equal(rep.netProfit, 1450 * d - 230);
  }
  assert.equal(state.dailyHistory.length, DAILY_HISTORY_MAX_DAYS);
  assert.equal(state.dailyHistory[0].dayNumber, 4);
  assert.equal(state.dailyHistory[6].dayNumber, 10);
  assert.ok(state.stats.fuelLitersByType.benzin > 0);
  assert.ok(state.stats.fuelLitersByType.dizel > 0);

  // Claim an achievement and confirm day stamp is saved & prevents double claim
  state.stats.carsServed = 50;
  const achRes1 = claimAchievement(state, 'ach_first_car');
  assert.equal(achRes1.ok, true);
  assert.equal(typeof state.achievementUnlockedAt.ach_first_car, 'string');
  assert.ok(state.achievementUnlockedAt.ach_first_car.startsWith('Gün '));
  const cashAfterClaim = state.cash;
  const achRes2 = claimAchievement(state, 'ach_first_car');
  assert.equal(achRes2.ok, false);
  assert.equal(state.cash, cashAfterClaim);

  // POT6 round-trip preserves dailyHistory (<=7), fuelLitersByType, achievementUnlockedAt, staff roster
  const code = exportSaveCode(extractSaveData(state));
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(imp.data!.dailyHistory.length, 7);
  assert.equal(imp.data!.dailyHistory[6].dayNumber, 10);
  assert.equal(imp.data!.dailyHistory[6].staffSalaryExpense, 150);
  assert.equal(imp.data!.achievementUnlockedAt.ach_first_car, state.achievementUnlockedAt.ach_first_car);
  assert.equal(imp.data!.stats.fuelLitersByType.benzin, state.stats.fuelLitersByType.benzin);

  // Stats export includes daily payroll breakdown & history
  const jsonExport = JSON.parse(buildStatsExportJson(state)) as Record<string, unknown>;
  assert.equal(typeof jsonExport.staffDailySalary, 'number');
  assert.equal(typeof jsonExport.staffShiftPremiumDaily, 'number');
  assert.ok(Array.isArray(jsonExport.dailyHistory));
  const csvExport = buildStatsExportCsv(state);
  assert.ok(csvExport.includes('Günlük Personel Maaşı'));

  // Legacy save with fatigue/restingSec/energy/status:'resting' loads cleanly into 3D v1.2 without fatigue effects
  selectSaveMode('3d');
  try {
    const legacyRaw = extractSaveData(state) as unknown as Record<string, unknown>;
    legacyRaw.staff = { ...(state.staff as unknown as Record<string, number>), attendant: 1 };
    legacyRaw.staffOps = { shiftMode: 'double', fatigue: 92, restingSec: 18, training: { attendant: 2 } };
    legacyRaw.staffRoster = [
      { id: 'attendant_1', role: 'attendant', name: 'Ahmet Yılmaz', level: 4, xp: 30, energy: 12, status: 'resting', shift: 'day' },
    ];
    delete legacyRaw.dailyHistory;
    delete legacyRaw.achievementUnlockedAt;
    const legacyCode = exportSaveCode(legacyRaw as unknown as ReturnType<typeof extractSaveData>);
    const legacyImp = importSaveCode(legacyCode);
    assert.equal(legacyImp.ok, true);
    assert.equal(legacyImp.data!.staffOps.fatigue, 0);
    assert.equal(legacyImp.data!.staffOps.restingSec, 0);
    assert.equal(legacyImp.data!.staffOps.training.attendant, 2);
    assert.equal(legacyImp.data!.staffRoster?.[0].name, 'Ahmet Yılmaz');
    assert.equal(legacyImp.data!.staffRoster?.[0].level, 4);
    assert.equal(legacyImp.data!.staffRoster?.[0].status, 'working');
    assert.equal(legacyImp.data!.dailyHistory?.length, 1);
    assert.equal(legacyImp.data!.dailyHistory?.[0].dayNumber, 10);
  } finally {
    selectSaveMode('classic');
  }
});

test('v1.2 Patch notes include 3D Beta v1.2 without altering Classic v23.0 history', () => {
  const v12 = PATCH_NOTES.find((p) => p.version === '3D Beta v1.2');
  const v23 = PATCH_NOTES.find((p) => p.version === 'v23.0');
  assert.ok(v12, '3D Beta v1.2 release notes must exist');
  assert.ok(v23, 'Classic v23.0 release notes must stay intact');
  assert.equal(v12.title, 'Personel Yönetimi ve Arayüz Yenilemesi');
  assert.ok(v12.items.length >= 9);
});

test('v1.2 regression 1: dailyTracker preserves intraday finance, breakdowns, fuel types, and fractions across save and POT6 round-trip', () => {
  const mkScenario = () => {
    const st = createRuntimeState(createInitialSaveData('Gun Ici Kayit'), true);
    st.started = true;
    st.dayCount = 2;
    st.dayTimeHours = 6.0;
    st.cash = 10_000;
    st.staff.attendant = 1;
    syncStaffRosterWithCounts(st);
    st.staffRoster[0].level = 5; // 180 TL/day -> 1 TL/simSec
    return st;
  };

  // Control game (never saved/reloaded) vs saved/reloaded game
  const control = mkScenario();
  const game = mkScenario();

  for (let i = 0; i < 360; i++) {
    stepEconomy(control, 0.25, () => 0.5);
    stepEconomy(game, 0.25, () => 0.5);
  }
  assert.ok(Math.abs(game.dayTimeHours - 18.0) < 1e-6);
  assert.ok(Math.abs(game.cash - 9910) < 1e-6);
  assert.ok(Math.abs(game.dailyTracker.staffSalaryExpense - 90) < 1e-6);
  assert.ok(Math.abs(game.dailyTracker.expenseTotal - 90) < 1e-6);

  // Add non-zero categorized revenues, shift premium, customer counts, facility revenue, fuel types, and fractional amounts
  for (const st of [control, game]) {
    addCash(st, 420.5, 'fuel');
    addCash(st, 115.25, 'market');
    addCash(st, 88.75, 'cafe');
    addCash(st, 210.5, 'vehicleService');
    addCash(st, 45.25, 'other');
    spendCash(st, 13.375, 'shiftPremium');
    spendCash(st, 22.5, 'ad');
    recordDailyMetric(st, {
      carsServed: 7,
      evCharged: 2,
      litersSold: 185.5,
      fuelType: 'benzin',
      motelCheckouts: 1,
      tip: 34,
      newVehiclesUnlocked: 2,
      facilityName: '7/24 Ekspres Market',
      facilityRevenue: 115.25,
    });
    recordDailyMetric(st, { litersSold: 64.25, fuelType: 'dizel' });
    recordDailyMetric(st, { litersSold: 30.75, fuelType: 'lpg' });
  }

  // Normal atomic save + reload
  const storage = makeMemoryStorage();
  assert.equal(saveGameAtomic(extractSaveData(game), storage), true);
  const loaded1 = loadGameSafe(storage);
  assert.equal(loaded1.found, true);
  const resumed1 = createRuntimeState(loaded1.data, true);
  resumed1.started = true;

  // POT6 export + import + reload (repeated load must NOT charge again)
  const pot6 = exportSaveCode(extractSaveData(resumed1));
  const imp = importSaveCode(pot6);
  assert.equal(imp.ok, true);
  const resumed2 = createRuntimeState(imp.data!, true);
  resumed2.started = true;

  assert.ok(Math.abs(resumed2.cash - control.cash) < 1e-6, 'cash must stay identical across reload');
  assert.ok(Math.abs(resumed2.dailyTracker.staffSalaryExpense - 90) < 1e-6, 'staffSalaryExpense must survive save/reload');
  assert.ok(Math.abs(resumed2.dailyTracker.shiftPremiumExpense - 13.375) < 1e-6, 'fractional shiftPremium must survive');
  assert.ok(Math.abs(resumed2.dailyTracker.expenseTotal - control.dailyTracker.expenseTotal) < 1e-6);
  assert.ok(Math.abs(resumed2.dailyTracker.revenueTotal - control.dailyTracker.revenueTotal) < 1e-6);
  assert.ok(Math.abs((resumed2.dailyTracker.fuelRevenue ?? 0) - 420.5) < 1e-6);
  assert.ok(Math.abs((resumed2.dailyTracker.marketRevenue ?? 0) - 115.25) < 1e-6);
  assert.ok(Math.abs((resumed2.dailyTracker.cafeRevenue ?? 0) - 88.75) < 1e-6);
  assert.ok(Math.abs((resumed2.dailyTracker.vehicleServiceRevenue ?? 0) - 210.5) < 1e-6);
  assert.ok(Math.abs((resumed2.dailyTracker.otherRevenue ?? 0) - 45.25) < 1e-6);
  assert.equal(resumed2.dailyTracker.carsServed, 7);
  assert.equal(resumed2.dailyTracker.evCharged, 2);
  assert.equal(resumed2.dailyTracker.motelCheckouts, 1);
  assert.equal(resumed2.dailyTracker.newVehiclesUnlocked, 2);
  assert.equal(resumed2.dailyTracker.highestTip, 34);
  assert.ok(Math.abs(resumed2.dailyTracker.litersSold - 280.5) < 1e-6);
  assert.deepEqual(resumed2.dailyTracker.fuelLitersByType, { benzin: 185.5, dizel: 64.25, lpg: 30.75 });
  assert.equal(resumed2.dailyTracker.facilityRevenue['7/24 Ekspres Market'], 115.25);

  // Repeated reload must not re-charge cash or alter dailyTracker
  const cashBeforeReimport = resumed2.cash;
  const reimp = importSaveCode(pot6);
  assert.equal(reimp.ok, true);
  const resumed3 = createRuntimeState(reimp.data!, true);
  assert.equal(resumed3.cash, cashBeforeReimport);
  assert.deepEqual(resumed3.dailyTracker, resumed2.dailyTracker);

  // Continue both games to midnight (18:00 -> 24:00 = 45s = 180 * 0.25s) and compare finalized Z-Reports
  for (let i = 0; i < 180; i++) {
    stepEconomy(control, 0.25, () => 0.5);
    stepEconomy(resumed2, 0.25, () => 0.5);
  }
  assert.ok(control.lastDailyReport && resumed2.lastDailyReport);
  assert.deepEqual(resumed2.lastDailyReport, control.lastDailyReport);
  // Day close resets dailyTracker cleanly
  assert.equal(resumed2.dailyTracker.revenueTotal, 0);
  assert.equal(resumed2.dailyTracker.expenseTotal, 0);
  assert.equal(resumed2.dailyTracker.carsServed, 0);

  // Corrupt/negative dailyTracker fields sanitize safely; missing dailyTracker does NOT copy lastDailyReport
  const corruptRaw = extractSaveData(control) as unknown as Record<string, unknown>;
  corruptRaw.dailyTracker = {
    revenueTotal: Number.NaN,
    expenseTotal: -999,
    carsServed: -5,
    fuelLitersByType: { benzin: -10, dizel: 'bad', lpg: 12.5 },
  };
  const corruptImp = importSaveCode(exportSaveCode(corruptRaw as unknown as ReturnType<typeof extractSaveData>));
  assert.equal(corruptImp.ok, true);
  const corruptRt = createRuntimeState(corruptImp.data!, true);
  assert.equal(corruptRt.dailyTracker.revenueTotal, 0);
  assert.equal(corruptRt.dailyTracker.expenseTotal, 0);
  assert.equal(corruptRt.dailyTracker.carsServed, 0);
  assert.deepEqual(corruptRt.dailyTracker.fuelLitersByType, { benzin: 0, dizel: 0, lpg: 12.5 });

  const legacyRaw = extractSaveData(control) as unknown as Record<string, unknown>;
  delete legacyRaw.dailyTracker;
  const legacyImp = importSaveCode(exportSaveCode(legacyRaw as unknown as ReturnType<typeof extractSaveData>));
  assert.equal(legacyImp.ok, true);
  const legacyRt = createRuntimeState(legacyImp.data!, true);
  assert.equal(legacyRt.dailyTracker.revenueTotal, 0);
  assert.equal(legacyRt.dailyTracker.expenseTotal, 0);
  assert.equal(legacyRt.lastDailyReport?.revenueTotal, control.lastDailyReport.revenueTotal);

  // Branch expansion resets dailyTracker cleanly
  addCash(resumed2, 500, 'fuel');
  resumed2.cash = 1_000_000;
  resumed2.stats.totalEarned = 1_000_000;
  resumed2.upgrades.pumps = 6;
  resumed2.stationExpansion = 4;
  expandToNextBranch(resumed2);
  assert.equal(resumed2.dailyTracker.revenueTotal, 0);
  assert.equal(resumed2.dailyTracker.expenseTotal, 0);
});

test('v1.2 regression 2: classic mode preserves b5e7023 staff economy independently from 3D v1.2', () => {
  const mkPair = (mode: 'classic' | '3d', shift: 'standard' | 'extended' | 'double') => {
    const createFn = createRuntimeState as (
      save: ReturnType<typeof createInitialSaveData>,
      hasSave: boolean,
      mode?: 'classic' | '3d'
    ) => ReturnType<typeof createRuntimeState>;
    const st = createFn(createInitialSaveData('Mod Test'), true, mode);
    st.started = true;
    st.dayTimeHours = 8.0;
    st.cash = 10_000;
    st.staff.attendant = 1;
    st.staff.cashier = 1;
    st.staff.warehouseClerk = 1;
    syncStaffRosterWithCounts(st);
    for (const m of st.staffRoster) m.level = 5;
    setShiftMode(st, shift);
    return st;
  };

  // Standard shift: classic charges 0 TL/sec (b5e7023), 3D charges daily salaries
  const cStd = mkPair('classic', 'standard');
  const dStd = mkPair('3d', 'standard');
  assert.equal(getFinanceSummary(cStd).staffWagePerMin, 0);
  assert.ok(getFinanceSummary(dStd).staffWagePerMin > 0);
  for (let i = 0; i < 360; i++) {
    stepEconomy(cStd, 0.25, () => 0.5);
    stepEconomy(dStd, 0.25, () => 0.5);
  }
  assert.equal(cStd.dailyTracker.expenseTotal, 0, 'classic standard shift must charge 0 staff wage');
  assert.ok(cStd.staffOps.fatigue > 25, 'classic standard shift must build fatigue as in b5e7023');
  assert.ok(getStaffEfficiencyMultiplier(cStd) < 1.0, 'classic fatigue > 25 must reduce efficiency');
  assert.equal(dStd.staffOps.fatigue, 0, '3D v1.2 must remain fatigue-free');
  assert.ok(dStd.dailyTracker.staffSalaryExpense > 200, '3D v1.2 must collect daily salary');

  // Extended shift: classic charges 3.5 TL/sec (210 TL/min -> 315 TL in 90s), never combined with v1.2 salaries
  const cExt = mkPair('classic', 'extended');
  assert.equal(getFinanceSummary(cExt).staffWagePerMin, 210);
  for (let i = 0; i < 360; i++) stepEconomy(cExt, 0.25, () => 0.5);
  assert.ok(Math.abs(cExt.dailyTracker.expenseTotal - 315) < 1e-4, `classic extended 90s wage should be 315, got ${cExt.dailyTracker.expenseTotal}`);

  // Double shift: classic charges 5.0 TL/sec (300 TL/min -> 450 TL in 90s)
  const cDbl = mkPair('classic', 'double');
  assert.equal(getFinanceSummary(cDbl).staffWagePerMin, 300);
  for (let i = 0; i < 360; i++) stepEconomy(cDbl, 0.25, () => 0.5);
  assert.ok(Math.abs(cDbl.dailyTracker.expenseTotal - 450) < 1e-4, `classic double 90s wage should be 450, got ${cDbl.dailyTracker.expenseTotal}`);

  // Warehouse clerk discount: classic stays 6% per clerk (b5e7023), 3D scales with Lv.5 (8.4%)
  cStd.supplies.marketStock = 0;
  dStd.supplies.marketStock = 0;
  assert.equal(getSupplyOrderQuote(cStd, 'marketStock').discountPct, 6);
  assert.equal(getSupplyOrderQuote(dStd, 'marketStock').discountPct, 8.4);

  // Forged runtimeMode inside save payload can NEVER override trusted runtime mode
  const forged = extractSaveData(dStd) as unknown as Record<string, unknown>;
  forged.runtimeMode = '3d';
  const loadedAsClassic = createRuntimeState(forged as unknown as ReturnType<typeof extractSaveData>, true, 'classic');
  assert.equal(loadedAsClassic.runtimeMode, 'classic');
  assert.equal(getFinanceSummary(loadedAsClassic).staffWagePerMin, 0);
  forged.runtimeMode = 'classic';
  const loadedAs3d = createRuntimeState(forged as unknown as ReturnType<typeof extractSaveData>, true, '3d');
  assert.equal(loadedAs3d.runtimeMode, '3d');
  assert.ok(getFinanceSummary(loadedAs3d).staffWagePerMin > 0);
});

test('v1.2 regression 3: midnight salary & shift premium split accurately across old day report and new day tracker', () => {
  const mkMidnight = (dayTimeHours: number, cash: number, shift: 'standard' | 'double' = 'standard') => {
    const st = createRuntimeState(createInitialSaveData('Gece Yarisi'), true);
    st.started = true;
    st.dayCount = 1;
    st.dayTimeHours = dayTimeHours;
    st.cash = cash;
    st.staff.attendant = 1;
    syncStaffRosterWithCounts(st);
    st.staffRoster[0].level = 5; // 180 TL/day -> 1 TL/simSec
    setShiftMode(st, shift);
    return st;
  };

  // 1) 23.99 + 0.25s => 0.075s old day, 0.175s new day; prior 10.45 + 0.075 = 10.525 -> rounds to 11 TL
  const s1 = mkMidnight(23.99, 100);
  s1.dailyTracker.staffSalaryExpense = 10.45;
  s1.dailyTracker.expenseTotal = 10.45;
  const ev1 = stepEconomy(s1, 0.25, () => 0.5);
  assert.ok(ev1.dailyReportGenerated, 'midnight crossing must generate Z-report');
  assert.ok(Math.abs(100 - s1.cash - 0.25) < 1e-9);
  assert.equal(ev1.dailyReportGenerated.staffSalaryExpense, 11, '10.45 + 0.075 = 10.525 must round to 11');
  assert.equal(ev1.dailyReportGenerated.expenseTotal, 11);
  assert.ok(Math.abs(s1.dailyTracker.staffSalaryExpense - 0.175) < 1e-6, `new day salary should be 0.175, got ${s1.dailyTracker.staffSalaryExpense}`);
  assert.ok(Math.abs(s1.dailyTracker.expenseTotal - 0.175) < 1e-6);

  // 2) Shift premium (double = +15%) splits identically across midnight
  const sPrem = mkMidnight(23.99, 100, 'double');
  sPrem.dailyTracker.staffSalaryExpense = 10.45;
  sPrem.dailyTracker.shiftPremiumExpense = 2.49;
  sPrem.dailyTracker.expenseTotal = 12.94;
  const evPrem = stepEconomy(sPrem, 0.25, () => 0.5);
  assert.ok(evPrem.dailyReportGenerated);
  assert.ok(Math.abs(100 - sPrem.cash - 0.2875) < 1e-9);
  assert.equal(evPrem.dailyReportGenerated.staffSalaryExpense, 11); // 10.45 + 0.075
  assert.equal(evPrem.dailyReportGenerated.shiftPremiumExpense, 3); // 2.49 + 0.01125 = 2.50125 -> 3
  assert.ok(Math.abs(sPrem.dailyTracker.staffSalaryExpense - 0.175) < 1e-6);
  assert.ok(Math.abs(sPrem.dailyTracker.shiftPremiumExpense - 0.02625) < 1e-6);

  // 3) Exact boundary step (lands right on 24.00): 100% belongs to old day, 0 to new day
  const exactStart = 24 - 0.25 * (24 / GAME_DAY_DURATION_SEC);
  const sExact = mkMidnight(exactStart, 100);
  sExact.dailyTracker.staffSalaryExpense = 10.3;
  sExact.dailyTracker.expenseTotal = 10.3;
  const evExact = stepEconomy(sExact, 0.25, () => 0.5);
  assert.ok(evExact.dailyReportGenerated);
  assert.equal(evExact.dailyReportGenerated.staffSalaryExpense, 11); // 10.3 + 0.25 = 10.55 -> 11
  assert.equal(sExact.dailyTracker.staffSalaryExpense, 0);
  assert.equal(sExact.dailyTracker.expenseTotal, 0);

  // 4) Low cash across midnight: only actual cash paid is recorded (0.075 old day + 0.025 new day)
  const sLow = mkMidnight(23.99, 0.10);
  const evLow = stepEconomy(sLow, 0.25, () => 0.5);
  assert.ok(evLow.dailyReportGenerated);
  assert.equal(sLow.cash, 0);
  assert.ok(Math.abs(sLow.dailyTracker.staffSalaryExpense - 0.025) < 1e-6);
  assert.ok(Math.abs(sLow.dailyTracker.expenseTotal - 0.025) < 1e-6);

  // 5) Step size parity across midnight (5 x 0.05s vs 1 x 0.25s) and 1.5x gameSpeed
  const sFine = mkMidnight(23.99, 100);
  for (let i = 0; i < 5; i++) stepEconomy(sFine, 0.05, () => 0.5);
  assert.ok(Math.abs(sFine.cash - s1.cash) < 1e-6);
  assert.ok(Math.abs(sFine.dailyTracker.staffSalaryExpense - 0.175) < 1e-6);

  const sFast = mkMidnight(23.99, 100);
  sFast.settings.gameSpeed = 1.5; // simDt = 0.375 -> 0.075 old, 0.300 new
  const evFast = stepEconomy(sFast, 0.25, () => 0.5);
  assert.ok(evFast.dailyReportGenerated);
  assert.ok(Math.abs(100 - sFast.cash - 0.375) < 1e-9);
  assert.ok(Math.abs(sFast.dailyTracker.staffSalaryExpense - 0.3) < 1e-6);

  // 6) Paused, God Mode, and timeLock guards
  const sPaused = mkMidnight(23.99, 100);
  sPaused.started = false;
  assert.equal(stepEconomy(sPaused, 0.25, () => 0.5).dailyReportGenerated, null);
  assert.equal(sPaused.cash, 100);

  const sGod = mkMidnight(23.99, 100);
  sGod.settings.godMode = true;
  const evGod = stepEconomy(sGod, 0.25, () => 0.5);
  assert.ok(evGod.dailyReportGenerated);
  assert.equal(sGod.cash, 100);
  assert.equal(sGod.dailyTracker.staffSalaryExpense, 0);

  const sLock = mkMidnight(23.99, 100);
  sLock.settings.timeLock = 'night';
  const evLock = stepEconomy(sLock, 0.25, () => 0.5);
  assert.equal(evLock.dailyReportGenerated, null);
  assert.ok(Math.abs(sLock.dailyTracker.staffSalaryExpense - 0.25) < 1e-6);
});
