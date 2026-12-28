import type { SupplyId, FuelType, StaffId } from './types';

export type Shipping = 'standard' | 'express' | 'bulk';
export type Priority = 'balanced' | 'group' | 'normal';
export type ProductId = 'water' | 'sandwich' | 'coffee' | 'simit' | 'pack' | 'meal';

export interface TripReport {
  chapter: number;
  serial: number;
  guests: number;
  served: number;
  revenue: number;
  materials: number;
  overtime: number;
  bonus: number;
  profit: number;
  wait: number;
  regular: number;
  comment: string;
  success: boolean;
}

export interface Trip extends TripReport {
  phase: 'prep' | 'arrival' | 'service' | 'departure' | 'result';
  elapsed: number;
  duration: number;
  service: number;
  reserved: boolean;
  stock: SupplyId;
  product: ProductId;
  units: number;
  price: number;
  fuel: FuelType;
  liters: number;
  rooms: number;
  progress: number;
  problem: string;
  small: boolean;
  delay: number;
}

export interface RouteState {
  unitCosts: Partial<Record<FuelType | SupplyId, number>>;
  booked: number;
  declined: number;
  terminal: number;
  autoEnabled:boolean; autoChapter:number; remainingSec:number;
  wins: number[];
  serial: number;
  active: Trip | null;
  reports: TripReport[];
  shipping: Shipping;
  priority: Priority;
  products: ProductId[];
  specialties: Partial<Record<StaffId, 'fast' | 'save'>>;
  visits: number[];
  preset: Priority;
}
