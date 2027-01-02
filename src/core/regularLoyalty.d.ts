export interface RegularVisit {
  day: number;
  amount: number;
  result: "partial" | "delayed" | "assisted" | "full";
}
export function loyaltyLevel(score: number): string;
export function visitLabel(visit: RegularVisit): string;
