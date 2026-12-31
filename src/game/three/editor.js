import { starterLayout, westLock, eastOuterX } from "./layout";
import {
  BUILD_HALF_LENGTH,
  ROAD_HALF_WIDTH,
  EAST_WING_MIN_X,
  WORLD_OUTER_X,
  items,
  slots,
  resolve,
  validatePlan,
  isStructureActive,
  findUnplacedDefaultConflicts,
} from "./layout";
import { checkDraft, placement, parkingWarning } from "./placement.js";
import { DECORATION_LABELS } from "./models/decorations.js";
import {
  checkPurchaseEligibility,
  findInitialPlacement,
  formatPlacementError,
} from "./buyPlacement";
import { formatTL } from "../../core/format";

const empty = () => ({ moves: {}, paint: {} });
export function editor(host, s, bus, apply, layer, onConfirmBuy) {
  const open = document.createElement("button");
  open.className = "plan-open";
  open.title = "Düzenle";
  open.setAttribute("aria-label", "Düzenle");
  open.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4M13 21h8"/></svg>';
  const tools = host.parentElement.querySelector(".scene-tools");
  if (tools?.append) tools.append(open);
  else host.after(open);
  const bar = document.createElement("section");
  bar.className = "build-strip";
  bar.hidden = true;
  host.after(bar);
  bar.innerHTML = `<output aria-live="polite"></output>
 <div class="tool-extras" hidden>
 <button data-brush="">Taşı</button><button data-brush="concrete">Beton</button><button data-brush="road">Asfalt</button><button data-brush="brick">Taş</button><button data-brush="grass">Çim</button>
 <span></span><button data-action="save">Şablon kaydet</button><button data-action="reset">İlk düzen</button></div>
 <div><select aria-label="Yapı seç"></select><button data-action="turn">↻ 90°</button><button data-action="undo">Geri al</button>
 <button data-action="appearance">Görünüm</button>
 <button data-action="more" aria-expanded="false">Zemin / Plan</button>
 <button data-action="cancel">Vazgeç</button><button data-action="apply">Uygula</button></div>`;
  const placeBar = document.createElement("section");
  placeBar.className = "build-strip build-place-strip";
  placeBar.hidden = true;
  host.after(placeBar);
  placeBar.innerHTML = `<div class="place-head"><strong data-role="title"></strong><span class="place-cost" data-role="cost"></span></div>
 <output aria-live="polite"></output>
 <div><button data-action="turn">↻ Döndür</button><button data-action="cancel">İptal</button><button data-action="confirm">İnşa Et</button></div>`;
  const switchDialog = document.createElement("div");
  switchDialog.className = "build-switch-dialog";
  switchDialog.hidden = true;
  switchDialog.innerHTML = `<div class="build-switch-card" role="alertdialog" aria-label="Kaydedilmemiş yerleşim değişiklikleri">
    <strong>Kaydedilmemiş yerleşim değişiklikleri</strong>
    <p data-role="switch-msg">Görünüm atölyesine geçmeden önce mevcut yerleşim değişikliklerinle ne yapmak istersin?</p>
    <div class="build-switch-actions">
      <button type="button" data-switch="apply">Uygula ve geç</button>
      <button type="button" data-switch="discard">Değişikliklerden vazgeç</button>
      <button type="button" data-switch="stay">Düzenlemeye dön</button>
    </div>
  </div>`;
  if (host.parentElement?.append) host.parentElement.append(switchDialog);
  else host.after(switchDialog);
  const switchApplyBtn = switchDialog.querySelector?.('[data-switch="apply"]');
  const switchMsgEl = switchDialog.querySelector?.('[data-role="switch-msg"]');
  const placeTitle = placeBar.querySelector('[data-role="title"]'),
    placeCost = placeBar.querySelector('[data-role="cost"]'),
    placeStatus = placeBar.querySelector("output"),
    placeBtn = (id) => placeBar.querySelector('[data-action="' + id + '"]');
  const select = bar.querySelector("select"),
    extras = bar.querySelector(".tool-extras"),
    status = bar.querySelector("output"),
    btn = (id) => bar.querySelector('[data-action="' + id + '"]');
  let draft,
    templates,
    chosen,
    brush,
    history,
    drag,
    problem,
    buyReq = null,
    buyExcludeIds = null,
    editExcludeIds = null,
    committing = false,
    frame = 0,
    checking = false,
    draftRev = 0,
    validatedRev = -1,
    validatedNet = null;
  const active = (id) =>
    buyReq
      ? isStructureActive(s, id, {
          candidateId: buyReq.structureId,
          excludeIds: buyExcludeIds,
        })
      : isStructureActive(
          s,
          id,
          editExcludeIds?.size ? { excludeIds: editExcludeIds } : undefined,
        );
  const buyOpts = () =>
    buyReq
      ? {
          candidateId: buyReq.structureId,
          excludeIds: buyExcludeIds,
        }
      : editExcludeIds?.size
        ? { excludeIds: editExcludeIds }
        : undefined;
  function accessWarning(net) {
    const opts = buyOpts();
    if (buyReq && buyReq.structureId !== "parkingLot" && !buyReq.structureId.startsWith("pump")) return "";
    const warning = parkingWarning(s, draft.moves, opts, net);
    if (!warning || buyReq?.structureId === "parkingLot") return warning;
    const old = s.layout3d?.current.moves ?? {};
    const before = resolve(old, "parkingLot");
    const after = resolve(draft.moves, "parkingLot");
    return before.x !== after.x || before.z !== after.z || before.r !== after.r ||
      !parkingWarning(s, old) ? warning : "";
  }
  function confirmAccess() {
    const warning = accessWarning(validatedNet);
    return !warning || window.confirm(warning + "\n\nYine de devam etmek istiyor musun?");
  }
  function remember() {
    history.push(structuredClone(draft));
    if (history.length > 45) history.shift();
  }
  const labelOf = (id) =>
    slots[id] && s.decorations[id] && DECORATION_LABELS[s.decorations[id]]
      ? DECORATION_LABELS[s.decorations[id]]
      : items[id][0];
  function show(result, rev = draftRev) {
    if (rev !== draftRev) return;
    const p = resolve(draft.moves, chosen);
    if (buyReq) {
      const elig = checkPurchaseEligibility(s, buyReq);
      const rawErr = result.error || "";
      problem = rawErr
        ? formatPlacementError(rawErr, draft.moves[chosen], s, chosen, elig)
        : !elig.ok
          ? formatPlacementError("", draft.moves[chosen], s, chosen, elig)
          : "";
      checking = !problem && !result.net;
      if (!problem && result.net) {
        validatedRev = rev;
        validatedNet = result.net;
      } else if (problem) {
        validatedRev = -1;
        validatedNet = null;
      }
      const confirmBtn = placeBtn("confirm");
      if (confirmBtn) {
        confirmBtn.disabled =
          committing ||
          !!problem ||
          checking ||
          validatedRev !== draftRev ||
          !validatedNet;
        confirmBtn.textContent = buyReq.freeRelocation ? "Yerleştir" : "İnşa Et";
      }
      if (placeTitle) {
        placeTitle.textContent = buyReq.freeRelocation
          ? `${buyReq.title} - YERLEŞTİR`
          : `${buyReq.title} - SEVİYE ${buyReq.targetLevel}`;
      }
      if (placeCost) {
        placeCost.textContent = buyReq.freeRelocation
          ? "Ücretsiz (₺0)"
          : formatTL(elig.cost);
      }
      if (placeStatus) {
        placeStatus.dataset.mode = problem ? "bad" : checking ? "wait" : "ok";
        placeStatus.textContent = problem
          ? "✕ " + problem
          : checking
            ? "Konum kontrolü…"
            : "✓ Yer uygun · " + p.w * 2 + "×" + p.h * 2 + " m";
      }
      if (placeStatus && !problem && !checking && accessWarning(result.net)) {
        placeStatus.dataset.mode = "wait";
        placeStatus.textContent = "⚠ Otoparka ulaşan pompa yok";
      }
      layer.show(
        draft,
        chosen,
        problem ? { ...result, error: problem } : result,
        active,
        { ghost: true },
      );
      return;
    }
    problem = result.error;
    checking = !problem && !result.net;
    if (!problem && result.net) {
      validatedRev = rev;
      validatedNet = result.net;
    } else if (problem) {
      validatedRev = -1;
      validatedNet = null;
    }
    btn("apply").disabled = btn("save").disabled =
      !!problem || checking || validatedRev !== draftRev || !validatedNet;
    btn("undo").disabled = !history.length;
    select.value = chosen;
    status.dataset.mode = problem ? "bad" : checking ? "wait" : "ok";
    status.textContent =
      labelOf(chosen) +
      " · " +
      p.w +
      "×" +
      p.h +
      "  " +
      (problem
        ? "✕ " + problem
        : checking
          ? "Yol kontrolü…"
          : brush
            ? "Zemini boya"
            : "✓ Yer uygun");
    if (!problem && !checking && accessWarning(result.net)) {
      status.dataset.mode = "wait";
      status.textContent = "⚠ Otoparka ulaşan pompa yok";
    }
    for (const b of extras.querySelectorAll("[data-brush]"))
      b.classList.toggle("picked", b.dataset.brush === brush);
    layer.show(draft, chosen, result, active);
  }
  function render(moving = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    const rev = ++draftRev;
    const opts = buyOpts();
    let hit;
    const error = validatePlan(
      draft.moves,
      s,
      (a, b) => {
        hit = a.id === chosen ? b : a;
      },
      opts,
    );
    if (error) return show({ error, hit }, rev);
    if (!moving && s.westSouthUnlocked !== undefined) {
      for (const key of Object.keys(draft.paint)) {
        const [x, z] = key.split(",").map(Number);
        const locked = westLock(s, x, z);
        if (locked) return show({ error: locked }, rev);
      }
    }
    if (!moving) return show(checkDraft(s, draft.moves, opts), rev);
    show({ error: "" }, rev);
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (s.editing3d && rev === draftRev)
        show(checkDraft(s, draft.moves, opts), rev);
    });
  }
  function plans() {
    extras.querySelector("span").innerHTML = templates
      .map((_, i) => '<button data-load="' + i + '">Plan ' + (i + 1) + "</button>")
      .join("");
    btn("save").textContent =
      templates.length < 3 ? "Şablon kaydet" : "En eski planı değiştir";
  }
  let appearanceTarget;
  function choose(id, explicit = true) {
    appearanceTarget = explicit ? id : undefined;
    chosen = id;
    brush = "";
    render();
  }
  function place(e) {
    const pos = layer.project(e);
    if (!pos) return;
    if (brush) {
      const { x, z } = pos;
      if (
        westLock(s, x, z) ||
        Math.abs(x) < ROAD_HALF_WIDTH ||
        x <= -WORLD_OUTER_X || x >= eastOuterX(s) ||
        (s.westLayout === "parallel" && !s.eastWingUnlocked && x >= EAST_WING_MIN_X) ||
        Math.abs(z) >= BUILD_HALF_LENGTH
      )
        return;
      const key = Math.floor(x / 2) * 2 + 1 + "," + (Math.floor(z / 2) * 2 + 1);
      if (draft.paint[key] === brush) return;
      draft.paint[key] = brush;
    } else {
      const a = resolve(draft.moves, chosen);
      const next = placement(chosen, pos.x + drag.dx, pos.z + drag.dz, a.r);
      if (a.x === next[0] && a.z === next[1]) return;
      draft.moves[chosen] = next;
    }
    render(true);
  }
  function cancelDrag() {
    if (drag?.moved && s.editing3d) {
      draft = history.pop();
      render();
    }
    drag = null;
  }
  function down(e) {
    if (buyReq) {
      const id = layer.pick(e, draft.moves, (k) => k === buyReq.structureId);
      const pt = layer.project(e),
        a = resolve(draft.moves, chosen);
      drag = {
        id,
        x: e.clientX,
        y: e.clientY,
        dx: id && pt ? a.x - pt.x : 0,
        dz: id && pt ? a.z - pt.z : 0,
      };
      return;
    }
    const id = brush ? null : layer.pick(e, draft.moves, active);
    if (id) choose(id);
    const pt = layer.project(e),
      a = resolve(draft.moves, chosen);
    drag = {
      id,
      x: e.clientX,
      y: e.clientY,
      dx: id && pt ? a.x - pt.x : 0,
      dz: id && pt ? a.z - pt.z : 0,
    };
  }
  function move(e) {
    if (!drag) return false;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5 && !drag.moved)
      return true;
    if (!drag.id && !brush) {
      drag = null;
      return false;
    }
    if (!drag.moved) remember();
    drag.moved = true;
    place(e);
    return true;
  }
  function up(e) {
    if (!drag) return;
    const dropped = drag.moved || !drag.id;
    if (!drag.moved && !drag.id) {
      remember();
      place(e);
    }
    if (dropped) {
      render();
      if (!brush && !problem) layer.onDrop?.(chosen);
    }
    drag = null;
  }
  function openAppearance(committed) {
    const detail = appearanceTarget;
    close(committed);
    host.dispatchEvent(new CustomEvent("station-appearance", { detail }));
  }
  function close(committed = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    drag = null;
    const closedBuy = buyReq;
    buyReq = null;
    buyExcludeIds = null;
    editExcludeIds = null;
    committing = false;
    if (!s.editing3d && bar.hidden && placeBar.hidden) return;
    s.editing3d = false;
    bar.hidden = true;
    placeBar.hidden = true;
    switchDialog.hidden = true;
    host.parentElement.classList.remove("building-now");
    if (committed && layer.commit) layer.commit(draft);
    else layer.hide();
    if (closedBuy) {
      bus.emit("scene:buyPlacementClosed", {
        committed,
        structureId: closedBuy.structureId,
      });
    }
  }
  function startBuyPlacement(req) {
    if (!s.started || !req || !Object.hasOwn(items, req.structureId)) return false;
    if (s.editing3d) close(false);
    const elig = checkPurchaseEligibility(s, req);
    if (!elig.ok) {
      bus.emit("toast", {
        text: elig.reason ?? "Bu yapı şu an satın alınamıyor.",
        tone: "warn",
      });
      return false;
    }
    buyReq = req;
    const baseMoves = structuredClone(s.layout3d?.current.moves ?? {});
    const conflicts = findUnplacedDefaultConflicts(s, baseMoves);
    buyExcludeIds = conflicts.length ? conflicts : null;
    const initial = findInitialPlacement(s, baseMoves, req.structureId, {
      excludeIds: buyExcludeIds,
    });
    draft = {
      moves: { ...baseMoves, [req.structureId]: initial.move },
      paint: structuredClone(s.layout3d?.current.paint ?? {}),
    };
    templates = structuredClone(s.layout3d?.templates ?? []);
    history = [];
    brush = "";
    chosen = req.structureId;
    validatedRev = -1;
    validatedNet = null;
    committing = false;
    s.editing3d = true;
    bar.hidden = true;
    placeBar.hidden = false;
    host.parentElement.classList.add("building-now");
    const rev = ++draftRev;
    show(initial.draft, rev);
    return true;
  }
  placeBar.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || !buyReq) return;
    switch (b.dataset.action) {
      case "turn": {
        if (committing) return;
        remember();
        const a = resolve(draft.moves, chosen);
        draft.moves[chosen] = placement(chosen, a.x, a.z, (a.r + 1) % 4);
        render();
        if (!problem) layer.onDrop?.(chosen);
        return;
      }
      case "cancel":
        if (committing) return;
        close(false);
        return;
      case "confirm": {
        if (
          committing ||
          drag ||
          problem ||
          checking ||
          validatedRev !== draftRev ||
          !validatedNet
        )
          return;
        if (!confirmAccess()) return;
        const req = buyReq;
        const move = draft.moves[chosen];
        const net = validatedNet;
        const excl = buyExcludeIds;
        committing = true;
        if (placeBtn("confirm")) placeBtn("confirm").disabled = true;
        const res = onConfirmBuy?.(req, move, net, excl);
        if (res?.ok) {
          close(true);
        } else {
          committing = false;
          render();
          if (res?.error) {
            bus.emit("toast", { text: res.error, tone: "warn" });
          }
        }
        return;
      }
    }
  };
  select.onchange = () => choose(select.value);
  bar.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.brush !== undefined)
      brush = brush === b.dataset.brush ? "" : b.dataset.brush;
    if (b.dataset.load !== undefined) {
      remember();
      draft = structuredClone(templates[+b.dataset.load]);
      brush = "";
    }
    switch (b.dataset.action) {
      case "appearance": {
        const changed = JSON.stringify(draft) !== JSON.stringify(s.layout3d?.current ?? empty()) ||
          JSON.stringify(templates) !== JSON.stringify(s.layout3d?.templates ?? []);
        if (!changed) {
          openAppearance(false);
          return;
        }
        const canApply = !problem && !checking && !drag && validatedRev === draftRev && Boolean(validatedNet);
        if (switchApplyBtn) switchApplyBtn.disabled = !canApply;
        if (switchMsgEl) {
          switchMsgEl.textContent = canApply
            ? "Görünüm atölyesine geçmeden önce mevcut yerleşim değişikliklerinle ne yapmak istersin?"
            : "Yerleşimde düzeltilmesi gereken bir sorun var. Düzenlemeye dönebilir veya değişikliklerden vazgeçip geçebilirsin.";
        }
        switchDialog.hidden = false;
        return;
      }
      case "more":
        extras.hidden = !extras.hidden;
        b.setAttribute("aria-expanded", String(!extras.hidden));
        return;
      case "turn": {
        remember();
        brush = "";
        const a = resolve(draft.moves, chosen);
        draft.moves[chosen] = placement(chosen, a.x, a.z, (a.r + 1) % 4);
        render();
        if (!problem) layer.onDrop?.(chosen);
        return;
      }
      case "undo":
        draft = history.pop() ?? draft;
        break;
      case "reset":
        remember();
        draft = s.westSouthUnlocked === undefined ? empty() : {
          moves: { ...draft.moves, ...starterLayout().current.moves },
          paint: {},
        };
        brush = "";
        break;
      case "save":
        if (!problem && !checking && validatedRev === draftRev && validatedNet) {
          templates.push(structuredClone(draft));
          templates = templates.slice(-3);
          plans();
        }
        break;
      case "cancel":
        close(false);
        return;
      case "apply":
        if (
          !problem &&
          !checking &&
          !drag &&
          validatedRev === draftRev &&
          validatedNet
        ) {
          if (!confirmAccess()) return;
          const committedPlan = { current: draft, templates };
          const committedNet = validatedNet;
          const excludeSnapshot = editExcludeIds;
          const res = apply(committedPlan, committedNet, excludeSnapshot);
          if (res && res.ok === false) return;
          close(true);
        }
        return;
    }
    render();
  };
  open.onclick = () => {
    if (!s.started || open.disabled || s.editing3d) return;
    s.editing3d = true;
    draft = structuredClone(s.layout3d?.current ?? empty());
    templates = structuredClone(s.layout3d?.templates ?? []);
    const conflicts = findUnplacedDefaultConflicts(s, draft.moves);
    editExcludeIds = conflicts.length ? new Set(conflicts) : null;
    history = [];
    validatedRev = -1;
    validatedNet = null;
    extras.hidden = true;
    btn("more").setAttribute("aria-expanded", "false");
    plans();
    select.innerHTML = Object.keys(items)
      .filter(active)
      .map((id) => '<option value="' + id + '">' + labelOf(id) + "</option>")
      .join("");
    host.parentElement.classList.add("building-now");
    bar.hidden = false;
    // The initial placement cursor is not an explicit request to customize a pump.
    choose("pump0", false);
  };
  switchDialog.onclick = (e) => {
    const b = e.target.closest("button[data-switch]");
    if (!b) return;
    const action = b.dataset.switch;
    switchDialog.hidden = true;
    if (action === "stay") return;
    if (action === "discard") {
      openAppearance(false);
      return;
    }
    if (action === "apply") {
      if (problem || checking || drag || validatedRev !== draftRev || !validatedNet) return;
      if (!confirmAccess()) return;
      const committedPlan = { current: draft, templates };
      const committedNet = validatedNet;
      const excludeSnapshot = editExcludeIds;
      const res = apply(committedPlan, committedNet, excludeSnapshot);
      if (res && res.ok === false) return;
      openAppearance(true);
    }
  };
  host.addEventListener?.("station-layout-edit", () => {
    if (!s.started || s.editing3d) return;
    open.onclick();
  });
  window.addEventListener("keydown", (e) => {
    if (s.editing3d && e.key === "Escape") {
      if (!switchDialog.hidden) {
        switchDialog.hidden = true;
        return;
      }
      close(false);
    }
  });
  bus.on("game:reset", () => close(false));
  bus.on("game:branchExpanded", () => close(false));
  bus.on("editor:cancel", () => close(false));
  bus.on("scene:focusUpgrade", () => {
    if (buyReq) close(false);
  });
  return {
    open,
    down,
    move,
    up,
    cancelDrag,
    startBuyPlacement,
    cancelBuyPlacement: () => {
      if (buyReq) close(false);
    },
    isBuyPlacementActive: () => Boolean(buyReq),
    tick: (dt, reduced) => layer.tick?.(dt, reduced) ?? false,
  };
}
