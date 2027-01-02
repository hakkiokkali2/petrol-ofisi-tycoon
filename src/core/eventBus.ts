import type {
  BrandColorId,
  DailyZReport,
  DecorSlotId,
  DecorationId,
  DynamicEventId,
  FacilityId,
  FacilityPriceTier,
  FacilitySubUpgradeId,
  FestivalThemeId,
  FlagStyle,
  FuelType,
  HospitalityFacilityId,
  InvestmentId,
  PricingPolicy,
  RearFacilityId,
  SeasonId,
  StaffId,
  StationExpansionTier,
  StationUpgradeId,
  SupplyId,
  TabId,
  ThemeMode,
} from './types';

export interface GameEvents {
  'state:changed': void;
  'hud:tick': void;
  'station:nameChanged': string;
  'station:expanded': StationExpansionTier;
  'station:brandColorChanged': { brandColor: BrandColorId };
  'office:upgraded': { level: number };
  'rearLand:unlocked': void;
  'rearFacility:bought': { id: RearFacilityId; level: number };
  'loan:changed': void;
  'camera:resetView': void;
  'camera:zoomChanged': { zoomed: boolean; zoomFactor: number };
  'policy:changed': PricingPolicy;
  'upgrade:bought': {
    category: 'station' | 'staff' | 'facility' | 'investment';
    id: StationUpgradeId | StaffId | FacilityId | InvestmentId;
    level: number;
  };
  'tanker:dispatch': {
    target: FuelType | 'all';
    deliveries: Partial<Record<FuelType, number>>;
    liters: number;
    cost: number;
    auto: boolean;
  };
  'tanker:refillComplete': { target: FuelType | 'all'; liters: number };
  'pump:fault': { index: number };
  'pump:repair': { index: number };
  'scene:service': {shop:import('./serviceOrders').Shop};
  'scene:focusUpgrade': {
    tab: TabId;
    selector: string;
    openShopId?: FacilityId;
    openOffice?: boolean;
    openRearLand?: boolean;
    openEastWing?: boolean;
    openDecorSlot?: DecorSlotId;
  };
  'scene:giftReveal': {
    kind: 'facility' | 'pump' | 'parkingLot' | 'airWater' | 'rearFacility' | 'office' | 'hospitality';
    id?: string;
    pumpIndex?: number;
  };
  'scene:startBuyPlacement': import('../game/three/buyPlacement').PurchasePlacementRequest;
  'scene:buyPlacementClosed': { committed: boolean; structureId: string };
  'editor:cancel': void;
  'facility:serviceComplete': {
    facility: 'carWash' | 'tireService' | 'evCharger' | 'market' | 'highwayCafe';
    amount: number;
  };
  'facility:subUpgradeBought': {
    facilityId: FacilityId;
    subId: FacilitySubUpgradeId;
    level: number;
  };
  'facility:priceChanged': {
    facilityId: FacilityId;
    tier: FacilityPriceTier;
  };
  'decision:spawnBuses': number;
  'overdrive:started': void;
  'spill:cleaned': { amount: number };
  'event:started': DynamicEventId;
  'event:ended': DynamicEventId;
  'competitor:priceWar': { active: boolean; remainingSec: number };
  'theme:changed': ThemeMode;
  'ftue:advance': { step: number; completed: boolean };
  'toast': { text: string; tone?: 'info' | 'success' | 'warn' | 'gold' };
  'game:started': void;
  'game:branchExpanded': number;
  'game:reset': void;
  'settings:changed': void;
  'security:theftCaught': { amount: number; autoCaught: boolean };
  'season:changed': { season: SeasonId; label: string };
  'flag:changed': { flagStyle: FlagStyle };
  'godMode:changed': { enabled: boolean };
  'eastWing:unlocked': void;
  'hospitality:bought': { id: HospitalityFacilityId; level: number };
  'supply:dispatch': {
    target: SupplyId | 'all';
    deliveries: Partial<Record<SupplyId, number>>;
    cost: number;
    auto: boolean;
  };
  'supply:delivered': { target: SupplyId | 'all' };
  'staff:promoted': { memberId: string; name: string; role: StaffId; level: number };
  'catalog:unlocked': { id: string; name: string; reward: number };
  'day:zReport': DailyZReport;
  'motel:dawnCheckout': { guests: number; revenue: number };
  'decor:changed': { slotId?: DecorSlotId; decorId?: DecorationId | null };
  'festival:changed': { theme: FestivalThemeId };
}

type Handler<T> = (payload: T) => void;

export class EventBus {
  private listeners = new Map<keyof GameEvents, Set<Handler<unknown>>>();

  on<K extends keyof GameEvents>(event: K, handler: Handler<GameEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as Handler<unknown>);
    return () => {
      set?.delete(handler as Handler<unknown>);
    };
  }

  hasListeners<K extends keyof GameEvents>(event: K): boolean {
    const set = this.listeners.get(event);
    return Boolean(set && set.size > 0);
  }

  emit<K extends keyof GameEvents>(
    event: K,
    ...args: GameEvents[K] extends void ? [] : [GameEvents[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    const payload = args[0];
    for (const handler of set) {
      handler(payload);
    }
  }
}
