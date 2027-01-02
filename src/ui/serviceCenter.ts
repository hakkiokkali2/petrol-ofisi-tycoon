import type { RuntimeGameState } from "../core/types";
import { formatTL as money } from "../core/format";
import { getFacilityServiceSpeedMultiplier } from "../core/economy";
import {
  center,
  plate,
  moveShop,
  bays,
  workshops,
  shops,
  shopIds,
  parts,
  partCost,
  tasks,
  priorities,
  phases,
  price,
  requirement,
  hirePrice,
  dailyWage,
  hire,
  reserved,
  orderPart,
  upgradeShop,
  admit,
  cancelQueued,
  duration,
  payout,
  stockLimit,
  capacity,
  tireTasks,
  tireQuote,
  tireOptions,
  vipTasks,
  getServiceRecommendations,
  type Shop,
  type Center,
} from "../core/serviceOrders";
import { mountYard } from "../game/three/serviceYard.js";

const tabs = [
  "İşler",
  "Tesisler",
  "Hizmetler",
  "Parçalar",
  "Personel",
  "Rapor",
  "Genel bakış",
];
const info: Record<Shop, string> = {
  mechanic:
    "Otomobiller otomatik gelir. Boş lifte alınır, arıza tespiti veya bakım yapılır. Son kontrolden sonra ödeme alınır.",
  body: "Çizik veya göçükle gelen otomobilde panel ya da boya seti kullanılır. Onarım ve kontrol bitince araç teslim edilir.",
  heavy:
    "Tırlar geniş kanala girer. Lastik, aks veya uzun yol bakımı tamamlanınca ödeme yapıp ayrılır.",
  parking:
    "Atölye doluysa araç burada bekler. Yer açıldığında sıradaki araç otomatik alınır. Doğrudan gelir üretmez.",
  tow: "Çağrıyı 40 saniye içinde kabul et veya otomatik gönderimi aç. Çekici aracı boş mekanik bölmesine getirir. Arıza tespiti açık olmalı. Teslimde 6.500 TL ek ücret alınır.",
  depot:
    "Üçlü parça siparişlerini saklar. Her seviye parça başına dört yer açar, teslimatı iki saniye hızlandırır. Doğrudan gelir üretmez.",
};
const symbols = ["⚙", "◈", "▰", "⚑", "P", "▤"];
const speed = (id: Shop) => (id === "parking" ? 5 : id === "tow" ? 10 : 12);
function benefit(id: Shop, l: number) {
  if (id === "depot") return 6 + 4 * l + " adet / parça";
  if (id === "parking") return l * 2 + " bekleme cebi";
  if (!l) return "Kurulmadı";
  if (id === "tow")
    return (10 / (1 + 0.15 * (l - 1))).toFixed(1) + " sn tek yön";
  return (
    (id === "mechanic" ? 1 + Number(l >= 3) + Number(l === 5) : 1) +
    " bölme · hız +%" +
    (l - 1) * 10
  );
}
const styles = ["Endüstriyel", "Tuğla", "Cam", "Prestij"];
const names = ["Sedan", "SUV", "Taksi", "Panelvan"];
const button = (key: string, label: string, active = false, disabled = false) =>
  `<button data-key="${key}" aria-pressed="${active}" ${disabled ? "disabled" : ""}>${label}</button>`;
const row = (name: string, info: string, actions = "") =>
  `<article><div><strong>${name}</strong><small>${info}</small></div>${actions}</article>`;
const bar = (p: number) => `<progress value="${p}" max="1"></progress>`;
function report(title: string, d: Center["today"]) {
  return row(
    title + " · " + d.count + " işlem",
    `Tahsilat ${money(d.sales)} · Parça ${money(d.materials)}<br>
    Katkı ${money(d.sales - d.materials)} · Ücretler ${money(d.wages)}<br>
    Ortalama bekleme ${Math.round(d.wait / Math.max(1, d.count))} sn · Ek alışveriş ${d.visits}<br>
    Yer yok ${d.noRoom} · Parça yok ${d.noStock}`,
  );
}

