import type { RuntimeGameState } from "../core/types";
import { formatTL as money } from "../core/format";
import { getFacilityServiceSpeedMultiplier } from "../core/economy";
import {
  center,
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
];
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

export function openCenter(s: RuntimeGameState, save: () => void) {
  if (document.querySelector("dialog.service-center")) return;
  const c = center(s),
    view = { shop: "mechanic" as Shop, preview: 0 };
  let tab = c.levels.mechanic || c.tireProgress || c.vipProgress ? 0 : 1;
  const el = document.createElement("dialog");
  el.className = "service-center";
  el.setAttribute("aria-label", "Otomotiv Servis Merkezi");
  el.innerHTML = `<header><b>Servis Merkezi</b><output></output>${button("x", "Kapat")}</header>
    <nav></nav><section><div class="yard"><canvas aria-label="Servis avlusu"></canvas><aside></aside></div>
    <div class="board"><div class="stabs"></div><div class="sbody"></div><footer role="status"></footer></div></section>`;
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
    if (tab === 1)
      return (
        row(
          def.name + " · " + (l ? "Sv. " + l : "Kurulmadı"),
          req || "Servis avlusunda sabit alan",
          l === 5
            ? ""
            : button(
                "buy",
                (l ? "Yükselt" : "Kur") + " · " + money(price(c, id)),
                false,
                !!req,
              ),
        ) +
        row("Seviye önizlemesi", "Seçilen seviyeyi avluda gösterir.") +
        [0, 1, 2, 3, 4, 5]
          .map((i) =>
            button("level-" + i, i ? String(i) : "Canlı", view.preview === i),
          )
          .join("") +
        row("Mimari", "Görünümü ücretsiz değiştir.") +
        styles
          .map((v, i) => button("style-" + i, v, i === c.styles[id]))
          .join("") +
        row(
          "Gelişim",
          {
            mechanic:
              "Sv. 2 teşhis ekranı · Sv. 3 ikinci lift · Sv. 4 danışma katı · Sv. 5 üçüncü lift",
            body: "Çizik, göçük, tampon ve boya işleri. Her seviyede işlem hızlanır.",
            heavy:
              "Ayrı geniş servis yolu ve muayene kanalı. Her seviyede işlem hızlanır.",
            parking:
              "Her seviyede iki güvenli bekleme cebi. Doluysa yeni talep geri çevrilir.",
            tow: "Çağrı için arıza tespiti açık ve mekanik bölmesi boş olmalı. Seviye arttıkça yol kısalır.",
            depot:
              "Her seviyede parça başına dört ek yer ve iki saniye daha hızlı teslimat.",
          }[id],
        ) +
        row(
          "İşleyiş",
          "İlk kurulumda kullanılan parçaların her birinden en az üç adet verilir. Usta olmadan da çalışır.",
        )
      );
    if (tab === 2)
      return (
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
        parts
          .map((p, i) =>
            row(
              p + " · " + c.inventory[i] + " kullanılabilir",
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
              ),
            ),
          )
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
                : money(dailyWage(c, k)) +
                    "/gün · " +
                    (k === "parking"
                      ? "Talep"
                      : k === "tow"
                        ? "Yol"
                        : "İşlem") +
                    " hızı +%" +
                    c.crew[k] * (k === "parking" ? 5 : k === "tow" ? 10 : 12),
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
        c.history
          .map((h) =>
            row(
              "#" + h.id + " · " + tasks[h.task].name,
              "Tahsil edildi · " + money(h.price),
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
      c.jobs
        .map((j) => {
          const t = tasks[j.task],
            target = j.phase === 0 ? "parking" : j.phase < 4 ? "tow" : t.shop;
          return row(
            "#" + j.id + " · " + t.name,
            (t.shop === "heavy" ? "Tır" : names[j.model]) +
              " · " +
              phases[j.phase] +
              " · " +
              (j.phase
                ? Math.max(0, Math.ceil(duration(c, j) - j.elapsed)) +
                  " sn kaldı"
                : Math.floor(j.wait) + " sn bekledi") +
              "<br>" +
              money(payout(j) - partCost(t.part)) +
              " katkı · " +
              (c.crew[t.shop] ? shops[t.shop].role : "Standart ekip") +
              (j.visit ? (j.visit === 1 ? " · Market" : " · Kafe") : "") +
              (j.phase ? bar(j.elapsed / duration(c, j)) : ""),
            button("focus-" + target, "İzle") +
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
    const html = content();
    if (body.dataset.last !== html) {
      body.dataset.last = html;
      body.innerHTML = html;
      if (active)
        body
          .querySelector<HTMLElement>('[data-key="' + active + '"]')
          ?.focus({ preventScroll: true });
    }
  }
  function render() {
    get("nav").innerHTML = shopIds
      .map((id) =>
        button(
          "shop-" + id,
          shops[id].name + " · " + c.levels[id],
          id === view.shop,
        ),
      )
      .join("");
    get(".stabs").innerHTML = tabs
      .map((v, i) => button("tab-" + i, v, tab === i))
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
    switch (a) {
      case "x":
        el.close();
        return;
      case "focus":
      case "shop":
        view.shop = k;
        view.preview = 0;
        tab = a === "shop" ? 1 : 0;
        body.scrollTop = 0;
        break;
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
    else if (!["shop", "focus", "level", "tab"].includes(a)) save();
    render();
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
