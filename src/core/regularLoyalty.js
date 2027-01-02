const outcomes = { full: 5, assisted: 8, delayed: -5, partial: -8 };
const labels = { full: "Tam dolum", assisted: "Yardımlı dolum", delayed: "Uzun bekleme", partial: "Eksik yakıt" };

export function loyaltyLevel(score) {
  return score >= 95 ? "Efsane" : score >= 75 ? "Altın" : score >= 50 ? "Sadık" : score >= 25 ? "Düzenli" : "Tanıdık";
}

export function visitLabel(visit) {
  return labels[visit.result] + " · " + Math.round(visit.amount).toLocaleString("tr-TR") + " TL";
}

const bounded = (value, max) => Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : 0;

export function loyaltyData(raw) {
  const recent = Array.isArray(raw.recent) ? raw.recent.slice(-3) : [];
  return {
    loyalty: Math.floor(bounded(raw.loyalty, 100)),
    spent: bounded(raw.spent, 1e12),
    recent: recent.filter(v => typeof v?.result === "string" && Object.hasOwn(outcomes, v.result))
      .map(v => ({ day: Math.floor(bounded(v.day, 1e7)), result: v.result, amount: bounded(v.amount, 1e9) })),
  };
}

export function completeVisit(record, info, day) {
  const result = info.partial ? "partial" : info.delayed ? "delayed" : info.assisted ? "assisted" : "full";
  const previous = loyaltyData(record);
  const amount = bounded(info.amount, 1e9);
  record.loyalty = bounded(previous.loyalty + outcomes[result], 100);
  record.spent = bounded(previous.spent + amount, 1e12);
  record.recent = [...previous.recent.slice(-2), { day, amount, result }];
}
