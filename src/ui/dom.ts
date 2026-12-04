/** Escapa texto para insertarlo en HTML. */
export function escapeText(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

/** Crea un elemento a partir de HTML (con un único nodo raíz). */
export function fromHtml<T extends HTMLElement = HTMLElement>(html: string): T {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as T;
}

export function reducedMotion(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Añade una clase durante `ms` milisegundos (reinicia la animación si ya estaba). */
export function flash(el: Element, cls: string, ms: number): void {
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
  window.setTimeout(() => el.classList.remove(cls), ms);
}

const numberFormat = new Intl.NumberFormat('es-ES');
/** Formato español: 1410, 111.801. */
export const fmt = (n: number) => numberFormat.format(n);

/** Cuenta animada de un número dentro de un elemento. El valor final se escribe al momento. */
export function countTo(el: HTMLElement, from: number, to: number, ms = 450): void {
  el.textContent = fmt(to);
  if (from === to || reducedMotion() || typeof requestAnimationFrame !== 'function') return;
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    const eased = 1 - (1 - t) ** 3;
    el.textContent = fmt(Math.round(from + (to - from) * eased));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export interface Sheet { el: HTMLElement; close(): void }

/** Abre una hoja (inferior o centrada) sobre un velo. Se cierra con el velo o con Escape. */
export function openSheet(html: string, opts: { centered?: boolean; label: string; onClose?: () => void; dismissable?: boolean } ): Sheet {
  const veil = fromHtml(`<div class="velo${opts.centered ? ' centro' : ''}"><div class="hoja" role="dialog" aria-modal="true" aria-label="${escapeText(opts.label)}">${html}</div></div>`);
  const dismissable = opts.dismissable ?? true;
  const close = () => {
    veil.remove();
    document.removeEventListener('keydown', onKey);
    opts.onClose?.();
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && dismissable) close(); };
  veil.addEventListener('click', (e) => { if (e.target === veil && dismissable) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(veil);
  const first = veil.querySelector<HTMLElement>('button, [tabindex]');
  first?.focus();
  return { el: veil, close };
}
