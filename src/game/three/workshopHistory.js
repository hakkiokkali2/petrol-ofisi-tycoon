import {
  architectureEqual,
  cloneArchitecture,
  normalizeArchitecture,
} from "../../core/architecture";

// Bounded FIFO undo/redo + Before/After draft manager for the Design Workshop.
// Pure, zero-DOM module with strict 20-step history limit and duplicate-edit deduplication.
export function createWorkshopHistory(maxSteps = 20) {
  let savedSnapshot = null;
  let draft = null;
  let undoStack = [];
  let redoStack = [];
  let compareBefore = false;

  return {
    reset(initial) {
      savedSnapshot = cloneArchitecture(initial);
      draft = cloneArchitecture(initial);
      undoStack = [];
      redoStack = [];
      compareBefore = false;
    },
    clear() {
      savedSnapshot = null;
      draft = null;
      undoStack = [];
      redoStack = [];
      compareBefore = false;
    },
    edit(mutator) {
      if (!draft) return false;
      const candidate = cloneArchitecture(draft);
      mutator(candidate);
      const normalized = normalizeArchitecture(candidate);
      if (architectureEqual(draft, normalized)) return false;
      undoStack.push(cloneArchitecture(draft));
      if (undoStack.length > maxSteps) undoStack.shift();
      redoStack = [];
      draft = normalized;
      compareBefore = false;
      return true;
    },
    undo() {
      if (!draft || undoStack.length === 0) return false;
      redoStack.push(cloneArchitecture(draft));
      draft = undoStack.pop();
      compareBefore = false;
      return true;
    },
    redo() {
      if (!draft || redoStack.length === 0) return false;
      undoStack.push(cloneArchitecture(draft));
      if (undoStack.length > maxSteps) undoStack.shift();
      draft = redoStack.pop();
      compareBefore = false;
      return true;
    },
    toggleCompare() {
      compareBefore = !compareBefore;
      return compareBefore;
    },
    isDirty() {
      return Boolean(draft && savedSnapshot && !architectureEqual(draft, savedSnapshot));
    },
    get draft() {
      return draft;
    },
    get saved() {
      return savedSnapshot;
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
      if (!draft) return fallback;
      return compareBefore ? savedSnapshot : draft;
    },
  };
}
