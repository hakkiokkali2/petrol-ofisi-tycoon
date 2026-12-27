import Phaser from 'phaser';
import { computeCanvasBackingSize, getRenderDpr } from '../assets/hiDpiTexture';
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
  const initialCssW = Math.max(320, parentEl?.clientWidth ?? 800);
  const initialCssH = Math.max(240, parentEl?.clientHeight ?? 600);
  const initialBacking = computeCanvasBackingSize(initialCssW, initialCssH, getRenderDpr());

  const fpsMode = state.settings.fpsMode;
  const targetFps = fpsMode === '60' ? 60 : 120;
  const limitFps = fpsMode === '60' ? 60 : fpsMode === '120' ? 120 : 0;

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: parentId,
    width: initialBacking.width,
    height: initialBacking.height,
    backgroundColor: '#3f6b3e',
    antialias: true,
    antialiasGL: true,
    roundPixels: false,
    mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    canvasStyle: 'width: 100%; height: 100%; display: block;',
    fps: {
      target: targetFps,
      limit: limitFps,
      forceSetTimeOut: false,
    },
    scale: {
      mode: Phaser.Scale.NONE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [stationScene],
  };

  const game = new Phaser.Game(config);

  let lastPhysW = initialBacking.width;
  let lastPhysH = initialBacking.height;
  let rafSyncId: number | null = null;

  const syncHiDpiCanvasSize = (force = false): void => {
    if (!game || !game.scale || !game.canvas) return;
    const container = document.getElementById(parentId) ?? parentEl;
    const cssW = Math.max(320, container?.clientWidth ?? window.innerWidth ?? 800);
    const cssH = Math.max(240, container?.clientHeight ?? window.innerHeight ?? 600);
    const backing = computeCanvasBackingSize(cssW, cssH, getRenderDpr());

    // Keep CSS display filling the container while the WebGL backing buffer matches physical pixels.
    if (game.canvas.style.width !== '100%') game.canvas.style.width = '100%';
    if (game.canvas.style.height !== '100%') game.canvas.style.height = '100%';

    if (force || backing.width !== lastPhysW || backing.height !== lastPhysH) {
      lastPhysW = backing.width;
      lastPhysH = backing.height;
      game.scale.setGameSize(backing.width, backing.height);
    } else {
      game.scale.updateBounds();
      if (game.scale.canvasBounds.width > 0 && game.scale.canvasBounds.height > 0) {
        game.scale.displayScale.set(
          game.scale.baseSize.width / game.scale.canvasBounds.width,
          game.scale.baseSize.height / game.scale.canvasBounds.height
        );
      }
    }
  };

  const scheduleSync = (): void => {
    if (typeof window === 'undefined') return;
    if (rafSyncId !== null) return;
    rafSyncId = window.requestAnimationFrame(() => {
      rafSyncId = null;
      syncHiDpiCanvasSize(false);
    });
  };

  game.events.once('ready', () => {
    syncHiDpiCanvasSize(true);
  });

  const onWindowResize = (): void => scheduleSync();
  let resizeObserver: ResizeObserver | null = null;
  let dprMediaQuery: MediaQueryList | null = null;

  const bindDprListener = (): void => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    if (dprMediaQuery) {
      dprMediaQuery.removeEventListener?.('change', onDprChange);
    }
    dprMediaQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    dprMediaQuery.addEventListener?.('change', onDprChange);
  };

  const onDprChange = (): void => {
    bindDprListener();
    scheduleSync();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('orientationchange', onWindowResize);
    bindDprListener();
  }

  if (typeof ResizeObserver !== 'undefined' && parentEl) {
    resizeObserver = new ResizeObserver(() => scheduleSync());
    resizeObserver.observe(parentEl);
  }

  game.events.once('destroy', () => {
    if (rafSyncId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafSyncId);
      rafSyncId = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('orientationchange', onWindowResize);
    }
    if (dprMediaQuery) {
      dprMediaQuery.removeEventListener?.('change', onDprChange);
      dprMediaQuery = null;
    }
    resizeObserver?.disconnect();
    resizeObserver = null;
  });

  return { game, scene: stationScene };
}
