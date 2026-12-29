import type { QualityPreset } from "../../core/types";

const levels: QualityPreset[] = ["high", "balanced", "battery"];

// This session may reduce GPU cost without changing the saved preference.
export class RenderBudget {
  private selected: QualityPreset = "high";
  private auto = true;
  private level = 0;
  private pressure = 0;
  private stable = 0;
  get preset() {
    return levels[this.level];
  }
  get frameMs() {
    return this.preset === "battery" ? 32 : 14;
  }
  configure(preset: QualityPreset, auto: boolean) {
    if (preset === this.selected && auto === this.auto) return;
    this.selected = preset;
    this.auto = auto;
    this.level = levels.indexOf(preset);
    this.resetSamples();
  }
  resetSamples() {
    this.pressure = this.stable = 0;
  }
  record(ms: number) {
    if (!this.auto || ms > 220 || ms <= 0) return;
    this.pressure =
      ms > 37 ? this.pressure + ms : Math.max(0, this.pressure - 2 * ms);
    this.stable = ms < (this.level === 2 ? 35 : 21) ? this.stable + ms : 0;
    if (this.pressure >= 3000 && this.level < 2) {
      this.level++;
      this.resetSamples();
    }
    if (this.stable >= 25000 && this.level > levels.indexOf(this.selected)) {
      this.level--;
      this.resetSamples();
    }
  }
  pixelRatio(device: number, w: number, h: number) {
    const limit = [1900000, 1150000, 680000][this.level];
    return Math.min(
      device,
      [w < 850 ? 1.1 : 1.25, 1, 0.85][this.level],
      Math.sqrt(limit / Math.max(1, w * h)),
    );
  }
}
