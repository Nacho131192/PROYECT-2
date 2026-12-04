/**
 * Sonido sintetizado con Web Audio: sin archivos ni licencias.
 * Si el navegador no tiene audio, todo es silencioso y el juego sigue igual.
 */

/** Nota de cada gema (Do, Re, Mi, Sol, La y Do agudo). */
const NOTES = [1046.5, 1174.7, 1318.5, 1568.0, 1760.0, 2093.0];

let ctx: AudioContext | null = null;
let enabled = true;
let vibes = true;
/** Factor de volumen: 70 (el valor por defecto) deja los sonidos como se diseñaron. */
let gainScale = 1;

export function setSoundOn(on: boolean): void { enabled = on; }
export function isSoundOn(): boolean { return enabled; }
export function setVibrationOn(on: boolean): void { vibes = on; }
export function isVibrationOn(): boolean { return vibes; }
/** Volumen de 0 a 100. */
export function setVolume(v: number): void { gainScale = Math.max(0, Math.min(100, v)) / 70; }

function audio(): AudioContext | null {
  if (!enabled) return null;
  if (!ctx) {
    const AC = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch { return null; }
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

function tone(f: number, t0: number, dur: number, type: OscillatorType = 'sine', vol = 0.15, glideTo?: number): void {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + t0;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  const v = Math.max(0.0002, vol * gainScale);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(t0: number, dur: number, vol: number, freq: number, q = 0.8): void {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + t0;
  const buf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(Math.max(0.0002, vol * gainScale), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(c.destination);
  s.start(t);
}

export const sfx = {
  /** Tintineo de cristal con la nota de la gema. */
  colocar(ing: number) {
    const f = NOTES[ing] ?? NOTES[0];
    tone(f, 0, 0.5, 'sine', 0.13);
    tone(f * 2.76, 0, 0.25, 'sine', 0.05);
    noise(0, 0.03, 0.08, 4000, 2);
  },
  /** Burbujeo del caldero al cerrar un grupo. */
  cierre() {
    [0, 0.07, 0.15].forEach((t, k) => tone(260 + k * 90, t, 0.12, 'sine', 0.12, 620 + k * 120));
    noise(0.02, 0.35, 0.05, 900, 0.6);
  },
  /** Arpegio que crece con la racha. */
  racha(n: number) {
    const sc = [523.3, 659.3, 784, 1046.5, 1318.5];
    for (let k = 0; k < Math.min(n, 5); k++) tone(sc[k], k * 0.07, 0.35, 'triangle', 0.09);
  },
  /** Golpe grave con destellos agudos: doble o triple reacción. */
  reaccion() {
    // Grave corto y moderado: en el altavoz del móvil uno largo hace zumbar el aparato.
    tone(110, 0, 1.2, 'sine', 0.16);
    tone(220, 0, 1.0, 'sine', 0.1);
    tone(330, 0.02, 0.9, 'sine', 0.06);
    for (let k = 0; k < 7; k++) tone(2600 + Math.random() * 2600, 0.1 + k * 0.06, 0.6, 'sine', 0.035);
    noise(0, 0.4, 0.04, 400, 0.5);
  },
  /** Golpe sordo y apagado. */
  error() {
    tone(140, 0, 0.22, 'triangle', 0.25, 55);
    noise(0, 0.12, 0.12, 220, 0.9);
  },
  /** Monedas en la tienda. */
  monedas() {
    tone(2480, 0, 0.18, 'square', 0.03);
    tone(3150, 0.08, 0.25, 'square', 0.03);
    tone(2960, 0.16, 0.3, 'sine', 0.06);
  },
  /** Tablero completo: acorde ascendente. */
  completo() {
    [523.3, 659.3, 784, 1046.5].forEach((f, k) => tone(f, k * 0.09, 0.9, 'triangle', 0.08));
  },
  /** El caldero estalla: estruendo grave y cristales rotos. */
  estallido() {
    noise(0, 0.9, 0.3, 160, 0.4);
    tone(70, 0, 1.2, 'sine', 0.35, 35);
    for (let k = 0; k < 6; k++) tone(3000 + Math.random() * 3000, 0.05 + k * 0.05, 0.25, 'square', 0.02);
  },
};

/** Vibración corta (solo Android; en iPhone no hace nada). Tiene su propio ajuste. */
export function vibrate(pattern: number | number[]): void {
  if (!vibes) return;
  try { navigator.vibrate?.(pattern); } catch { /* sin vibración */ }
}
