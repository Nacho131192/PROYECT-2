import { transmutationCircleSvg } from './art';
import { reducedMotion } from './dom';

/**
 * Ambiente del círculo: motas doradas que flotan en todas las pantallas, círculos
 * lejanos a los lados cuando hay sitio (tableta y escritorio) y un halo que se
 * calienta con la racha.
 */

const MOTES = 25;
let warmth = 0;
let calm = false;

/** Calor de 0 a 1: sube con la racha e intensifica el halo y el círculo del tablero. */
export function setWarmth(v: number): void {
  const c = Math.max(0, Math.min(1, v));
  document.documentElement.style.setProperty('--calor', c.toFixed(2));
  warmth = c;
}

/** «Reducir animaciones»: para el giro de los círculos, las motas y los destellos. */
export function setCalm(on: boolean): void {
  calm = on;
  document.documentElement.classList.toggle('sin-animaciones', on);
}
export const isCalm = () => calm || reducedMotion();

/** Monta el ambiente una sola vez, detrás de todas las pantallas. */
export function installAmbience(doc: Document = document): void {
  if (doc.querySelector('.ambiente')) return;
  const el = doc.createElement('div');
  el.className = 'ambiente';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="ambiente-luz"></div>
    <div class="lateral lateral-izq">${transmutationCircleSvg()}</div>
    <div class="lateral lateral-der">${transmutationCircleSvg()}</div>
    <canvas class="motas"></canvas>`;
  doc.body.prepend(el);
  startMotes(el.querySelector('canvas') as HTMLCanvasElement);
}

function startMotes(canvas: HTMLCanvasElement): void {
  const g = canvas.getContext?.('2d') ?? null;
  if (!g || typeof requestAnimationFrame !== 'function') return;
  const motes = Array.from({ length: MOTES }, () => ({ x: Math.random(), y: Math.random(), v: 0.0003 + Math.random() * 0.0009, r: 0.5 + Math.random() * 1.5, f: Math.random() * 6 }));
  let frame = 0, last = 0;
  const step = (t: number) => {
    frame = 0;
    if (document.hidden) return;
    frame = requestAnimationFrame(step);
    if (t - last < 33) return; // unos 30 fotogramas por segundo: basta y ahorra batería
    last = t;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const still = isCalm();
    for (const m of motes) {
      if (!still) {
        m.y -= m.v * (1 + warmth * 1.5);
        m.x += Math.sin(t / 2000 + m.f) * 0.0004;
        if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      }
      const tw = still ? 0.7 : 0.55 + 0.45 * Math.sin(t / 500 + m.f * 3);
      g.globalAlpha = tw * (0.3 + warmth * 0.4);
      g.fillStyle = m.f > 3 ? '#f0cf85' : '#fff4dc';
      g.beginPath();
      g.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
      g.fill();
    }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !frame) frame = requestAnimationFrame(step); });
  frame = requestAnimationFrame(step);
}
