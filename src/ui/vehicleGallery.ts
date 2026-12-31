import { iconSvg } from "../assets/svgIcons";
import { galleryIds, VEHICLE_LABELS, normalizeGallery } from "../core/vehicleGallery";
import type { RuntimeGameState } from "../core/types";
import { ALL_BODIES, ADVENTURE_BODIES, COMMERCIAL_BODIES, HEAVY_BODIES, BIKE_BODIES } from "../game/three/bodyVariants.js";

const groups = [
  ["Binek", "sedan suv beetle supercar rally limousine ev_sedan ev_suv ev classic_club vip influencer"],
  ["Arazi ve özel", "camper"],
  ["Ticari", "taxi van minibus bus courier"],
  ["Ağır vasıta", "truck tir"],
  ["Motosiklet", "motorcycle"],
  ["Hizmet", "supply_truck helicopter ambulance police"],
] as const;
const categories = new Map<string, number>();
groups.forEach(([, ids], i) => ids.split(" ").forEach(id => categories.set(id, i)));
for (const body of ALL_BODIES) categories.set(body.id,
  BIKE_BODIES.includes(body) ? 4 : HEAVY_BODIES.includes(body) ? 3 :
  COMMERCIAL_BODIES.includes(body) ? 2 : ADVENTURE_BODIES.includes(body) ? 1 : 0);

function hint(id: string) {
  const base = ALL_BODIES.find(b => b.id === id)?.base ?? id;
  if (id === "electric_bike" || base.startsWith("ev")) return "Şarj istasyonu";
  switch (base) {
    case "motorcycle": return "Motorcu konvoyu";
    case "classic_club": return "Klasik araç buluşması";
    case "helicopter": return "Helikopter pisti";
    case "supply_truck": return "Tedarik teslimatı";
    case "camper": return "Mini otel";
    case "beetle": return "Lokanta";
    case "supercar": return "Detaylı bakım garajı";
    case "tir": return "Ağır vasıta pompası";
    case "van": return "Sürücü molası";
    default: return "Yakıt pompası";
  }
}

const vehicles = galleryIds.map((id, index) => ({
  id, index, group: categories.get(id)!, source: hint(id),
})).sort((a,b) => a.group - b.group);

export class VehicleGallery {
  private page = 0;
  private filter = "all";
  private group = -1;

  change(control: string, value: string) {
    if (control === "page") {
      this.page = Math.max(0, this.page + Number(value));
      return;
    }
    this.page = 0;
    if (control === "filter") this.filter = value;
    if (control === "group") this.group = Number(value);
  }

  render(state: RuntimeGameState) {
    const entries = state.vehicleGallery3d ?? normalizeGallery(undefined, state.vehicleCatalog);
    const total = vehicles.length;
    const found = Object.keys(entries).length;
    const pct = total > 0 ? Math.round((found / total) * 100) : 0;
    const matches = vehicles.filter(({ id, group }) =>
      (this.group < 0 || this.group === group) &&
      (this.filter === "all" || Boolean(entries[id]) === (this.filter === "found"))
    );
    const pages = Math.max(0, Math.ceil(matches.length / 8));
    this.page = pages > 0 ? Math.max(0, Math.min(this.page, pages - 1)) : 0;
    const start = this.page * 8;
    const tabs = [
      ["all", "Tümü", total],
      ["found", "Keşfedilen", found],
      ["missing", "Kalan", total - found],
    ] as const;

    return `<section class="panel-section garage" data-card-id="stats-vehicle-catalog" aria-label="Araç Koleksiyonum">
      <header class="garage-header">
        <div class="garage-title-block">
          <h2>${iconSvg("car", 17)} <span>Araç Koleksiyonum</span></h2>
          <span class="garage-subtitle">${found === total ? "Tüm araç modelleri keşfedildi!" : "İstasyonda hizmet verdikçe 61 araç modelini keşfet"}</span>
        </div>
        <div class="garage-progress-meta">
          <strong class="catalog-progress-badge">${found} / ${total}</strong>
          <span class="garage-pct-pill">%${pct}</span>
        </div>
      </header>
      <progress aria-label="Keşif ilerlemesi %${pct}" value="${found}" max="${total}"></progress>
      <div class="garage-controls">
        <div class="garage-tabs" role="group" aria-label="Keşif filtresi">${tabs
          .map(([id, name, count]) =>
            `<button type="button" data-action="gallery" data-filter="${id}" aria-pressed="${this.filter === id}">${name} · ${count}</button>`
          )
          .join("")}</div>
        <select id="gallery-group" aria-label="Araç kategorisi">
          <option value="-1">Tüm kategoriler (${found}/${total})</option>
          ${groups
            .map(([name], i) => {
              const list = vehicles.filter((v) => v.group === i);
              const listFound = list.filter((v) => entries[v.id]).length;
              return `<option value="${i}" ${this.group === i ? "selected" : ""}>${name} · ${listFound}/${list.length}</option>`;
            })
            .join("")}
        </select>
      </div>
      <div class="garage-grid">${matches
        .slice(start, start + 8)
        .map(({ id, index, source, group }) => {
          const entry = entries[id];
          const num = String(index + 1).padStart(2, "0");
          const bgPos = `${(index % 8) * (100 / 7)}% ${Math.floor(index / 8) * (100 / 7)}%`;
          return `<article data-vehicle-id="${id}" class="garage-tile ${entry ? "seen" : "missing"}">
            <div class="garage-tile-top">
              <span class="garage-cat-tag">${groups[group][0]}</span>
              ${
                entry
                  ? `<span class="garage-status-badge is-seen" aria-label="Keşfedildi">${iconSvg("check", 11)}<span>Keşfedildi</span></span>`
                  : `<span class="garage-status-badge is-missing" aria-label="Keşfedilmedi">${iconSvg("lock", 11)}<span>#${num}</span></span>`
              }
            </div>
            <div class="garage-photo">
              <i style="background-position:${bgPos}" role="img" aria-label="${VEHICLE_LABELS[id]}"></i>
            </div>
            <div class="garage-tile-body">
              <h3>${VEHICLE_LABELS[id]}</h3>
              <p>${
                entry
                  ? `${entry.count} ziyaret${entry.firstSeenDay > 0 ? ` · İlk gün ${entry.firstSeenDay}` : ""}`
                  : `Kaynak: ${source}`
              }</p>
            </div>
          </article>`;
        })
        .join("")}</div>
      ${
        !matches.length
          ? `<div class="garage-empty">${
              this.filter === "missing"
                ? "Seçili kategoride keşfedilmemiş araç kalmadı."
                : this.filter === "found"
                  ? "Seçili kategoride henüz keşfedilmiş araç yok."
                  : "Bu filtreyle eşleşen araç bulunamadı."
            }</div>`
          : ""
      }
      ${
        pages > 1
          ? `<nav class="garage-pagination" aria-label="Koleksiyon sayfaları">
              <button type="button" data-action="gallery" data-page="-1" ${this.page === 0 ? "disabled" : ""}>‹ Önceki</button>
              <span aria-live="polite">Sayfa ${this.page + 1} / ${pages}</span>
              <button type="button" data-action="gallery" data-page="1" ${this.page + 1 === pages ? "disabled" : ""}>Sonraki ›</button>
            </nav>`
          : ""
      }
    </section>`;
  }
}
