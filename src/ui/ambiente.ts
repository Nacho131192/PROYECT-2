import { reducedMotion } from './dom';

/**
 * Ambiente del taller: ascuas que suben en todas las pantallas, velas y estantes
 * cuando hay sitio (tableta y escritorio) y una luz que se calienta con la racha.
 */

const EMBERS = 25;

/** Calor de 0 a 1: sube con la racha y calienta la luz y el marco del tablero. */
export function setWarmth(v: number): void {
  const c = Math.max(0, Math.min(1, v));
  document.documentElement.style.setProperty('--calor', c.toFixed(2));
  warmth = c;
}
let warmth = 0;

function candle(id: string, tall: boolean): string {
  return `<svg viewBox="0 ${tall ? -40 : 0} 120 ${tall ? 300 : 260}" aria-hidden="true"><defs>
    <radialGradient id="hv${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb35c" stop-opacity=".55"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
    <linearGradient id="cv${id}" x1="0" x2="1"><stop offset="0" stop-color="#d9c3a0"/><stop offset=".4" stop-color="#fff3dc"/><stop offset="1" stop-color="#a88d70"/></linearGradient>
    <radialGradient id="fl${id}" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#fff8e0"/><stop offset=".35" stop-color="#ffd27a"/><stop offset=".8" stop-color="#ff7a2e"/><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"/></radialGradient></defs>
    <circle class="halo" cx="60" cy="60" r="60" fill="url(#hv${id})"/>
    <path class="llama" d="M60 30c9 14 13 22 13 31a13 13 0 0 1-26 0c0-9 4-17 13-31z" fill="url(#fl${id})"/>
    <path d="M60 74v10" stroke="#2b1408" stroke-width="2.5"/>
    <path d="M42 84h36v140H42z" fill="url(#cv${id})"/><path d="M42 84c4 6 8 2 12 8s8 4 10 12" fill="none" stroke="#fff8ec" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    <ellipse cx="60" cy="226" rx="44" ry="9" fill="#7a4522"/><ellipse cx="60" cy="222" rx="40" ry="7" fill="#c98a4f"/><ellipse cx="60" cy="236" rx="50" ry="8" fill="#000" opacity=".4"/></svg>`;
}

/** Estantes con frascos, libros y cajas; siempre los mismos (semilla fija). */
function shelves(): string {
  let s = 1;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let html = '';
  for (const y of [128, 262]) {
    let x = 20;
    while (x < 1180) {
      const w = 22 + rnd() * 30, h = 34 + rnd() * 58, kind = rnd();
      if (kind < 0.4) html += `<path d="M${x + w * 0.35} ${y - h}h${w * 0.3}v${h * 0.3}c${w * 0.35} ${h * 0.1} ${w * 0.35} ${h * 0.2} ${w * 0.35} ${h * 0.35}v${h * 0.35}h${-w}v${-h * 0.35}c0 ${-h * 0.15} 0 ${-h * 0.25} ${w * 0.35} ${-h * 0.35}z"/>`;
      else if (kind < 0.75) html += `<rect x="${x}" y="${y - h * 0.7}" width="${w}" height="${h * 0.7}" rx="4"/><rect x="${x + w * 0.3}" y="${y - h * 0.7 - 8}" width="${w * 0.4}" height="9" rx="2"/>`;
      else html += `<rect x="${x}" y="${y - 16}" width="${w * 2.2}" height="16" rx="2"/><rect x="${x + 4}" y="${y - 30}" width="${w * 1.9}" height="14" rx="2"/>`;
      x += w * (kind > 0.75 ? 2.6 : 1.4) + 8 + rnd() * 30;
    }
  }
  return `<svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><linearGradient id="vidrio-estante" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5a3a24"/><stop offset="1" stop-color="#2a170d"/></linearGradient></defs>
    <g fill="#1a0e07"><rect x="0" y="128" width="1200" height="12"/><rect x="0" y="262" width="1200" height="12"/></g>
    <g fill="url(#vidrio-estante)" opacity=".9">${html}</g></svg>`;
}

/** Monta el ambiente una sola vez, detrás de todas las pantallas. */
export function installAmbience(doc: Document = document): void {
  if (doc.querySelector('.ambiente')) return;
  const el = doc.createElement('div');
  el.className = 'ambiente';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="ambiente-luz"></div><div class="estantes">${shelves()}</div>
    <div class="vela vela-izq">${candle('a', false)}${candle('b', true)}</div>
    <div class="vela vela-der">${candle('c', true)}${candle('d', false)}</div>
    <canvas class="ascuas"></canvas>`;
  doc.body.prepend(el);
  startEmbers(el.querySelector('canvas') as HTMLCanvasElement);
}

function startEmbers(canvas: HTMLCanvasElement): void {
  const g = canvas.getContext?.('2d') ?? null;
  if (!g || reducedMotion() || typeof requestAnimationFrame !== 'function') return;
  const embers = Array.from({ length: EMBERS }, () => ({ x: Math.random(), y: Math.random(), v: 0.0006 + Math.random() * 0.0016, r: 0.6 + Math.random() * 1.8, f: Math.random() * 6 }));
  let frame = 0, last = 0;
  const step = (t: number) => {
    frame = 0;
    if (document.hidden) return;
    frame = requestAnimationFrame(step);
    if (t - last < 33) return; // unos 30 fotogramas por segundo: basta para ascuas y ahorra batería
    last = t;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    for (const a of embers) {
      a.y -= a.v * 2 * (1 + warmth * 1.5);
      a.x += Math.sin(t / 1400 + a.f) * 0.0008;
      if (a.y < -0.02) { a.y = 1.02; a.x = Math.random(); }
      g.globalAlpha = (0.55 + 0.45 * Math.sin(t / 300 + a.f * 3)) * (0.35 + warmth * 0.4);
      g.fillStyle = a.f > 3 ? '#ffb35c' : '#ff7a2e';
      g.beginPath();
      g.arc(a.x * W, a.y * H, a.r, 0, Math.PI * 2);
      g.fill();
    }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !frame) frame = requestAnimationFrame(step); });
  frame = requestAnimationFrame(step);
}
