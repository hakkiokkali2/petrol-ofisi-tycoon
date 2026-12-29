export function computeNightFactor(hours: number): number {
  if (hours >= 20.5 || hours < 5.2) return 1.0;
  if (hours >= 17.5 && hours < 20.5) return (hours - 17.5) / 3.0;
  if (hours >= 5.2 && hours < 7.8) return 1.0 - (hours - 5.2) / 2.6;
  return 0;
}
