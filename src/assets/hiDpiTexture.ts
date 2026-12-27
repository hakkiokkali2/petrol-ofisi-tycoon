import type Phaser from 'phaser';

export const MAX_RENDER_DPR = 3;
export const MAX_HIDPI_TEXTURE_EDGE = 4096;

export interface BackingSizeResult {
  width: number;
  height: number;
  effectiveDpr: number;
}

export interface HiDpiTextureOptions {
  /** Override maximum supersampling scale factor for this texture. */
  maxScale?: number;
  /** Whether to pad to power-of-two & enable trilinear mipmaps + anisotropic filtering (default: true). */
  mipmaps?: boolean;
}

/**
 * Returns the smallest power-of-two integer >= n (minimum 1).
 * Required for WebGL1 mipmap generation (LINEAR_MIPMAP_LINEAR), which Phaser 4 uses by default.
 */
export function nextPowerOfTwo(n: number): number {
  const v = Math.max(1, Math.ceil(Number.isFinite(n) ? n : 1));
  let p = 1;
  while (p < v) {
    p <<= 1;
  }
  return p;
}

/**
 * Returns the clamped device pixel ratio used for HiDPI canvas rendering.
 * Safe to call in headless/Node test environments.
 */
export function getRenderDpr(): number {
  if (typeof window === 'undefined') return 1;
  const raw = Number(window.devicePixelRatio);
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  return Math.min(MAX_RENDER_DPR, Math.max(1, raw));
}

/**
 * Computes the physical backing-buffer dimensions for the Phaser canvas given
 * CSS container dimensions and devicePixelRatio, clamping to safe GPU limits.
 */
export function computeCanvasBackingSize(
  cssWidth: number,
  cssHeight: number,
  dpr: number,
  maxEdge = MAX_HIDPI_TEXTURE_EDGE
): BackingSizeResult {
  const safeCssW = Math.max(320, Number.isFinite(cssWidth) ? cssWidth : 800);
  const safeCssH = Math.max(240, Number.isFinite(cssHeight) ? cssHeight : 600);
  const clampedDpr = Math.min(MAX_RENDER_DPR, Math.max(1, Number.isFinite(dpr) ? dpr : 1));
  const limit = Math.max(1024, Math.floor(Number.isFinite(maxEdge) ? maxEdge : MAX_HIDPI_TEXTURE_EDGE));

  const maxDprForW = limit / safeCssW;
  const maxDprForH = limit / safeCssH;
  const effectiveDpr = Math.max(1, Math.min(clampedDpr, maxDprForW, maxDprForH));

  return {
    width: Math.max(320, Math.round(safeCssW * effectiveDpr)),
    height: Math.max(240, Math.round(safeCssH * effectiveDpr)),
    effectiveDpr,
  };
}

/**
 * Chooses an integer supersampling multiplier (1, 2, or 3) for procedural canvas textures
 * so shop facades, signs, vehicles, props, and ground stay razor-sharp both zoomed out
 * (via POT trilinear mipmaps) and zoomed in (up to 2.4x user zoom on Retina/mobile screens),
 * while respecting GPU MAX_TEXTURE_SIZE and mobile VRAM budgets.
 */
