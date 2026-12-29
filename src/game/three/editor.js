import { items, slots, resolve, validatePlan } from "./layout";
import { checkDraft, placement } from "./placement.js";
import { DECORATION_LABELS } from "./models/decorations.js";
import { level, places } from "./operations";
import { SHOPS } from "./sites";

const empty = () => ({ moves: {}, paint: {} });
export function editor(host, s, bus, apply, layer) {
  const open = document.createElement("button");
  open.className = "plan-open";
  open.textContent = "Düzenle";
  host.after(open);
  const bar = document.createElement("section");
  bar.className = "build-strip";
  bar.hidden = true;
  host.after(bar);
  bar.innerHTML = `<output aria-live="polite"></output>
 <div class="tool-extras" hidden>
 <button data-brush="">Taşı</button><button data-brush="concrete">Beton</button><button data-brush="road">Asfalt</button><button data-brush="brick">Taş</button><button data-brush="grass">Çim</button>
 <span></span><button data-action="save">Şablon kaydet</button><button data-action="reset">İlk düzen</button></div>
 <div><select aria-label="Yapı seç"></select><button data-action="turn">↻ 90°</button><button data-action="undo">Geri al</button>
 <button data-action="more" aria-expanded="false">Zemin / Plan</button>
 <button data-action="cancel">Vazgeç</button><button data-action="apply">Uygula</button></div>`;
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
    frame = 0,
    checking = false,
    draftRev = 0,
    validatedRev = -1,
    validatedNet = null;
  const active = (id) =>
    slots[id]
      ? !!s.decorations[id]
      : id.startsWith("pump")
        ? +id[4] < s.upgrades.pumps
        : id === "freight"
          ? !!s.investments.heavyTruckBay
          : places[id]
            ? !!level(s, id)
            : SHOPS[id]
              ? !!s.facilities[id] || id === "market"
              : true;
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
    for (const b of extras.querySelectorAll("[data-brush]"))
      b.classList.toggle("picked", b.dataset.brush === brush);
    layer.show(draft, chosen, result, active);
  }
  function render(moving = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    const rev = ++draftRev;
    let hit;
    const error = validatePlan(draft.moves, s, (a, b) => {
      hit = a.id === chosen ? b : a;
    });
    if (error) return show({ error, hit }, rev);
    if (!moving) return show(checkDraft(s, draft.moves), rev);
    show({ error: "" }, rev);
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (s.editing3d && rev === draftRev) show(checkDraft(s, draft.moves), rev);
    });
  }
  function plans() {
    extras.querySelector("span").innerHTML = templates
      .map((_, i) => '<button data-load="' + i + '">Plan ' + (i + 1) + "</button>")
      .join("");
    btn("save").textContent =
      templates.length < 3 ? "Şablon kaydet" : "En eski planı değiştir";
  }
  function choose(id) {
    chosen = id;
    brush = "";
    render();
  }
  function place(e) {
    const pos = layer.project(e);
    if (!pos) return;
    if (brush) {
      const { x, z } = pos;
      if (Math.abs(x) < 6 || Math.abs(x) >= 56 || Math.abs(z) >= (x < 0 ? 48 : 38))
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
  function close(committed = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    drag = null;
    if (!s.editing3d && bar.hidden) return;
    s.editing3d = false;
    bar.hidden = true;
    host.parentElement.classList.remove("building-now");
    if (committed && layer.commit) layer.commit(draft);
    else layer.hide();
  }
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
        draft = empty();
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
          const committedPlan = { current: draft, templates };
          const committedNet = validatedNet;
          close(true);
          apply(committedPlan, committedNet);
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
    choose("pump0");
  };
  window.addEventListener("keydown", (e) => {
    if (s.editing3d && e.key === "Escape") close(false);
  });
  bus.on("game:reset", () => close(false));
  bus.on("game:branchExpanded", () => close(false));
  return {
    open,
    down,
    move,
    up,
    cancelDrag,
    tick: (dt, reduced) => layer.tick?.(dt, reduced) ?? false,
  };
}
