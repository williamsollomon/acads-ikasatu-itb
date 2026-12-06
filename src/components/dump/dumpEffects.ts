"use client";

import { useEffect, useState } from "react";

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export function useScrambleTitle(targetLine1: string, targetLine2: string) {
  const [lines, setLines] = useState<[string, string]>([targetLine1, targetLine2]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLines([targetLine1, targetLine2]);
      return;
    }

    let frame = 0;
    const totalFrames = 18;
    let rafId = 0;

    const tick = () => {
      frame += 1;
      const progress = frame / totalFrames;
      const scrambleWord = (word: string, offset: number) =>
        word
          .split("")
          .map((char, idx) => {
            if (char === " ") return " ";
            const revealAt = (idx + offset) / (word.length + 4);
            if (progress >= revealAt) return char;
            const pick = (frame * 7 + idx * 13) % SCRAMBLE_CHARS.length;
            return SCRAMBLE_CHARS[pick];
          })
          .join("");

      if (frame >= totalFrames) {
        setLines([targetLine1, targetLine2]);
        return;
      }

      setLines([scrambleWord(targetLine1, 0), scrambleWord(targetLine2, 2)]);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [targetLine1, targetLine2]);

  return lines;
}

export function runMicroBurstEffect(canvas: HTMLCanvasElement | null): void {
  if (typeof window === "undefined" || !canvas) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === 0 || height === 0) return;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cx = width / 2;
  const cy = height / 2;
  const particles: DustParticle[] = Array.from({ length: 42 }, (_, idx) => {
    const angle = (idx / 42) * Math.PI * 2 + (idx % 5) * 0.13;
    const speed = 1.4 + (idx % 7) * 0.55;
    return {
      x: cx + Math.cos(angle) * (24 + (idx % 4) * 18),
      y: cy + Math.sin(angle) * (16 + (idx % 3) * 14),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: idx % 3 === 0 ? 2.4 : 1.6,
      alpha: 0.42,
      life: 0,
      maxLife: 28 + (idx % 12),
    };
  });

  const animate = () => {
    ctx.clearRect(0, 0, width, height);
    let alive = 0;
    for (const p of particles) {
      p.life += 1;
      if (p.life >= p.maxLife) continue;
      alive += 1;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.94;
      p.vy *= 0.94;
      const opacity = p.alpha * (1 - p.life / p.maxLife);
      ctx.fillStyle = `rgba(23, 22, 20, ${opacity.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    if (alive > 0) {
      window.requestAnimationFrame(animate);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  };

  window.requestAnimationFrame(animate);
}