export function computeHiDpiTextureScale(
  logicalW: number,
  logicalH: number,
  dpr: number,
  maxTexSize = MAX_HIDPI_TEXTURE_EDGE,
  maxScale?: number
): number {
  const longest = Math.max(1, logicalW, logicalH);
  const safeDpr = Math.min(MAX_RENDER_DPR, Math.max(1, Number.isFinite(dpr) ? dpr : 1));
  const gpuLimit = Math.min(
    MAX_HIDPI_TEXTURE_EDGE,
    Math.max(1024, Math.floor(Number.isFinite(maxTexSize) ? maxTexSize : MAX_HIDPI_TEXTURE_EDGE))
  );

  // Small/medium sprites (vehicles, pumps, totems, signs, decors, characters) benefit from 3x on HiDPI
  // (except exact 128x128 decors where 2x -> exact 256x256 POT saves 4x VRAM while staying crisp),
  // while large buildings (340x296..460x140) and world ground stay crisp at 2x.
  let desired = longest <= 260 ? (safeDpr >= 2 && longest !== 128 ? 3 : 2) : 2;
  if (typeof maxScale === 'number' && Number.isFinite(maxScale) && maxScale >= 1) {
    desired = Math.min(desired, Math.floor(maxScale));
  }

  let scale = Math.max(1, Math.floor(desired));
  while (scale > 1 && nextPowerOfTwo(Math.round(longest * scale)) > gpuLimit) {
    scale -= 1;
  }
  return scale;
}

function getWebGLContext(scene: Phaser.Scene): {
  renderer: Phaser.Renderer.WebGL.WebGLRenderer;
  gl: WebGLRenderingContext | WebGL2RenderingContext;
} | null {
  const renderer = scene?.game?.renderer as Partial<Phaser.Renderer.WebGL.WebGLRenderer> | undefined;
  if (!renderer || !renderer.gl) return null;
  return {
    renderer: renderer as Phaser.Renderer.WebGL.WebGLRenderer,
    gl: renderer.gl,
  };
}

function getGpuMaxTextureSize(scene: Phaser.Scene): number {
  const info = getWebGLContext(scene);
  if (!info) return MAX_HIDPI_TEXTURE_EDGE;
  try {
    const val = Number(info.gl.getParameter(info.gl.MAX_TEXTURE_SIZE));
    if (Number.isFinite(val) && val >= 1024) {
      return Math.min(MAX_HIDPI_TEXTURE_EDGE, val);
    }
  } catch {
    // Fallback to safe default
  }
  return MAX_HIDPI_TEXTURE_EDGE;
}

/**
 * Enables trilinear mipmapping (LINEAR_MIPMAP_LINEAR) and up to 4x anisotropic
 * filtering on a Phaser texture's underlying WebGLTexture so detailed 2.5D facades,
 * ink outlines, and sign text remain smooth and legible when minified (zoomed out).
 *
 * Uses Phaser 4's glTextureUnits wrapper to keep renderer texture state synchronized.
 */
export function applyCrispWebGLTextureFilter(
  scene: Phaser.Scene,
  texture: Phaser.Textures.Texture | null | undefined
): void {
  if (!texture) return;
  const info = getWebGLContext(scene);
  if (!info) return;

  const source = texture.source?.[0];
  const glTex = source?.glTexture as
    | (Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper & {
        webGLTexture?: WebGLTexture;
        minFilter?: number;
        magFilter?: number;
        wrapS?: number;
        wrapT?: number;
      })
    | undefined;
  if (!source || !glTex || !glTex.webGLTexture) return;

  const { renderer, gl } = info;
  const physW = source.width;
  const physH = source.height;
  if (physW <= 0 || physH <= 0) return;

  const isWebGL2 =
    typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const isPOT = (physW & (physW - 1)) === 0 && (physH & (physH - 1)) === 0;

  if (!isWebGL2 && !isPOT) {
    return;
  }

  try {
    const glTextureUnits = (
      renderer as unknown as {
        glTextureUnits?: { bind?: (tex: unknown, unit: number) => void };
      }
    ).glTextureUnits;

    if (glTextureUnits?.bind) {
      glTextureUnits.bind(glTex, 0);
    } else {
      gl.bindTexture(gl.TEXTURE_2D, glTex.webGLTexture);
    }

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);

    const anisoExt =
      gl.getExtension('EXT_texture_filter_anisotropic') ||
      gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic') ||
      gl.getExtension('MOZ_EXT_texture_filter_anisotropic');
    if (anisoExt) {
      const maxAniso = Math.min(
        4,
        Number(gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) || 1
      );
      if (maxAniso > 1) {
        gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
      }
    }

    glTex.wrapS = gl.CLAMP_TO_EDGE;
    glTex.wrapT = gl.CLAMP_TO_EDGE;
    glTex.minFilter = gl.LINEAR_MIPMAP_LINEAR;
    glTex.magFilter = gl.LINEAR;
  } catch {
    // Non-fatal: keep default Phaser linear filtering
  }
}