export function openCenter(
  s: RuntimeGameState,
  save: () => void,
  initial = 6,
  shop: Shop = "mechanic",
) {
  if (document.querySelector("dialog.service-center")) return;
  const c = center(s),
    view = { shop, preview: 0, watch: 0 };
  let tab = initial,
    confirm = false,
    filter = 0,
    partFilter = "all",
    selected = "",
    appearance = false;
  const scroll = new Map<number, number>();
  const el = document.createElement("dialog");
  el.className = "service-center";
  el.setAttribute("aria-label", "Otomotiv Servis Merkezi");
  el.innerHTML = `<header><b>Servis Merkezi</b><output></output>${button("x", "Kapat")}</header>
    <section><div class="stabs"></div><div class="yard"><canvas aria-label="Servis avlusu"></canvas><aside></aside></div>
    <div class="board"><nav></nav><div class="sbody"></div><footer role="status"></footer></div></section>`;
  document.body.append(el);
  el.showModal();
  const get = (q: string) => el.querySelector<HTMLElement>(q)!;
  const body = get(".sbody"),
    note = get("footer");
  let dispose: undefined | (() => void);
  try {
    dispose = mountYard(el.querySelector("canvas")!, s, view);
  } catch {
    get("canvas").replaceWith("3D görüntü açılamadı. İşlemler devam ediyor.");
  }
  function content() {
    const id = view.shop,
      l = c.levels[id],
      def = shops[id],
      req = requirement(s, id);
    const d = c.today;
    const recommendations = () => {
      const recs = getServiceRecommendations(s);
      const track = c.investment;
      const measured = track ? Math.max(0, track.days - 1) : 0;
      const comparison = track ? row(
        "Son önerilen yatırım · " + shops[track.shop].name,
        "Tahmin +" + money(track.estimate) + "/gün · " + measured + "/7 tam gün<br>" +
        (measured ? "Servis genelinde günlük brüt kazanç farkı " +
          money(Math.round(track.total / measured - track.baseline)) +
          " (diğer değişiklikler dahil)" : "Ölçüm yatırımı izleyen gün başlar."),
        "",
      ) : "";
      if (!recs.length) return comparison;
      const days = c.demandDays.length + 1;
      return (
        comparison + '<div class="sroi-head">Yatırım önerileri · Bugün dahil ' + days + ' gün</div>' +
        recs
          .map((r) => {
            const part = r.partIndex;
            const repeated = [...c.demandDays, { ...c.today, missed: c.missed }].filter(d =>
              part === undefined ? d.noRoom > 0 : part < 0 ? d.noStock > 0 : d.missed[part] > 0,
            ).length;
            const confidence = days === 7 && repeated >= 4 ? "yüksek" : days >= 3 && repeated >= 2 ? "orta" : "düşük";
            const meta =
              r.cost > 0
                ? "Maliyet: " +
                  money(r.cost) +
                  " · Tahmini geri dönüş: ~" +
                  r.paybackDays.toFixed(1).replace(".", ",") +
                  " gün (+" +
                  money(r.dailyGain) +
                  "/gün)"
                : "Ücretsiz ayar · Tahmini kazanç +" +
                  money(r.dailyGain) +
                  "/gün";
            return row(
              r.title,
              r.reason + "<br>" + meta + "<br>Güven " + confidence +
                " · " + repeated + "/" + days + " gün kayıp",
              button("rec-" + r.actionKey, r.actionLabel),
            );
          })
          .join("")
      );
    };
    const overview = () => {
      const stats = [
        ["Ciro", money(d.sales)],
        ["Katkı", money(d.sales - d.materials - d.wages)],
        ["Tamamlanan", d.count],
        ["Bekleyen", c.jobs.filter((j) => !j.phase).length],
        ["Parça", money(d.materials)],
        ["Maaş", money(d.wages)],
      ];
      const warnings = parts
        .map((p, i) =>
          c.missed[i]
            ? row(
                p + " · " + c.missed[i] + " iş kaçtı",
                c.shipments[i] ? "İkmal yolda" : c.inventory[i] + " adet kaldı",
                button("link-3", "Stoklara git"),
              )
            : "",
        )
        .join("");
      return (
        '<div class="kpis">' +
        stats.map(([a, b]) => "<div>" + a + "<b>" + b + "</b></div>").join("") +
        "</div>" +
        (c.call
          ? row(
              "Yol yardım çağrısı",
              Math.ceil(c.call) + " sn kaldı",
              button("link-0", "Çağrıya git"),
            )
          : "") +
        (!c.levels.mechanic
          ? row(
              "İlk adım · Mekanik servis",
              "Ofis 2 ve Lastik Atölyesi 2 ile açılır. Uzman işe almadan başlayabilirsin.",
            )
          : "") +
        warnings +
        recommendations() +
        (d.noRoom
          ? row(
              "Yer olmadığı için " + d.noRoom + " iş kaçtı",
              c.levels.parking < 5
                ? "Otopark yükseltmesi iki bekleme cebi açar."
                : "Yoğun işleri geçici olarak kapatabilirsin.",
              button(c.levels.parking < 5 ? "go-parking" : "tab-2", "İncele"),
            )
          : "") +
        shopIds
          .map((k, i) => {
            const jobs = c.jobs.filter(
                (j) => j.phase && tasks[j.task].shop === k,
              ),
              w = workshops.find((v) => v === k);
            const status = !c.levels[k]
              ? "Kurulmadı"
              : w
                ? jobs.length +
                  "/" +
                  bays(c, w) +
                  " bölme dolu · " +
                  Math.round(c.busy[workshops.indexOf(w)]) +
                  " sn ortalama kullanım"
                : k === "parking"
                  ? c.jobs.filter((j) => !j.phase).length +
                    "/" +
                    capacity(c) +
                    " cep dolu"
                  : k === "tow"
                    ? c.jobs.some((j) => j.pickup && j.phase < 4)
                      ? "Görevde"
                      : "Hazır"
                    : c.shipments.filter(Boolean).length + " sipariş yolda";
            return row(
              '<i class="' +
                (!c.levels[k] ? "off" : jobs.length ? "busy" : "ready") +
                '">' +
                symbols[i] +
                "</i> " +
                shops[k].name,
              status,
              button("go-" + k, c.levels[k] ? "Yönet" : "İncele"),
            );
          })
          .join("") +
        button("link-5", "Günlük rapor")
      );
    };
    if (tab === 6) return overview();
    if (tab === 1) {
      const cost = price(c, id),
        short = !s.settings.godMode && s.cash < cost;
      const conditions = [
        "Ofis Sv. " +
          def.office +
          (s.officeLevel >= def.office ? " ✓" : " gerekli"),
      ];
      if (id === "mechanic")
        conditions.push(
          "Lastik Sv. 2" + (s.facilities.tireService >= 2 ? " ✓" : " gerekli"),
        );
      if (id === "body" || id === "tow") {
        const m = id === "tow" ? 3 : 2;
        conditions.push(
          "Mekanik Sv. " + m + (c.levels.mechanic >= m ? " ✓" : " gerekli"),
        );
      }
      const crew = def.role
        ? def.role +
          " · isteğe bağlı<br>" +
          money(def.wage * 5) +
          " işe alım · " +
          money(def.wage) +
          "/gün · " +
          (id === "parking" ? "talep" : id === "tow" ? "çekici" : "işlem") +
          " hızı +%" +
          speed(id)
        : "İstasyonun depo görevlisi teslimatı hızlandırır. Yeni personel gerekmez.";
      return (
        row(
          def.name + " · " + (l ? "Sv. " + l + "/5" : "Kurulmadı"),
          info[id],
        ) +
        (l === 5
          ? row("En yüksek seviye", benefit(id, l))
          : row(
              (l ? "Sv. " + l + " → " + (l + 1) : "Kurulum") +
                " · " +
                money(cost),
              (l ? benefit(id, l) + " → " : "") +
                benefit(id, l + 1) +
                "<br>" +
                conditions.join(" · ") +
                (short
                  ? "<br>Eksik bakiye " + money(cost - s.cash)
                  : confirm
                    ? "<br>Kalan bakiye " +
                      money(s.cash - (s.settings.godMode ? 0 : cost))
                    : ""),
              confirm
                ? button("back", "Vazgeç") +
                    button("approve", "Onayla", true, !!req || short)
                : button("buy", l ? "Yükselt" : "Kur", true, !!req || short),
            )) +
        row(
          "Personel",
          crew,
          def.role && l ? button("link-4", "Personel") : "",
        ) +
        tasks
          .filter((t) => t.shop === id)
          .map((t) =>
            row(
              t.name,
              t.seconds +
                " sn temel süre · " +
                money(t.price) +
                "<br>" +
                (t.part < 0
                  ? "Parça gerekmez"
                  : parts[Number(t.part)] + " · " + money(partCost(t.part))) +
                " · " +
                money(t.price - partCost(t.part)) +
                " katkı",
            ),
          )
          .join("") +
        (["mechanic", "body", "heavy"].includes(id)
          ? row(
              "İlk kurulum",
              "Gerekli her parçadan en az üç adet verilir. Yer ve stok varsa iş otomatik başlar.",
              button("tab-2", "Hizmetler"),
            )
          : "") +
        row(
          "3D önizleme",
          "Önizleme seviyesi satın alma hedefini değiştirmez.",
        ) +
        [0, 1, 2, 3, 4, 5]
          .map((i) =>
            button("level-" + i, i ? String(i) : "Canlı", view.preview === i),
          )
          .join("") +
        row(
          "Mimari",
          "Ücretsiz görünüm seçimi",
          button("appearance", appearance ? "Gizle" : "Düzenle"),
        ) +
        (appearance
          ? styles
              .map((v, i) => button("style-" + i, v, i === c.styles[id]))
              .join("")
          : "") +
        (l
          ? row(
              "Haritadaki konum",
              "1–3 kuzey, 4–6 güney yolunda. Dolu alanlar yer değiştirir. Taşınırken yeni iş alımı durur ve mevcut işler tamamlanır.",
            ) +
            shopIds
              .map((_, i) =>
                button(
                  "slot-" + i,
                  "Alan " + (i + 1),
                  c.yardSlots[shopIds.indexOf(id)] === i,
                  !!c.moving || c.yardSlots[shopIds.indexOf(id)] === i,
                ),
              )
              .join("")
          : "")
      );
    }
    if (tab === 2)
      return (
        button("link-0", "← İş emirleri") +
        row("Kuyruk önceliği", "İki kez geride kalan araç öncelik kazanır.") +
        priorities
          .map((v, i) => button("policy-" + i, v, c.policy === i))
          .join("") +
        tasks
          .map((t, i) =>
            row(
              t.name,
              shops[t.shop].name +
                " · " +
                t.seconds +
                " sn · " +
                money(t.price) +
                " · " +
                (t.part < 0 ? "Parçasız" : parts[Number(t.part)]),
              button(
                "task-" + i,
                c.disabled.includes(i) ? "Kapalı" : "Açık",
                !c.disabled.includes(i),
              ),
            ),
          )
          .join("") +
        row(
          "Lastik & bakım",
          tireOptions(s)
            .map((i) => tireTasks[i][0])
            .join(" · "),
        ) +
        row(
          "VIP detay",
          "Sv. 3 ve üzerinde kaplama seti varsa seramik, Sv. 4 ile koruyucu kaplama açılır.",
        )
      );
    if (tab === 3)
      return (
        row(
          "Parça başına " + stockLimit(c) + " yer",
          "İhtiyaçta üçlü paket satın alınır. VIP otomatik ikmali için depo kur.",
          button("auto", c.auto ? "Otomatik" : "Elle", c.auto),
        ) +
        ["all", "mechanic", "body", "heavy", "vip"]
          .map((k) =>
            button(
              "parts-" + k,
              k === "all"
                ? "Tümü"
                : k === "vip"
                  ? "VIP"
                  : shops[k as Shop].name,
              k === partFilter,
            ),
          )
          .join("") +
        parts
          .map((p, i) => {
            const uses = tasks.filter((t) => t.part === i);
            if (
              partFilter !== "all" &&
              !(i === 7 && partFilter === "vip") &&
              !uses.some((t) => t.shop === partFilter)
            )
              return "";
            return row(
              p + " · " + c.inventory[i] + " kullanılabilir",
              (i === 7 ? "VIP kaplama" : uses.map((t) => t.name).join(" · ")) +
                "<br>" +
                money(partCost(i)) +
                "/adet · Bugün " +
                c.used[i] +
                " kullanıldı<br>" +
                reserved(c, i) +
                " ayrıldı · " +
                (c.shipments[i]
                  ? "3 yolda · " + Math.ceil(c.shipments[i]) + " sn"
                  : "Teslimat yok"),
              button(
                "part-" + i,
                "+3 · " + money(3 * partCost(i)),
                false,
                !!c.shipments[i] ||
                  c.inventory[i] + reserved(c, i) + 3 > stockLimit(c),
              ) +
                button(
                  "manual-" + i,
                  c.manualParts.includes(i) || !c.auto ? "Elle" : "Otomatik",
                  c.auto && !c.manualParts.includes(i),
                  !c.auto,
                ),
            );
          })
          .join("")
      );
    if (tab === 4)
      return (
        shopIds
          .filter((k) => shops[k].role)
          .map((k) =>
            row(
              shops[k].role + " · " + c.crew[k] + "/5",
              !c.levels[k]
                ? shops[k].name + " gerekli"
                : shops[k].name +
                    " · " +
                    money(dailyWage(c, k)) +
                    (c.crew[k] < 5
                      ? " → " +
                        money(
                          dailyWage(
                            { ...c, crew: { ...c.crew, [k]: c.crew[k] + 1 } },
                            k,
                          ),
                        )
                      : "") +
                    "/gün<br>" +
                    (k === "parking"
                      ? "Talep"
                      : k === "tow"
                        ? "Yol"
                        : "İşlem") +
                    " hızı +%" +
                    c.crew[k] * speed(k) +
                    (c.crew[k] < 5
                      ? " → +%" + (c.crew[k] + 1) * speed(k)
                      : "") +
                    tasks
                      .filter((t) => t.shop === k)
                      .map(
                        (t) =>
                          "<br>" +
                          t.name +
                          " · " +
                          (
                            t.seconds /
                            (1 + 0.1 * (c.levels[k] - 1) + 0.12 * c.crew[k])
                          ).toFixed(1) +
                          " sn" +
                          (c.crew[k] < 5
                            ? " → " +
                              (
                                t.seconds /
                                (1 +
                                  0.1 * (c.levels[k] - 1) +
                                  0.12 * (c.crew[k] + 1))
                              ).toFixed(1) +
                              " sn"
                            : ""),
                      )
                      .join(""),
              button(
                "hire-" + k,
                c.crew[k] === 5
                  ? "Uzman"
                  : (c.crew[k] ? "Eğit" : "İşe al") +
                      " · " +
                      money(hirePrice(c, k)),
                false,
                !c.levels[k] || c.crew[k] === 5,
              ),
            ),
          )
          .join("") +
        row(
          "İstasyon personeli",
          "Depo görevlisi teslimatı hızlandırır. Yıkama ve detay uzmanı lastik gelirini artırır.",
        )
      );
    if (tab === 5)
      return (
        report("Bugün", c.today) +
        report("Dün", c.yesterday) +
        recommendations() +
        (c.today.noRoom
          ? row(
              "Yer yetersiz",
              c.levels.parking < 5
                ? "Servis otoparkı ile iki ek bekleme cebi aç."
                : "Yoğun işlemleri Hizmetler’den sınırla.",
            )
          : "") +
        (c.today.noStock
          ? row("Stok yetersiz", "Parçalar bölümünden ikmali kontrol et.")
          : "") +
        (selected
          ? row(
              selected + " · Servis geçmişi",
              money(
                c.history
                  .filter((h) => plate(h) === selected)
                  .reduce((sum, h) => sum + h.price, 0),
              ) + " · Son 96 kayıt içinde",
              button("clear", "Tümü"),
            )
          : "") +
        c.history
          .filter((h) => !selected || plate(h) === selected)
          .map((h) =>
            row(
              plate(h) + " · " + tasks[h.task].name,
              (h.day ? h.day + ". gün · " : "") +
                "Tahsil edildi · " +
                money(h.price),
              button("history-" + h.id, "Geçmiş"),
            ),
          )
          .join("")
      );
    return (
      (c.levels.tow
        ? row(
            "Yol yardım",
            c.call
              ? "Çağrı · " + Math.ceil(c.call) + " sn · +6.500 TL"
              : "Yeni çağrı bekleniyor",
            button("dispatch", c.dispatch ? "Otomatik" : "Elle", c.dispatch) +
              (c.call
                ? button("accept", "Gönder") + button("reject", "Reddet")
                : ""),
          )
        : "") +
      row(
        "Avlu · " + c.jobs.length + " araç",
        c.jobs.filter((j) => !j.phase).length +
          " / " +
          capacity(c) +
          " bekleme cebi dolu · Bugün " +
          money(c.today.sales),
      ) +
      ["Tümü", "İşlemde", "Bekleyen", "Çekici"]
        .map((v, i) => button("filter-" + i, v, filter === i))
        .join("") +
      button("link-5", "Tamamlanan") +
      button("tab-2", "Hizmetler") +
      c.jobs
        .filter(
          (j) =>
            !filter ||
            (filter === 1 ? j.phase >= 4 : filter === 2 ? !j.phase : j.pickup),
        )
        .map((j) => {
          const t = tasks[j.task],
            target = j.phase === 0 ? "parking" : j.phase < 4 ? "tow" : t.shop;
          return row(
            plate(j) + " · " + t.name,
            shops[target].name +
              " · " +
              (t.shop === "heavy" ? "Tır" : names[j.model]) +
              " · " +
              phases[j.phase] +
              " · " +
              (j.phase
                ? Math.max(0, Math.ceil(duration(c, j) - j.elapsed)) +
                  " sn kaldı"
                : Math.floor(j.wait) + " sn bekledi") +
              "<br>" +
              money(payout(j)) +
              " − " +
              money(partCost(t.part)) +
              " parça = " +
              money(payout(j) - partCost(t.part)) +
              " katkı · " +
              (c.crew[t.shop] ? shops[t.shop].role : "Standart ekip") +
              (j.visit ? (j.visit === 1 ? " · Market" : " · Kafe") : "") +
              (j.phase ? bar(j.elapsed / duration(c, j)) : ""),
            button("watch-" + j.id, "İzle") +
              button("history-" + j.id, "Geçmiş") +
              (!j.phase ? button("cancel-" + j.id, "İptal") : ""),
          );
        })
        .join("") +
      row(
        "Lastik · " + c.tireCount + " işlem",
        !s.facilities.tireService
          ? "Kurulmadı"
          : c.tireProgress
            ? tireTasks[c.tire][0] +
              " · " +
              Math.ceil(
                ((1 - c.tireProgress) * tireTasks[c.tire][1]) /
                  getFacilityServiceSpeedMultiplier(s),
              ) +
              " sn · " +
              money(tireQuote(s, c.tire)) +
              bar(c.tireProgress)
            : c.lastTire
              ? "Son tahsilat · " + money(c.lastTire)
              : "Müşteri bekleniyor",
      ) +
      row(
        "VIP · " + c.vipCount + " işlem",
        !s.rearFacilities.detailGarage
          ? "Kurulmadı"
          : c.vipProgress
            ? vipTasks[c.vip] + bar(c.vipProgress)
            : c.lastVip
              ? "Son tahsilat · " + money(c.lastVip)
              : "Müşteri bekleniyor",
      )
    );
  }
  function refresh() {
    if (s.serviceCenter !== c) {
      el.close();
      return;
    }
    const watched = c.jobs.find((j) => j.id === view.watch);
    if (!watched && view.watch) {
      view.watch = 0;
      note.textContent =
        "Araç teslim edildi. Tahsilatı Rapor bölümünde görebilirsin.";
    }
    if (watched)
      view.shop = !watched.phase
        ? "parking"
        : watched.phase < 4
          ? "tow"
          : tasks[watched.task].shop;
    get("output").textContent = money(s.cash);
    get("aside").textContent =
      shops[view.shop].name +
      " · " +
      (view.preview || !c.levels[view.shop]
        ? "Önizleme Sv. " + (view.preview || 1)
        : "Canlı Sv. " + c.levels[view.shop]);
    const active = body.contains(document.activeElement)
      ? (document.activeElement as HTMLElement).dataset.key
      : undefined;
    const html =
      (c.moving
        ? row(
            shops[c.moving.shop].name + " → Alan " + (c.moving.slot + 1),
            "Taşınma için " +
              c.jobs.length +
              " işin bitmesi bekleniyor. Yeni iş alımı durdu.",
            button("abort", "Vazgeç"),
          )
        : "") + content();
    if (body.dataset.last !== html) {
      const top = body.scrollTop;
      body.dataset.last = html;
      body.innerHTML = html;
      body.scrollTop = top;
      if (active)
        body
          .querySelector<HTMLElement>('[data-key="' + active + '"]')
          ?.focus({ preventScroll: true });
    }
  }
  function render() {
    get("nav").hidden = tab !== 1;
    get("nav").innerHTML = shopIds
      .map((id) =>
        button(
          "shop-" + id,
          shops[id].name + " · " + c.levels[id],
          id === view.shop,
        ),
      )
      .join("");
    get(".stabs").innerHTML = [6, 1, 0, 3, 4, 5]
      .map((i) =>
        button("tab-" + i, tabs[i], tab === i || (tab === 2 && i === 0)),
      )
      .join("");
    refresh();
    for (const b of el.querySelectorAll(
      "nav [aria-pressed=true],.stabs [aria-pressed=true]",
    )) {
      b.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
  el.onclick = (e) => {
    const key = (e.target as HTMLElement).closest("button")?.dataset.key;
    if (!key) return;
    const [a, b] = key.split("-"),
      i = Number(b),
      k = b as Shop;
    let ok = true;
    note.textContent = "";
    scroll.set(tab, body.scrollTop);
    const old = tab;
    if (a !== "approve") confirm = false;
    if (["shop", "go", "tab", "history"].includes(a)) view.watch = 0;
    switch (a) {
      case "appearance":
        appearance = !appearance;
        break;
      case "slot":
        ok = moveShop(c, view.shop, i);
        break;
      case "abort":
        c.moving = undefined;
        break;
      case "manual":
        c.manualParts = c.manualParts.includes(i)
          ? c.manualParts.filter((v) => v !== i)
          : [...c.manualParts, i];
        break;
      case "parts":
        partFilter = b;
        break;
      case "filter":
        filter = i;
        break;
      case "history": {
        const j = [...c.jobs, ...c.history].find((h) => h.id === i);
        if (j) {
          selected = plate(j);
          tab = 5;
          scroll.set(5, 0);
        }
        break;
      }
      case "clear":
        selected = "";
        break;
      case "watch":
        view.watch = i;
        break;
      case "x":
        el.close();
        return;
      case "rec": {
        const partsKey = key.slice(4).split("-");
        const ra = partsKey[0],
          rb = partsKey[1];
        if (ra === "go" && rb) {
          view.shop = rb as Shop;
          view.preview = 0;
          tab = 1;
          appearance = false;
          scroll.set(tab, 0);
          body.scrollTop = 0;
        } else if (ra === "link" || ra === "tab") {
          tab = Number(rb);
          view.preview = 0;
          body.scrollTop = 0;
        }
        break;
      }
      case "go":
      case "focus":
      case "shop":
        view.shop = k;
        view.preview = 0;
        tab = a === "focus" ? 0 : 1;
        appearance = false;
        scroll.set(tab, 0);
        body.scrollTop = 0;
        break;
      case "link":
      case "tab":
        tab = i;
        view.preview = 0;
        body.scrollTop = 0;
        break;
      case "level":
        view.preview = i;
        break;
      case "style":
        c.styles[view.shop] = i;
        break;
      case "buy":
        confirm = true;
        break;
      case "approve":
        if (!confirm) return;
        confirm = false;
        ok = upgradeShop(s, view.shop);
        view.preview = 0;
        break;
      case "hire":
        ok = hire(s, k);
        break;
      case "part":
        ok = orderPart(s, i);
        break;
      case "auto":
        c.auto = !c.auto;
        break;
      case "policy":
        c.policy = i;
        break;
      case "task":
        c.disabled = c.disabled.includes(i)
          ? c.disabled.filter((v) => v !== i)
          : [...c.disabled, i];
        break;
      case "dispatch":
        c.dispatch = !c.dispatch;
        break;
      case "reject":
        c.call = 0;
        c.cooldown = 90;
        break;
      case "accept":
        ok = admit(c, 0, true);
        if (ok) view.shop = "tow";
        break;
      case "cancel":
        ok = cancelQueued(c, i);
        break;
    }
    if (!ok)
      note.textContent =
        a === "accept"
          ? "Boş mekanik bölmesi ve açık arıza tespiti gerekli."
          : "Bakiyeyi, kurulum ve kapasiteyi kontrol et.";
    else if (
      [
        "approve",
        "slot",
        "abort",
        "style",
        "manual",
        "hire",
        "part",
        "auto",
        "task",
        "policy",
        "accept",
        "reject",
        "dispatch",
        "cancel",
      ].includes(a)
    )
      save();
    render();
    if (a === "link") view.watch = 0;
    if (old !== tab) body.scrollTop = scroll.get(tab) || 0;
    if (a === "slot" && c.moving) body.scrollTop = 0;
    if (a === "buy")
      body.querySelector<HTMLElement>('[data-key="approve"]')?.focus();
    if (a === "shop" || a === "go") body.scrollTop = 0;
    if (a === "history") body.scrollTop = 0;
    if (a !== "buy")
      el
        .querySelector<HTMLElement>('[data-key="' + key + '"]:not(:disabled)')
        ?.focus({ preventScroll: true });
  };
  el.onkeydown = (e) => e.stopPropagation();
  const timer = setInterval(refresh, 400);
  el.onclose = () => {
    clearInterval(timer);
    dispose?.();
    el.remove();
  };
  render();
}
