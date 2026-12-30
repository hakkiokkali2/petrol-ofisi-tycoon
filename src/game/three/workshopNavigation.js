// History API & popstate / beforeunload lifecycle guard for the Design Workshop.
// Prevents mobile/browser back gestures from silently discarding unsaved drafts,
// avoids history bloat across repeated open/close cycles, and preserves existing
// history.state fields and URL parameters (?view=3d, ?view=classic, hash).

const TOKEN_KEY = "__potWorkshopToken";

export function createWorkshopNavigation({
  win = typeof window !== "undefined" ? window : null,
  isOpen,
  isDirty,
  isConfirmOpen,
  onBackClean,
  onBackDirty,
  onBackDismissConfirm,
}) {
  let seq = 0;
  let activeToken = 0;
  let sentinelPushed = false;
  let ignoringPopCount = 0;
  let pendingPushAfterPop = false;
  let destroyed = false;

  function cleanBaseState() {
    const raw = win?.history?.state;
    const base =
      raw && typeof raw === "object" && !Array.isArray(raw) ? { ...raw } : {};
    delete base[TOKEN_KEY];
    return base;
  }

  function pushSentinel(token) {
    if (!win?.history?.pushState) return false;
    try {
      const nextState = { ...cleanBaseState(), [TOKEN_KEY]: token };
      win.history.pushState(nextState, "", win.location.href);
      sentinelPushed = true;
      return true;
    } catch {
      sentinelPushed = false;
      return false;
    }
  }

  function enter() {
    if (destroyed || !win?.history) return;
    activeToken = ++seq;
    if (ignoringPopCount > 0) {
      // A programmatic history.back() from a just-closed session is still settling;
      // defer pushing the new sentinel until that popstate lands cleanly on the base entry.
      pendingPushAfterPop = true;
      sentinelPushed = false;
      return;
    }
    pendingPushAfterPop = false;
    if (win.history.state?.[TOKEN_KEY]) {
      // Already sitting on an orphaned workshop sentinel: reuse it without growing history.
      try {
        const nextState = { ...cleanBaseState(), [TOKEN_KEY]: activeToken };
        win.history.replaceState(nextState, "", win.location.href);
        sentinelPushed = true;
        return;
      } catch {
        /* fallback to push */
      }
    }
    pushSentinel(activeToken);
  }

  function exit({ fromPopState = false } = {}) {
    if (destroyed || !win?.history) return;
    const prevToken = activeToken;
    activeToken = 0;
    pendingPushAfterPop = false;
    if (fromPopState) {
      sentinelPushed = false;
      return;
    }
    if (!sentinelPushed) return;
    sentinelPushed = false;
    if (prevToken && win.history.state?.[TOKEN_KEY] === prevToken) {
      ignoringPopCount++;
      try {
        win.history.back();
      } catch {
        ignoringPopCount = Math.max(0, ignoringPopCount - 1);
      }
    }
  }

  function onPopState() {
    if (destroyed) return;
    if (ignoringPopCount > 0) {
      ignoringPopCount--;
      if (pendingPushAfterPop && isOpen() && activeToken) {
        pendingPushAfterPop = false;
        pushSentinel(activeToken);
      }
      return;
    }
    if (!isOpen()) return;

    // Browser just popped our workshop sentinel entry back to the base game entry.
    sentinelPushed = false;

    if (isConfirmOpen()) {
      // Second back gesture while confirm dialog is open: dismiss ONLY confirm dialog.
      if (activeToken) pushSentinel(activeToken);
      onBackDismissConfirm?.();
      return;
    }

    if (isDirty()) {
      // Re-arm sentinel so repeated back gestures stay protected until user chooses.
      if (activeToken) pushSentinel(activeToken);
      onBackDirty?.();
      return;
    }

    // No unsaved changes: sentinel is already popped, so close cleanly without another back().
    activeToken = 0;
    onBackClean?.();
  }

  function onBeforeUnload(e) {
    if (destroyed || !isOpen() || !isDirty()) return;
    e.preventDefault();
    e.returnValue = "";
  }

  win?.addEventListener?.("popstate", onPopState);
  win?.addEventListener?.("beforeunload", onBeforeUnload);

  return {
    enter,
    exit,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      win?.removeEventListener?.("popstate", onPopState);
      win?.removeEventListener?.("beforeunload", onBeforeUnload);
    },
  };
}
