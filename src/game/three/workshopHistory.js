import {
  architectureEqual,
  cloneArchitecture,
  isValidBrandColorId,
  isValidNightLightTone,
  normalizeArchitecture,
  normalizeStationName,
} from "../../core/architecture";

function cloneIdentity(raw) {
  if (!raw || typeof raw !== "object") return null;
  return {
    stationName: normalizeStationName(raw.stationName) || "Yıldız Petrol",
    brandColor: isValidBrandColorId(raw.brandColor) ? raw.brandColor : "crimson",
    nightLightTone: isValidNightLightTone(raw.nightLightTone)
      ? raw.nightLightTone
      : "warm",
  };
}

function identityEqual(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    a.stationName === b.stationName &&
    a.brandColor === b.brandColor &&
    a.nightLightTone === b.nightLightTone
  );
}

function cloneEntry(arch, identity) {
  return {
    arch: cloneArchitecture(arch),
    identity: cloneIdentity(identity),
  };
}

function entryEqual(a, b) {
  return (
    architectureEqual(a.arch, b.arch) && identityEqual(a.identity, b.identity)
  );
}

// Bounded FIFO undo/redo + Before/After draft manager for the Design Workshop.
// Pure, zero-DOM module with strict 20-step history limit and duplicate-edit deduplication.
// Tracks both Architecture (including presets!) and optional session identity
// (stationName, unlocked brandColor, nightLightTone).
export function createWorkshopHistory(maxSteps = 20) {
  let savedEntry = null;
  let currentEntry = null;
  let undoStack = [];
  let redoStack = [];
  let compareBefore = false;

  return {
    reset(initialArch, initialIdentity = null) {
      savedEntry = cloneEntry(initialArch, initialIdentity);
      currentEntry = cloneEntry(initialArch, initialIdentity);
      undoStack = [];
      redoStack = [];
      compareBefore = false;
    },
    clear() {
      savedEntry = null;
      currentEntry = null;
      undoStack = [];
      redoStack = [];
      compareBefore = false;
    },
    editSession(mutator) {
      if (!currentEntry) return false;
      const candArch = cloneArchitecture(currentEntry.arch);
      const candId = cloneIdentity(currentEntry.identity);
      mutator(candArch, candId);
      const next = {
        arch: normalizeArchitecture(candArch),
        identity: cloneIdentity(candId),
      };
      if (entryEqual(currentEntry, next)) return false;
      undoStack.push(cloneEntry(currentEntry.arch, currentEntry.identity));
      if (undoStack.length > maxSteps) undoStack.shift();
      redoStack = [];
      currentEntry = next;
      compareBefore = false;
      return true;
    },
    edit(mutator) {
      return this.editSession((arch) => mutator(arch));
    },
    undo() {
      if (!currentEntry || undoStack.length === 0) return false;
      redoStack.push(cloneEntry(currentEntry.arch, currentEntry.identity));
      currentEntry = undoStack.pop();
      compareBefore = false;
      return true;
    },
    redo() {
      if (!currentEntry || redoStack.length === 0) return false;
      undoStack.push(cloneEntry(currentEntry.arch, currentEntry.identity));
      if (undoStack.length > maxSteps) undoStack.shift();
      currentEntry = redoStack.pop();
      compareBefore = false;
      return true;
    },
    toggleCompare() {
      compareBefore = !compareBefore;
      return compareBefore;
    },
    isDirty() {
      return Boolean(
        currentEntry && savedEntry && !entryEqual(currentEntry, savedEntry),
      );
    },
    // When a brand color is permanently purchased via economy.ts inside the workshop,
    // reflect the new saved baseline without allowing undo to refund or re-lock it.
    syncCommittedBrandColor(colorId) {
      if (!isValidBrandColorId(colorId)) return;
      if (savedEntry?.identity) savedEntry.identity.brandColor = colorId;
      if (currentEntry?.identity) currentEntry.identity.brandColor = colorId;
    },
    get draft() {
      return currentEntry?.arch ?? null;
    },
    get identity() {
      return currentEntry?.identity ?? null;
    },
    get saved() {
      return savedEntry?.arch ?? null;
    },
    get savedIdentity() {
      return savedEntry?.identity ?? null;
    },
    get compareBefore() {
      return compareBefore;
    },
    get canUndo() {
      return undoStack.length > 0;
    },
    get canRedo() {
      return redoStack.length > 0;
    },
    get undoCount() {
      return undoStack.length;
    },
    get redoCount() {
      return redoStack.length;
    },
    getActiveArchitecture(fallback) {
      if (!currentEntry) return fallback;
      return compareBefore ? savedEntry.arch : currentEntry.arch;
    },
    getActiveIdentity(fallback) {
      if (!currentEntry?.identity) return fallback;
      return compareBefore ? savedEntry.identity : currentEntry.identity;
    },
  };
}
