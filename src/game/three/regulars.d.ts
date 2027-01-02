export interface RegularRecord {
  id: string;
  name: string;
  plate: string;
  base: string;
  bodyId: string | null;
  paint: number;
  profile: string;
  visits: number;
  lastDay: number;
  loyalty: number;
  spent: number;
  recent: import("../../core/regularLoyalty.js").RegularVisit[];
}

export const MAX_REGULARS: number;
export function normalizeRegulars(raw: unknown): RegularRecord[];
export function collectRegularPlates(regulars: readonly RegularRecord[] | undefined): Set<string>;
export function pickRegularForVisit(
  regulars: readonly RegularRecord[] | undefined,
  base: string,
  activeIds?: ReadonlySet<string> | null,
  u?: number,
): RegularRecord | null;
export function recordCompletedRegular(
  regulars: RegularRecord[],
  info: {
    regularId?: string | null;
    token?: string;
    name?: string;
    plate?: string | null;
    base?: string;
    bodyId?: string | null;
    paint?: number;
    profile?: string;
    cancelled?: boolean;
    delayed?: boolean;
    assisted?: boolean;
    partial?: boolean;
    amount?: number;
  },
  dayNumber?: number,
): RegularRecord[];
