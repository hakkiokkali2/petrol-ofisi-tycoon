import Phaser from 'phaser';
import type { EventBus } from '../core/eventBus';
import type { RuntimeGameState } from '../core/types';
import { StationScene } from './StationScene';

export function createStationGame(
  parentId: string,
  state: RuntimeGameState,
  bus: EventBus
): { game: Phaser.Game; scene: StationScene } {
  const stationScene = new StationScene();
  stationScene.bindRuntime(state, bus);

  const parentEl = document.getElementById(parentId);
  const width = Math.max(320, parentEl?.clientWidth ?? 800);
  const height = Math.max(240, parentEl?.clientHeight ?? 600);

  const fpsMode = state.settings.fpsMode;
  const targetFps = fpsMode === '60' ? 60 : 120;
  const limitFps = fpsMode === '60' ? 60 : fpsMode === '120' ? 120 : 0;

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: parentId,
    width,
    height,
    backgroundColor: '#65a35e',
    antialias: true,
    roundPixels: false,
    fps: {
      target: targetFps,
      limit: limitFps,
      forceSetTimeOut: false,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [stationScene],
  };

  const game = new Phaser.Game(config);
  return { game, scene: stationScene };
}
