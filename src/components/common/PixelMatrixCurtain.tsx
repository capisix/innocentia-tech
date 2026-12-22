"use client";

import React, { useEffect, useRef } from "react";

interface PixelMatrixCurtainProps {
  /** Normalized dissolve progress from 0 (light crystal) to 1 (dark cosmic glass) */
  progress: number;
  /** Translucent light surface fill before the pixel wave passes */
  lightColor?: string;
  /** Translucent dark surface fill after the pixel wave passes */
  darkColor?: string;
  /** Optional className for sizing/positioning */
  className?: string;
}

// 8x8 Bayer ordered dithering matrix normalized 0..1 for crisp architectural halftone dissolves
const BAYER_8X8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
].map((row) => row.map((v) => (v + 0.5) / 64));

function hash2d(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

/**
 * Scroll-driven high-FPS pixel-matrix / halftone dither dissolve curtain.
 * Wide luminous Bayer-matrix crest (cyan, mint, white, Sofia-rose & obsidian)
 * matching high-craft agency scroll transitions without frame jumps.
 */
export default function PixelMatrixCurtain({
  progress,
  lightColor = "rgba(246, 248, 252, 0.86)",
  darkColor = "rgba(5, 9, 16, 0.72)",
  className = "",
}: PixelMatrixCurtainProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const draw = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      const dpr = w < 768 ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const p = Math.max(0, Math.min(1, progressRef.current));

      if (p <= 0.002) {
        ctx.fillStyle = lightColor;
        ctx.fillRect(0, 0, w, h);
        return;
      }

      if (p >= 0.998) {
        ctx.fillStyle = darkColor;
        ctx.fillRect(0, 0, w, h);
        return;
      }

      const cell = w < 640 ? 16 : 14;
      const gap = 1.6;
      const tile = cell - gap;
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil(h / cell);

      // Generous wide active pixel-matrix wave front (0.58 band) so the mosaic fills the viewport dramatically
      const bandWidth = 0.58;
      const sweep = p * (1.28 + bandWidth) - 0.18;

      for (let r = 0; r < rows; r++) {
        // Sweeps smoothly from bottom -> top with subtle organic curvature
        const ny = 1 - r / Math.max(1, rows - 1);

        for (let c = 0; c < cols; c++) {
          const nx = c / Math.max(1, cols - 1);

          const wave =
            Math.sin(nx * Math.PI * 2.2 + p * 2.8) * 0.06 +
            Math.cos(nx * Math.PI * 4.8 - p * 1.9) * 0.025;

          const bayer = BAYER_8X8[r & 7][c & 7];
          const jitter = (hash2d(c, r) - 0.5) * 0.14;

          const local = sweep - (ny * 0.92 + bayer * 0.30 + wave + jitter);
          const x = c * cell;
          const y = r * cell;

          if (local <= 0) {
            ctx.fillStyle = lightColor;
            ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
            continue;
          }

          if (local >= bandWidth) {
            ctx.fillStyle = darkColor;
            ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
            continue;
          }

          // Inside the active luminous pixel-matrix dissolve band!
          const band = local / bandWidth; // 0 (leading edge) -> 1 (trailing edge settling into obsidian)
          const hVal = hash2d(c + 19, r + 43);
          const check = (r + c) & 1;

          // Base cell backdrop transitions cleanly from light -> obsidian so stars emerge smoothly
          ctx.fillStyle = band > 0.32 ? darkColor : lightColor;
          ctx.fillRect(x, y, cell + 0.5, cell + 0.5);

          if (band > 0.80) {
            // Trailing obsidian + sporadic deep teal & cyan afterglow sparks
            if (hVal > 0.62) {
              ctx.fillStyle = hVal > 0.86 ? "#00E5FF" : "#0A5A6B";
              ctx.fillRect(x + gap * 0.5, y + gap * 0.5, tile, tile);
            }
          } else if (band > 0.42) {
            // Peak dense luminous mosaic (exact electric cyan/turquoise checkerboard vibe from reference video!)
            if (check === 0 || hVal > 0.42) {
              if (hVal > 0.86) {
                ctx.fillStyle = "#FFFFFF";
              } else if (hVal > 0.78) {
                ctx.fillStyle = "#FF3858";
              } else if (hVal > 0.38) {
                ctx.fillStyle = "#20F0D8";
              } else if (hVal > 0.16) {
                ctx.fillStyle = "#00D8FF";
              } else {
                ctx.fillStyle = "#093B4A";
              }
              ctx.fillRect(x + gap * 0.5, y + gap * 0.5, tile, tile);
            }
          } else if (band > 0.16) {
            // Crest front: bright cyan, mint, white, and Sofia rose halftone pixels
            if (hVal > 0.25) {
              if (hVal > 0.84) {
                ctx.fillStyle = "#FFFFFF";
              } else if (hVal > 0.74) {
                ctx.fillStyle = "#FF3858";
              } else if (hVal > 0.42) {
                ctx.fillStyle = "#19E8D0";
              } else {
                ctx.fillStyle = "#00D1FF";
              }
              ctx.fillRect(x + gap * 0.5, y + gap * 0.5, tile, tile);
            }
          } else {
            // Leading scattered anticipation pixels
            if (hVal > 0.58) {
              ctx.fillStyle = hVal > 0.88 ? "#FF3858" : "#1BE5CF";
              ctx.fillRect(x + gap * 0.5, y + gap * 0.5, tile, tile);
            }
          }
        }
      }
    };

    const rafId = requestAnimationFrame(draw);
    window.addEventListener("resize", draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", draw);
    };
  }, [progress, lightColor, darkColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none w-full h-full block ${className}`}
    />
  );
}