/**
 * Creates a supersampled HiDPI procedural CanvasTexture backed by a Power-of-Two (POT)
 * WebGL texture so real GPU trilinear mipmaps (LINEAR_MIPMAP_LINEAR) + anisotropic filtering
 * work on BOTH WebGL1 (Phaser 4 default) and WebGL2, while preserving exact logical
 * dimensions (width, height, origin, bounds, hitArea, setScale behavior).
 */
export function createHiDpiCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  logicalW: number,
  logicalH: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  opts?: HiDpiTextureOptions
): Phaser.Textures.CanvasTexture | null {
  if (scene.textures.exists(key)) return null;

  const dpr = getRenderDpr();
  const maxTexSize = getGpuMaxTextureSize(scene);
  const res = computeHiDpiTextureScale(logicalW, logicalH, dpr, maxTexSize, opts?.maxScale);
  const physW = Math.max(1, Math.round(logicalW * res));
  const physH = Math.max(1, Math.round(logicalH * res));

  const useMipmaps = opts?.mipmaps !== false;
  const potW = useMipmaps ? nextPowerOfTwo(physW) : physW;
  const potH = useMipmaps ? nextPowerOfTwo(physH) : physH;
  const canvasW = potW <= maxTexSize ? potW : physW;
  const canvasH = potH <= maxTexSize ? potH : physH;

  const tex = scene.textures.createCanvas(key, canvasW, canvasH);
  if (!tex) return null;

  const ctx = tex.getContext();
  ctx.save();
  ctx.clearRect(0, 0, canvasW, canvasH);
  // Clip to the active HiDPI region so strokes cannot bleed into POT padding.
  if (canvasW !== physW || canvasH !== physH) {
    ctx.beginPath();
    ctx.rect(0, 0, physW, physH);
    ctx.clip();
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (res !== 1) {
    ctx.scale(res, res);
  }
  draw(ctx, logicalW, logicalH);
  ctx.restore();

  tex.refresh();

  // Set source resolution and cut the __BASE frame to the exact drawn HiDPI sub-rectangle
  // while keeping logical world dimensions identical to 1x textures.
  const source = tex.source?.[0];
  if (source) {
    source.resolution = res;
  }

  const baseFrame = tex.get('__BASE') as
    | (Phaser.Textures.Frame & {
        data?: {
          sourceSize: { w: number; h: number };
          spriteSourceSize: { w: number; h: number };
          radius: number;
        };
      })
    | undefined;

  if (baseFrame) {
    baseFrame.setCutPosition(0, 0);
    baseFrame.setCutSize(physW, physH);
    baseFrame.updateUVs();

    baseFrame.width = logicalW;
    baseFrame.height = logicalH;
    baseFrame.halfWidth = Math.floor(logicalW * 0.5);
    baseFrame.halfHeight = Math.floor(logicalH * 0.5);
    baseFrame.centerX = Math.floor(logicalW / 2);
    baseFrame.centerY = Math.floor(logicalH / 2);
    if (baseFrame.data) {
      baseFrame.data.sourceSize.w = logicalW;
      baseFrame.data.sourceSize.h = logicalH;
      baseFrame.data.spriteSourceSize.w = logicalW;
      baseFrame.data.spriteSourceSize.h = logicalH;
      baseFrame.data.radius = 0.5 * Math.sqrt(logicalW * logicalW + logicalH * logicalH);
    }
  }

  if (useMipmaps) {
    applyCrispWebGLTextureFilter(scene, tex);
  }

  return tex;
}
