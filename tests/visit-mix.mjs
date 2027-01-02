import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ============================================================================
// Paket 9H.11 — Control vs. Candidate Regression Comparator
// - Safe to import in node:test without starting a browser or CLI execution.
// - Checks thresholds from docs/superpowers/plans/2026-12-31-9h.md:
//   * income diff <= 3%
//   * completed visits diff <= 3%
//   * queueP95 increase <= 5%
//   * frameP95 degradation <= 10%
//   * stuck === 0
// ============================================================================

export function compareRuns(control, candidate) {
  const failures = [];
  if (!control || !candidate) return ["missing_metrics"];

  const checkRelDiff = (key, maxPct, allowLower = true) => {
    const base = Number(control[key] ?? 0);
    const cand = Number(candidate[key] ?? 0);
    if (!Number.isFinite(base) || !Number.isFinite(cand)) {
      failures.push(key);
      return;
    }
    if (base === 0) {
      if (Math.abs(cand - base) > 0) failures.push(key);
      return;
    }
    const diff = allowLower ? Math.abs(cand - base) / Math.abs(base) : (cand - base) / Math.abs(base);
    if (diff > maxPct) failures.push(key);
  };

  checkRelDiff("income", 0.03, true);
  checkRelDiff("completed", 0.03, true);
  checkRelDiff("queueP95", 0.05, false);
  checkRelDiff("frameP95", 0.1, false);

  const stuck = Number(candidate.stuck ?? 0);
  if (!Number.isFinite(stuck) || stuck > 0) {
    failures.push("stuck");
  }

  return failures;
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const [controlPath, candidatePath] = process.argv.slice(2);
  if (!controlPath || !candidatePath) {
    console.error("Usage: node tests/visit-mix.mjs <control.json> <candidate.json>");
    process.exit(2);
  }
  const control = JSON.parse(fs.readFileSync(controlPath, "utf8"));
  const candidate = JSON.parse(fs.readFileSync(candidatePath, "utf8"));
  const failures = compareRuns(control, candidate);
  if (failures.length > 0) {
    console.error("FAIL visit-mix threshold exceeded:", failures.join(", "));
    process.exit(1);
  }
  console.log("PASS visit-mix:", { control, candidate });
}
