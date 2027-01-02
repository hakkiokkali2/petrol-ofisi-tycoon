import {
  STYLE_DECOR_SUGGESTIONS,
  compatiblePartsFor,
  styleFor,
  styleIds,
  styles,
} from "../../core/architecture";
import { DECORATION_DEFS, DECOR_SLOT_IDS } from "../../core/config";
import { isDecorSlotUnlocked } from "../../core/economy";
import { formatTL } from "../../core/format";

export function renderWorkshopPartRows({
  container,
  targetId,
  repId,
  level,
  targets,
  draft,
  compact = false,
}) {
  const partDefs = compatiblePartsFor(repId, level);
  const buildSig = `${targetId}:${level}:${compact ? "c" : "f"}:${partDefs.map((p) => p.key).join(",")}`;
  if (container.dataset.sig !== buildSig) {
    container.dataset.sig = buildSig;
    container.replaceChildren();
    for (const def of partDefs) {
      const row = document.createElement("div");
      row.className = compact ? "ws-part-row is-compact" : "ws-part-row";
      row.dataset.partKey = def.key;

      const lbl = document.createElement("span");
      lbl.className = "ws-part-label";
      lbl.textContent = def.label;

      const sel = document.createElement("select");
      sel.className = "ws-part-select";
      sel.setAttribute("aria-label", def.label);
      sel.dataset.wsPart = def.key;
      sel.append(new Option("Yapı stili", "auto"));
      for (const sid of styleIds) {
        sel.append(new Option(styles[sid], sid));
      }
      const mixedOpt = new Option("Karışık", "__mixed__");
      mixedOpt.hidden = true;
      mixedOpt.disabled = true;
      sel.append(mixedOpt);
      row.append(lbl, sel);
      container.append(row);
    }
  }

  for (const sel of container.querySelectorAll("select[data-ws-part]")) {
    const key = sel.dataset.wsPart;
    const values = targets.map((id) => draft.partOverrides?.[id]?.[key] || "auto");
    const allSame = values.every((v) => v === values[0]);
    const baseStyle = styleFor(draft, repId);
    const firstOpt = sel.options[0];
    if (firstOpt) {
      const wantText = `Varsayılan (${styles[baseStyle]})`;
      if (firstOpt.textContent !== wantText) firstOpt.textContent = wantText;
    }
    const nextVal = allSame ? values[0] : "__mixed__";
    if (sel.value !== nextVal) sel.value = nextVal;
    sel.classList.toggle("is-custom", !allSame || values[0] !== "auto");
  }
}

export function pickWorkshopRecommendedDecorSlot(state) {
  const unlockedSlots = DECOR_SLOT_IDS.filter((sid) => isDecorSlotUnlocked(state, sid));
  const emptySlot = unlockedSlots.find((sid) => !state.decorations?.[sid]);
  return emptySlot || unlockedSlots[0] || DECOR_SLOT_IDS[0];
}

export function renderWorkshopDecorSuggestions({
  state,
  styleId,
  decorListEl,
  decorHeadingEl,
  decorSlotSummaryEl,
  lastSig,
}) {
  if (!decorListEl) return lastSig;
  const ids = STYLE_DECOR_SUGGESTIONS[styleId] || STYLE_DECOR_SUGGESTIONS.classic;
  const unlockedSlots = DECOR_SLOT_IDS.filter((sid) => isDecorSlotUnlocked(state, sid));
  const emptySlots = unlockedSlots.filter((sid) => !state.decorations?.[sid]);
  const placedCounts = {};
  for (const sid of unlockedSlots) {
    const placed = state.decorations?.[sid];
    if (placed) placedCounts[placed] = (placedCounts[placed] || 0) + 1;
  }
  if (decorHeadingEl) {
    const nextHeading = `${styles[styleId] || "Klasik"} için dekor önerileri`;
    if (decorHeadingEl.textContent !== nextHeading) decorHeadingEl.textContent = nextHeading;
  }
  if (decorSlotSummaryEl) {
    const nextSum =
      emptySlots.length > 0
        ? `${emptySlots.length} boş yuva hazır`
        : `${unlockedSlots.length} açık yuva dolu`;
    if (decorSlotSummaryEl.textContent !== nextSum) decorSlotSummaryEl.textContent = nextSum;
  }
  const sig =
    styleId +
    "|" +
    unlockedSlots.length +
    "|" +
    emptySlots.length +
    "|" +
    ids.map((id) => `${id}:${placedCounts[id] || 0}`).join(",");
  if (sig === lastSig) return lastSig;
  decorListEl.textContent = "";
  for (const decorId of ids) {
    const def = DECORATION_DEFS[decorId];
    if (!def) continue;
    const item = document.createElement("div");
    item.className = "ws-decor-item";
    const meta = document.createElement("div");
    meta.className = "ws-decor-meta";
    const title = document.createElement("strong");
    title.textContent = def.name;
    const sub = document.createElement("small");
    const count = placedCounts[decorId] || 0;
    const statusText =
      count > 0
        ? `Kurulu (${count})`
        : emptySlots.length > 0
          ? "Yerleştirmeye hazır"
          : "Açık yuva dolu";
    sub.textContent = `${formatTL(def.cost)} · +${def.starBonus.toFixed(2)}★ · ${statusText}`;
    meta.append(title, sub);
    const goBtn = document.createElement("button");
    goBtn.type = "button";
    goBtn.className = "ws-btn-secondary ws-decor-go";
    goBtn.dataset.wsDecorShop = decorId;
    goBtn.textContent = "Mağazada incele";
    item.append(meta, goBtn);
    decorListEl.append(item);
  }
  return sig;
}
