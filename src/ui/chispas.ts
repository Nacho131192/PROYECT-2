import { reducedMotion } from './dom';

interface Spark { x: number; y: number; vx: number; vy: number; life: number; r: number; c: string }

export interface Sparks {
  /** Lanza chispas desde (x, y), en píxeles relativos al contenedor. */
  burst(x: number, y: number, color: string, count?: number, force?: number): void;
  destroy(): void;
}

/** Lienzo de chispas sobre un contenedor con posición relativa. */
export function createSparks(host: HTMLElement): Sparks {
  const canvas = document.createElement('canvas');
  canvas.className = 'chispas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const g = canvas.getContext?.('2d') ?? null;
  let parts: Spark[] = [];
  let frame = 0;

  function step() {
    if (!g) return;
    const dpr = window.devicePixelRatio || 1, W = host.clientWidth, H = host.clientHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.vx *= 0.97; p.life -= 0.022;
      g.globalAlpha = Math.max(0, p.life);
      g.fillStyle = p.c;
      g.beginPath();
      g.arc(p.x, p.y, p.r * (0.5 + p.life), 0, Math.PI * 2);
      g.fill();
    }
    frame = parts.length ? requestAnimationFrame(step) : 0;
    if (!frame) g.clearRect(0, 0, W, H);
  }

  return {
    burst(x, y, color, count = 14, force = 1) {
      if (!g || reducedMotion() || typeof requestAnimationFrame !== 'function') return;
      for (let k = 0; k < count; k++) {
        const a = Math.random() * Math.PI * 2, v = (1.5 + Math.random() * 3.5) * force;
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: 1, r: 1 + Math.random() * 2.2, c: Math.random() < 0.3 ? '#fff4d6' : color });
      }
      if (parts.length > 400) parts = parts.slice(-400);
      if (!frame) frame = requestAnimationFrame(step);
    },
    destroy() {
      if (frame) cancelAnimationFrame(frame);
      parts = [];
      canvas.remove();
    },
  };
}
